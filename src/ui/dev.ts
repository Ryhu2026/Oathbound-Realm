// Developer panel (PLAYBOOK 3.6). Only loaded with ?dev in the address, so play cannot reach it by accident.
// It grants things through the game's own data and commands, so every state it makes is reachable.
import { ITEMS } from '../data/items';
import { SKILLS } from '../data/skills';
import { createCharacter } from '../core/commands';
import { catchUp } from '../core/offline';
import { newGame, type GameState } from '../core/state';
import { totalXpForLevel } from '../core/xp';

export function mountDevPanel(get: () => GameState, set: (s: GameState) => void, selected: () => string): void {
  const el = document.createElement('div');
  el.id = 'dev';
  el.className = 'closed';
  el.innerHTML = `<button id="dev-tab">Developer panel</button><div id="dev-body">
    <label>Skill <select id="dev-skill">${SKILLS.map((s) => `<option value="${s.id}">${s.name}</option>`).join('')}</select></label>
    <label>Level <input id="dev-level" type="number" min="1" value="10"></label><button id="dev-set-level">Set</button><br>
    <label>Add XP <input id="dev-xp" type="number" min="0" value="45"></label><button id="dev-add-xp">Add</button><br>
    <label>Item <select id="dev-item">${ITEMS.map((i) => `<option value="${i.id}">${i.name}</option>`).join('')}</select></label>
    <label>Qty <input id="dev-qty" type="number" value="100"></label><button id="dev-give">Give</button><br>
    <label>Hours away <input id="dev-hours" type="number" value="1" step="0.5"></label><button id="dev-away">Simulate offline</button><br>
    <button id="dev-char">Add character</button> <button id="dev-reset">Reset save</button></div>`;
  document.body.appendChild(el);
  const val = (id: string) => (document.getElementById(id) as HTMLInputElement).value;

  el.addEventListener('click', (e) => {
    const s = get();
    const ch = s.characters.find((c) => c.id === selected())!;
    switch ((e.target as HTMLElement).id) {
      case 'dev-tab':
        el.classList.toggle('closed');
        return;
      case 'dev-set-level':
        ch.skillXp[val('dev-skill')] = totalXpForLevel(Math.max(1, Number(val('dev-level'))));
        break;
      case 'dev-add-xp':
        ch.skillXp[val('dev-skill')] = (ch.skillXp[val('dev-skill')] ?? 0) + Math.max(0, Number(val('dev-xp')));
        break;
      case 'dev-give':
        s.account.bank[val('dev-item')] = (s.account.bank[val('dev-item')] ?? 0) + Number(val('dev-qty'));
        break;
      case 'dev-away': {
        const now = Date.now();
        s.lastSeenMs = now - Number(val('dev-hours')) * 3600 * 1000;
        const r = catchUp(s, now);
        alert(`Credited ${(r.creditedMs / 3600000).toFixed(2)} h, ${r.report.completions} completions.`);
        break;
      }
      case 'dev-char':
        createCharacter(s, `Test ${s.characters.length + 1}`);
        break;
      case 'dev-reset':
        if (confirm('Reset the save?')) set(newGame(Date.now()));
        break;
    }
  });
}
