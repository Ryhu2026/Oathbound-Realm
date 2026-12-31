// Skill actions table (SKILLS.md). One row per thing a character can do in a skill. Skills and actions are the first slice (D13); numbers are placeholders (D6).

import { tierActions, PLACEHOLDER_TIERS, tierId } from './tiers';
import { PERFECT_COOK_BASE, PERFECT_COOK_MAX, PERFECT_COOK_PER_LEVEL, FAIL_DROP_PER_LEVEL, FAIL_MIN } from './constants';

export interface ItemStack {
  item: string;
  qty: number;
}

export interface SkillAction {
  id: string;
  skill: string;
  name: string;
  /** Skill level needed to start it. */
  level: number;
  /** Seconds per completion. */
  seconds: number;
  /** Skill XP per completion. */
  xp: number;
  /** The sub-page of a skill that shows this action, for skills with ACTION_GROUPS (fishing areas). */
  group?: string;
  /** Chance to fail at the required level (D52). A failed try takes its time and gives nothing; the chance falls with levels above the requirement. */
  risk?: number;
  /** Rare finds (D96): each completed action rolls each entry once and, on a hit, adds one of that item to the Bank (lost if the Bank has no slot for a new type). No action has any yet; the designer fills them in. */
  rare?: readonly { item: string; chance: number }[];
  /** Taken from the shared bank per completion; the action waits if they are missing. */
  inputs: readonly ItemStack[];
  /** Added to the shared bank per completion. */
  outputs: readonly ItemStack[];
}

