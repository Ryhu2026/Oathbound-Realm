// Browser front end. Deliberately plain until the UI style is chosen (IDEAS.md).
// It renders state and calls core commands; it never changes state itself (D2).
import { ABILITIES } from '../data/abilities';
import { ACTIONS } from '../data/actions';
import { AUTOSAVE_SECONDS, GAME_NAME } from '../data/constants';
import { EQUIPMENT_SLOTS, ITEMS, ITEM_BY_ID } from '../data/items';
import { MONSTERS, MONSTER_BY_ID } from '../data/monsters';
import { SKILLS } from '../data/skills';
import { createCharacter, equip, startAction, startFight, stopAction, unequip, useAbility } from '../core/commands';
import { catchUp } from '../core/offline';
import { characterSlots, maxHp, offlineCapHours, playerAttackMs, saveKeyFor, sessionActive, skillLevel } from '../core/rules';
import { deserialize, exportString, importString, serialize } from '../core/save';
import { newGame, type GameState } from '../core/state';
import { tick } from '../core/tick';
import { totalXpForLevel, xpToNext } from '../core/xp';

const SAVE_SLOT = saveKeyFor(location.pathname);
const devMode = new URLSearchParams(location.search).has('dev');

let state: GameState = load();
let selected = state.characters[0].id;
let lastSaveMs = Date.now();
let notice = '';

function load(): GameState {
  const now = Date.now();
  try {
    const text = localStorage.getItem(SAVE_SLOT);
    if (text) {
      const s = deserialize(text);
      const r = catchUp(s, now);
      if (r.creditedMs > 60_000) {
        const mins = Math.round(r.creditedMs / 60000);
        const capped = r.awayMs > r.creditedMs ? ` (capped at ${offlineCapHours(s)} h)` : '';
        const kills = Object.values(r.report.kills).reduce((a, b) => a + b, 0);
        notice = `While you were away: ${mins} min of progress${capped}, ${r.report.completions} actions completed, ${kills} monsters killed${r.report.deaths ? `, ${r.report.deaths} defeats` : ''}.`;
      }
      return s;
    }
  } catch (e) {
    notice = `Could not load save: ${(e as Error).message}`;
  }
  return newGame(now, now & 0x7fffffff);
}

function save(): void {
  try {
    localStorage.setItem(SAVE_SLOT, serialize(state));
  } catch {
    /* storage unavailable: progress lives in memory only */
  }
}

function isActive(): boolean {
  return sessionActive(document.visibilityState);
}

const $ = (sel: string) => document.querySelector(sel) as HTMLElement;

/** Replace an element's markup only when it changed, so buttons are not swapped out under the pointer. */
function setHtml(el: HTMLElement, html: string): void {
  if (el.dataset.html !== html) {
    el.innerHTML = html;
    el.dataset.html = html;
  }
}

const pct = (n: number, d: number) => `${Math.max(0, Math.min(100, (100 * n) / d))}%`;

/** The combat panel: equipment, monsters, the visible fight, abilities. Bars are filled in place every frame. */
function renderCombat(ch: GameState['characters'][number]): void {
  const c = ch.combat;
  const slots = EQUIPMENT_SLOTS.map((slot) => {
    const worn = ch.equipment[slot];
    const options = ITEMS.filter((i) => i.slot === slot && (state.account.bank[i.id] ?? 0) > 0)
      .map((i) => `<button data-equip="${i.id}">Wear ${i.name}</button>`)
      .join('');
    return `<div>${slot[0].toUpperCase() + slot.slice(1)}: ${worn ? `${ITEM_BY_ID[worn].name} <button data-unequip="${slot}">Remove</button>` : 'empty'} ${options}</div>`;
  }).join('');
  const monsters = MONSTERS.map(
    (m) => `<button data-fight="${m.id}">${c?.monsterId === m.id ? 'Stop fighting' : 'Fight'} ${m.name}</button>`,
  ).join(' ');
  const m = c ? MONSTER_BY_ID[c.monsterId] : null;
  const abilities = ABILITIES.map(
    (a) => `<button data-ability="${a.id}" title="${a.description}" ${c ? '' : 'disabled'}>${a.name}<span class="cd" data-cd="${a.id}"></span></button>`,
  ).join(' ');
  setHtml(
    $('#combat'),
    `<h3>Combat</h3>
    <div>${slots}</div>
    <div class="row">${monsters}</div>
    <div class="fighters">
      <div><b>${ch.name}</b> <span data-php></span>
        <div class="bar hp"><div data-pbar></div></div><div class="bar"><div data-patk></div></div></div>
      <div><b>${m ? m.name : '—'}</b> <span data-mhp></span>
        <div class="bar hp"><div data-mbar></div></div><div class="bar"><div data-matk></div></div></div>
    </div>
    <div class="row">${abilities}</div>
    <ul class="log" id="log"></ul>`,
  );
  setHtml($('#log'), ch.log.map((l) => `<li>${l}</li>`).join('') || '<li>No fight yet.</li>');
  const set = (sel: string, fn: (el: HTMLElement) => void) => {
    const el = document.querySelector<HTMLElement>(sel);
    if (el) fn(el);
  };
  set('[data-php]', (el) => (el.textContent = `${Math.ceil(ch.hp)} / ${maxHp(ch)} HP`));
  set('[data-pbar]', (el) => (el.style.width = pct(ch.hp, maxHp(ch))));
  set('[data-mhp]', (el) => (el.textContent = c && m ? `${Math.max(0, c.monsterHp)} / ${m.hitpoints} HP` : ''));
  set('[data-mbar]', (el) => (el.style.width = c && m ? pct(c.monsterHp, m.hitpoints) : '0%'));
  const waiting = !!c && c.respawnMs > 0;
  set('[data-patk]', (el) => (el.style.width = c && !waiting ? pct(playerAttackMs(ch) - c.playerMs, playerAttackMs(ch)) : '0%'));
  set('[data-matk]', (el) => (el.style.width = c && m && !waiting ? pct(m.attackSeconds * 1000 - c.monsterMs, m.attackSeconds * 1000) : '0%'));
  for (const a of ABILITIES) {
    const left = ch.abilityCdMs[a.id] ?? 0;
    set(`[data-cd="${a.id}"]`, (el) => (el.textContent = left > 0 ? ` ${Math.ceil(left / 1000)}s` : c?.powerStrike && a.id === 'power_strike' ? ' ready' : ''));
    set(`[data-ability="${a.id}"]`, (el) => ((el as HTMLButtonElement).disabled = !c || left > 0 || !isActive()));
  }
}

