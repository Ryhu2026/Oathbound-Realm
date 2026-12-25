// Food (D34): eating heals from the shared Bank. Used by the Eat command and by auto-eat in a fight.
import { ITEM_BY_ID } from '../data/items';
import { maxHp } from './rules';
import type { Character, GameState } from './state';

/** Eat one piece of the character's food: it heals, up to the maximum, and leaves the Bank. Returns the hit points healed, or null when it cannot. */
export function eatOne(state: GameState, ch: Character): number | null {
  const food = ch.food ? ITEM_BY_ID[ch.food]?.food : undefined;
  if (!ch.food || !food) return null;
  if ((state.account.bank[ch.food] ?? 0) < 1) return null;
  const top = maxHp(ch);
  if (ch.hp >= top) return null;
  const healed = Math.min(food.heal, top - ch.hp);
  ch.hp += healed;
  state.account.bank[ch.food] -= 1;
  return healed;
}
