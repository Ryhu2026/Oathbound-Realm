// Save slots (D47): the three saves the title screen offers. Pure helpers; the browser storage itself lives in the UI.
import { combatLevel } from './rules';
import { deserialize } from './save';

/** How many saves the title screen offers. */
export const SAVE_SLOT_COUNT = 3;

/** The storage key of slot `n` (1 to SAVE_SLOT_COUNT). Slot 1 keeps the old single-save key, so an existing save is simply slot 1. */
export const slotKey = (base: string, n: number): string => (n === 1 ? base : `${base}-${n}`);

/** What a title-screen card shows about a save. */
export interface SlotSummary {
  characters: { name: string; combatLevel: number }[];
  activeMs: number;
  coins: number;
  savedMs: number;
}

/** Read a saved string for the title screen; null when it cannot be loaded. */
export function slotSummary(text: string): SlotSummary | null {
  try {
    const s = deserialize(text);
    return {
      characters: s.characters.map((c) => ({ name: c.name, combatLevel: combatLevel(c) })),
      activeMs: s.account.stats.activeMs,
      coins: s.account.bank.coins ?? 0,
      savedMs: s.lastSeenMs,
    };
  } catch {
    return null;
  }
}
