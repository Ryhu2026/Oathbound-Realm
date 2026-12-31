// The whole game state (D2, D3). Plain JSON so it saves as-is.
// Account-wide: shared bank, unlocks, clock. Per character: skills and current action.
import { FARM_PLOTS } from '../data/farming';
import { HP_PER_LEVEL, SAVE_VERSION, START_HITPOINTS_LEVEL } from '../data/constants';
import { EQUIPMENT_SLOTS } from '../data/items';
import { emptyStats, type Stats } from './stats';
import { SKILLS } from '../data/skills';
import { totalXpForLevel } from './xp';

export interface CurrentAction {
  actionId: string;
  /** Milliseconds into the current completion. */
  progressMs: number;
}

/** A running fight (D14). Timers are milliseconds until the next event. */
export interface Combat {
  monsterId: string;
  monsterHp: number;
  playerMs: number;
  monsterMs: number;
  /** Above zero while waiting for the next monster. */
  respawnMs: number;
  /** Power Strike is armed: the next attack that lands staggers the monster (D99). */
  powerStrike: boolean;
  /** How many of the monster's coming attacks are still delayed by a stagger (D99). */
  stagger: number;
  /** The monster's next attack when it is a special one (D106): chosen as the attack is armed, so the player can see it coming. */
  special: string | null;
  /** The harmful effects on the character right now (D105). They live on the fight, so they end with it. */
  effects: ActiveEffect[];
}

/** One harmful effect running on the character (D105). */
export interface ActiveEffect {
  id: string;
  /** Ticks still to come; a fresh application sets it back to the effect's full length. */
  ticksLeft: number;
  /** Milliseconds until the next tick. */
  nextMs: number;
  /** On a drain: how many levels it takes off. The monster that applied it decides. */
  amount: number;
}

export interface LootLogEntry {
  item: string;
  qty: number;
  rare: boolean;
  lost: boolean;
}

export interface Character {
  id: string;
  name: string;
  /** Total XP per skill id. Level is derived from XP, never stored. */
  skillXp: Record<string, number>;
  action: CurrentAction | null;
  /** Current hit points; the maximum comes from the Hitpoints level (D14). */
  hp: number;
  /** Worn items by slot; null is empty (D14). */
  equipment: Record<string, string | null>;
  combat: Combat | null;
  /** Milliseconds until the next hit point regeneration. */
  regenMs: number;
  /** Milliseconds left on each ability's cooldown. */
  abilityCdMs: Record<string, number>;
  /** The abilities on this character's bar, in key order (D49). null means automatic: the first unlocked ones. */
  abilityBar: string[] | null;
  /** The prayers switched on (D50). They drain only while this character fights. */
  prayers: string[];
  /** Prayer points left; the most is the Prayer level. */
  prayerPoints: number;
  /** Milliseconds until the next prayer point drains. */
  prayerMs: number;
  /** The last lines of the fight, newest last. */
  log: string[];
  /** Loot dropped in the current fight and not collected yet: one stack per item type, at most LOOT_SLOTS stacks. Lost when the fight ends (D21). */
  loot: { item: string; qty: number }[];
  /** The food this character eats, taken from the shared Bank; null is none (D34). */
  food: string | null;
  /** The arrows a ranged weapon spends, from the shared Bank; null is none (D55). */
  ammo: string | null;
  /** The spell a magic weapon casts, spending runes from the shared Bank; null is none (D55). */
  spell: string | null;
  /** The log this character burns as cooking fuel (D110), or null to cook bare. Fuel is never required. */
  fuel: string | null;
  /** Which combat skill gets the kill XP (D57): 'all' splits it as usual, or one skill gets the whole share. Hitpoints is always trained. A choice that does not fit the style worn counts as 'all'. */
  focus: string;
  /** The last LOOT_LOG_SIZE drops, newest last: what dropped, whether it was rare, and whether the window was too full to keep it (D37). */
  lootLog: LootLogEntry[];
}

export interface Account {
  /** Shared bank: every character reads and writes the same storage (D3). */
  bank: Record<string, number>;
  /** Ids of unlocks the account owns (data/unlocks.ts). */
  unlocks: string[];
  /** Kills per monster id, all characters together (D27). */
  kills: Record<string, number>;
  /** Ids of the goals reached (data/goals.ts, D28). */
  goals: string[];
  /** Lifetime totals (D40). */
  stats: Stats;
  /** The farm plots (D54). */
  farm: FarmPlot[];
}

/** One farm plot (D54). */
export interface FarmPlot {
  /** The seed item planted, or null for an empty plot. */
  seed: string | null;
  /** Game milliseconds of growth so far, counted at full speed. */
  growMs: number;
  watered: boolean;
}

export interface GameState {
  version: number;
  /** Seeded RNG state (D2). */
  rng: number;
  /** Simulation clock in ms: how much game time has been simulated. */
  simMs: number;
  /** Wall-clock ms when the state was last advanced; used for offline catch-up. */
  lastSeenMs: number;
  account: Account;
  characters: Character[];
}

export function newCharacter(id: string, name: string): Character {
  const skillXp: Record<string, number> = {};
  for (const s of SKILLS) skillXp[s.id] = 0;
  skillXp.hitpoints = totalXpForLevel(START_HITPOINTS_LEVEL);
  const equipment: Record<string, string | null> = {};
  for (const slot of EQUIPMENT_SLOTS) equipment[slot] = null;
  return { id, name, skillXp, fuel: null, action: null, hp: START_HITPOINTS_LEVEL * HP_PER_LEVEL, equipment, combat: null, regenMs: 0, abilityCdMs: {}, abilityBar: null, prayers: [], prayerPoints: 1, prayerMs: 0, log: [], loot: [], food: null, ammo: null, spell: null, focus: 'all', lootLog: [] };
}

export function newGame(nowMs: number, seed = 1): GameState {
  return {
    version: SAVE_VERSION,
    rng: seed,
    simMs: 0,
    lastSeenMs: nowMs,
    account: { bank: {}, unlocks: [], kills: {}, goals: [], stats: emptyStats(), farm: Array.from({ length: FARM_PLOTS }, () => ({ seed: null, growMs: 0, watered: false })) },
    characters: [newCharacter('c1', 'Adventurer')],
  };
}
