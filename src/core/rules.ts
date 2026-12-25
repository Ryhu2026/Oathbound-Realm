// Derived numbers: baseline constants plus whatever the account has unlocked (D1, D3).
import { BASE_CHARACTER_SLOTS, BASE_OFFLINE_HOURS } from '../data/constants';
import { UNLOCK_BY_ID } from '../data/unlocks';
import { levelForXp } from './xp';
import type { Character, GameState } from './state';

export function offlineCapHours(state: GameState): number {
  let hours = BASE_OFFLINE_HOURS;
  for (const id of state.account.unlocks) hours += UNLOCK_BY_ID[id]?.offlineHours ?? 0;
  return hours;
}

export function characterSlots(state: GameState): number {
  let slots = BASE_CHARACTER_SLOTS;
  for (const id of state.account.unlocks) slots += UNLOCK_BY_ID[id]?.characterSlots ?? 0;
  return slots;
}

/**
 * A session is active while the game is open and visible on a screen, whether or not the player clicks (D9).
 * `visibility` is the browser's document.visibilityState (the desktop app will pass the same for its window).
 */
export function sessionActive(visibility: string): boolean {
  return visibility === 'visible';
}

export function skillLevel(ch: Character, skillId: string): number {
  return levelForXp(ch.skillXp[skillId] ?? 0);
}
