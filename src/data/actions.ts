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
  { id: 'smith_bronze_helmet', skill: 'smithing', name: 'Bronze Helmet', level: 3, seconds: 5, xp: 12, inputs: [{ item: 'bronze_bar', qty: 1 }], outputs: [{ item: 'bronze_helmet', qty: 1 }] },
  { id: 'smith_bronze_boots', skill: 'smithing', name: 'Bronze Boots', level: 4, seconds: 5, xp: 12, inputs: [{ item: 'bronze_bar', qty: 1 }], outputs: [{ item: 'bronze_boots', qty: 1 }] },
  { id: 'smith_bronze_gloves', skill: 'smithing', name: 'Bronze Gloves', level: 5, seconds: 5, xp: 12, inputs: [{ item: 'bronze_bar', qty: 1 }], outputs: [{ item: 'bronze_gloves', qty: 1 }] },
  { id: 'smith_bronze_shield', skill: 'smithing', name: 'Bronze Shield', level: 6, seconds: 6, xp: 20, inputs: [{ item: 'bronze_bar', qty: 2 }], outputs: [{ item: 'bronze_shield', qty: 1 }] },
  { id: 'smith_bronze_legs', skill: 'smithing', name: 'Bronze Legs', level: 7, seconds: 6, xp: 20, inputs: [{ item: 'bronze_bar', qty: 2 }], outputs: [{ item: 'bronze_legs', qty: 1 }] },
  { id: 'smith_bronze_body', skill: 'smithing', name: 'Bronze Body', level: 8, seconds: 7, xp: 30, inputs: [{ item: 'bronze_bar', qty: 3 }], outputs: [{ item: 'bronze_body', qty: 1 }] },
  { id: 'smith_iron_helmet', skill: 'smithing', name: 'Iron Helmet', level: 18, seconds: 6, xp: 28, inputs: [{ item: 'iron_bar', qty: 1 }], outputs: [{ item: 'iron_helmet', qty: 1 }] },
  { id: 'smith_iron_boots', skill: 'smithing', name: 'Iron Boots', level: 19, seconds: 6, xp: 28, inputs: [{ item: 'iron_bar', qty: 1 }], outputs: [{ item: 'iron_boots', qty: 1 }] },
  { id: 'smith_iron_gloves', skill: 'smithing', name: 'Iron Gloves', level: 20, seconds: 6, xp: 28, inputs: [{ item: 'iron_bar', qty: 1 }], outputs: [{ item: 'iron_gloves', qty: 1 }] },
  { id: 'smith_iron_shield', skill: 'smithing', name: 'Iron Shield', level: 21, seconds: 7, xp: 45, inputs: [{ item: 'iron_bar', qty: 2 }], outputs: [{ item: 'iron_shield', qty: 1 }] },
  { id: 'smith_iron_legs', skill: 'smithing', name: 'Iron Legs', level: 22, seconds: 7, xp: 45, inputs: [{ item: 'iron_bar', qty: 2 }], outputs: [{ item: 'iron_legs', qty: 1 }] },
  { id: 'smith_iron_body', skill: 'smithing', name: 'Iron Body', level: 23, seconds: 8, xp: 67, inputs: [{ item: 'iron_bar', qty: 3 }], outputs: [{ item: 'iron_body', qty: 1 }] },
  { id: 'smith_steel_helmet', skill: 'smithing', name: 'Steel Helmet', level: 33, seconds: 7, xp: 50, inputs: [{ item: 'steel_bar', qty: 1 }], outputs: [{ item: 'steel_helmet', qty: 1 }] },
  { id: 'smith_steel_boots', skill: 'smithing', name: 'Steel Boots', level: 34, seconds: 7, xp: 50, inputs: [{ item: 'steel_bar', qty: 1 }], outputs: [{ item: 'steel_boots', qty: 1 }] },
  { id: 'smith_steel_gloves', skill: 'smithing', name: 'Steel Gloves', level: 35, seconds: 7, xp: 50, inputs: [{ item: 'steel_bar', qty: 1 }], outputs: [{ item: 'steel_gloves', qty: 1 }] },
  { id: 'smith_steel_shield', skill: 'smithing', name: 'Steel Shield', level: 36, seconds: 8, xp: 80, inputs: [{ item: 'steel_bar', qty: 2 }], outputs: [{ item: 'steel_shield', qty: 1 }] },
  { id: 'smith_steel_legs', skill: 'smithing', name: 'Steel Legs', level: 37, seconds: 8, xp: 80, inputs: [{ item: 'steel_bar', qty: 2 }], outputs: [{ item: 'steel_legs', qty: 1 }] },
  { id: 'smith_steel_body', skill: 'smithing', name: 'Steel Body', level: 38, seconds: 9, xp: 120, inputs: [{ item: 'steel_bar', qty: 3 }], outputs: [{ item: 'steel_body', qty: 1 }] },
  { id: 'bury_bones', skill: 'prayer', name: 'Bury Bones', level: 1, seconds: 2, xp: 5, inputs: [{ item: 'bones', qty: 1 }], outputs: [] },
];

export const ACTION_BY_ID: Record<string, SkillAction> = Object.fromEntries(ACTIONS.map((a) => [a.id, a]));

/** The metals smithing is sorted by, lowest first (D31). Each has a bar; the smithing page shows one metal at a time. */
export const METALS: readonly string[] = ['bronze', 'iron', 'steel'];

/** The metal an action belongs to: a smelting action by the bar it makes, a smithing action by the bar it uses (D31). */
export function metalOf(a: SkillAction): string | undefined {
  const bar = (item: string | undefined) => /^([a-z]+)_bar$/.exec(item ?? '')?.[1];
  if (a.skill !== 'smithing') return undefined;
  return a.id.startsWith('smelt_') ? bar(a.outputs[0]?.item) : bar(a.inputs.find((i) => bar(i.item))?.item);
}
