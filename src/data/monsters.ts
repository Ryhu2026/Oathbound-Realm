// Monsters and their loot tables (COMBAT.md). Placeholder numbers (D14).
import type { AttackType } from './items';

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
  /** The kind of attack this monster is weak to (D72): a hit of that kind does 1.25 times the damage. Shown to the player. */
  weakness: AttackType;
  /** The kind of attack this monster makes (D93), for the protection prayers later. Every monster slashes for now; the balance pass sets the real ones. */
  attack: AttackType;
  /** XP per kill for each of Attack, Strength and Defence; Hitpoints gets a third, rounded down. */
  xp: number;
  /** The loot table (D21). Required on every monster; an empty list is allowed for a monster whose loot is not designed yet. */
  loot: readonly Drop[];
  /**
   * The harmful effect this monster can apply (D106), rolled when it arms each attack so the player sees it coming.
   * `chance` is per attack, `name` is what the telegraph calls it, and `levels` is how deep a drain goes.
   */
  effect?: { id: string; chance: number; name: string; levels?: number };
  /** Present on a boss (D36). A progress boss is the one that stands between the player and the next area; it may need an active session. No monster is a boss at the moment (D46). */
  boss?: { progress: boolean };
}

export const MONSTERS: readonly Monster[] = [
  { id: 'chicken', name: 'Chicken', hitpoints: 10, accuracy: 6, defence: 6, maxHit: 1, attackSeconds: 3, weakness: 'slash', attack: 'slash', xp: 20,
    loot: [{ item: 'bones', chance: 1, min: 1, max: 1 }, { item: 'coins', chance: 1, min: 1, max: 2 }, { item: 'feather', chance: 0.5, min: 1, max: 2 }, { item: 'egg', chance: 0.2, min: 1, max: 1 }] },
  { id: 'duck', name: 'Duck', hitpoints: 16, accuracy: 8, defence: 8, maxHit: 2, attackSeconds: 3, weakness: 'slash', attack: 'slash', xp: 32,
    loot: [{ item: 'bones', chance: 1, min: 1, max: 1 }, { item: 'coins', chance: 1, min: 1, max: 3 }, { item: 'feather', chance: 0.6, min: 1, max: 3 }, { item: 'egg', chance: 0.25, min: 1, max: 1 }] },
  { id: 'cow', name: 'Cow', hitpoints: 30, accuracy: 10, defence: 14, maxHit: 3, attackSeconds: 4, weakness: 'crush', attack: 'slash', xp: 60,
    loot: [{ item: 'bones', chance: 1, min: 1, max: 1 }, { item: 'coins', chance: 1, min: 2, max: 5 }, { item: 'cowhide', chance: 0.6, min: 1, max: 1 }, { item: 'raw_beef', chance: 0.3, min: 1, max: 1 }] },
  { id: 'farm_hand', name: 'Farm Hand', hitpoints: 34, accuracy: 16, defence: 14, maxHit: 5, attackSeconds: 3, weakness: 'slash', attack: 'slash', xp: 85,
    loot: [{ item: 'bones', chance: 1, min: 1, max: 1 }, { item: 'coins', chance: 1, min: 4, max: 10 }, { item: 'grain', chance: 0.5, min: 1, max: 3 }, { item: 'bread', chance: 0.25, min: 1, max: 1 }, { item: 'seed_pouch', chance: 0.1, min: 1, max: 1 }, { item: 'bronze_sword', chance: 0.04, min: 1, max: 1 }, { item: 'bronze_arrow', chance: 0.35, min: 4, max: 10 }] },
  { id: 'master_farmer', name: 'Master Farmer', hitpoints: 75, accuracy: 20, defence: 18, maxHit: 6, attackSeconds: 3, weakness: 'stab', attack: 'slash', xp: 190,
    loot: [{ item: 'bones', chance: 1, min: 1, max: 2 }, { item: 'coins', chance: 1, min: 15, max: 40 }, { item: 'grain', chance: 1, min: 3, max: 6 }, { item: 'cowhide', chance: 0.5, min: 1, max: 2 }, { item: 'seed_pouch', chance: 0.4, min: 1, max: 2 }, { item: 'iron_sword', chance: 0.03, min: 1, max: 1 }, { item: 'bronze_arrow', chance: 0.4, min: 6, max: 14 }] },
  { id: 'rat', name: 'Rat', hitpoints: 16, accuracy: 12, defence: 10, maxHit: 3, attackSeconds: 2.5, weakness: 'stab', attack: 'slash', xp: 45,
    loot: [{ item: 'bones', chance: 1, min: 1, max: 1 }, { item: 'coins', chance: 1, min: 3, max: 8 }, { item: 'raw_rat_meat', chance: 0.3, min: 1, max: 1 }] },
  { id: 'skeleton', name: 'Skeleton', hitpoints: 38, accuracy: 20, defence: 28, maxHit: 7, attackSeconds: 3, weakness: 'crush', attack: 'slash', xp: 85,
    loot: [{ item: 'bones', chance: 1, min: 1, max: 2 }, { item: 'coins', chance: 1, min: 5, max: 14 }, { item: 'coal', chance: 0.15, min: 1, max: 2 }, { item: 'tattered_cloth', chance: 0.1, min: 1, max: 1 }, { item: 'iron_arrow', chance: 0.3, min: 4, max: 10 }] },
  { id: 'zombie', name: 'Zombie', hitpoints: 70, accuracy: 20, defence: 16, maxHit: 10, attackSeconds: 4.5, weakness: 'slash', attack: 'slash', xp: 105,
    loot: [{ item: 'bones', chance: 1, min: 1, max: 2 }, { item: 'coins', chance: 1, min: 6, max: 16 }, { item: 'tattered_cloth', chance: 0.5, min: 1, max: 2 }, { item: 'longbow', chance: 0.04, min: 1, max: 1 }] },
  { id: 'ghost', name: 'Ghost', hitpoints: 48, accuracy: 34, defence: 32, maxHit: 8, attackSeconds: 2.5, weakness: 'magic', attack: 'slash', xp: 130,
    loot: [{ item: 'coins', chance: 1, min: 8, max: 20 }, { item: 'ectoplasm', chance: 0.4, min: 1, max: 1 }, { item: 'mage_staff', chance: 0.04, min: 1, max: 1 }] },
  { id: 'spectre', name: 'Spectre', hitpoints: 66, accuracy: 40, defence: 38, maxHit: 11, attackSeconds: 3, weakness: 'magic', attack: 'slash', xp: 170,
    loot: [{ item: 'coins', chance: 1, min: 10, max: 25 }, { item: 'ectoplasm', chance: 0.5, min: 1, max: 2 }, { item: 'tattered_cloth', chance: 0.3, min: 1, max: 2 }, { item: 'tomb_key', chance: 0.03, min: 1, max: 1 }] },
  { id: 'necromancer', name: 'Necromancer', hitpoints: 160, accuracy: 46, defence: 42, maxHit: 14, attackSeconds: 3.5, weakness: 'ranged', attack: 'slash', xp: 400,
    loot: [{ item: 'bones', chance: 1, min: 2, max: 3 }, { item: 'coins', chance: 1, min: 40, max: 90 }, { item: 'ectoplasm', chance: 1, min: 2, max: 4 }, { item: 'tattered_cloth', chance: 1, min: 2, max: 4 }, { item: 'tomb_key', chance: 0.25, min: 1, max: 1 }, { item: 'steel_bar', chance: 0.1, min: 1, max: 1 }] },
  { id: 'tunnel_rat', name: 'Tunnel Rat', hitpoints: 40, accuracy: 24, defence: 20, maxHit: 6, attackSeconds: 2.5, weakness: 'stab', attack: 'slash', xp: 45,
    loot: [{ item: 'bones', chance: 1, min: 1, max: 1 }, { item: 'coins', chance: 1, min: 8, max: 20 }, { item: 'ore_nugget', chance: 0.2, min: 1, max: 1 }, { item: 'cave_mushroom', chance: 0.1, min: 1, max: 1 }] },
  { id: 'cave_goblin', name: 'Cave Goblin', hitpoints: 52, accuracy: 28, defence: 26, maxHit: 8, attackSeconds: 3, weakness: 'stab', attack: 'slash', xp: 60,
    loot: [{ item: 'bones', chance: 1, min: 1, max: 1 }, { item: 'coins', chance: 1, min: 10, max: 25 }, { item: 'ore_nugget', chance: 0.2, min: 1, max: 1 }, { item: 'cave_mushroom', chance: 0.25, min: 1, max: 1 }, { item: 'crude_club', chance: 0.05, min: 1, max: 1 }, { item: 'iron_arrow', chance: 0.35, min: 6, max: 14 }] },
  { id: 'hobgoblin', name: 'Hobgoblin', hitpoints: 84, accuracy: 38, defence: 36, maxHit: 12, attackSeconds: 3.5, weakness: 'slash', attack: 'slash', xp: 95,
    loot: [{ item: 'bones', chance: 1, min: 1, max: 1 }, { item: 'coins', chance: 1, min: 14, max: 35 }, { item: 'iron_ore', chance: 0.3, min: 1, max: 3 }, { item: 'roast_boar', chance: 0.15, min: 1, max: 1 }, { item: 'crude_club', chance: 0.03, min: 1, max: 1 }, { item: 'steel_arrow', chance: 0.25, min: 4, max: 10 }] },
  { id: 'stone_ogre', name: 'Stone Ogre', hitpoints: 125, accuracy: 40, defence: 56, maxHit: 15, attackSeconds: 4.5, weakness: 'crush', attack: 'slash', xp: 130,
    loot: [{ item: 'bones', chance: 1, min: 2, max: 3 }, { item: 'coins', chance: 1, min: 20, max: 50 }, { item: 'ore_nugget', chance: 0.5, min: 1, max: 3 }, { item: 'coal', chance: 0.4, min: 1, max: 3 }, { item: 'iron_bar', chance: 0.1, min: 1, max: 1 }, { item: 'composite_bow', chance: 0.03, min: 1, max: 1 }] },
  { id: 'deep_troll', name: 'Deep Troll', hitpoints: 135, accuracy: 52, defence: 48, maxHit: 17, attackSeconds: 4, weakness: 'slash', attack: 'slash', xp: 150,
    loot: [{ item: 'bones', chance: 1, min: 1, max: 2 }, { item: 'coins', chance: 1, min: 25, max: 60 }, { item: 'cave_mushroom', chance: 0.3, min: 1, max: 2 }, { item: 'coal', chance: 0.5, min: 1, max: 4 }, { item: 'steel_sword', chance: 0.02, min: 1, max: 1 }, { item: 'battle_staff', chance: 0.03, min: 1, max: 1 }] },
  { id: 'cavern_wyrm', name: 'Cavern Wyrm', hitpoints: 260, accuracy: 60, defence: 56, maxHit: 21, attackSeconds: 3.5, weakness: 'ranged', attack: 'slash', xp: 330,
    loot: [{ item: 'bones', chance: 1, min: 2, max: 4 }, { item: 'coins', chance: 1, min: 80, max: 180 }, { item: 'ore_nugget', chance: 1, min: 3, max: 6 }, { item: 'steel_bar', chance: 0.3, min: 1, max: 2 }, { item: 'steel_sword', chance: 0.05, min: 1, max: 1 }] },
  { id: 'mire_crab', name: 'Mire Crab', hitpoints: 100, accuracy: 46, defence: 54, maxHit: 13, attackSeconds: 3.5, weakness: 'crush', attack: 'slash', xp: 160,
    loot: [{ item: 'coins', chance: 1, min: 20, max: 45 }, { item: 'chitin', chance: 0.5, min: 1, max: 2 }, { item: 'raw_crab_meat', chance: 0.25, min: 1, max: 1 }] },
  // The three swamp monsters that already drop a Poison Sac are the three that can poison you (D106). Chances are placeholders (D6).
  { id: 'bog_toad', name: 'Bog Toad', hitpoints: 90, accuracy: 50, defence: 40, maxHit: 14, attackSeconds: 3, effect: { id: 'poison', chance: 0.2, name: 'Venom Spit' }, weakness: 'slash', attack: 'slash', xp: 145,
    loot: [{ item: 'coins', chance: 1, min: 20, max: 45 }, { item: 'poison_sac', chance: 0.35, min: 1, max: 1 }, { item: 'swamp_herb', chance: 0.3, min: 1, max: 2 }] },
  { id: 'reed_stalker', name: 'Reed Stalker', hitpoints: 130, accuracy: 66, defence: 58, maxHit: 19, attackSeconds: 3, weakness: 'slash', attack: 'slash', xp: 200,
    loot: [{ item: 'bones', chance: 1, min: 1, max: 1 }, { item: 'coins', chance: 1, min: 28, max: 60 }, { item: 'swamp_herb', chance: 0.5, min: 1, max: 2 }, { item: 'chitin', chance: 0.2, min: 1, max: 1 }] },
  { id: 'drowned_pikeman', name: 'Drowned Pikeman', hitpoints: 165, accuracy: 68, defence: 66, maxHit: 23, attackSeconds: 4, weakness: 'crush', attack: 'slash', xp: 260,
    loot: [{ item: 'bones', chance: 1, min: 1, max: 2 }, { item: 'coins', chance: 1, min: 35, max: 80 }, { item: 'chitin', chance: 0.3, min: 1, max: 2 }, { item: 'steel_bar', chance: 0.1, min: 1, max: 1 }, { item: 'steel_arrow', chance: 0.4, min: 6, max: 14 }] },
  { id: 'fen_hag', name: 'Fen Hag', hitpoints: 150, accuracy: 84, defence: 64, maxHit: 21, attackSeconds: 3, effect: { id: 'enfeeble', chance: 0.25, name: 'Withering Touch', levels: 6 }, weakness: 'ranged', attack: 'slash', xp: 290,
    loot: [{ item: 'coins', chance: 1, min: 35, max: 80 }, { item: 'poison_sac', chance: 0.4, min: 1, max: 2 }, { item: 'swamp_herb', chance: 0.5, min: 1, max: 2 }, { item: 'fen_charm', chance: 0.04, min: 1, max: 1 }] },
  { id: 'swamp_hydra', name: 'Swamp Hydra', hitpoints: 420, accuracy: 80, defence: 72, maxHit: 28, attackSeconds: 4, effect: { id: 'toxic', chance: 0.2, name: 'Venom Spit' }, weakness: 'magic', attack: 'slash', xp: 700,
    loot: [{ item: 'bones', chance: 1, min: 3, max: 5 }, { item: 'coins', chance: 1, min: 150, max: 320 }, { item: 'poison_sac', chance: 1, min: 2, max: 4 }, { item: 'chitin', chance: 0.8, min: 2, max: 4 }, { item: 'fen_charm', chance: 0.2, min: 1, max: 1 }, { item: 'steel_sword', chance: 0.05, min: 1, max: 1 }] },
];

export const MONSTER_BY_ID: Record<string, Monster> = Object.fromEntries(MONSTERS.map((m) => [m.id, m]));
