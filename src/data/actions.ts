// Skill actions table (SKILLS.md). One row per thing a character can do in a skill. Placeholder values (D6).

export interface ItemStack {
  item: string;
  qty: number;
}

export interface SkillAction {
  id: string;
  skill: string;
  name: string;
  /** Skill level needed to start it. */
  level: number;
  /** Seconds per completion. */
  seconds: number;
  /** Skill XP per completion. */
  xp: number;
  /** Taken from the shared bank per completion; the action waits if they are missing. */
  inputs: readonly ItemStack[];
  /** Added to the shared bank per completion. */
  outputs: readonly ItemStack[];
}

export const ACTIONS: readonly SkillAction[] = [
  {
    id: 'chop_normal_tree',
    skill: 'woodcutting',
    name: 'Normal Tree',
    level: 1,
    seconds: 3,
    xp: 10,
    inputs: [],
    outputs: [{ item: 'normal_logs', qty: 1 }],
  },
];

export const ACTION_BY_ID: Record<string, SkillAction> = Object.fromEntries(ACTIONS.map((a) => [a.id, a]));
