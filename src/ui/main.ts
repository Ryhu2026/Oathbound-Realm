// Browser front end: the skeleton of the final layout (D16), after Melvor Idle's: a left sidebar with sections and a right pane
// with one page at a time, skill pages as a grid of action cards. Art: Parchment & Ink and flat icons.
// It renders state and calls core commands; it never changes state itself (D2).
import { ABILITIES } from '../data/abilities';
import { ACTIONS, ACTION_BY_ID } from '../data/actions';
import { AREAS } from '../data/areas';
import { AUTOSAVE_SECONDS, GAME_NAME } from '../data/constants';
import { EQUIPMENT_SLOTS, ITEMS, ITEM_BY_ID } from '../data/items';
import { MONSTER_BY_ID } from '../data/monsters';
import { PLANNED_SKILLS } from '../data/planned-skills';
import { SKILLS } from '../data/skills';
import { createCharacter, equip, startAction, startFight, stopAction, unequip, useAbility } from '../core/commands';
import { catchUp } from '../core/offline';
import { characterSlots, combatLevel, maxHp, offlineCapHours, playerAttackMs, saveKeyFor, sessionActive, skillLevel } from '../core/rules';
import { deserialize, exportString, importString, serialize } from '../core/save';
import { newGame, type GameState } from '../core/state';
import { tick } from '../core/tick';
import { ADVENTURE_PAGE, BANK_PAGE, isGroup, navTree } from './nav';
import { ACTION_ICON, ITEM_ICON, SKILL_ICON, VERB, iconHtml } from './look';
import { totalXpForLevel, xpToNext } from '../core/xp';

const SAVE_SLOT = saveKeyFor(location.pathname);
const devMode = new URLSearchParams(location.search).has('dev');

let state: GameState = load();
let selected = state.characters[0].id;
let lastSaveMs = Date.now();
let notice = '';
/** The page shown in the right-hand pane, and the state of the left-hand panel (D15). */
let page = ADVENTURE_PAGE;
let navCollapsed = false;
const closedGroups = new Set<string>();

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
type Char = GameState['characters'][number];

/** Set the text or width of an element that is already on the page (called every frame; never rebuilds markup). */
function put(sel: string, fn: (el: HTMLElement) => void): void {
  document.querySelectorAll<HTMLElement>(sel).forEach((el) => fn(el));
}

function stacksText(stacks: readonly { item: string; qty: number }[]): string {
  return stacks.map((s) => `${s.qty} ${ITEM_BY_ID[s.item].name}`).join(', ');
}

// ---------- Left-hand sidebar ----------

function renderNav(ch: Char): void {
  const levelOf = (id: string) => (SKILLS.some((s) => s.id === id) ? String(skillLevel(ch, id)) : '');
  const row = (id: string, label: string, right: string, sub: boolean) =>
    `<button class="nav ${sub ? 'sub' : ''} ${id === page ? 'sel' : ''}" data-page="${id}" title="${label}">${iconHtml(SKILL_ICON[id] ?? ITEM_ICON[id], label, 22)}<span class="label">${label}</span><span class="lvl">${right}</span></button>`;
  const kinds = ITEMS.filter((i) => (state.account.bank[i.id] ?? 0) > 0).length;
  const body = navTree()
    .map((n) => {
      if (!isGroup(n)) return row(n.id, n.label, `${kinds}`, false);
      const open = !closedGroups.has(n.id);
      return `<button class="navhead" data-group="${n.id}">${n.label} <span>${open ? '▾' : '▸'}</span></button>${
        open ? n.items.map((i) => row(i.id, i.label, i.id === ADVENTURE_PAGE ? `CL ${combatLevel(ch)}` : n.id === 'planned' ? 'soon' : levelOf(i.id), true)).join('') : ''
      }`;
    })
    .join('');
  setHtml($('#nav'), `<button id="nav-toggle" class="nav-toggle" title="Fold or unfold the panel">${navCollapsed ? '»' : '« Fold'}</button>${body}`);
  document.body.classList.toggle('nav-collapsed', navCollapsed);
}

