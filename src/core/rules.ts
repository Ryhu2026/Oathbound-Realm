// Derived numbers: baseline constants plus whatever the account has unlocked (D1, D3).
import { ACCURACY_PAD, COMBAT_LEVEL_BASE_WEIGHT, COMBAT_LEVEL_MELEE_WEIGHT, BASE_CHARACTER_SLOTS, BASE_OFFLINE_HOURS, DEV_SAVE_KEY, HP_PER_LEVEL, SAVE_KEY, STRENGTH_PER_MAX_HIT, UNARMED_SPEED_SECONDS } from '../data/constants';
import { ITEM_BY_ID } from '../data/items';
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

/** The browser save slot for a page path: the playtest page under /dev/ never shares the released page's save (D12). */
export function saveKeyFor(pathname: string): string {
  return pathname.includes('/dev/') ? DEV_SAVE_KEY : SAVE_KEY;
}

export function skillLevel(ch: Character, skillId: string): number {
  return levelForXp(ch.skillXp[skillId] ?? 0);
}

export function maxHp(ch: Character): number {
  return skillLevel(ch, 'hitpoints') * HP_PER_LEVEL;
}

/** Chance to hit: (attacker + pad) / (attacker + pad + defender + pad) (D14). */
export function hitChance(attackerLevel: number, defenderLevel: number): number {
  return (attackerLevel + ACCURACY_PAD) / (attackerLevel + ACCURACY_PAD + defenderLevel + ACCURACY_PAD);
}

export function weaponOf(ch: Character) {
  const id = ch.equipment.weapon;
  return id ? ITEM_BY_ID[id] : undefined;
}

/** Largest hit: 1, plus one per STRENGTH_PER_MAX_HIT Strength levels, plus the weapon's damage (D14). */
export function playerMaxHit(ch: Character): number {
  return 1 + Math.floor(skillLevel(ch, 'strength') / STRENGTH_PER_MAX_HIT) + (weaponOf(ch)?.damage ?? 0);
}

export function playerAttackMs(ch: Character): number {
  return Math.round((weaponOf(ch)?.speedSeconds ?? UNARMED_SPEED_SECONDS) * 1000);
}

export function combatLevel(ch: Character): number {
  const base = COMBAT_LEVEL_BASE_WEIGHT * (skillLevel(ch, 'defence') + skillLevel(ch, 'hitpoints'));
  const melee = COMBAT_LEVEL_MELEE_WEIGHT * (skillLevel(ch, 'attack') + skillLevel(ch, 'strength'));
  return Math.floor(base + melee);
}
