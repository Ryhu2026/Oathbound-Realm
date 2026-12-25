// Goals engine (P24, D28): how far each goal is, and completing them. Pure; the UI only reads.
import { GOALS, type Goal } from '../data/goals';
import { pushEvent } from './events';
import type { TickReport } from './report';
import { skillLevel } from './rules';
import type { GameState } from './state';
import { ITEM_BY_ID } from '../data/items';

export interface GoalProgress {
  have: number;
  need: number;
}

/** How far a goal is: skill levels use the best character, kills the account total, items the Bank plus everything worn. */
export function goalProgress(state: GameState, goal: Goal): GoalProgress {
  const c = goal.condition;
  if (c.type === 'skillLevel') return { have: Math.max(0, ...state.characters.map((ch) => skillLevel(ch, c.skill))), need: c.level };
  if (c.type === 'kills') return { have: state.account.kills[c.monster] ?? 0, need: c.count };
  const worn = state.characters.reduce((n, ch) => n + Object.values(ch.equipment).filter((id) => id === c.item).length, 0);
  return { have: (state.account.bank[c.item] ?? 0) + worn, need: c.qty };
}

export const goalDone = (state: GameState, goal: Goal): boolean => state.account.goals.includes(goal.id);

/** Text for a goal's condition, e.g. "Reach Mining level 10". */
export function goalText(goal: Goal, skillName: (id: string) => string, monsterName: (id: string) => string): string {
  const c = goal.condition;
  if (c.type === 'skillLevel') return `Reach ${skillName(c.skill)} level ${c.level}`;
  if (c.type === 'kills') return `Defeat ${c.count} ${monsterName(c.monster)}`;
  return `Own ${c.qty} ${ITEM_BY_ID[c.item]?.name ?? c.item}`;
}

/** Complete every goal whose condition now holds; each raises one notice. A goal stays done once done (D28). */
export function checkGoals(state: GameState, report: TickReport): void {
  for (const g of GOALS) {
    if (goalDone(state, g)) continue;
    const p = goalProgress(state, g);
    if (p.have < p.need) continue;
    state.account.goals.push(g.id);
    pushEvent(report.events, { kind: 'goal', character: state.characters[0]?.id ?? '', text: `Goal reached: ${g.name}${g.reward ? ` (${g.reward})` : ''}`, page: 'goals' });
  }
}
