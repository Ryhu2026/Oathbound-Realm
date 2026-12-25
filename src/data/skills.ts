// Skills table (SKILLS.md). Values are placeholders until the first slice is designed (D6).

export type SkillKind = 'gathering' | 'crafting' | 'combat';

export interface Skill {
  id: string;
  name: string;
  kind: SkillKind;
}

export const SKILLS: readonly Skill[] = [
  { id: 'woodcutting', name: 'Woodcutting', kind: 'gathering' },
];

export const SKILL_BY_ID: Record<string, Skill> = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
