// XP rate and time to the next level (D22): measured over the last XP_RATE_WINDOW_SECONDS of play, never guessed.
export interface XpSample {
  /** Milliseconds on any steady clock. */
  t: number;
  /** The skill's total XP at that moment. */
  xp: number;
}

/** XP per hour from samples (oldest first) inside the window ending at `now`. Zero when fewer than two samples fall in it. */
export function xpPerHour(samples: readonly XpSample[], now: number, windowMs: number): number {
  const inside = samples.filter((s) => now - s.t <= windowMs);
  if (inside.length < 2) return 0;
  const first = inside[0];
  const last = inside[inside.length - 1];
  const span = last.t - first.t;
  return span > 0 ? ((last.xp - first.xp) * 3600_000) / span : 0;
}

/** Seconds to earn `xpLeft` at `perHour`, or null when nothing is being earned. */
export function secondsToGo(xpLeft: number, perHour: number): number | null {
  return perHour > 0 ? (xpLeft * 3600) / perHour : null;
}

/** "45 s", "38 min", "2 h 5 min". */
export function formatDuration(seconds: number): string {
  if (seconds < 90) return `${Math.max(1, Math.round(seconds))} s`;
  const mins = Math.round(seconds / 60);
  if (mins < 120) return `${mins} min`;
  return `${Math.floor(mins / 60)} h ${mins % 60} min`;
}
