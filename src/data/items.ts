// Items table (ITEMS.md). Placeholder content (D6).

export type EquipmentSlot = 'weapon' | 'armor';

/** Both slots exist from the start; only the weapon slot has items in the first slice (D14). */
export const EQUIPMENT_SLOTS: readonly EquipmentSlot[] = ['weapon', 'armor'];

export interface Item {
  id: string;
  name: string;
  /** Kind label shown on cards and in the Bank (D16). */
  tag: string;
  /** Present on equipment: where it is worn. */
  slot?: EquipmentSlot;
  /** Weapons: added to the maximum hit. */
  damage?: number;
  /** Weapons: seconds between attacks. */
  speedSeconds?: number;
}

export const ITEMS: readonly Item[] = [
  { id: 'normal_logs', name: 'Normal Logs', tag: 'Logs' },
  { id: 'oak_logs', name: 'Oak Logs', tag: 'Logs' },
  { id: 'willow_logs', name: 'Willow Logs', tag: 'Logs' },
  { id: 'copper_ore', name: 'Copper Ore', tag: 'Ore' },
  { id: 'tin_ore', name: 'Tin Ore', tag: 'Ore' },
  { id: 'iron_ore', name: 'Iron Ore', tag: 'Ore' },
  { id: 'coal', name: 'Coal', tag: 'Ore' },
  { id: 'bronze_bar', name: 'Bronze Bar', tag: 'Bar' },
  { id: 'iron_bar', name: 'Iron Bar', tag: 'Bar' },
  { id: 'steel_bar', name: 'Steel Bar', tag: 'Bar' },
  { id: 'bronze_sword', name: 'Bronze Sword', tag: 'Weapon', slot: 'weapon', damage: 2, speedSeconds: 2.4 },
  { id: 'iron_sword', name: 'Iron Sword', tag: 'Weapon', slot: 'weapon', damage: 4, speedSeconds: 2.4 },
  { id: 'steel_sword', name: 'Steel Sword', tag: 'Weapon', slot: 'weapon', damage: 6, speedSeconds: 2.4 },
  { id: 'coins', name: 'Coins', tag: 'Currency' },
  { id: 'bones', name: 'Bones', tag: 'Bones' },
];

export const ITEM_BY_ID: Record<string, Item> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
