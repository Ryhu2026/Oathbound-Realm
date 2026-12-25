// The skill XP curve (D1). Open-ended: any amount of XP maps to a level, with no cap.
import { XP_BASE, XP_GROWTH } from '../data/constants';

/** XP needed to go from `level` to `level + 1`. */
export function xpToNext(level: number): number {
  return XP_BASE * Math.pow(XP_GROWTH, level - 1);
}

/** Total XP needed to reach `level` from level 1 (closed form of the sum of xpToNext). */
export function totalXpForLevel(level: number): number {
  return (XP_BASE * (Math.pow(XP_GROWTH, level - 1) - 1)) / (XP_GROWTH - 1);
}

/** The level a given total XP reaches. */
export function levelForXp(xp: number): number {
  if (xp <= 0) return 1;
  let level = 1 + Math.floor(Math.log(1 + (xp * (XP_GROWTH - 1)) / XP_BASE) / Math.log(XP_GROWTH));
  // Guard against floating-point error at exact thresholds.
  while (totalXpForLevel(level + 1) <= xp) level++;
  while (level > 1 && totalXpForLevel(level) > xp) level--;
  return level;
}
