// Seeded random numbers (D2). The seed lives in the save state, so a run can be replayed exactly
// and simulator runs are repeatable. Not used by any content yet; drops and combat will use it.

/** mulberry32: returns [value in 0..1, next state]. */
export function nextRandom(state: number): [number, number] {
  let t = (state + 0x6d2b79f5) | 0;
  const next = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next];
}