// ---------- Skill pages: a grid of action cards ----------

function renderSkillPage(ch: Char, skillId: string): void {
  const sk = SKILLS.find((x) => x.id === skillId)!;
  const lvl = skillLevel(ch, sk.id);
  const actions = ACTIONS.filter((a) => a.skill === sk.id);
  const cards = actions
    .map((a) => {
      if (lvl < a.level) {
        return `<div class="card locked">${iconHtml(ACTION_ICON[a.id], a.name, 84, true)}<span class="name">Locked</span><span class="chip level">Level ${a.level}</span></div>`;
      }
      const tag = ITEM_BY_ID[a.outputs[0].item].tag;
      const needs = a.inputs.length
        ? `<span class="needs" data-needs="${a.id}">Needs ${a.inputs.map((i) => `${i.qty} ${ITEM_BY_ID[i.item].name} (have <b data-have="${i.item}"></b>)`).join(', ')}</span>`
        : '';
      return `<button class="card" data-action="${a.id}" data-card="${a.id}">
        <span class="verb">${VERB[sk.id] ?? ''}</span><span class="name">${a.name}</span>
        <span class="chips"><span class="chip">${tag}</span><span class="chip">${a.xp} XP</span><span class="chip">${a.seconds} s</span></span>
        ${iconHtml(ACTION_ICON[a.id] ?? ITEM_ICON[a.outputs[0].item], a.name, 84)}
        ${needs}
        <span class="bar"><span data-prog="${a.id}"></span></span>
        <span class="foot"><span>+${stacksText(a.outputs)}</span><span data-state="${a.id}"></span></span>
      </button>`;
    })
    .join('');
  const note = actions.length ? '' : `<p class="dim">${sk.name} is trained by fighting. <button data-page="${ADVENTURE_PAGE}">Open Adventure</button></p>`;
  setHtml(
    $('#page'),
    `<section class="skillhead"><h2>${sk.name}</h2>
      <span class="stat">Skill level <b data-lvl="${sk.id}"></b></span><span class="stat">Skill XP <b data-xptext="${sk.id}"></b></span>
      <span class="bar xp wide"><span data-xp="${sk.id}"></span></span></section>${note}
    <div class="grid">${cards}</div>`,
  );
}

function updateSkillPage(ch: Char): void {
  put('[data-have]', (el) => (el.textContent = String(state.account.bank[el.dataset.have!] ?? 0)));
  for (const a of ACTIONS) {
    const running = ch.action?.actionId === a.id;
    const short = !a.inputs.every((i) => (state.account.bank[i.item] ?? 0) >= i.qty);
    put(`[data-card="${a.id}"]`, (el) => {
      el.classList.toggle('running', running);
      el.classList.toggle('short', short);
    });
    put(`[data-prog="${a.id}"]`, (el) => (el.style.width = running ? pct(ch.action!.progressMs, a.seconds * 1000) : '0%'));
    put(`[data-state="${a.id}"]`, (el) => (el.textContent = running ? (short ? 'Waiting for materials' : 'Click to stop') : 'Click to start'));
  }
}

// ---------- Planned skills: a placeholder page (D18) ----------

function renderPlannedPage(id: string): void {
  const sk = PLANNED_SKILLS.find((x) => x.id === id)!;
  setHtml(
    $('#page'),
    `<section class="skillhead"><h2>${sk.name}</h2><span class="chip">Planned</span></section>
    <div class="soon"><p><b>${sk.summary}</b></p><p class="dim">This skill is not in the game yet. The page is a placeholder so it already has its place in the sidebar.</p></div>`,
  );
}

// ---------- Bank ----------

