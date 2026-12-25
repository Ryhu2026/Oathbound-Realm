// Skills the designer has named but that have no mechanics yet (D18). They have a place in the sidebar and a
// placeholder page so the frame is ready; moving one into skills.ts (with actions) is how it becomes real.

export interface PlannedSkill {
  id: string;
  name: string;
  /** What the skill will do, in the designer's words. */
  summary: string;
}

export const PLANNED_SKILLS: readonly PlannedSkill[] = [
  { id: 'fishing', name: 'Fishing', summary: 'Fish to get food.' },
  { id: 'cooking', name: 'Cooking', summary: 'Cook different resources to make them edible.' },
  { id: 'farming', name: 'Farming', summary: 'Plant seeds to get the resulting plants.' },
  { id: 'archaeology', name: 'Archaeology', summary: 'Search for long-lost relics.' },
  { id: 'prayer', name: 'Prayer', summary: 'Activate prayers to get beneficial effects.' },
  { id: 'runecrafting', name: 'Runecrafting', summary: 'Craft your own magical runes.' },
  { id: 'thieving', name: 'Thieving', summary: 'Pickpocket and open chests to get additional gold or materials.' },
];
