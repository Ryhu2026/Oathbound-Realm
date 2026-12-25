// Items table (ITEMS.md). Placeholder content (D6).

export interface Item {
  id: string;
  name: string;
}

export const ITEMS: readonly Item[] = [
  { id: 'normal_logs', name: 'Normal Logs' },
];

export const ITEM_BY_ID: Record<string, Item> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
