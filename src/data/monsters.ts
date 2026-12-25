// Monsters and their loot tables (COMBAT.md). Placeholder numbers (D14).

/** One line of a loot table: rolled once per kill (D21). */
export interface Drop {
  item: string;
  /** Chance per kill, 0 to 1. */
  chance: number;
  min: number;
  max: number;
}

export interface Monster {
  id: string;
  name: string;
  hitpoints: number;
  /** Accuracy rating: against your defence rating it sets the chance to hit you (D19). */
  accuracy: number;
  /** Defence rating: against your accuracy rating it sets the chance for you to hit it (D19). */
  defence: number;
  maxHit: number;
  attackSeconds: number;
  /** XP per kill for each of Attack, Strength and Defence; Hitpoints gets a third, rounded down. */
  xp: number;
  /** The loot table (D21). Required on every monster; an empty list is allowed for a monster whose loot is not designed yet. */
  loot: readonly Drop[];
}

export const MONSTERS: readonly Monster[] = [
  {
    id: 'rat', name: 'Rat', hitpoints: 10, accuracy: 6, defence: 6, maxHit: 1, attackSeconds: 3, xp: 10,
    loot: [
      { item: 'bones', chance: 1, min: 1, max: 1 },
      { item: 'coins', chance: 1, min: 1, max: 2 },
    ],
  },
  {
    id: 'goblin', name: 'Goblin', hitpoints: 20, accuracy: 10, defence: 10, maxHit: 3, attackSeconds: 3, xp: 25,
    loot: [
      { item: 'bones', chance: 1, min: 1, max: 1 },
      { item: 'coins', chance: 1, min: 2, max: 6 },
      { item: 'bronze_sword', chance: 0.05, min: 1, max: 1 },
    ],
  },
];

export const MONSTER_BY_ID: Record<string, Monster> = Object.fromEntries(MONSTERS.map((m) => [m.id, m]));
