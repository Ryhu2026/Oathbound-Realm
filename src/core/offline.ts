// Offline catch-up (D1, D2): run the same tick() over the time away, capped, never active.
import { CATCH_UP_STEP_MS } from '../data/constants';
import { offlineCapHours } from './rules';
import { emptyReport, tick, type TickReport } from './tick';
import type { GameState } from './state';

export interface CatchUpResult {
  awayMs: number;
  creditedMs: number;
  report: TickReport;
}

export function catchUp(state: GameState, nowMs: number): CatchUpResult {
  const awayMs = Math.max(0, nowMs - state.lastSeenMs);
  const capMs = offlineCapHours(state) * 3600 * 1000;
  const creditedMs = Math.min(awayMs, capMs);
  const report = emptyReport();
  let left = creditedMs;
  while (left > 0) {
    const step = Math.min(CATCH_UP_STEP_MS, left);
    tick(state, step, { active: false }, report);
    left -= step;
  }
  state.lastSeenMs = nowMs;
  return { awayMs, creditedMs, report };
}
