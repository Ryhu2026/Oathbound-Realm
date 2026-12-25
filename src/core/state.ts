// The whole game state (D2, D3). Plain JSON so it saves as-is.
// Account-wide: shared bank, unlocks, clock. Per character: skills and current action.
import { SAVE_VERSION } from '../data/constants';
import { SKILLS } from '../data/skills';

export interface CurrentAction {
  actionId: string;
  /** Milliseconds into the current completion. */
  progressMs: number;
}

export interface Character {
  id: string;
  name: string;
  /** Total XP per skill id. Level is derived from XP, never stored. */
  skillXp: Record<string, number>;
  action: CurrentAction | null;
}

export interface Account {
  /** Shared bank: every character reads and writes the same storage (D3). */
  bank: Record<string, number>;
  /** Ids of unlocks the account owns (data/unlocks.ts). */
  unlocks: string[];
}

export interface GameState {
  version: number;
  /** Seeded RNG state (D2). */
  rng: number;
  /** Simulation clock in ms: how much game time has been simulated. */
  simMs: number;
  /** Wall-clock ms when the state was last advanced; used for offline catch-up. */
  lastSeenMs: number;
  account: Account;
  characters: Character[];
}

export function newCharacter(id: string, name: string): Character {
  const skillXp: Record<string, number> = {};
  for (const s of SKILLS) skillXp[s.id] = 0;
  return { id, name, skillXp, action: null };
}

export function newGame(nowMs: number, seed = 1): GameState {
  return {
    version: SAVE_VERSION,
    rng: seed,
    simMs: 0,
    lastSeenMs: nowMs,
    account: { bank: {}, unlocks: [] },
    characters: [newCharacter('c1', 'Adventurer')],
  };
}