function render(): void {
  const ch = state.characters.find((c) => c.id === selected)!;
  document.title = GAME_NAME;
  $('#title').textContent = GAME_NAME;
  $('#notice').textContent = notice;

  setHtml(
    $('#characters'),
    state.characters
      .map((c) => `<button data-char="${c.id}" class="${c.id === selected ? 'sel' : ''}">${c.name}</button>`)
      .join('') +
      (state.characters.length < characterSlots(state) ? `<button data-new-char>+ New character</button>` : ''),
  );

  renderCombat(ch);

  // Structure (rebuilt rarely): names, levels, buttons. Bars are filled in place below, every frame.
  setHtml(
    $('#skills'),
    SKILLS.map((s) => {
      const lvl = skillLevel(ch, s.id);
      const acts = ACTIONS.filter((a) => a.skill === s.id)
        .map((a) => {
          const running = ch.action?.actionId === a.id;
          return `<div class="action">
          <button data-action="${a.id}" ${lvl < a.level ? 'disabled' : ''}>${running ? 'Stop' : 'Start'}</button>
          ${a.name} (level ${a.level}, ${a.seconds}s, ${a.xp} XP)
          <div class="bar"><div data-prog="${a.id}"></div></div></div>`;
        })
        .join('');
      return `<section><h3>${s.name} — level ${lvl}</h3>
      <div class="bar xp"><div data-xp="${s.id}"></div></div>${acts}</section>`;
    }).join(''),
  );
  for (const s of SKILLS) {
    const lvl = skillLevel(ch, s.id);
    const pct = Math.min(100, (100 * ((ch.skillXp[s.id] ?? 0) - totalXpForLevel(lvl))) / xpToNext(lvl));
    const bar = document.querySelector<HTMLElement>(`[data-xp="${s.id}"]`);
    if (bar) bar.style.width = `${pct}%`;
  }
  for (const a of ACTIONS) {
    const bar = document.querySelector<HTMLElement>(`[data-prog="${a.id}"]`);
    const running = ch.action?.actionId === a.id;
    if (bar) bar.style.width = `${running ? Math.min(100, (100 * ch.action!.progressMs) / (a.seconds * 1000)) : 0}%`;
  }

  setHtml(
    $('#bank'),
    ITEMS.filter((i) => (state.account.bank[i.id] ?? 0) > 0)
      .map((i) => `<li>${ITEM_BY_ID[i.id].name}: ${state.account.bank[i.id]}</li>`)
      .join('') || '<li>Empty</li>',
  );

  $('#status').textContent = `${isActive() ? 'Active' : 'Idle'} · offline cap ${offlineCapHours(state)} h`;
}

document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  if (t.dataset.char) selected = t.dataset.char;
  if (t.hasAttribute('data-new-char')) {
    const name = prompt('Character name?', `Adventurer ${state.characters.length + 1}`);
    if (name) createCharacter(state, name);
  }
  if (t.dataset.fight) {
    const ch = state.characters.find((c) => c.id === selected)!;
    if (ch.combat?.monsterId === t.dataset.fight) stopAction(state, selected);
    else startFight(state, selected, t.dataset.fight);
  }
  if (t.dataset.equip) equip(state, selected, t.dataset.equip);
  if (t.dataset.unequip) unequip(state, selected, t.dataset.unequip);
  if (t.dataset.ability) useAbility(state, selected, t.dataset.ability, isActive());
  if (t.dataset.action) {
    const ch = state.characters.find((c) => c.id === selected)!;
    if (ch.action?.actionId === t.dataset.action) stopAction(state, selected);
    else startAction(state, selected, t.dataset.action);
  }
  if (t.id === 'export') navigator.clipboard?.writeText(exportString(state)).then(() => (notice = 'Save copied.'));
  if (t.id === 'import') {
    const text = prompt('Paste a save string');
    if (text) {
      try {
        state = importString(text);
        selected = state.characters[0].id;
      } catch (err) {
        notice = `Import failed: ${(err as Error).message}`;
      }
    }
  }
  render();
});

let lastFrame = performance.now();
function frame(t: number): void {
  const dt = Math.min(t - lastFrame, 1000); // long gaps (hidden tab) are handled by catch-up below
  lastFrame = t;
  const now = Date.now();
  if (now - state.lastSeenMs > 5000) catchUp(state, now); // tab was asleep
  tick(state, dt, { active: isActive() });
  state.lastSeenMs = now;
  if (now - lastSaveMs > AUTOSAVE_SECONDS * 1000) {
    save();
    lastSaveMs = now;
  }
  render();
  requestAnimationFrame(frame);
}

if (devMode) import('./dev').then((m) => m.mountDevPanel(() => state, (s) => (state = s), () => selected));
addEventListener('beforeunload', save);
render();
requestAnimationFrame(frame);
