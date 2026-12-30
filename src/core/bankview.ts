// The Bank as the player wants to see it (D24): filtered by search and tag, sorted. Pure, so the audit can test it.
import { ACTIONS } from '../data/actions';
import { areaOfMonster } from '../data/areas';
import { ITEMS, type Item } from '../data/items';
import { MONSTERS } from '../data/monsters';
import { SKILLS, SKILL_BY_ID } from '../data/skills';
import type { GameState } from './state';

export type BankSort = 'name' | 'quantity' | 'value' | 'newest' | 'skill';
export const BANK_SORTS: readonly { id: BankSort; label: string }[] = [
  { id: 'newest', label: 'Newest first' },
  { id: 'name', label: 'Name' },
  { id: 'quantity', label: 'Quantity' },
  { id: 'value', label: 'Value each' },
  { id: 'skill', label: 'Skill that uses it' },
];

/**
 * The skill that uses an item (D101): the first action in the table that takes it as an input. An ore sits with the
 * Smithing it feeds, not the Mining that dug it, so what one skill needs stands together. Empty when nothing uses it.
 */
export function usingSkill(itemId: string): string {
  const action = ACTIONS.find((a) => a.inputs.some((i) => i.item === itemId));
  return action ? SKILL_BY_ID[action.skill].name : '';
}

/** Lower-case names of every monster that drops an item and of each of their areas, for the `from:` search (D101). */
export function droppedFrom(itemId: string): string[] {
  const names: string[] = [];
  for (const m of MONSTERS) {
    if (!m.loot.some((d) => d.item === itemId)) continue;
    names.push(m.name.toLowerCase());
    const area = areaOfMonster(m.id);
    if (area) names.push(area.name.toLowerCase());
  }
  return [...new Set(names)];
}

/** The `from:` prefix of a Bank search, and what follows it (D101). */
export const FROM_PREFIX = 'from:';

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
  const typed = q.search.trim().toLowerCase();
  // `from:rat` or `from:barrows` asks where an item comes from instead of what it is called (D101).
  const asksSource = typed.startsWith(FROM_PREFIX);
  const needle = asksSource ? typed.slice(FROM_PREFIX.length).trim() : typed;
  const matches = (i: Item): boolean => {
    if (!needle) return true;
    return asksSource ? droppedFrom(i.id).some((n) => n.includes(needle)) : i.name.toLowerCase().includes(needle);
  };
  const rows = ITEMS.filter((i) => (bank[i.id] ?? 0) > 0 && (q.tag === 'all' || i.tag === q.tag) && matches(i));
  const by: Record<BankSort, (a: Item, b: Item) => number> = {
    name: (a, b) => a.name.localeCompare(b.name),
    quantity: (a, b) => bank[b.id] - bank[a.id],
    value: (a, b) => b.value - a.value,
    newest: (a, b) => order.indexOf(b.id) - order.indexOf(a.id),
    // Items a skill uses stand together, in the skills' own order; what nothing uses comes last, by name.
    skill: (a, b) => {
      const sa = usingSkill(a.id);
      const sb = usingSkill(b.id);
      if (sa !== sb) return sa === '' ? 1 : sb === '' ? -1 : SKILLS.findIndex((s) => s.name === sa) - SKILLS.findIndex((s) => s.name === sb);
      return a.name.localeCompare(b.name);
    },
  };
  return rows.sort(by[q.sort]);
}
