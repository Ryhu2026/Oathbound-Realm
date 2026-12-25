// Statistics (D40): lifetime totals for the account, collected from what each tick reports.
import { totalXpForLevel } from './xp';
import { START_HITPOINTS_LEVEL } from '../data/constants';
import type { TickReport } from './report';
import type { GameState } from './state';

export interface Stats {
  /** Game time spent with the player actively playing, in milliseconds (D9). Total game time is `simMs`. */
  activeMs: number;
  /** Actions finished: one per completed skill action. */
  actions: number;
  /** XP earned per skill, all characters together, including characters since deleted. */
  xp: Record<string, number>;
  deaths: number;
  /** Coins from drops and from selling (not coins merely moved). */
  coinsEarned: number;
  /** Item quantity lost to a full loot window. */
  itemsLost: number;
}

export const emptyStats = (): Stats => ({ activeMs: 0, actions: 0, xp: {}, deaths: 0, coinsEarned: 0, itemsLost: 0 });

/** The numbers of a report that statistics count, taken before a tick. */
export interface StatsMark {
  completions: number;
  deaths: number;
  coins: number;
  lost: number;
  xp: Record<string, number>;
}

const sum = (m: Record<string, number>): number => Object.values(m).reduce((a, b) => a + b, 0);

export const markReport = (r: TickReport): StatsMark => ({ completions: r.completions, deaths: r.deaths, coins: r.items.coins ?? 0, lost: sum(r.lost), xp: { ...r.xp } });

/** Add what a tick of `dtMs` changed in `report` since `mark` to the account's statistics. */
export function recordStats(state: GameState, mark: StatsMark, report: TickReport, dtMs: number, active: boolean): void {
  const s = state.account.stats;
  if (active) s.activeMs += dtMs;
  s.actions += report.completions - mark.completions;
  s.deaths += report.deaths - mark.deaths;
  s.coinsEarned += (report.items.coins ?? 0) - mark.coins;
  s.itemsLost += sum(report.lost) - mark.lost;
  for (const [k, v] of Object.entries(report.xp)) {
    const d = v - (mark.xp[k] ?? 0);
    if (d > 0) s.xp[k] = (s.xp[k] ?? 0) + d;
  }
}

/** Statistics for a save that had none: XP from the characters' skills, the rest zero (D40). */
export function statsFromCharacters(state: GameState): Stats {
  const s = emptyStats();
  for (const c of state.characters) {
    for (const [k, v] of Object.entries(c.skillXp)) {
      const own = k === 'hitpoints' ? totalXpForLevel(START_HITPOINTS_LEVEL) : 0;
      if (v > own) s.xp[k] = (s.xp[k] ?? 0) + v - own;
    }
  }
  return s;
}
