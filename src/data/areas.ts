// Combat areas (COMBAT.md): each monster belongs to one area, and the Adventure page lists them by area (D15, D20).
// "Area 1" is a placeholder name from the designer's whiteboard.

export type Difficulty = 'Easy' | 'Normal' | 'Hard';

export interface Area {
  id: string;
  name: string;
  /** One or two difficulties: the easiest and, when different, the hardest monster in it (shown as badges). */
  difficulty: readonly Difficulty[];
  /** Combat level a character needs to fight here (D27). Fights already begun are not interrupted. */
  requiredCombatLevel: number;
  monsters: readonly string[];
  /** The area's boss slot: id of a monster with a `boss` flag, listed apart from the ordinary monsters (D36). No area has one yet. */
  boss?: string;
}

export const AREAS: readonly Area[] = [
  { id: 'area_1', name: 'Area 1', difficulty: ['Easy'], requiredCombatLevel: 1, monsters: ['rat', 'goblin'] },
  { id: 'area_2', name: 'Area 2', difficulty: ['Easy'], requiredCombatLevel: 5, monsters: ['wolf', 'bandit'] },
  { id: 'area_3', name: 'Area 3', difficulty: ['Normal'], requiredCombatLevel: 20, monsters: ['orc', 'skeleton', 'spider'] },
  { id: 'area_4', name: 'Area 4', difficulty: ['Hard'], requiredCombatLevel: 40, monsters: ['troll', 'ogre'] },
];

/** The area a monster lives in (every monster is in exactly one, D15). */
export const areaOfMonster = (monsterId: string): Area | undefined => AREAS.find((a) => a.monsters.includes(monsterId) || a.boss === monsterId);

export const AREA_BY_ID: Record<string, Area> = Object.fromEntries(AREAS.map((a) => [a.id, a]));

/**
 * The tabs along the top of the Adventure page (D20). Only Combat Areas exists. Slayer Areas, Dungeons and Strongholds
 * are expected later: add a row here and a case in `renderCombatTab` (src/ui/main.ts); nothing else changes.
 */
export const COMBAT_TABS: readonly { id: string; label: string }[] = [{ id: 'combat_areas', label: 'Combat Areas' },
  { id: 'slayer_areas', label: 'Slayer Areas' },
  { id: 'dungeons', label: 'Dungeons' },
  { id: 'strongholds', label: 'Strongholds' },
];
