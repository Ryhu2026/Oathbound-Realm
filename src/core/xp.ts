// The skill XP curve (D1, D39). Open-ended: any amount of XP maps to a level, with no cap.
import { EARLY_LEVELS, EARLY_XP_BASE, EARLY_XP_GROWTH, XP_BASE, XP_GROWTH } from '../data/constants';

/** XP needed to go from `level` to `level + 1`: a fast start below EARLY_LEVELS, the main curve from there on. */
export function xpToNext(level: number): number {
  if (level < EARLY_LEVELS) return EARLY_XP_BASE * Math.pow(EARLY_XP_GROWTH, level - 1);
  return XP_BASE * Math.pow(XP_GROWTH, level - EARLY_LEVELS);
}

/** Total XP needed to reach `level` from level 1 (the sum of xpToNext, in closed form for each part of the curve). */
export function totalXpForLevel(level: number): number {
  const early = Math.min(level, EARLY_LEVELS) - 1;
  let total = (EARLY_XP_BASE * (Math.pow(EARLY_XP_GROWTH, early) - 1)) / (EARLY_XP_GROWTH - 1);
  if (level > EARLY_LEVELS) total += (XP_BASE * (Math.pow(XP_GROWTH, level - EARLY_LEVELS) - 1)) / (XP_GROWTH - 1);
  return total;
}

/** The level a given total XP reaches. */
export function levelForXp(xp: number): number {
  if (xp <= 0) return 1;
  const main = totalXpForLevel(EARLY_LEVELS);
  let level =
    xp < main
      ? 1 + Math.floor(Math.log(1 + (xp * (EARLY_XP_GROWTH - 1)) / EARLY_XP_BASE) / Math.log(EARLY_XP_GROWTH))
      : EARLY_LEVELS + Math.floor(Math.log(1 + ((xp - main) * (XP_GROWTH - 1)) / XP_BASE) / Math.log(XP_GROWTH));
  // Guard against floating-point error at exact thresholds.
  while (totalXpForLevel(level + 1) <= xp) level++;
  while (level > 1 && totalXpForLevel(level) > xp) level--;
  return level;
}
