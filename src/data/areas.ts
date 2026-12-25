// Combat areas (COMBAT.md): each monster belongs to one area, and the Adventure page lists them by area (D15, D20).
// "Area 1" is a placeholder name from the designer's whiteboard.

export type Difficulty = 'Easy' | 'Normal' | 'Hard';

export interface Area {
  id: string;
  name: string;
  /** One or two difficulties: the easiest and, when different, the hardest monster in it (shown as badges). */
  difficulty: readonly Difficulty[];
  monsters: readonly string[];
}

export const AREAS: readonly Area[] = [{ id: 'area_1', name: 'Area 1', difficulty: ['Easy'], monsters: ['rat', 'goblin'] }];

export const AREA_BY_ID: Record<string, Area> = Object.fromEntries(AREAS.map((a) => [a.id, a]));

/**
 * The tabs along the top of the Adventure page (D20). Only Combat Areas exists. Slayer Areas, Dungeons and Strongholds
 * are expected later: add a row here and a case in `renderCombatTab` (src/ui/main.ts); nothing else changes.
 */
export const COMBAT_TABS: readonly { id: string; label: string }[] = [{ id: 'combat_areas', label: 'Combat Areas' }];
