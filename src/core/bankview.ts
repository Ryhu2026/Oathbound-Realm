// The Bank as the player wants to see it (D24): filtered by search and tag, sorted. Pure, so the audit can test it.
import { ITEMS, type Item } from '../data/items';
import type { GameState } from './state';

export type BankSort = 'name' | 'quantity' | 'value' | 'newest';
export const BANK_SORTS: readonly { id: BankSort; label: string }[] = [
  { id: 'newest', label: 'Newest first' },
  { id: 'name', label: 'Name' },
  { id: 'quantity', label: 'Quantity' },
  { id: 'value', label: 'Value each' },
];

export interface BankQuery {
  search: string;
  /** An item tag, or 'all'. */
  tag: string;
  sort: BankSort;
}

/** Every tag an item can have, in table order. */
export const BANK_TAGS: readonly string[] = [...new Set(ITEMS.map((i) => i.tag))];

export function bankView(state: GameState, q: BankQuery): Item[] {
  const bank = state.account.bank;
  const order = Object.keys(bank); // insertion order: the order items first reached the bank
  const needle = q.search.trim().toLowerCase();
  const rows = ITEMS.filter((i) => (bank[i.id] ?? 0) > 0 && (q.tag === 'all' || i.tag === q.tag) && (!needle || i.name.toLowerCase().includes(needle)));
  const by: Record<BankSort, (a: Item, b: Item) => number> = {
    name: (a, b) => a.name.localeCompare(b.name),
    quantity: (a, b) => bank[b.id] - bank[a.id],
    value: (a, b) => b.value - a.value,
    newest: (a, b) => order.indexOf(b.id) - order.indexOf(a.id),
  };
  return rows.sort(by[q.sort]);
}
