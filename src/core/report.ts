// What happened during ticks (D2, D22, D23): totals, and the same counts per character for the away report.
import type { GameEvent } from './events';

export interface Counts {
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

export interface TickReport extends Counts {
  /** Notices raised while ticking: levels, unlocks, rare drops (D22). */
  events: GameEvent[];
  /** The same counts split by character id (D23). */
  by: Record<string, Counts>;
}

export const emptyCounts = (): Counts => ({ completions: 0, xp: {}, items: {}, lost: {}, kills: {}, deaths: 0 });
export const emptyReport = (): TickReport => ({ ...emptyCounts(), events: [], by: {} });

type MapField = 'xp' | 'items' | 'lost' | 'kills';

function mine(report: TickReport, chId: string): Counts {
  return (report.by[chId] ??= emptyCounts());
}

/** Add `n` under `key` in a counted map, in the totals and for the character. */
export function credit(report: TickReport, chId: string, field: MapField, key: string, n: number): void {
  report[field][key] = (report[field][key] ?? 0) + n;
  const m = mine(report, chId)[field];
  m[key] = (m[key] ?? 0) + n;
}

export function creditCompletion(report: TickReport, chId: string): void {
  report.completions++;
  mine(report, chId).completions++;
}

export function creditDeath(report: TickReport, chId: string): void {
  report.deaths++;
  mine(report, chId).deaths++;
}
