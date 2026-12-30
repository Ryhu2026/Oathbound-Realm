// The skill XP curve: the Old School RuneScape table (D94), also used by Melvor Idle. Open-ended: the formula continues past 99, with no cap.
import { XP_CURVE_BASE, XP_CURVE_DIVISOR, XP_CURVE_DOUBLING } from '../data/constants';

/** Running sum of the curve's points for each level: points[L] = Σ_{l=1}^{L−1} floor(l + XP_CURVE_BASE × 2^(l / XP_CURVE_DOUBLING)). Grown on demand. */
const points: number[] = [0, 0];

function pointsAt(level: number): number {
  while (points.length <= level) {
    const l = points.length - 1;
    points.push(points[l] + Math.floor(l + XP_CURVE_BASE * Math.pow(2, l / XP_CURVE_DOUBLING)));
  }
  return points[level];
}

/** Total XP needed to reach `level` from level 1: floor(points / XP_CURVE_DIVISOR). Level 99 is 13,034,431. */
export function totalXpForLevel(level: number): number {
  if (level <= 1) return 0;
  return Math.floor(pointsAt(level) / XP_CURVE_DIVISOR);
}

/** XP needed to go from `level` to `level + 1`. */
export function xpToNext(level: number): number {
  return totalXpForLevel(level + 1) - totalXpForLevel(level);
}

/** The level a given total XP reaches (a binary search over the table, which grows as needed). */
export function levelForXp(xp: number): number {
  if (xp <= 0) return 1;
  let hi = 2;
  while (totalXpForLevel(hi) <= xp) hi *= 2;
  let lo = hi / 2 < 1 ? 1 : Math.floor(hi / 2);
  if (totalXpForLevel(lo) > xp) lo = 1;
  // Invariant: totalXpForLevel(lo) <= xp < totalXpForLevel(hi).
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (totalXpForLevel(mid) <= xp) lo = mid;
    else hi = mid;
  }
  return lo;
}
