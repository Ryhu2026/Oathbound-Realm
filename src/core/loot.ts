// The loot window (D21): what a fight has dropped, held until the player collects it.
import { LOOT_SLOTS } from '../data/constants';
import type { Character, GameState } from './state';

/** Put loot in the window. Stacks with the same item; a new item type needs a free slot. False when there is none (the loot is lost). */
export function addLoot(ch: Character, item: string, qty: number): boolean {
  const stack = ch.loot.find((s) => s.item === item);
  if (stack) {
    stack.qty += qty;
    return true;
  }
  if (ch.loot.length >= LOOT_SLOTS) return false;
  ch.loot.push({ item, qty });
  return true;
}

/** Move everything in the window to the shared bank. Returns how many items moved. */
export function collectLoot(state: GameState, ch: Character): number {
  let moved = 0;
  for (const s of ch.loot) {
    state.account.bank[s.item] = (state.account.bank[s.item] ?? 0) + s.qty;
    moved += s.qty;
  }
  ch.loot = [];
  return moved;
}

/** What the window holds, as text for the log. */
export function lootSummary(ch: Character): string {
  return ch.loot.map((s) => `${s.qty} ${s.item}`).join(', ');
}

/** How much of an item the shared bank holds: the one question every skill card asks (D21). */
export function bankCount(state: GameState, item: string): number {
  return state.account.bank[item] ?? 0;
}
