// Goals (P24, D28): short targets between levels. Each is a row: a name, a generic condition and a reward text.
// A new goal is a new row; no screen code changes. Rewards are text only for now (nothing is granted).

export type Condition =
  | { type: 'skillLevel'; skill: string; level: number }
  | { type: 'kills'; monster: string; count: number }
  | { type: 'ownItem'; item: string; qty: number };

export interface Goal {
  id: string;
  name: string;
  condition: Condition;
  /** What completing it gives, as text. Empty when nothing yet (D28). */
  reward: string;
}

export const GOALS: readonly Goal[] = [
  { id: 'first_logs', name: 'Timber!', condition: { type: 'ownItem', item: 'normal_logs', qty: 10 }, reward: '' },
  { id: 'woodcutting_5', name: 'Lumberjack', condition: { type: 'skillLevel', skill: 'woodcutting', level: 5 }, reward: '' },
  { id: 'mining_10', name: 'Prospector', condition: { type: 'skillLevel', skill: 'mining', level: 10 }, reward: '' },
  { id: 'first_bar', name: 'First bar', condition: { type: 'ownItem', item: 'bronze_bar', qty: 1 }, reward: '' },
  { id: 'smithing_15', name: 'Journeyman smith', condition: { type: 'skillLevel', skill: 'smithing', level: 15 }, reward: '' },
  { id: 'rats_25', name: 'Pest control', condition: { type: 'kills', monster: 'rat', count: 25 }, reward: '' },
  { id: 'goblins_25', name: 'Goblin hunter', condition: { type: 'kills', monster: 'cave_goblin', count: 25 }, reward: '' },
  { id: 'sword_owned', name: 'Armed', condition: { type: 'ownItem', item: 'bronze_sword', qty: 1 }, reward: '' },
  { id: 'cows_25', name: 'Cattle drover', condition: { type: 'kills', monster: 'cow', count: 25 }, reward: '' },
  { id: 'attack_20', name: 'Swordsman', condition: { type: 'skillLevel', skill: 'attack', level: 20 }, reward: '' },
  { id: 'steel_set', name: 'Steel body', condition: { type: 'ownItem', item: 'steel_body', qty: 1 }, reward: '' },
  { id: 'trolls_10', name: 'Troll hunter', condition: { type: 'kills', monster: 'deep_troll', count: 10 }, reward: '' },
];

export const GOAL_BY_ID: Record<string, Goal> = Object.fromEntries(GOALS.map((g) => [g.id, g]));
