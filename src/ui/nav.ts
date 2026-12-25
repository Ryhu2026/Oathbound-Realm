// The left-hand navigation (D15): which pages exist and where each skill sits. Pure data, so the audit can check
// that every skill can be reached. Combat skills are reached through Adventure.
import { SKILLS } from '../data/skills';

export interface NavItem {
  id: string;
  label: string;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

/** Skills with their own entry at the top of the panel, in this order (the designer's whiteboard). */
export const TOP_SKILLS = ['mining', 'woodcutting'];

export const ADVENTURE_PAGE = 'adventure';
export const BANK_PAGE = 'bank';

/** The panel: Adventure, the top skills, a collapsible group with every other skill, then the Bank. */
export function navTree(): (NavItem | NavGroup)[] {
  const byId = (id: string) => SKILLS.find((s) => s.id === id)!;
  const others = SKILLS.filter((s) => s.kind !== 'combat' && !TOP_SKILLS.includes(s.id));
  return [
    { id: ADVENTURE_PAGE, label: 'Adventure (Combat)' },
    ...TOP_SKILLS.map((id) => ({ id, label: byId(id).name })),
    { id: 'more_skills', label: 'More skills', items: others.map((s) => ({ id: s.id, label: s.name })) },
    { id: BANK_PAGE, label: 'Bank' },
  ];
}

export function isGroup(n: NavItem | NavGroup): n is NavGroup {
  return 'items' in n;
}

/** Every page id in the panel. */
export function navPages(): string[] {
  return navTree().flatMap((n) => (isGroup(n) ? n.items.map((i) => i.id) : [n.id]));
}
