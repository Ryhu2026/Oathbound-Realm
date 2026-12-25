// Monsters and drop tables (COMBAT.md). Placeholder numbers (D14).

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
  /** Attack level: how often it hits. */
  attack: number;
  /** Defence level: how often it is missed. */
  defence: number;
  maxHit: number;
  attackSeconds: number;
  /** XP per kill for each of Attack, Strength and Defence; Hitpoints gets a third, rounded down. */
  xp: number;
  drops: readonly Drop[];
}

export const MONSTERS: readonly Monster[] = [
  {
    id: 'rat', name: 'Rat', hitpoints: 10, attack: 1, defence: 1, maxHit: 1, attackSeconds: 3, xp: 10,
    drops: [
      { item: 'bones', chance: 1, min: 1, max: 1 },
      { item: 'coins', chance: 1, min: 1, max: 2 },
    ],
  },
  {
    id: 'goblin', name: 'Goblin', hitpoints: 20, attack: 5, defence: 5, maxHit: 3, attackSeconds: 3, xp: 25,
    drops: [
      { item: 'bones', chance: 1, min: 1, max: 1 },
      { item: 'coins', chance: 1, min: 2, max: 6 },
      { item: 'bronze_sword', chance: 0.05, min: 1, max: 1 },
    ],
  },
];

export const MONSTER_BY_ID: Record<string, Monster> = Object.fromEntries(MONSTERS.map((m) => [m.id, m]));
