// Unlocks table (PROGRESSION.md): account-wide things the player earns that change a baseline number.
// The Shop sells these rows for coins (D32). A row can need another row first, so a series of upgrades is a chain.
// All numbers are placeholders until the balance pass (D6).
import { AUTO_EAT_PERCENT } from './constants';

export interface Unlock {
  id: string;
  name: string;
  /** Extra offline hours on top of BASE_OFFLINE_HOURS. */
  offlineHours?: number;
  /** Added to OFFLINE_SHARE, up to OFFLINE_SHARE_CAP: what an hour away is worth (D104). */
  offlineShare?: number;
  /** Extra character slots on top of BASE_CHARACTER_SLOTS. */
  characterSlots?: number;
  /** Extra Bank slots on top of BASE_BANK_SLOTS (D24). */
  bankSlots?: number;
  /** Characters eat their food slot automatically when low on hit points (D34). */
  autoEat?: boolean;
  /** Coins the Shop asks (D32); for a repeatable row, the price of the first purchase. */
  price: number;
  /** Present on a repeatable row (D41): each purchase multiplies the next price by this, and the row stays on sale. */
  priceGrowth?: number;
  /** On a repeatable row (D63): the most purchases allowed; the row then reads as fully bought. */
  maxCount?: number;
  /** The id of a row that must be owned first, if any. */
  requires?: string;
}

export const UNLOCKS: readonly Unlock[] = [
  { id: 'bank_slot', name: 'Bank Slot', bankSlots: 1, price: 40, priceGrowth: 1.08 },
  { id: 'rest', name: 'Longer Rest', offlineHours: 2, price: 3000, priceGrowth: 1.6, maxCount: 4 },
  { id: 'restful', name: 'Restful Sleep', offlineShare: 0.05, price: 5000, priceGrowth: 1.7, maxCount: 4, requires: 'rest' },
  { id: 'auto_eat', name: 'Auto-eat', autoEat: true, price: 20000 },
  { id: 'character_1', name: 'Extra Character Slot', characterSlots: 1, price: 5000 },
];

/** What a row gives, as text for the Shop and the document, e.g. "+10 Bank slots". */
export function effectText(u: Unlock): string {
  const parts: string[] = [];
  if (u.bankSlots) parts.push(`+${u.bankSlots} Bank slot${u.bankSlots === 1 ? '' : 's'}`);
  if (u.offlineHours) parts.push(`+${u.offlineHours} offline hours`);
  if (u.offlineShare) parts.push(`+${Math.round(u.offlineShare * 100)}% of the offline rate`);
  if (u.characterSlots) parts.push(`+${u.characterSlots} character slot${u.characterSlots === 1 ? '' : 's'}`);
  if (u.autoEat) parts.push(`auto-eat below ${AUTO_EAT_PERCENT}% HP`);
  return parts.join(', ');
}

/** What the next purchase of a row costs when `owned` of it are already bought (D41). */
export const unlockPrice = (u: Unlock, owned: number): number => Math.round(u.price * Math.pow(u.priceGrowth ?? 1, owned));

export const UNLOCK_BY_ID: Record<string, Unlock> = Object.fromEntries(UNLOCKS.map((u) => [u.id, u]));
