// The one simulation step (D2). The browser game, the simulator and offline catch-up all call this.
import { ACTION_BY_ID } from '../data/actions';
import { advanceCharacter } from './combat';
import type { GameState } from './state';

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
}

export function emptyReport(): TickReport {
  return { completions: 0, xp: {}, items: {}, lost: {}, kills: {}, deaths: 0 };
}

function add(map: Record<string, number>, key: string, n: number): void {
  map[key] = (map[key] ?? 0) + n;
}

/** Advance the state by `dtMs` of game time. Mutates `state`; adds what happened to `report`. */
export function tick(state: GameState, dtMs: number, _ctx: TickContext, report: TickReport = emptyReport()): TickReport {
  state.simMs += dtMs;
  const bank = state.account.bank;

  for (const ch of state.characters) {
    advanceCharacter(state, ch, dtMs, report);
    if (!ch.action) continue;
    const action = ACTION_BY_ID[ch.action.actionId];
    if (!action) {
      ch.action = null;
      continue;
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
  return report;
}
