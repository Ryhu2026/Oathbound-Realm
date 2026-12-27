// The left-hand navigation (D15, D16): sections like Melvor's sidebar. Pure data, so the audit can check that
// every skill can be reached. Combat skills are listed under COMBAT; every other skill under NON-COMBAT.
import { PLANNED_SKILLS } from '../data/planned-skills';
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

export const ADVENTURE_PAGE = 'adventure';
export const BANK_PAGE = 'bank';
export const EQUIPMENT_PAGE = 'equipment';
export const SETTINGS_PAGE = 'settings';
export const GOALS_PAGE = 'goals';
export const SHOP_PAGE = 'shop';
export const STATS_PAGE = 'stats';

/** Pages the number keys open, in key order: key 1 is the first (D29). On the Adventure page the digits use abilities instead, so Alt+digit works everywhere. */
export const SHORTCUT_PAGES: readonly string[] = [BANK_PAGE, EQUIPMENT_PAGE, GOALS_PAGE, ADVENTURE_PAGE, SETTINGS_PAGE, SHOP_PAGE, STATS_PAGE];

/** The key that opens a page, or undefined (D29). */
export const shortcutKey = (id: string): number | undefined => (SHORTCUT_PAGES.includes(id) ? SHORTCUT_PAGES.indexOf(id) + 1 : undefined);

/** The panel: Bank and Equipment on top, then COMBAT (Adventure and the combat skills), NON-COMBAT (every other skill), PLANNED (named, no mechanics yet, D18). */
export function navTree(): (NavItem | NavGroup)[] {
  const tree: (NavItem | NavGroup)[] = [
    { id: BANK_PAGE, label: 'Bank' },
    { id: SHOP_PAGE, label: 'Shop' },
    { id: EQUIPMENT_PAGE, label: 'Equipment' },
    { id: GOALS_PAGE, label: 'Goals' },
    { id: STATS_PAGE, label: 'Statistics' },
    { id: SETTINGS_PAGE, label: 'Settings' },
    {
      id: 'combat',
      label: 'COMBAT',
      items: [{ id: ADVENTURE_PAGE, label: 'Adventure (Combat)' }, ...SKILLS.filter((s) => s.kind === 'combat' || s.kind === 'support').map((s) => ({ id: s.id, label: s.name }))],
    },
    { id: 'non_combat', label: 'NON-COMBAT', items: SKILLS.filter((s) => s.kind !== 'combat' && s.kind !== 'support').map((s) => ({ id: s.id, label: s.name })) },
    { id: 'planned', label: 'PLANNED', items: PLANNED_SKILLS.map((s) => ({ id: s.id, label: s.name })) },
  ];
  // The PLANNED group disappears when every named skill has become real (D51 to D54).
  return tree.filter((n) => !isGroup(n) || n.items.length > 0);
}

export function isGroup(n: NavItem | NavGroup): n is NavGroup {
  return 'items' in n;
}

/** Every page id in the panel. */
export function navPages(): string[] {
  return navTree().flatMap((n) => (isGroup(n) ? n.items.map((i) => i.id) : [n.id]));
}
