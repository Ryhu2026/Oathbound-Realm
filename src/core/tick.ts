// The one simulation step (D2). The browser game, the simulator and offline catch-up all call this.
import { markReport, recordStats } from './stats';
import { checkGoals } from './goals';
import { ACTIONS, ACTION_BY_ID, failChance, perfectCookChance } from '../data/actions';
import { nextRandom } from './rng';
import { SKILLS } from '../data/skills';
import { SEED_BY_ITEM, UNWATERED_SPEED } from '../data/farming';
import { pushEvent } from './events';
import { ITEM_BY_ID } from '../data/items';
import { credit, creditCompletion, emptyReport, type TickReport } from './report';
import { bankHasRoom } from './loot';
import { fuelMultiplier, skillLevel } from './rules';
import { advanceCharacter } from './combat';
import type { Character, GameState } from './state';

export interface TickContext {
  /** True while the player is actively playing (D9). Offline catch-up always passes false. */
  active: boolean;
}

export { emptyReport, type TickReport } from './report';

function add(map: Record<string, number>, key: string, n: number): void {
  map[key] = (map[key] ?? 0) + n;
}

/** Raise a notice for every level a character gained since `before`, and for each action that level unlocked (D22). */
function announce(report: TickReport, ch: Character, before: Record<string, number>): void {
  for (const sk of SKILLS) {
    const now = skillLevel(ch, sk.id);
    for (let lvl = before[sk.id] + 1; lvl <= now; lvl++) {
      pushEvent(report.events, { kind: 'level', character: ch.id, text: `${ch.name}: ${sk.name} level ${lvl}`, page: sk.id });
      for (const a of ACTIONS) {
        if (a.skill === sk.id && a.level === lvl) pushEvent(report.events, { kind: 'unlock', character: ch.id, text: `${a.name} unlocked`, page: sk.id });
      }
    }
  }
}

/** Advance the state by `dtMs` of game time. Mutates `state`; adds what happened to `report`. */
export function tick(state: GameState, dtMs: number, ctx: TickContext, report: TickReport = emptyReport()): TickReport {
  state.simMs += dtMs;
  const mark = markReport(report);
  for (const ch of state.characters) {
    const before = Object.fromEntries(SKILLS.map((s) => [s.id, skillLevel(ch, s.id)]));
    stepCharacter(state, ch, dtMs, report, ctx.active);
    announce(report, ch, before);
  }
  growPlots(state, dtMs);
  checkGoals(state, report);
  recordStats(state, mark, report, dtMs, ctx.active);
  return report;
}

/** Plants grow with game time, so they grow offline too; a plant that is not watered grows slowly (D54). */
function growPlots(state: GameState, dtMs: number): void {
  for (const plot of state.account.farm) {
    const seed = plot.seed ? SEED_BY_ITEM(plot.seed) : undefined;
    if (!seed) continue;
    plot.growMs = Math.min(seed.growSeconds * 1000, plot.growMs + dtMs * (plot.watered ? 1 : UNWATERED_SPEED));
  }
}

/** Roll an action's rare finds once each (D96), online and offline alike: a hit adds one to the Bank and raises a notice; with no Bank slot it is lost and counted. */
function rollRareFinds(state: GameState, ch: Character, rare: readonly { item: string; chance: number }[] | undefined, report: TickReport): void {
  for (const r of rare ?? []) {
    const [roll, next] = nextRandom(state.rng);
    state.rng = next;
    if (roll >= r.chance) continue;
    if (!bankHasRoom(state, [{ item: r.item, qty: 1 }])) {
      credit(report, ch.id, 'lost', r.item, 1);
      continue;
    }
    add(state.account.bank, r.item, 1);
    credit(report, ch.id, 'items', r.item, 1);
    pushEvent(report.events, { kind: 'rare', character: ch.id, text: `${ch.name}: rare find, ${ITEM_BY_ID[r.item]?.name ?? r.item}`, page: ch.action ? (ACTION_BY_ID[ch.action.actionId]?.skill ?? 'bank') : 'bank' });
  }
}

function stepCharacter(state: GameState, ch: Character, dtMs: number, report: TickReport, active: boolean): void {
  const bank = state.account.bank;
  advanceCharacter(state, ch, dtMs, report, active);
  if (!ch.action) return;
  const action = ACTION_BY_ID[ch.action.actionId];
  if (!action) {
    ch.action = null;
    return;
  }
  const durationMs = action.seconds * 1000;
  ch.action.progressMs += dtMs;

  while (ch.action.progressMs >= durationMs) {
    if (!action.inputs.every((s) => (bank[s.item] ?? 0) >= s.qty) || !bankHasRoom(state, action.outputs, action.inputs)) {
      ch.action.progressMs = durationMs; // waits, full, until inputs arrive and the Bank has room (D24)
      break;
    }
    ch.action.progressMs -= durationMs;
    for (const s of action.inputs) bank[s.item] -= s.qty;
    // A risky action (thieving) can fail: the time is spent and nothing comes of it (D52).
    if (action.risk !== undefined) {
      const [roll, next] = nextRandom(state.rng);
      state.rng = next;
      if (roll < failChance(action, skillLevel(ch, action.skill))) continue;
    }
    // D111: a cook can come out perfect and give twice what it should. Only Cooking rolls, so no other skill's
    // random numbers move. The second helping needs no Bank slot, since the first already filled one.
    let perfect = false;
    if (action.skill === 'cooking') {
      const [roll, next] = nextRandom(state.rng);
      state.rng = next;
      perfect = roll < perfectCookChance(action, skillLevel(ch, action.skill));
    }
    for (const s of action.outputs) {
      const qty = perfect ? s.qty * 2 : s.qty;
      add(bank, s.item, qty);
      credit(report, ch.id, 'items', s.item, qty);
    }
    rollRareFinds(state, ch, action.rare, report);
    // D110: a cook burns the chosen log if the Bank holds one, and the better the wood the more XP it gives.
    let xp = action.xp;
    if (action.skill === 'cooking') {
      const mult = fuelMultiplier(state, ch);
      if (mult > 1) {
        bank[ch.fuel!] -= 1;
        xp = action.xp * mult;
      }
    }
    add(ch.skillXp, action.skill, xp);
    credit(report, ch.id, 'xp', action.skill, xp);
    creditCompletion(report, ch.id);
  }
}
