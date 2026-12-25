// Unlocks table (PROGRESSION.md): account-wide things the player earns that change a baseline number.
// Empty until designed; the engine already reads it so the first row works without engine changes (D3).

export interface Unlock {
  id: string;
  name: string;
  /** Extra offline hours on top of BASE_OFFLINE_HOURS. */
  offlineHours?: number;
  /** Extra character slots on top of BASE_CHARACTER_SLOTS. */
  characterSlots?: number;
  /** Extra Bank slots on top of BASE_BANK_SLOTS (D24). */
  bankSlots?: number;
}

export const UNLOCKS: readonly Unlock[] = [];

export const UNLOCK_BY_ID: Record<string, Unlock> = Object.fromEntries(UNLOCKS.map((u) => [u.id, u]));
