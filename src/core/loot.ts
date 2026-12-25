// The loot window (D21): what a fight has dropped, held until the player collects it.
import { LOOT_SLOTS } from '../data/constants';
import { bankSlots } from './rules';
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

/** Item types the Bank holds now (D24). */
export function bankUsed(state: GameState): number {
  return Object.values(state.account.bank).filter((q) => q > 0).length;
}

/**
 * True when the Bank has room to take `outputs` after `inputs` have been spent (D24): a type already held needs no slot,
 * a new type needs a free one, and an input used up completely frees its slot.
 */
export function bankHasRoom(state: GameState, outputs: readonly { item: string; qty: number }[], inputs: readonly { item: string; qty: number }[] = []): boolean {
  const bank = state.account.bank;
  let used = bankUsed(state);
  for (const i of inputs) if ((bank[i.item] ?? 0) === i.qty) used--;
  const fresh = new Set(outputs.filter((o) => (bank[o.item] ?? 0) <= 0 || inputs.some((i) => i.item === o.item && bank[o.item] === i.qty)).map((o) => o.item));
  return fresh.size === 0 || used + fresh.size <= bankSlots(state);
}

/** Move what fits from the window to the shared bank; a stack with no room stays in the window (D24). Returns how many items moved. */
export function collectLoot(state: GameState, ch: Character): number {
  let moved = 0;
  const left: typeof ch.loot = [];
  for (const s of ch.loot) {
    if (!bankHasRoom(state, [s])) {
      left.push(s);
      continue;
    }
    state.account.bank[s.item] = (state.account.bank[s.item] ?? 0) + s.qty;
    moved += s.qty;
  }
  ch.loot = left;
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
