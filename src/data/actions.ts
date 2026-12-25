// Skill actions table (SKILLS.md). One row per thing a character can do in a skill. Skills and actions are the first slice (D13); numbers are placeholders (D6).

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
  /** Taken from the shared bank per completion; the action waits if they are missing. */
  inputs: readonly ItemStack[];
  /** Added to the shared bank per completion. */
  outputs: readonly ItemStack[];
}

export const ACTIONS: readonly SkillAction[] = [
  { id: 'chop_normal_tree', skill: 'woodcutting', name: 'Normal Tree', level: 1, seconds: 3, xp: 10, inputs: [], outputs: [{ item: 'normal_logs', qty: 1 }] },
  { id: 'chop_oak_tree', skill: 'woodcutting', name: 'Oak Tree', level: 10, seconds: 4, xp: 25, inputs: [], outputs: [{ item: 'oak_logs', qty: 1 }] },
  { id: 'chop_willow_tree', skill: 'woodcutting', name: 'Willow Tree', level: 25, seconds: 5, xp: 45, inputs: [], outputs: [{ item: 'willow_logs', qty: 1 }] },
  { id: 'mine_copper', skill: 'mining', name: 'Copper Ore', level: 1, seconds: 3, xp: 7, inputs: [], outputs: [{ item: 'copper_ore', qty: 1 }] },
  { id: 'mine_tin', skill: 'mining', name: 'Tin Ore', level: 1, seconds: 3, xp: 7, inputs: [], outputs: [{ item: 'tin_ore', qty: 1 }] },
  { id: 'mine_iron', skill: 'mining', name: 'Iron Ore', level: 15, seconds: 4, xp: 20, inputs: [], outputs: [{ item: 'iron_ore', qty: 1 }] },
  { id: 'mine_coal', skill: 'mining', name: 'Coal', level: 30, seconds: 5, xp: 30, inputs: [], outputs: [{ item: 'coal', qty: 1 }] },
  { id: 'smelt_bronze_bar', skill: 'smithing', name: 'Bronze Bar', level: 1, seconds: 3, xp: 6, inputs: [{ item: 'copper_ore', qty: 1 }, { item: 'tin_ore', qty: 1 }], outputs: [{ item: 'bronze_bar', qty: 1 }] },
  { id: 'smelt_iron_bar', skill: 'smithing', name: 'Iron Bar', level: 15, seconds: 4, xp: 12, inputs: [{ item: 'iron_ore', qty: 1 }], outputs: [{ item: 'iron_bar', qty: 1 }] },
  { id: 'smelt_steel_bar', skill: 'smithing', name: 'Steel Bar', level: 30, seconds: 5, xp: 22, inputs: [{ item: 'iron_ore', qty: 1 }, { item: 'coal', qty: 2 }], outputs: [{ item: 'steel_bar', qty: 1 }] },
  { id: 'smith_bronze_sword', skill: 'smithing', name: 'Bronze Sword', level: 3, seconds: 5, xp: 20, inputs: [{ item: 'bronze_bar', qty: 2 }], outputs: [{ item: 'bronze_sword', qty: 1 }] },
  { id: 'smith_iron_sword', skill: 'smithing', name: 'Iron Sword', level: 18, seconds: 6, xp: 45, inputs: [{ item: 'iron_bar', qty: 2 }], outputs: [{ item: 'iron_sword', qty: 1 }] },
  { id: 'smith_steel_sword', skill: 'smithing', name: 'Steel Sword', level: 33, seconds: 7, xp: 80, inputs: [{ item: 'steel_bar', qty: 2 }], outputs: [{ item: 'steel_sword', qty: 1 }] },
];

export const ACTION_BY_ID: Record<string, SkillAction> = Object.fromEntries(ACTIONS.map((a) => [a.id, a]));
