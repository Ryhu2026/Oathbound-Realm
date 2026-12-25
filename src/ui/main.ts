// Browser front end. Deliberately plain until the UI style is chosen (IDEAS.md).
// It renders state and calls core commands; it never changes state itself (D2).
import { ACTIONS } from '../data/actions';
import { ACTIVE_WINDOW_SECONDS, AUTOSAVE_SECONDS, GAME_NAME } from '../data/constants';
import { ITEMS, ITEM_BY_ID } from '../data/items';
import { SKILLS } from '../data/skills';
import { createCharacter, startAction, stopAction } from '../core/commands';
import { catchUp } from '../core/offline';
import { characterSlots, offlineCapHours, skillLevel } from '../core/rules';
import { deserialize, exportString, importString, serialize } from '../core/save';
import { newGame, type GameState } from '../core/state';
import { tick } from '../core/tick';
import { totalXpForLevel, xpToNext } from '../core/xp';

const SAVE_KEY = 'duskfall-save';
const devMode = new URLSearchParams(location.search).has('dev');

let state: GameState = load();
let selected = state.characters[0].id;
let lastInputMs = Date.now();
let lastSaveMs = Date.now();
let notice = '';

function load(): GameState {
  const now = Date.now();
  try {
    const text = localStorage.getItem(SAVE_KEY);
    if (text) {
      const s = deserialize(text);
      const r = catchUp(s, now);
      if (r.creditedMs > 60_000) {
        const mins = Math.round(r.creditedMs / 60000);
        const capped = r.awayMs > r.creditedMs ? ` (capped at ${offlineCapHours(s)} h)` : '';
        notice = `While you were away: ${mins} min of progress${capped}, ${r.report.completions} actions completed.`;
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
    localStorage.setItem(SAVE_KEY, serialize(state));
  } catch {
    /* storage unavailable: progress lives in memory only */
  }
}

function isActive(now: number): boolean {
  return now - lastInputMs <= ACTIVE_WINDOW_SECONDS * 1000;
}

for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => (lastInputMs = Date.now()));

const $ = (sel: string) => document.querySelector(sel) as HTMLElement;

function render(): void {
  const ch = state.characters.find((c) => c.id === selected)!;
  document.title = GAME_NAME;
  $('#title').textContent = GAME_NAME;
  $('#notice').textContent = notice;

  $('#characters').innerHTML =
    state.characters
      .map((c) => `<button data-char="${c.id}" class="${c.id === selected ? 'sel' : ''}">${c.name}</button>`)
      .join('') +
    (state.characters.length < characterSlots(state) ? `<button data-new-char>+ New character</button>` : '');

  $('#skills').innerHTML = SKILLS.map((s) => {
    const lvl = skillLevel(ch, s.id);
    const into = (ch.skillXp[s.id] ?? 0) - totalXpForLevel(lvl);
    const pct = Math.min(100, (100 * into) / xpToNext(lvl));
    const acts = ACTIONS.filter((a) => a.skill === s.id)
      .map((a) => {
        const running = ch.action?.actionId === a.id;
        const prog = running ? (100 * ch.action!.progressMs) / (a.seconds * 1000) : 0;
        return `<div class="action">
          <button data-action="${a.id}" ${lvl < a.level ? 'disabled' : ''}>${running ? 'Stop' : 'Start'}</button>
          ${a.name} (level ${a.level}, ${a.seconds}s, ${a.xp} XP)
          <div class="bar"><div style="width:${prog}%"></div></div></div>`;
      })
      .join('');
    return `<section><h3>${s.name} — level ${lvl}</h3>
      <div class="bar xp"><div style="width:${pct}%"></div></div>${acts}</section>`;
  }).join('');

  $('#bank').innerHTML =
    ITEMS.filter((i) => (state.account.bank[i.id] ?? 0) > 0)
      .map((i) => `<li>${ITEM_BY_ID[i.id].name}: ${state.account.bank[i.id]}</li>`)
      .join('') || '<li>Empty</li>';

  $('#status').textContent = `${isActive(Date.now()) ? 'Active' : 'Idle'} · offline cap ${offlineCapHours(state)} h`;
}

document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  if (t.dataset.char) selected = t.dataset.char;
  if (t.hasAttribute('data-new-char')) {
    const name = prompt('Character name?', `Adventurer ${state.characters.length + 1}`);
    if (name) createCharacter(state, name);
  }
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
  tick(state, dt, { active: isActive(now) });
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
