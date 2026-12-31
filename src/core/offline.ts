// Offline catch-up (D1, D2): run the same tick() over the time away, capped, never active.
import { CATCH_UP_STEP_MS } from '../data/constants';
import { offlineCapHours, offlineShare } from './rules';
import { activityOf, type Activity } from './activity';
import { SKILLS } from '../data/skills';
import { levelForXp } from './xp';
import { emptyReport, tick, type TickReport } from './tick';
import type { GameState } from './state';

export interface CatchUpResult {
  awayMs: number;
  /** The time away after the offline cap, before the share: what the game would have replayed in full (D103). */
  bankedMs: number;
  /** The time actually replayed: the banked time times the account's offline share (D103, D104). */
  creditedMs: number;
  report: TickReport;
  /** How each character stood when they left (D23): what they were doing and their level in every skill. */
  before: Record<string, { activity: Activity; levels: Record<string, number> }>;
}

export function catchUp(state: GameState, nowMs: number): CatchUpResult {
  const awayMs = Math.max(0, nowMs - state.lastSeenMs);
  const capMs = offlineCapHours(state) * 3600 * 1000;
  const bankedMs = Math.min(awayMs, capMs);
  const creditedMs = Math.round(bankedMs * offlineShare(state));
  const report = emptyReport();
  const before = Object.fromEntries(
    state.characters.map((ch) => [ch.id, { activity: activityOf(ch), levels: Object.fromEntries(SKILLS.map((sk) => [sk.id, levelForXp(ch.skillXp[sk.id] ?? 0)])) }]),
  );
  let left = creditedMs;
  while (left > 0) {
    const step = Math.min(CATCH_UP_STEP_MS, left);
    tick(state, step, { active: false }, report);
    left -= step;
  }
  state.lastSeenMs = nowMs;
  return { awayMs, bankedMs, creditedMs, report, before };
}
