// How a number is shown to the player (D102). The game's own values stay exact; this is only the reading of them.

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });

/**
 * A count or an amount of coins as the player should read it: exact below 10,000, with a comma every three digits
 * (1,234), and from there in thousands, millions and so on (12.3K, 1.2M, 3B). A Bank that has run for years is
 * unreadable in raw digits long before any number comes near what the browser can count (D102).
 */
/**
 * Every digit, with a comma every three (D102). Used where the number is part of what the player is about to do, such as
 * the sell panel: an amount rounded to 3B is fine to read, but not to agree to.
 */
export function exactNum(n: number): string {
  const v = Math.round(n);
  return Number.isFinite(v) ? v.toLocaleString('en') : '0';
}

export function fmtNum(n: number): string {
  const v = Math.round(n);
  if (!Number.isFinite(v)) return '0';
  return Math.abs(v) < 10_000 ? v.toLocaleString('en') : compact.format(v);
}
