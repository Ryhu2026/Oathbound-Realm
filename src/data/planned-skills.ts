// Skills the designer has named but that have no mechanics yet (D18). They have a place in the sidebar and a
// placeholder page so the frame is ready; moving one into skills.ts (with actions) is how it becomes real.

export interface PlannedSkill {
  id: string;
  name: string;
  /** What the skill will do, in the designer's words. */
  summary: string;
}

export const PLANNED_SKILLS: readonly PlannedSkill[] = [
  { id: 'farming', name: 'Farming', summary: 'Plant seeds to get the resulting plants.' },
];
