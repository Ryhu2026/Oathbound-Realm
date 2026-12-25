// Unlocks table (PROGRESSION.md): account-wide things the player earns that change a baseline number.
// The Shop sells these rows for coins (D32). A row can need another row first, so a series of upgrades is a chain.
// All numbers are placeholders until the balance pass (D6).
import { AUTO_EAT_PERCENT } from './constants';

export interface Unlock {
  id: string;
  name: string;
  /** Extra offline hours on top of BASE_OFFLINE_HOURS. */
  offlineHours?: number;
  /** Extra character slots on top of BASE_CHARACTER_SLOTS. */
  characterSlots?: number;
  /** Extra Bank slots on top of BASE_BANK_SLOTS (D24). */
  bankSlots?: number;
  /** Characters eat their food slot automatically when low on hit points (D34). */
  autoEat?: boolean;
  /** Coins the Shop asks (D32). */
  price: number;
  /** The id of a row that must be owned first, if any. */
  requires?: string;
}

export const UNLOCKS: readonly Unlock[] = [
  { id: 'bank_1', name: 'Bigger Bank I', bankSlots: 10, price: 500 },
  { id: 'bank_2', name: 'Bigger Bank II', bankSlots: 10, price: 2000, requires: 'bank_1' },
  { id: 'bank_3', name: 'Bigger Bank III', bankSlots: 20, price: 8000, requires: 'bank_2' },
  { id: 'rest_1', name: 'Longer Rest I', offlineHours: 4, price: 3000 },
  { id: 'rest_2', name: 'Longer Rest II', offlineHours: 8, price: 15000, requires: 'rest_1' },
  { id: 'auto_eat', name: 'Auto-eat', autoEat: true, price: 20000 },
  { id: 'character_1', name: 'Extra Character Slot', characterSlots: 1, price: 5000 },
];

/** What a row gives, as text for the Shop and the document, e.g. "+10 Bank slots". */
export function effectText(u: Unlock): string {
  const parts: string[] = [];
  if (u.bankSlots) parts.push(`+${u.bankSlots} Bank slots`);
  if (u.offlineHours) parts.push(`+${u.offlineHours} offline hours`);
  if (u.characterSlots) parts.push(`+${u.characterSlots} character slot${u.characterSlots === 1 ? '' : 's'}`);
  if (u.autoEat) parts.push(`auto-eat below ${AUTO_EAT_PERCENT}% HP`);
  return parts.join(', ');
}

export const UNLOCK_BY_ID: Record<string, Unlock> = Object.fromEntries(UNLOCKS.map((u) => [u.id, u]));
