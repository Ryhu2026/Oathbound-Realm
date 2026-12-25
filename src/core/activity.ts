// What a character is doing right now, in words and as a progress fraction (D23). Pure, so the header chips, the away report and the audit share it.
import { ACTION_BY_ID } from '../data/actions';
import { MONSTER_BY_ID } from '../data/monsters';
import { SKILL_BY_ID } from '../data/skills';
import type { Character } from './state';

/** The raw activity: an action id, or a monster id, or neither. */
export interface Activity {
  action: string | null;
  monster: string | null;
}

export function activityOf(ch: Character): Activity {
  return { action: ch.action?.actionId ?? null, monster: ch.combat?.monsterId ?? null };
}

/** "Mining: Copper Ore", "Fighting Goblin" or "Idle". */
export function describeActivity(a: Activity): string {
  if (a.monster && MONSTER_BY_ID[a.monster]) return `Fighting ${MONSTER_BY_ID[a.monster].name}`;
  const action = a.action ? ACTION_BY_ID[a.action] : undefined;
  if (action) return `${SKILL_BY_ID[action.skill].name}: ${action.name}`;
  return 'Idle';
}

/** 0 to 1: how far the current action is, or how much of the enemy's health is gone. Zero when idle. */
export function activityProgress(ch: Character): number {
  if (ch.combat) {
    const m = MONSTER_BY_ID[ch.combat.monsterId];
    return m ? Math.max(0, Math.min(1, 1 - ch.combat.monsterHp / m.hitpoints)) : 0;
  }
  const action = ch.action ? ACTION_BY_ID[ch.action.actionId] : undefined;
  return action && ch.action ? Math.max(0, Math.min(1, ch.action.progressMs / (action.seconds * 1000))) : 0;
}
