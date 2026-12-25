// Everything a player (or the developer panel, or the simulator) can do to the state.
// The UI never changes state directly; it calls these (D2).
import { ACTION_BY_ID } from '../data/actions';
import { characterSlots, skillLevel } from './rules';
import { newCharacter, type GameState } from './state';

export type CommandResult = { ok: true } | { ok: false; reason: string };

export function startAction(state: GameState, charId: string, actionId: string): CommandResult {
  const ch = state.characters.find((c) => c.id === charId);
  const action = ACTION_BY_ID[actionId];
  if (!ch) return { ok: false, reason: 'no such character' };
  if (!action) return { ok: false, reason: 'no such action' };
  if (skillLevel(ch, action.skill) < action.level) return { ok: false, reason: 'level too low' };
  ch.action = { actionId, progressMs: 0 };
  return { ok: true };
}

export function stopAction(state: GameState, charId: string): CommandResult {
  const ch = state.characters.find((c) => c.id === charId);
  if (!ch) return { ok: false, reason: 'no such character' };
  ch.action = null;
  return { ok: true };
}

export function createCharacter(state: GameState, name: string): CommandResult {
  if (state.characters.length >= characterSlots(state)) return { ok: false, reason: 'no free character slot' };
  const id = `c${state.characters.length + 1}`;
  state.characters.push(newCharacter(id, name));
  return { ok: true };
}
