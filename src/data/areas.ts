// Combat areas (COMBAT.md): each monster belongs to one area, and the Adventure page lists them by area (D15).
// "Area 1" is a placeholder name from the designer's whiteboard.

export interface Area {
  id: string;
  name: string;
  monsters: readonly string[];
}

export const AREAS: readonly Area[] = [{ id: 'area_1', name: 'Area 1', monsters: ['rat', 'goblin'] }];

export const AREA_BY_ID: Record<string, Area> = Object.fromEntries(AREAS.map((a) => [a.id, a]));
