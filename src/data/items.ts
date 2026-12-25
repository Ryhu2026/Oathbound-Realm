// Items table (ITEMS.md). Placeholder content (D6).

export interface Item {
  id: string;
  name: string;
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
  { id: 'bronze_sword', name: 'Bronze Sword' },
  { id: 'iron_sword', name: 'Iron Sword' },
  { id: 'steel_sword', name: 'Steel Sword' },
];

export const ITEM_BY_ID: Record<string, Item> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