export const ACTIONS: readonly SkillAction[] = [
  { id: 'chop_normal_tree', skill: 'woodcutting', name: 'Normal Tree', level: 1, seconds: 3, xp: 9, inputs: [], outputs: [{ item: 'normal_logs', qty: 1 }] },
  { id: 'chop_oak_tree', skill: 'woodcutting', name: 'Oak Tree', level: 10, seconds: 4, xp: 23, inputs: [], outputs: [{ item: 'oak_logs', qty: 1 }] },
  { id: 'chop_willow_tree', skill: 'woodcutting', name: 'Willow Tree', level: 25, seconds: 5, xp: 46, inputs: [], outputs: [{ item: 'willow_logs', qty: 1 }] },
  { id: 'chop_amberwood_tree', skill: 'woodcutting', name: 'Amberwood Tree', level: 35, seconds: 4, xp: 37, inputs: [], outputs: [{ item: 'amberwood_logs', qty: 1 }] },
  { id: 'chop_duskwood_tree', skill: 'woodcutting', name: 'Duskwood Tree', level: 40, seconds: 4, xp: 44, inputs: [], outputs: [{ item: 'duskwood_logs', qty: 1 }] },
  { id: 'chop_elderwood_tree', skill: 'woodcutting', name: 'Elderwood Tree', level: 50, seconds: 4, xp: 52, inputs: [], outputs: [{ item: 'elderwood_logs', qty: 1 }] },
  { id: 'chop_prismwood_tree', skill: 'woodcutting', name: 'Prismwood Tree', level: 64, seconds: 5, xp: 67, inputs: [], outputs: [{ item: 'prismwood_logs', qty: 1 }] },
  { id: 'chop_aetherbark_tree', skill: 'woodcutting', name: 'Aetherbark Tree', level: 76, seconds: 5, xp: 78, inputs: [], outputs: [{ item: 'aetherbark_logs', qty: 1 }] },
  { id: 'mine_copper', skill: 'mining', name: 'Copper Ore', level: 1, seconds: 3, xp: 6, inputs: [], outputs: [{ item: 'copper_ore', qty: 1 }] },
  { id: 'mine_tin', skill: 'mining', name: 'Tin Ore', level: 1, seconds: 3, xp: 6, inputs: [], outputs: [{ item: 'tin_ore', qty: 1 }] },
  { id: 'mine_iron', skill: 'mining', name: 'Iron Ore', level: 15, seconds: 4, xp: 19, inputs: [], outputs: [{ item: 'iron_ore', qty: 1 }] },
  { id: 'mine_silver', skill: 'mining', name: 'Silver Ore', level: 20, seconds: 3, xp: 15, inputs: [], outputs: [{ item: 'silver_ore', qty: 1 }] },
  { id: 'mine_gold', skill: 'mining', name: 'Gold Ore', level: 28, seconds: 4, xp: 19, inputs: [], outputs: [{ item: 'gold_ore', qty: 1 }] },
  { id: 'mine_coal', skill: 'mining', name: 'Coal', level: 30, seconds: 5, xp: 31, inputs: [], outputs: [{ item: 'coal', qty: 1 }] },
  { id: 'mine_mithril', skill: 'mining', name: 'Mithril Ore', level: 35, seconds: 4, xp: 37, inputs: [], outputs: [{ item: 'mithril_ore', qty: 1 }] },
  { id: 'mine_adamantite', skill: 'mining', name: 'Adamantite Ore', level: 40, seconds: 4, xp: 44, inputs: [], outputs: [{ item: 'adamantite_ore', qty: 1 }] },
  { id: 'mine_oricalcum', skill: 'mining', name: 'Oricalcum Ore', level: 50, seconds: 4, xp: 52, inputs: [], outputs: [{ item: 'oricalcum_ore', qty: 1 }] },
  { id: 'mine_titanite', skill: 'mining', name: 'Titanite Ore', level: 64, seconds: 5, xp: 67, inputs: [], outputs: [{ item: 'titanite_ore', qty: 1 }] },
  { id: 'mine_cinderite', skill: 'mining', name: 'Cinderite Ore', level: 76, seconds: 5, xp: 78, inputs: [], outputs: [{ item: 'cinderite_ore', qty: 1 }] },
  { id: 'smelt_bronze_bar', skill: 'smithing', name: 'Bronze Bar', level: 1, seconds: 3, xp: 3, inputs: [{ item: 'copper_ore', qty: 1 }, { item: 'tin_ore', qty: 1 }], outputs: [{ item: 'bronze_bar', qty: 1 }] },
  { id: 'smelt_iron_bar', skill: 'smithing', name: 'Iron Bar', level: 15, seconds: 4, xp: 6, inputs: [{ item: 'iron_ore', qty: 1 }], outputs: [{ item: 'iron_bar', qty: 1 }] },
  { id: 'smelt_silver_bar', skill: 'smithing', name: 'Silver Bar', level: 20, seconds: 5, xp: 8, inputs: [{ item: 'silver_ore', qty: 1 }], outputs: [{ item: 'silver_bar', qty: 1 }] },
  { id: 'smelt_gold_bar', skill: 'smithing', name: 'Gold Bar', level: 28, seconds: 5, xp: 10, inputs: [{ item: 'gold_ore', qty: 1 }], outputs: [{ item: 'gold_bar', qty: 1 }] },
  { id: 'smelt_steel_bar', skill: 'smithing', name: 'Steel Bar', level: 30, seconds: 5, xp: 12, inputs: [{ item: 'iron_ore', qty: 1 }, { item: 'coal', qty: 2 }], outputs: [{ item: 'steel_bar', qty: 1 }] },
  { id: 'smith_bronze_sword', skill: 'smithing', name: 'Bronze Sword', level: 3, seconds: 5, xp: 6, inputs: [{ item: 'bronze_bar', qty: 2 }], outputs: [{ item: 'bronze_sword', qty: 1 }] },
  { id: 'smith_bronze_dagger', skill: 'smithing', name: 'Bronze Dagger', level: 2, seconds: 4, xp: 4, inputs: [{ item: 'bronze_bar', qty: 1 }], outputs: [{ item: 'bronze_dagger', qty: 1 }] },
  { id: 'smith_bronze_mace', skill: 'smithing', name: 'Bronze Mace', level: 4, seconds: 6, xp: 9, inputs: [{ item: 'bronze_bar', qty: 3 }], outputs: [{ item: 'bronze_mace', qty: 1 }] },
  { id: 'smith_iron_sword', skill: 'smithing', name: 'Iron Sword', level: 18, seconds: 6, xp: 15, inputs: [{ item: 'iron_bar', qty: 2 }], outputs: [{ item: 'iron_sword', qty: 1 }] },
  { id: 'smith_iron_dagger', skill: 'smithing', name: 'Iron Dagger', level: 17, seconds: 5, xp: 9, inputs: [{ item: 'iron_bar', qty: 1 }], outputs: [{ item: 'iron_dagger', qty: 1 }] },
  { id: 'smith_iron_mace', skill: 'smithing', name: 'Iron Mace', level: 19, seconds: 7, xp: 22, inputs: [{ item: 'iron_bar', qty: 3 }], outputs: [{ item: 'iron_mace', qty: 1 }] },
  { id: 'smith_steel_sword', skill: 'smithing', name: 'Steel Sword', level: 33, seconds: 7, xp: 28, inputs: [{ item: 'steel_bar', qty: 2 }], outputs: [{ item: 'steel_sword', qty: 1 }] },
  { id: 'smith_steel_dagger', skill: 'smithing', name: 'Steel Dagger', level: 32, seconds: 6, xp: 18, inputs: [{ item: 'steel_bar', qty: 1 }], outputs: [{ item: 'steel_dagger', qty: 1 }] },
  { id: 'smith_steel_mace', skill: 'smithing', name: 'Steel Mace', level: 34, seconds: 8, xp: 43, inputs: [{ item: 'steel_bar', qty: 3 }], outputs: [{ item: 'steel_mace', qty: 1 }] },
  { id: 'smith_bronze_helmet', skill: 'smithing', name: 'Bronze Helmet', level: 3, seconds: 5, xp: 4, inputs: [{ item: 'bronze_bar', qty: 1 }], outputs: [{ item: 'bronze_helmet', qty: 1 }] },
  { id: 'smith_bronze_boots', skill: 'smithing', name: 'Bronze Boots', level: 4, seconds: 5, xp: 4, inputs: [{ item: 'bronze_bar', qty: 1 }], outputs: [{ item: 'bronze_boots', qty: 1 }] },
  { id: 'smith_bronze_gloves', skill: 'smithing', name: 'Bronze Gloves', level: 5, seconds: 5, xp: 4, inputs: [{ item: 'bronze_bar', qty: 1 }], outputs: [{ item: 'bronze_gloves', qty: 1 }] },
  { id: 'smith_bronze_shield', skill: 'smithing', name: 'Bronze Shield', level: 6, seconds: 6, xp: 6, inputs: [{ item: 'bronze_bar', qty: 2 }], outputs: [{ item: 'bronze_shield', qty: 1 }] },
  { id: 'smith_bronze_legs', skill: 'smithing', name: 'Bronze Legs', level: 7, seconds: 6, xp: 6, inputs: [{ item: 'bronze_bar', qty: 2 }], outputs: [{ item: 'bronze_legs', qty: 1 }] },
  { id: 'smith_bronze_body', skill: 'smithing', name: 'Bronze Body', level: 8, seconds: 7, xp: 9, inputs: [{ item: 'bronze_bar', qty: 3 }], outputs: [{ item: 'bronze_body', qty: 1 }] },
  { id: 'smith_iron_helmet', skill: 'smithing', name: 'Iron Helmet', level: 18, seconds: 6, xp: 9, inputs: [{ item: 'iron_bar', qty: 1 }], outputs: [{ item: 'iron_helmet', qty: 1 }] },
  { id: 'smith_iron_boots', skill: 'smithing', name: 'Iron Boots', level: 19, seconds: 6, xp: 9, inputs: [{ item: 'iron_bar', qty: 1 }], outputs: [{ item: 'iron_boots', qty: 1 }] },
  { id: 'smith_iron_gloves', skill: 'smithing', name: 'Iron Gloves', level: 20, seconds: 6, xp: 9, inputs: [{ item: 'iron_bar', qty: 1 }], outputs: [{ item: 'iron_gloves', qty: 1 }] },
  { id: 'smith_iron_shield', skill: 'smithing', name: 'Iron Shield', level: 21, seconds: 7, xp: 15, inputs: [{ item: 'iron_bar', qty: 2 }], outputs: [{ item: 'iron_shield', qty: 1 }] },
  { id: 'smith_iron_legs', skill: 'smithing', name: 'Iron Legs', level: 22, seconds: 7, xp: 15, inputs: [{ item: 'iron_bar', qty: 2 }], outputs: [{ item: 'iron_legs', qty: 1 }] },
  { id: 'smith_iron_body', skill: 'smithing', name: 'Iron Body', level: 23, seconds: 8, xp: 22, inputs: [{ item: 'iron_bar', qty: 3 }], outputs: [{ item: 'iron_body', qty: 1 }] },
  { id: 'smith_steel_helmet', skill: 'smithing', name: 'Steel Helmet', level: 33, seconds: 7, xp: 18, inputs: [{ item: 'steel_bar', qty: 1 }], outputs: [{ item: 'steel_helmet', qty: 1 }] },
  { id: 'smith_steel_boots', skill: 'smithing', name: 'Steel Boots', level: 34, seconds: 7, xp: 18, inputs: [{ item: 'steel_bar', qty: 1 }], outputs: [{ item: 'steel_boots', qty: 1 }] },
  { id: 'smith_steel_gloves', skill: 'smithing', name: 'Steel Gloves', level: 35, seconds: 7, xp: 18, inputs: [{ item: 'steel_bar', qty: 1 }], outputs: [{ item: 'steel_gloves', qty: 1 }] },
  { id: 'smith_steel_shield', skill: 'smithing', name: 'Steel Shield', level: 36, seconds: 8, xp: 29, inputs: [{ item: 'steel_bar', qty: 2 }], outputs: [{ item: 'steel_shield', qty: 1 }] },
  { id: 'smith_steel_legs', skill: 'smithing', name: 'Steel Legs', level: 37, seconds: 8, xp: 29, inputs: [{ item: 'steel_bar', qty: 2 }], outputs: [{ item: 'steel_legs', qty: 1 }] },
  { id: 'smith_steel_body', skill: 'smithing', name: 'Steel Body', level: 38, seconds: 9, xp: 43, inputs: [{ item: 'steel_bar', qty: 3 }], outputs: [{ item: 'steel_body', qty: 1 }] },
  { id: 'smelt_mithril_bar', skill: 'smithing', name: 'Mithril Bar', level: 35, seconds: 5, xp: 19, inputs: [{ item: 'mithril_ore', qty: 1 }], outputs: [{ item: 'mithril_bar', qty: 1 }] },
  { id: 'smelt_adamantite_bar', skill: 'smithing', name: 'Adamantite Bar', level: 40, seconds: 5, xp: 22, inputs: [{ item: 'adamantite_ore', qty: 1 }], outputs: [{ item: 'adamantite_bar', qty: 1 }] },
  { id: 'smelt_oricalcum_bar', skill: 'smithing', name: 'Oricalcum Bar', level: 50, seconds: 5, xp: 26, inputs: [{ item: 'oricalcum_ore', qty: 1 }], outputs: [{ item: 'oricalcum_bar', qty: 1 }] },
  { id: 'smelt_titanite_bar', skill: 'smithing', name: 'Titanite Bar', level: 64, seconds: 5, xp: 34, inputs: [{ item: 'titanite_ore', qty: 1 }], outputs: [{ item: 'titanite_bar', qty: 1 }] },
  { id: 'smelt_cinderite_bar', skill: 'smithing', name: 'Cinderite Bar', level: 76, seconds: 5, xp: 39, inputs: [{ item: 'cinderite_ore', qty: 1 }], outputs: [{ item: 'cinderite_bar', qty: 1 }] },
  { id: 'smith_mithril_sword', skill: 'smithing', name: 'Mithril Sword', level: 38, seconds: 7, xp: 43, inputs: [{ item: 'mithril_bar', qty: 2 }], outputs: [{ item: 'mithril_sword', qty: 1 }] },
  { id: 'smith_mithril_dagger', skill: 'smithing', name: 'Mithril Dagger', level: 37, seconds: 6, xp: 27, inputs: [{ item: 'mithril_bar', qty: 1 }], outputs: [{ item: 'mithril_dagger', qty: 1 }] },
  { id: 'smith_mithril_mace', skill: 'smithing', name: 'Mithril Mace', level: 39, seconds: 8, xp: 66, inputs: [{ item: 'mithril_bar', qty: 3 }], outputs: [{ item: 'mithril_mace', qty: 1 }] },
  { id: 'smith_mithril_helmet', skill: 'smithing', name: 'Mithril Helmet', level: 38, seconds: 7, xp: 27, inputs: [{ item: 'mithril_bar', qty: 1 }], outputs: [{ item: 'mithril_helmet', qty: 1 }] },
  { id: 'smith_mithril_boots', skill: 'smithing', name: 'Mithril Boots', level: 39, seconds: 7, xp: 27, inputs: [{ item: 'mithril_bar', qty: 1 }], outputs: [{ item: 'mithril_boots', qty: 1 }] },
  { id: 'smith_mithril_gloves', skill: 'smithing', name: 'Mithril Gloves', level: 40, seconds: 7, xp: 27, inputs: [{ item: 'mithril_bar', qty: 1 }], outputs: [{ item: 'mithril_gloves', qty: 1 }] },
  { id: 'smith_mithril_shield', skill: 'smithing', name: 'Mithril Shield', level: 41, seconds: 8, xp: 44, inputs: [{ item: 'mithril_bar', qty: 2 }], outputs: [{ item: 'mithril_shield', qty: 1 }] },
  { id: 'smith_mithril_legs', skill: 'smithing', name: 'Mithril Legs', level: 42, seconds: 8, xp: 44, inputs: [{ item: 'mithril_bar', qty: 2 }], outputs: [{ item: 'mithril_legs', qty: 1 }] },
  { id: 'smith_mithril_body', skill: 'smithing', name: 'Mithril Body', level: 43, seconds: 9, xp: 67, inputs: [{ item: 'mithril_bar', qty: 3 }], outputs: [{ item: 'mithril_body', qty: 1 }] },
  { id: 'smith_adamantite_sword', skill: 'smithing', name: 'Adamantite Sword', level: 43, seconds: 8, xp: 59, inputs: [{ item: 'adamantite_bar', qty: 2 }], outputs: [{ item: 'adamantite_sword', qty: 1 }] },
  { id: 'smith_adamantite_dagger', skill: 'smithing', name: 'Adamantite Dagger', level: 42, seconds: 7, xp: 37, inputs: [{ item: 'adamantite_bar', qty: 1 }], outputs: [{ item: 'adamantite_dagger', qty: 1 }] },
  { id: 'smith_adamantite_mace', skill: 'smithing', name: 'Adamantite Mace', level: 44, seconds: 9, xp: 90, inputs: [{ item: 'adamantite_bar', qty: 3 }], outputs: [{ item: 'adamantite_mace', qty: 1 }] },
  { id: 'smith_adamantite_helmet', skill: 'smithing', name: 'Adamantite Helmet', level: 43, seconds: 8, xp: 37, inputs: [{ item: 'adamantite_bar', qty: 1 }], outputs: [{ item: 'adamantite_helmet', qty: 1 }] },
  { id: 'smith_adamantite_boots', skill: 'smithing', name: 'Adamantite Boots', level: 44, seconds: 8, xp: 37, inputs: [{ item: 'adamantite_bar', qty: 1 }], outputs: [{ item: 'adamantite_boots', qty: 1 }] },
  { id: 'smith_adamantite_gloves', skill: 'smithing', name: 'Adamantite Gloves', level: 45, seconds: 8, xp: 37, inputs: [{ item: 'adamantite_bar', qty: 1 }], outputs: [{ item: 'adamantite_gloves', qty: 1 }] },
  { id: 'smith_adamantite_shield', skill: 'smithing', name: 'Adamantite Shield', level: 46, seconds: 9, xp: 60, inputs: [{ item: 'adamantite_bar', qty: 2 }], outputs: [{ item: 'adamantite_shield', qty: 1 }] },
  { id: 'smith_adamantite_legs', skill: 'smithing', name: 'Adamantite Legs', level: 47, seconds: 9, xp: 61, inputs: [{ item: 'adamantite_bar', qty: 2 }], outputs: [{ item: 'adamantite_legs', qty: 1 }] },
  { id: 'smith_adamantite_body', skill: 'smithing', name: 'Adamantite Body', level: 48, seconds: 10, xp: 91, inputs: [{ item: 'adamantite_bar', qty: 3 }], outputs: [{ item: 'adamantite_body', qty: 1 }] },
  { id: 'smith_oricalcum_sword', skill: 'smithing', name: 'Oricalcum Sword', level: 53, seconds: 9, xp: 78, inputs: [{ item: 'oricalcum_bar', qty: 2 }], outputs: [{ item: 'oricalcum_sword', qty: 1 }] },
  { id: 'smith_oricalcum_dagger', skill: 'smithing', name: 'Oricalcum Dagger', level: 52, seconds: 8, xp: 48, inputs: [{ item: 'oricalcum_bar', qty: 1 }], outputs: [{ item: 'oricalcum_dagger', qty: 1 }] },
  { id: 'smith_oricalcum_mace', skill: 'smithing', name: 'Oricalcum Mace', level: 54, seconds: 10, xp: 117, inputs: [{ item: 'oricalcum_bar', qty: 3 }], outputs: [{ item: 'oricalcum_mace', qty: 1 }] },
  { id: 'smith_oricalcum_helmet', skill: 'smithing', name: 'Oricalcum Helmet', level: 53, seconds: 9, xp: 49, inputs: [{ item: 'oricalcum_bar', qty: 1 }], outputs: [{ item: 'oricalcum_helmet', qty: 1 }] },
  { id: 'smith_oricalcum_boots', skill: 'smithing', name: 'Oricalcum Boots', level: 54, seconds: 9, xp: 49, inputs: [{ item: 'oricalcum_bar', qty: 1 }], outputs: [{ item: 'oricalcum_boots', qty: 1 }] },
  { id: 'smith_oricalcum_gloves', skill: 'smithing', name: 'Oricalcum Gloves', level: 55, seconds: 9, xp: 49, inputs: [{ item: 'oricalcum_bar', qty: 1 }], outputs: [{ item: 'oricalcum_gloves', qty: 1 }] },
  { id: 'smith_oricalcum_shield', skill: 'smithing', name: 'Oricalcum Shield', level: 56, seconds: 10, xp: 79, inputs: [{ item: 'oricalcum_bar', qty: 2 }], outputs: [{ item: 'oricalcum_shield', qty: 1 }] },
  { id: 'smith_oricalcum_legs', skill: 'smithing', name: 'Oricalcum Legs', level: 57, seconds: 10, xp: 79, inputs: [{ item: 'oricalcum_bar', qty: 2 }], outputs: [{ item: 'oricalcum_legs', qty: 1 }] },
  { id: 'smith_oricalcum_body', skill: 'smithing', name: 'Oricalcum Body', level: 58, seconds: 11, xp: 120, inputs: [{ item: 'oricalcum_bar', qty: 3 }], outputs: [{ item: 'oricalcum_body', qty: 1 }] },
  { id: 'smith_titanite_sword', skill: 'smithing', name: 'Titanite Sword', level: 67, seconds: 10, xp: 100, inputs: [{ item: 'titanite_bar', qty: 2 }], outputs: [{ item: 'titanite_sword', qty: 1 }] },
  { id: 'smith_titanite_dagger', skill: 'smithing', name: 'Titanite Dagger', level: 66, seconds: 9, xp: 62, inputs: [{ item: 'titanite_bar', qty: 1 }], outputs: [{ item: 'titanite_dagger', qty: 1 }] },
  { id: 'smith_titanite_mace', skill: 'smithing', name: 'Titanite Mace', level: 68, seconds: 11, xp: 150, inputs: [{ item: 'titanite_bar', qty: 3 }], outputs: [{ item: 'titanite_mace', qty: 1 }] },
  { id: 'smith_titanite_helmet', skill: 'smithing', name: 'Titanite Helmet', level: 67, seconds: 10, xp: 62, inputs: [{ item: 'titanite_bar', qty: 1 }], outputs: [{ item: 'titanite_helmet', qty: 1 }] },
  { id: 'smith_titanite_boots', skill: 'smithing', name: 'Titanite Boots', level: 68, seconds: 10, xp: 63, inputs: [{ item: 'titanite_bar', qty: 1 }], outputs: [{ item: 'titanite_boots', qty: 1 }] },
  { id: 'smith_titanite_gloves', skill: 'smithing', name: 'Titanite Gloves', level: 69, seconds: 10, xp: 63, inputs: [{ item: 'titanite_bar', qty: 1 }], outputs: [{ item: 'titanite_gloves', qty: 1 }] },
  { id: 'smith_titanite_shield', skill: 'smithing', name: 'Titanite Shield', level: 70, seconds: 11, xp: 101, inputs: [{ item: 'titanite_bar', qty: 2 }], outputs: [{ item: 'titanite_shield', qty: 1 }] },
  { id: 'smith_titanite_legs', skill: 'smithing', name: 'Titanite Legs', level: 71, seconds: 11, xp: 101, inputs: [{ item: 'titanite_bar', qty: 2 }], outputs: [{ item: 'titanite_legs', qty: 1 }] },
  { id: 'smith_titanite_body', skill: 'smithing', name: 'Titanite Body', level: 72, seconds: 12, xp: 153, inputs: [{ item: 'titanite_bar', qty: 3 }], outputs: [{ item: 'titanite_body', qty: 1 }] },
  { id: 'smith_cinderite_sword', skill: 'smithing', name: 'Cinderite Sword', level: 79, seconds: 11, xp: 122, inputs: [{ item: 'cinderite_bar', qty: 2 }], outputs: [{ item: 'cinderite_sword', qty: 1 }] },
  { id: 'smith_cinderite_dagger', skill: 'smithing', name: 'Cinderite Dagger', level: 78, seconds: 10, xp: 76, inputs: [{ item: 'cinderite_bar', qty: 1 }], outputs: [{ item: 'cinderite_dagger', qty: 1 }] },
  { id: 'smith_cinderite_mace', skill: 'smithing', name: 'Cinderite Mace', level: 80, seconds: 12, xp: 185, inputs: [{ item: 'cinderite_bar', qty: 3 }], outputs: [{ item: 'cinderite_mace', qty: 1 }] },
  { id: 'smith_cinderite_helmet', skill: 'smithing', name: 'Cinderite Helmet', level: 79, seconds: 11, xp: 77, inputs: [{ item: 'cinderite_bar', qty: 1 }], outputs: [{ item: 'cinderite_helmet', qty: 1 }] },
  { id: 'smith_cinderite_boots', skill: 'smithing', name: 'Cinderite Boots', level: 80, seconds: 11, xp: 77, inputs: [{ item: 'cinderite_bar', qty: 1 }], outputs: [{ item: 'cinderite_boots', qty: 1 }] },
  { id: 'smith_cinderite_gloves', skill: 'smithing', name: 'Cinderite Gloves', level: 81, seconds: 11, xp: 77, inputs: [{ item: 'cinderite_bar', qty: 1 }], outputs: [{ item: 'cinderite_gloves', qty: 1 }] },
  { id: 'smith_cinderite_shield', skill: 'smithing', name: 'Cinderite Shield', level: 82, seconds: 12, xp: 124, inputs: [{ item: 'cinderite_bar', qty: 2 }], outputs: [{ item: 'cinderite_shield', qty: 1 }] },
  { id: 'smith_cinderite_legs', skill: 'smithing', name: 'Cinderite Legs', level: 83, seconds: 12, xp: 125, inputs: [{ item: 'cinderite_bar', qty: 2 }], outputs: [{ item: 'cinderite_legs', qty: 1 }] },
  { id: 'smith_cinderite_body', skill: 'smithing', name: 'Cinderite Body', level: 84, seconds: 13, xp: 188, inputs: [{ item: 'cinderite_bar', qty: 3 }], outputs: [{ item: 'cinderite_body', qty: 1 }] },
  { id: 'bury_bones', skill: 'prayer', name: 'Bury Bones', level: 1, seconds: 2, xp: 5, inputs: [{ item: 'bones', qty: 1 }], outputs: [] },
  { id: 'fish_carp', skill: 'fishing', name: 'Carp', level: 1, seconds: 3, xp: 5, group: 'pond', inputs: [], outputs: [{ item: 'raw_carp', qty: 1 }] },
  { id: 'fish_tench', skill: 'fishing', name: 'Tench', level: 12, seconds: 4, xp: 12, group: 'pond', inputs: [], outputs: [{ item: 'raw_tench', qty: 1 }] },
  { id: 'fish_eel', skill: 'fishing', name: 'Eel', level: 22, seconds: 5, xp: 23, group: 'pond', inputs: [], outputs: [{ item: 'raw_eel', qty: 1 }] },
  { id: 'fish_trout', skill: 'fishing', name: 'Trout', level: 15, seconds: 4, xp: 17, group: 'river', inputs: [], outputs: [{ item: 'raw_trout', qty: 1 }] },
  { id: 'fish_salmon', skill: 'fishing', name: 'Salmon', level: 25, seconds: 5, xp: 30, group: 'river', inputs: [], outputs: [{ item: 'raw_salmon', qty: 1 }] },
  { id: 'fish_pike', skill: 'fishing', name: 'Pike', level: 35, seconds: 6, xp: 47, group: 'river', inputs: [], outputs: [{ item: 'raw_pike', qty: 1 }] },
  { id: 'fish_shrimp', skill: 'fishing', name: 'Shrimp', level: 1, seconds: 3, xp: 5, group: 'coast', inputs: [], outputs: [{ item: 'raw_shrimp', qty: 1 }] },
  { id: 'fish_sardine', skill: 'fishing', name: 'Sardine', level: 8, seconds: 3, xp: 9, group: 'coast', inputs: [], outputs: [{ item: 'raw_sardine', qty: 1 }] },
  { id: 'fish_herring', skill: 'fishing', name: 'Herring', level: 15, seconds: 4, xp: 15, group: 'coast', inputs: [], outputs: [{ item: 'raw_herring', qty: 1 }] },
  { id: 'fish_crab', skill: 'fishing', name: 'Crab', level: 25, seconds: 5, xp: 28, group: 'coast', inputs: [], outputs: [{ item: 'raw_crab', qty: 1 }] },
  { id: 'fish_lobster', skill: 'fishing', name: 'Lobster', level: 40, seconds: 6, xp: 56, group: 'coast', inputs: [], outputs: [{ item: 'raw_lobster', qty: 1 }] },
  { id: 'fish_tuna', skill: 'fishing', name: 'Tuna', level: 35, seconds: 6, xp: 51, group: 'ocean', inputs: [], outputs: [{ item: 'raw_tuna', qty: 1 }] },
  { id: 'fish_swordfish', skill: 'fishing', name: 'Swordfish', level: 50, seconds: 7, xp: 84, group: 'ocean', inputs: [], outputs: [{ item: 'raw_swordfish', qty: 1 }] },
  { id: 'fish_king_crab', skill: 'fishing', name: 'King Crab', level: 60, seconds: 8, xp: 115, group: 'ocean', inputs: [], outputs: [{ item: 'raw_king_crab', qty: 1 }] },
  { id: 'fish_shark', skill: 'fishing', name: 'Shark', level: 70, seconds: 9, xp: 148, group: 'ocean', inputs: [], outputs: [{ item: 'raw_shark', qty: 1 }] },
  { id: 'cook_carp', skill: 'cooking', name: 'Carp', level: 1, seconds: 3, xp: 2, group: 'fish', inputs: [{ item: 'raw_carp', qty: 1 }], outputs: [{ item: 'cooked_carp', qty: 1 }] },
  { id: 'cook_tench', skill: 'cooking', name: 'Tench', level: 12, seconds: 3, xp: 4, group: 'fish', inputs: [{ item: 'raw_tench', qty: 1 }], outputs: [{ item: 'cooked_tench', qty: 1 }] },
  { id: 'cook_eel', skill: 'cooking', name: 'Eel', level: 22, seconds: 3, xp: 8, group: 'fish', inputs: [{ item: 'raw_eel', qty: 1 }], outputs: [{ item: 'cooked_eel', qty: 1 }] },
  { id: 'cook_trout', skill: 'cooking', name: 'Trout', level: 15, seconds: 3, xp: 6, group: 'fish', inputs: [{ item: 'raw_trout', qty: 1 }], outputs: [{ item: 'cooked_trout', qty: 1 }] },
  { id: 'cook_salmon', skill: 'cooking', name: 'Salmon', level: 25, seconds: 3, xp: 10, group: 'fish', inputs: [{ item: 'raw_salmon', qty: 1 }], outputs: [{ item: 'cooked_salmon', qty: 1 }] },
  { id: 'cook_pike', skill: 'cooking', name: 'Pike', level: 35, seconds: 3, xp: 16, group: 'fish', inputs: [{ item: 'raw_pike', qty: 1 }], outputs: [{ item: 'cooked_pike', qty: 1 }] },
  { id: 'cook_shrimp', skill: 'cooking', name: 'Shrimp', level: 1, seconds: 3, xp: 2, group: 'fish', inputs: [{ item: 'raw_shrimp', qty: 1 }], outputs: [{ item: 'cooked_shrimp', qty: 1 }] },
  { id: 'cook_sardine', skill: 'cooking', name: 'Sardine', level: 8, seconds: 3, xp: 3, group: 'fish', inputs: [{ item: 'raw_sardine', qty: 1 }], outputs: [{ item: 'cooked_sardine', qty: 1 }] },
  { id: 'cook_herring', skill: 'cooking', name: 'Herring', level: 15, seconds: 3, xp: 5, group: 'fish', inputs: [{ item: 'raw_herring', qty: 1 }], outputs: [{ item: 'cooked_herring', qty: 1 }] },
  { id: 'cook_crab', skill: 'cooking', name: 'Crab', level: 25, seconds: 3, xp: 10, group: 'fish', inputs: [{ item: 'raw_crab', qty: 1 }], outputs: [{ item: 'cooked_crab', qty: 1 }] },
  { id: 'cook_lobster', skill: 'cooking', name: 'Lobster', level: 40, seconds: 3, xp: 20, group: 'fish', inputs: [{ item: 'raw_lobster', qty: 1 }], outputs: [{ item: 'cooked_lobster', qty: 1 }] },
  { id: 'cook_tuna', skill: 'cooking', name: 'Tuna', level: 35, seconds: 3, xp: 18, group: 'fish', inputs: [{ item: 'raw_tuna', qty: 1 }], outputs: [{ item: 'cooked_tuna', qty: 1 }] },
  { id: 'cook_swordfish', skill: 'cooking', name: 'Swordfish', level: 50, seconds: 3, xp: 29, group: 'fish', inputs: [{ item: 'raw_swordfish', qty: 1 }], outputs: [{ item: 'cooked_swordfish', qty: 1 }] },
  { id: 'cook_king_crab', skill: 'cooking', name: 'King Crab', level: 60, seconds: 3, xp: 40, group: 'fish', inputs: [{ item: 'raw_king_crab', qty: 1 }], outputs: [{ item: 'cooked_king_crab', qty: 1 }] },
  { id: 'cook_rat_meat', skill: 'cooking', name: 'Rat Meat', level: 5, seconds: 3, xp: 3, group: 'meat', inputs: [{ item: 'raw_rat_meat', qty: 1 }], outputs: [{ item: 'cooked_rat_meat', qty: 1 }] },
  { id: 'cook_beef', skill: 'cooking', name: 'Beef', level: 10, seconds: 3, xp: 4, group: 'meat', inputs: [{ item: 'raw_beef', qty: 1 }], outputs: [{ item: 'cooked_beef', qty: 1 }] },
  { id: 'cook_crab_meat', skill: 'cooking', name: 'Crab Meat', level: 45, seconds: 3, xp: 24, group: 'meat', inputs: [{ item: 'raw_crab_meat', qty: 1 }], outputs: [{ item: 'cooked_crab_meat', qty: 1 }] },
  { id: 'cook_shark', skill: 'cooking', name: 'Shark', level: 70, seconds: 3, xp: 52, group: 'fish', inputs: [{ item: 'raw_shark', qty: 1 }], outputs: [{ item: 'cooked_shark', qty: 1 }] },
  { id: 'pickpocket_villager', skill: 'thieving', name: 'Villager', level: 1, seconds: 2, xp: 4, risk: 0.3, inputs: [], outputs: [{ item: 'coins', qty: 6 }] },
  { id: 'pickpocket_farmer', skill: 'thieving', name: 'Farmer', level: 10, seconds: 3, xp: 11, risk: 0.35, inputs: [], outputs: [{ item: 'coins', qty: 14 }] },
  { id: 'open_rusty_chest', skill: 'thieving', name: 'Rusty Chest', level: 15, seconds: 4, xp: 20, risk: 0.35, inputs: [], outputs: [{ item: 'coins', qty: 20 }, { item: 'copper_ore', qty: 2 }] },
  { id: 'pickpocket_merchant', skill: 'thieving', name: 'Merchant', level: 20, seconds: 3, xp: 22, risk: 0.4, inputs: [], outputs: [{ item: 'coins', qty: 30 }] },
  { id: 'pickpocket_guard', skill: 'thieving', name: 'Guard', level: 32, seconds: 4, xp: 38, risk: 0.45, inputs: [], outputs: [{ item: 'coins', qty: 55 }] },
  { id: 'open_ironbound_chest', skill: 'thieving', name: 'Ironbound Chest', level: 40, seconds: 5, xp: 57, risk: 0.45, inputs: [], outputs: [{ item: 'coins', qty: 70 }, { item: 'iron_ore', qty: 2 }] },
  { id: 'pickpocket_noble', skill: 'thieving', name: 'Noble', level: 45, seconds: 4, xp: 65, risk: 0.5, inputs: [], outputs: [{ item: 'coins', qty: 100 }] },
  { id: 'pickpocket_knight', skill: 'thieving', name: 'Knight', level: 60, seconds: 5, xp: 102, risk: 0.5, inputs: [], outputs: [{ item: 'coins', qty: 160 }] },
  { id: 'mine_rune_essence', skill: 'mining', name: 'Rune Essence', level: 1, seconds: 3, xp: 4, inputs: [], outputs: [{ item: 'rune_essence', qty: 1 }] },
  { id: 'craft_air_rune', skill: 'runecrafting', name: 'Air Rune', level: 1, seconds: 2, xp: 5, inputs: [{ item: 'rune_essence', qty: 1 }], outputs: [{ item: 'air_rune', qty: 2 }] },
  { id: 'craft_water_rune', skill: 'runecrafting', name: 'Water Rune', level: 5, seconds: 2, xp: 8, inputs: [{ item: 'rune_essence', qty: 1 }], outputs: [{ item: 'water_rune', qty: 2 }] },
  { id: 'craft_earth_rune', skill: 'runecrafting', name: 'Earth Rune', level: 9, seconds: 2, xp: 12, inputs: [{ item: 'rune_essence', qty: 1 }], outputs: [{ item: 'earth_rune', qty: 2 }] },
  { id: 'craft_fire_rune', skill: 'runecrafting', name: 'Fire Rune', level: 14, seconds: 2, xp: 17, inputs: [{ item: 'rune_essence', qty: 1 }], outputs: [{ item: 'fire_rune', qty: 2 }] },
  { id: 'craft_silver_ring', skill: 'crafting', name: 'Silver Ring', level: 1, seconds: 2, xp: 10, group: 'materials', inputs: [{ item: 'silver_bar', qty: 1 }], outputs: [{ item: 'silver_ring', qty: 1 }] },
  { id: 'craft_silver_necklace', skill: 'crafting', name: 'Silver Necklace', level: 1, seconds: 2, xp: 10, group: 'materials', inputs: [{ item: 'silver_bar', qty: 1 }], outputs: [{ item: 'silver_necklace', qty: 1 }] },
  { id: 'craft_silver_key', skill: 'crafting', name: 'Silver Key', level: 1, seconds: 2, xp: 10, group: 'materials', inputs: [{ item: 'silver_bar', qty: 1 }], outputs: [{ item: 'silver_key', qty: 1 }] },
  { id: 'craft_leather', skill: 'crafting', name: 'Leather', level: 1, seconds: 2, xp: 3, group: 'materials', inputs: [{ item: 'cowhide', qty: 1 }], outputs: [{ item: 'leather', qty: 1 }] },
  { id: 'craft_plank', skill: 'crafting', name: 'Plank', level: 1, seconds: 3, xp: 9, group: 'planks', inputs: [{ item: 'normal_logs', qty: 2 }], outputs: [{ item: 'plank', qty: 1 }] },
  { id: 'craft_oak_plank', skill: 'crafting', name: 'Oak Plank', level: 10, seconds: 4, xp: 23, group: 'planks', inputs: [{ item: 'oak_logs', qty: 2 }], outputs: [{ item: 'oak_plank', qty: 1 }] },
  { id: 'craft_willow_plank', skill: 'crafting', name: 'Willow Plank', level: 25, seconds: 5, xp: 46, group: 'planks', inputs: [{ item: 'willow_logs', qty: 2 }], outputs: [{ item: 'willow_plank', qty: 1 }] },
  { id: 'craft_amberwood_plank', skill: 'crafting', name: 'Amberwood Plank', level: 35, seconds: 4, xp: 37, group: 'planks', inputs: [{ item: 'amberwood_logs', qty: 2 }], outputs: [{ item: 'amberwood_plank', qty: 1 }] },
  { id: 'craft_duskwood_plank', skill: 'crafting', name: 'Duskwood Plank', level: 40, seconds: 4, xp: 44, group: 'planks', inputs: [{ item: 'duskwood_logs', qty: 2 }], outputs: [{ item: 'duskwood_plank', qty: 1 }] },
  { id: 'craft_elderwood_plank', skill: 'crafting', name: 'Elderwood Plank', level: 50, seconds: 4, xp: 52, group: 'planks', inputs: [{ item: 'elderwood_logs', qty: 2 }], outputs: [{ item: 'elderwood_plank', qty: 1 }] },
  { id: 'craft_prismwood_plank', skill: 'crafting', name: 'Prismwood Plank', level: 64, seconds: 5, xp: 67, group: 'planks', inputs: [{ item: 'prismwood_logs', qty: 2 }], outputs: [{ item: 'prismwood_plank', qty: 1 }] },
  { id: 'craft_aetherbark_plank', skill: 'crafting', name: 'Aetherbark Plank', level: 76, seconds: 5, xp: 78, group: 'planks', inputs: [{ item: 'aetherbark_logs', qty: 2 }], outputs: [{ item: 'aetherbark_plank', qty: 1 }] },
  { id: 'dig_1_1', skill: 'archaeology', name: 'Relic 1-1', level: 1, seconds: 5, xp: 5, group: 'site_1', inputs: [], outputs: [{ item: 'relic_1_1', qty: 1 }] },
  { id: 'dig_1_2', skill: 'archaeology', name: 'Relic 1-2', level: 8, seconds: 6, xp: 14, group: 'site_1', inputs: [], outputs: [{ item: 'relic_1_2', qty: 1 }] },
  { id: 'dig_1_3', skill: 'archaeology', name: 'Relic 1-3', level: 16, seconds: 7, xp: 25, group: 'site_1', inputs: [], outputs: [{ item: 'relic_1_3', qty: 1 }] },
  { id: 'dig_2_1', skill: 'archaeology', name: 'Relic 2-1', level: 20, seconds: 6, xp: 32, group: 'site_2', inputs: [], outputs: [{ item: 'relic_2_1', qty: 1 }] },
  { id: 'dig_2_2', skill: 'archaeology', name: 'Relic 2-2', level: 28, seconds: 7, xp: 43, group: 'site_2', inputs: [], outputs: [{ item: 'relic_2_2', qty: 1 }] },
  { id: 'dig_2_3', skill: 'archaeology', name: 'Relic 2-3', level: 36, seconds: 8, xp: 57, group: 'site_2', inputs: [], outputs: [{ item: 'relic_2_3', qty: 1 }] },
  { id: 'dig_3_1', skill: 'archaeology', name: 'Relic 3-1', level: 40, seconds: 7, xp: 65, group: 'site_3', inputs: [], outputs: [{ item: 'relic_3_1', qty: 1 }] },
  { id: 'dig_3_2', skill: 'archaeology', name: 'Relic 3-2', level: 48, seconds: 8, xp: 79, group: 'site_3', inputs: [], outputs: [{ item: 'relic_3_2', qty: 1 }] },
  { id: 'dig_3_3', skill: 'archaeology', name: 'Relic 3-3', level: 56, seconds: 9, xp: 95, group: 'site_3', inputs: [], outputs: [{ item: 'relic_3_3', qty: 1 }] },
  { id: 'dig_4_1', skill: 'archaeology', name: 'Relic 4-1', level: 60, seconds: 8, xp: 104, group: 'site_4', inputs: [], outputs: [{ item: 'relic_4_1', qty: 1 }] },
  { id: 'dig_4_2', skill: 'archaeology', name: 'Relic 4-2', level: 70, seconds: 9, xp: 125, group: 'site_4', inputs: [], outputs: [{ item: 'relic_4_2', qty: 1 }] },
  { id: 'dig_4_3', skill: 'archaeology', name: 'Relic 4-3', level: 80, seconds: 10, xp: 148, group: 'site_4', inputs: [], outputs: [{ item: 'relic_4_3', qty: 1 }] },
  ...tierActions(),
];

