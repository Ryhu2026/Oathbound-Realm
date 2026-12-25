// The one simulation step (D2). The browser game, the simulator and offline catch-up all call this.
import { ACTIONS, ACTION_BY_ID } from '../data/actions';
import { SKILLS } from '../data/skills';
import { pushEvent, type GameEvent } from './events';
import { skillLevel } from './rules';
import { advanceCharacter } from './combat';
import type { Character, GameState } from './state';

export interface TickContext {
  /** True while the player is actively playing (D9). Offline catch-up always passes false. */
  active: boolean;
}

export interface TickReport {
  completions: number;
  xp: Record<string, number>;
  /** Items that went into a loot window or the bank. */
  items: Record<string, number>;
  /** Loot that did not fit in a full loot window (D21). */
  lost: Record<string, number>;
  /** Monsters killed, by monster id. */
  kills: Record<string, number>;
  deaths: number;
  /** Notices raised while ticking: levels, unlocks, rare drops (D22). */
  events: GameEvent[];
}

export function emptyReport(): TickReport {
  return { completions: 0, xp: {}, items: {}, lost: {}, kills: {}, deaths: 0, events: [] };
}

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
export function tick(state: GameState, dtMs: number, _ctx: TickContext, report: TickReport = emptyReport()): TickReport {
  state.simMs += dtMs;
  for (const ch of state.characters) {
    const before = Object.fromEntries(SKILLS.map((s) => [s.id, skillLevel(ch, s.id)]));
    stepCharacter(state, ch, dtMs, report);
    announce(report, ch, before);
  }
  return report;
}

function stepCharacter(state: GameState, ch: Character, dtMs: number, report: TickReport): void {
  const bank = state.account.bank;
  advanceCharacter(state, ch, dtMs, report);
  if (!ch.action) return;
  const action = ACTION_BY_ID[ch.action.actionId];
  if (!action) {
    ch.action = null;
    return;
  }
  const durationMs = action.seconds * 1000;
  ch.action.progressMs += dtMs;

  while (ch.action.progressMs >= durationMs) {
    if (!action.inputs.every((s) => (bank[s.item] ?? 0) >= s.qty)) {
      ch.action.progressMs = durationMs; // waits, full, until inputs arrive
      break;
    }
    ch.action.progressMs -= durationMs;
    for (const s of action.inputs) bank[s.item] -= s.qty;
    for (const s of action.outputs) {
      add(bank, s.item, s.qty);
      add(report.items, s.item, s.qty);
    }
    add(ch.skillXp, action.skill, action.xp);
    add(report.xp, action.skill, action.xp);
    report.completions++;
  }
}
