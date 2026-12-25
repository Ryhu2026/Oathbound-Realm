// The milestone list of a skill page (D22): what each level unlocks, read from the action table.
import { ACTIONS } from '../data/actions';
import { ITEM_BY_ID } from '../data/items';

export interface Milestone {
  level: number;
  text: string;
}

/** One row per action of the skill, in level order: "Iron Ore: 14 XP, 4 s, gives Iron Ore". */
export function milestones(skillId: string): Milestone[] {
  return ACTIONS.filter((a) => a.skill === skillId)
    .map((a) => ({ level: a.level, text: `${a.name}: ${a.xp} XP, ${a.seconds} s, gives ${a.outputs.map((o) => `${o.qty} ${ITEM_BY_ID[o.item].name}`).join(', ')}` }))
    .sort((a, b) => a.level - b.level);
}

/** The next milestone above `level`, or null. */
export function nextMilestone(skillId: string, level: number): Milestone | null {
  return milestones(skillId).find((m) => m.level > level) ?? null;
}
