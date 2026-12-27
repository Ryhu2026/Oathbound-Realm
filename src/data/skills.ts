// Skills table (SKILLS.md). Names are the first slice (D13); numbers are placeholders (D6).

export type SkillKind = 'gathering' | 'crafting' | 'combat' | 'support';

export interface Skill {
  id: string;
  name: string;
  kind: SkillKind;
}

export const SKILLS: readonly Skill[] = [
  { id: 'woodcutting', name: 'Woodcutting', kind: 'gathering' },
  { id: 'mining', name: 'Mining', kind: 'gathering' },
  { id: 'smithing', name: 'Smithing', kind: 'crafting' },
  { id: 'crafting', name: 'Crafting', kind: 'crafting' },
  { id: 'fishing', name: 'Fishing', kind: 'gathering' },
  { id: 'cooking', name: 'Cooking', kind: 'crafting' },
  { id: 'thieving', name: 'Thieving', kind: 'gathering' },
  { id: 'archaeology', name: 'Archaeology', kind: 'gathering' },
  { id: 'farming', name: 'Farming', kind: 'gathering' },
  { id: 'runecrafting', name: 'Runecrafting', kind: 'crafting' },
  { id: 'attack', name: 'Attack', kind: 'combat' },
  { id: 'strength', name: 'Strength', kind: 'combat' },
  { id: 'defence', name: 'Defence', kind: 'combat' },
  { id: 'ranged', name: 'Ranged', kind: 'combat' },
  { id: 'magic', name: 'Magic', kind: 'combat' },
  { id: 'hitpoints', name: 'Hitpoints', kind: 'combat' },
  { id: 'prayer', name: 'Prayer', kind: 'support' },
];

export const SKILL_BY_ID: Record<string, Skill> = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
