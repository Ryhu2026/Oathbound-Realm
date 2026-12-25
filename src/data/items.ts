// Items table (ITEMS.md). Placeholder content (D6).

export type EquipmentSlot = 'weapon' | 'armor';

/** Both slots exist from the start; only the weapon slot has items in the first slice (D14). */
export const EQUIPMENT_SLOTS: readonly EquipmentSlot[] = ['weapon', 'armor'];

export interface Item {
  id: string;
  name: string;
  /** Present on equipment: where it is worn. */
  slot?: EquipmentSlot;
  /** Weapons: added to the maximum hit. */
  damage?: number;
  /** Weapons: seconds between attacks. */
  speedSeconds?: number;
}

export const ITEMS: readonly Item[] = [
  { id: 'normal_logs', name: 'Normal Logs' },
  { id: 'oak_logs', name: 'Oak Logs' },
  { id: 'willow_logs', name: 'Willow Logs' },
  { id: 'copper_ore', name: 'Copper Ore' },
  { id: 'tin_ore', name: 'Tin Ore' },
  { id: 'iron_ore', name: 'Iron Ore' },
  { id: 'coal', name: 'Coal' },
  { id: 'bronze_bar', name: 'Bronze Bar' },
  { id: 'iron_bar', name: 'Iron Bar' },
  { id: 'steel_bar', name: 'Steel Bar' },
  { id: 'bronze_sword', name: 'Bronze Sword', slot: 'weapon', damage: 2, speedSeconds: 2.4 },
  { id: 'iron_sword', name: 'Iron Sword', slot: 'weapon', damage: 4, speedSeconds: 2.4 },
  { id: 'steel_sword', name: 'Steel Sword', slot: 'weapon', damage: 6, speedSeconds: 2.4 },
  { id: 'coins', name: 'Coins' },
  { id: 'bones', name: 'Bones' },
];

export const ITEM_BY_ID: Record<string, Item> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