function renderBankPage(): void {
  setHtml(
    $('#page'),
    `<section class="skillhead"><h2>Bank</h2><span class="dim">Shared by all characters.</span></section>
    <div id="bank-grid" class="grid"></div>
    <p><button id="export">Export save</button> <button id="import">Import save</button></p>`,
  );
  const tiles = ITEMS.filter((i) => (state.account.bank[i.id] ?? 0) > 0)
    .map((i) => `<div class="tile">${iconHtml(ITEM_ICON[i.id], i.name, 56)}<span class="name">${i.name}</span><span class="chip">${i.tag}</span><b>${state.account.bank[i.id]}</b></div>`)
    .join('');
  setHtml($('#bank-grid'), tiles || '<p class="dim">Empty</p>');
}

// ---------- Adventure ----------

/** The Adventure page: areas with their monsters, the visible fight, abilities, equipment, combat skills. */
function renderAdventure(ch: Char): void {
  const c = ch.combat;
  const slots = EQUIPMENT_SLOTS.map((slot) => {
    const worn = ch.equipment[slot];
    const options = ITEMS.filter((i) => i.slot === slot && (state.account.bank[i.id] ?? 0) > 0)
      .map((i) => `<button data-equip="${i.id}">Wear ${i.name}</button>`)
      .join('');
    return `<div>${slot[0].toUpperCase() + slot.slice(1)}: ${worn ? `${ITEM_BY_ID[worn].name} <button data-unequip="${slot}">Remove</button>` : 'empty'} ${options}</div>`;
  }).join('');
  const areas = AREAS.map(
    (a) => `<h3>${a.name}</h3><div class="grid">${a.monsters
      .map((id) => {
        const mo = MONSTER_BY_ID[id];
        return `<button class="card" data-fight="${mo.id}"><span class="verb">Fight</span><span class="name">${mo.name}</span>
        <span class="chips"><span class="chip">${mo.hitpoints} HP</span><span class="chip">hits up to ${mo.maxHit}</span><span class="chip">${mo.xp} XP</span></span>
        ${iconHtml(undefined, mo.name, 84)}<span class="foot"><span data-fightstate="${mo.id}"></span></span></button>`;
      })
      .join('')}</div>`,
  ).join('');
  const m = c ? MONSTER_BY_ID[c.monsterId] : null;
  const abilities = ABILITIES.map(
    (a) => `<button data-ability="${a.id}" title="${a.description}">${a.name}<span class="cd" data-cd="${a.id}"></span></button>`,
  ).join(' ');
  const combatSkills = SKILLS.filter((sk) => sk.kind === 'combat')
    .map((sk) => `<div>${sk.name} — level <b data-lvl="${sk.id}"></b><div class="bar xp"><span data-xp="${sk.id}"></span></div></div>`)
    .join('');
  setHtml(
    $('#page'),
    `<section class="skillhead"><h2>Adventure (Combat)</h2><span class="stat">Combat level <b data-combatlevel></b></span></section>
    ${areas}
    <div class="fighters">
      <div><b>${ch.name}</b> <span data-php></span>
        <div class="bar hp"><span data-pbar></span></div><div class="bar"><span data-patk></span></div></div>
      <div><b>${m ? m.name : '—'}</b> <span data-mhp></span>
        <div class="bar hp"><span data-mbar></span></div><div class="bar"><span data-matk></span></div></div>
    </div>
    <div class="row">${abilities}</div>
    <ul class="log" id="log"></ul>
    <h3>Equipment</h3><div>${slots}</div>
    <h3>Combat skills</h3>${combatSkills}`,
  );
  setHtml($('#log'), ch.log.map((l) => `<li>${l}</li>`).join('') || '<li>No fight yet.</li>');
  put('[data-combatlevel]', (el) => (el.textContent = String(combatLevel(ch))));
  put('[data-php]', (el) => (el.textContent = `${Math.ceil(ch.hp)} / ${maxHp(ch)} HP`));
  put('[data-pbar]', (el) => (el.style.width = pct(ch.hp, maxHp(ch))));
  put('[data-mhp]', (el) => (el.textContent = c && m ? `${Math.max(0, c.monsterHp)} / ${m.hitpoints} HP` : ''));
  put('[data-mbar]', (el) => (el.style.width = c && m ? pct(c.monsterHp, m.hitpoints) : '0%'));
  const waiting = !!c && c.respawnMs > 0;
  put('[data-patk]', (el) => (el.style.width = c && !waiting ? pct(playerAttackMs(ch) - c.playerMs, playerAttackMs(ch)) : '0%'));
  put('[data-matk]', (el) => (el.style.width = c && m && !waiting ? pct(m.attackSeconds * 1000 - c.monsterMs, m.attackSeconds * 1000) : '0%'));
  for (const mo of Object.values(MONSTER_BY_ID)) {
    put(`[data-fightstate="${mo.id}"]`, (el) => (el.textContent = c?.monsterId === mo.id ? 'Click to stop' : 'Click to fight'));
    put(`[data-fight="${mo.id}"]`, (el) => el.classList.toggle('running', c?.monsterId === mo.id));
  }
  for (const a of ABILITIES) {
    const left = ch.abilityCdMs[a.id] ?? 0;
    put(`[data-cd="${a.id}"]`, (el) => (el.textContent = left > 0 ? ` ${Math.ceil(left / 1000)}s` : c?.powerStrike && a.id === 'power_strike' ? ' ready' : ''));
    put(`[data-ability="${a.id}"]`, (el) => ((el as HTMLButtonElement).disabled = !c || left > 0 || !isActive()));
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

  renderNav(ch);
  if (page === ADVENTURE_PAGE) renderAdventure(ch);
  else if (page === BANK_PAGE) renderBankPage();
  else if (PLANNED_SKILLS.some((x) => x.id === page)) renderPlannedPage(page);
  else renderSkillPage(ch, page);
  if (SKILLS.some((x) => x.id === page)) updateSkillPage(ch);

  // Levels and XP bars, filled in place every frame.
  for (const s of SKILLS) {
    const lvl = skillLevel(ch, s.id);
    const into = (ch.skillXp[s.id] ?? 0) - totalXpForLevel(lvl);
    put(`[data-xp="${s.id}"]`, (el) => (el.style.width = pct(into, xpToNext(lvl))));
    put(`[data-lvl="${s.id}"]`, (el) => (el.textContent = String(lvl)));
    put(`[data-xptext="${s.id}"]`, (el) => (el.textContent = `${Math.floor(into)} / ${Math.ceil(xpToNext(lvl))}`));
  }

  $('#status').textContent = `${isActive() ? 'Active' : 'Idle'} · offline cap ${offlineCapHours(state)} h`;
}

document.addEventListener('click', (ev) => {
  const target = ev.target as HTMLElement;
  const t = target.closest<HTMLElement>('button') ?? target; // a card is one button; clicks land on its children
  if (t.dataset.char) selected = t.dataset.char;
  if (t.hasAttribute('data-new-char')) {
    const name = prompt('Character name?', `Adventurer ${state.characters.length + 1}`);
    if (name) createCharacter(state, name);
  }
  if (t.id === 'nav-toggle') navCollapsed = !navCollapsed;
  if (t.dataset.page) page = t.dataset.page;
  if (t.dataset.group) {
    if (closedGroups.has(t.dataset.group)) closedGroups.delete(t.dataset.group);
    else closedGroups.add(t.dataset.group);
  }
  if (t.dataset.fight) {
    const ch = state.characters.find((c) => c.id === selected)!;
    if (ch.combat?.monsterId === t.dataset.fight) stopAction(state, selected);
    else startFight(state, selected, t.dataset.fight);
  }
  if (t.dataset.equip) equip(state, selected, t.dataset.equip);
  if (t.dataset.unequip) unequip(state, selected, t.dataset.unequip);
  if (t.dataset.ability) useAbility(state, selected, t.dataset.ability, isActive());
  if (t.dataset.action && ACTION_BY_ID[t.dataset.action]) {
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
