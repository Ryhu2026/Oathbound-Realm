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
  /** Present on a boss (D36). A progress boss is the one that stands between the player and the next area; it may need an active session. No boss is designed yet. */
  boss?: { progress: boolean };
}

export const MONSTERS: readonly Monster[] = [
  {
    id: 'rat', name: 'Rat', hitpoints: 10, accuracy: 6, defence: 6, maxHit: 1, attackSeconds: 3, xp: 20,
    loot: [
      { item: 'bones', chance: 1, min: 1, max: 1 },
      { item: 'coins', chance: 1, min: 1, max: 2 },
      { item: 'rat_meat', chance: 0.25, min: 1, max: 1 },
    ],
  },
  {
    id: 'goblin', name: 'Goblin', hitpoints: 20, accuracy: 10, defence: 10, maxHit: 3, attackSeconds: 3, xp: 50,
    loot: [
      { item: 'bones', chance: 1, min: 1, max: 1 },
      { item: 'coins', chance: 1, min: 2, max: 6 },
      { item: 'bronze_sword', chance: 0.05, min: 1, max: 1 },
      { item: 'bread', chance: 0.25, min: 1, max: 1 },
    ],
  },
  { id: 'wolf', name: 'Wolf', hitpoints: 25, accuracy: 14, defence: 12, maxHit: 4, attackSeconds: 3, xp: 70, loot: [{ item: 'bones', chance: 1, min: 1, max: 1 }, { item: 'coins', chance: 1, min: 3, max: 8 }, { item: 'wolf_meat', chance: 0.3, min: 1, max: 1 }] },
  { id: 'bandit', name: 'Bandit', hitpoints: 30, accuracy: 16, defence: 14, maxHit: 5, attackSeconds: 3, xp: 90, loot: [{ item: 'coins', chance: 1, min: 5, max: 15 }, { item: 'iron_ore', chance: 0.2, min: 1, max: 2 }, { item: 'iron_sword', chance: 0.02, min: 1, max: 1 }] },
  { id: 'orc', name: 'Orc', hitpoints: 60, accuracy: 28, defence: 26, maxHit: 9, attackSeconds: 3.5, xp: 180, loot: [{ item: 'bones', chance: 1, min: 1, max: 1 }, { item: 'coins', chance: 1, min: 10, max: 25 }, { item: 'iron_ore', chance: 0.3, min: 1, max: 3 }, { item: 'steel_bar', chance: 0.05, min: 1, max: 1 }, { item: 'roast_boar', chance: 0.2, min: 1, max: 1 }] },
  { id: 'skeleton', name: 'Skeleton', hitpoints: 50, accuracy: 26, defence: 30, maxHit: 8, attackSeconds: 3, xp: 160, loot: [{ item: 'bones', chance: 1, min: 1, max: 2 }, { item: 'coins', chance: 1, min: 8, max: 20 }, { item: 'coal', chance: 0.25, min: 1, max: 2 }] },
  { id: 'spider', name: 'Giant Spider', hitpoints: 45, accuracy: 30, defence: 22, maxHit: 7, attackSeconds: 2.5, xp: 150, loot: [{ item: 'coins', chance: 1, min: 6, max: 18 }, { item: 'tin_ore', chance: 0.2, min: 1, max: 2 }] },
  { id: 'troll', name: 'Troll', hitpoints: 120, accuracy: 50, defence: 48, maxHit: 16, attackSeconds: 4, xp: 400, loot: [{ item: 'bones', chance: 1, min: 1, max: 2 }, { item: 'coins', chance: 1, min: 30, max: 70 }, { item: 'coal', chance: 0.5, min: 1, max: 4 }, { item: 'steel_sword', chance: 0.02, min: 1, max: 1 }] },
  { id: 'ogre', name: 'Ogre', hitpoints: 150, accuracy: 46, defence: 55, maxHit: 18, attackSeconds: 4, xp: 480, loot: [{ item: 'bones', chance: 1, min: 2, max: 3 }, { item: 'coins', chance: 1, min: 40, max: 90 }, { item: 'iron_bar', chance: 0.2, min: 1, max: 2 }, { item: 'steel_bar', chance: 0.1, min: 1, max: 1 }] },
];

export const MONSTER_BY_ID: Record<string, Monster> = Object.fromEntries(MONSTERS.map((m) => [m.id, m]));
