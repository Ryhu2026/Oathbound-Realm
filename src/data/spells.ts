// Spells (COMBAT.md, D55). Only the four basic elemental strikes exist; advanced and utility spells are later.
// A magic weapon (a staff) casts the chosen spell once per attack and spends its runes from the Bank.
// All numbers are placeholders until the balance pass (D6).

export interface Spell {
  id: string;
  name: string;
  /** Magic level needed. */
  level: number;
  /** The largest hit of the spell, before the staff's damage is added. */
  maxHit: number;
  /** Runes spent by one cast, taken from the shared Bank. */
  cost: readonly { item: string; qty: number }[];
}

export const SPELLS: readonly Spell[] = [
  { id: 'wind_strike', name: 'Wind Strike', level: 1, maxHit: 3, cost: [{ item: 'air_rune', qty: 1 }] },
  { id: 'water_strike', name: 'Water Strike', level: 5, maxHit: 5, cost: [{ item: 'air_rune', qty: 1 }, { item: 'water_rune', qty: 1 }] },
  { id: 'earth_strike', name: 'Earth Strike', level: 9, maxHit: 7, cost: [{ item: 'air_rune', qty: 1 }, { item: 'earth_rune', qty: 1 }] },
  { id: 'fire_strike', name: 'Fire Strike', level: 13, maxHit: 9, cost: [{ item: 'air_rune', qty: 1 }, { item: 'fire_rune', qty: 1 }] },
];

export const SPELL_BY_ID: Record<string, Spell> = Object.fromEntries(SPELLS.map((s) => [s.id, s]));

/** The runes of a cast as text, e.g. "1 Air Rune + 1 Water Rune". */
export const costText = (s: Spell, name: (id: string) => string): string => s.cost.map((c) => `${c.qty} ${name(c.item)}`).join(' + ');