/** Skills whose page shows one group of actions at a time, such as the four fishing areas (D51), the Crafting and Cooking tabs (D86). Smithing keeps its own metal tabs (D31). */
export const ACTION_GROUPS: Record<string, readonly { id: string; name: string }[]> = {
  /** Crafting by what is used (D86): all planks, the other materials, and cloth (no cloth recipe yet; Tattered Cloth is only dropped). */
  crafting: [
    { id: 'planks', name: 'Planks' },
    { id: 'materials', name: 'Materials' },
    { id: 'cloth', name: 'Cloth' },
  ],
  /** Cooking by what is cooked (D86): fish, and meat (no recipe yet). */
  cooking: [
    { id: 'fish', name: 'Fish' },
    { id: 'meat', name: 'Meat' },
  ],
  fishing: [
    { id: 'pond', name: 'Pond' },
    { id: 'river', name: 'River' },
    { id: 'coast', name: 'Coast' },
    { id: 'ocean', name: 'Ocean' },
  ],
  archaeology: [
    { id: 'site_1', name: 'Dig Site 1' },
    { id: 'site_2', name: 'Dig Site 2' },
    { id: 'site_3', name: 'Dig Site 3' },
    { id: 'site_4', name: 'Dig Site 4' },
  ],
};

/** The failure chance of a risky action for a skill level (D52): it falls THIEVING_FAIL_DROP_PER_LEVEL per level above the requirement, but never below THIEVING_MIN_FAIL. */
export function failChance(a: SkillAction, level: number): number {
  if (a.risk === undefined) return 0;
  return Math.max(FAIL_MIN, a.risk - FAIL_DROP_PER_LEVEL * Math.max(0, level - a.level));
}

/**
 * The chance a cook comes out twice (D111): PERFECT_COOK_BASE at the recipe's own level, growing with every level
 * above it, capped at PERFECT_COOK_MAX. Nothing but Cooking has one, so every other action returns 0.
 */
export function perfectCookChance(a: SkillAction, level: number): number {
  if (a.skill !== 'cooking') return 0;
  return Math.min(PERFECT_COOK_MAX, PERFECT_COOK_BASE + PERFECT_COOK_PER_LEVEL * Math.max(0, level - a.level));
}

export const ACTION_BY_ID: Record<string, SkillAction> = Object.fromEntries(ACTIONS.map((a) => [a.id, a]));

/** The metals smithing is sorted by, lowest first (D31). Each has a bar; the smithing page shows one metal at a time. */
export const METALS: readonly string[] = ['bronze', 'iron', 'silver', 'gold', 'steel', 'mithril', 'adamantite', 'oricalcum', 'titanite', 'cinderite', ...PLACEHOLDER_TIERS.filter((t) => !t.treeOnly).map(tierId)];

/** The metal an action belongs to: a smelting action by the bar it makes, a smithing action by the bar it uses (D31). */
export function metalOf(a: SkillAction): string | undefined {
  const bar = (item: string | undefined) => /^([a-z0-9]+)_bar$/.exec(item ?? '')?.[1];
  if (a.skill !== 'smithing') return undefined;
  return a.id.startsWith('smelt_') ? bar(a.outputs[0]?.item) : bar(a.inputs.find((i) => bar(i.item))?.item);
}

/** A skill's actions in level order, so a page never lists a level 25 action before a level 8 one (the table order is by area or by item). */
export const actionsOf = (skillId: string): SkillAction[] => ACTIONS.filter((a) => a.skill === skillId).sort((a, b) => a.level - b.level);
