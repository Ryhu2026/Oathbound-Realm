// Saving and loading (D2). Versioned JSON; each migration lifts a save one version.
// The export string doubles as the run export the designer can paste back (PLAYBOOK 3.7).
import { SAVE_VERSION } from '../data/constants';
import type { GameState } from './state';

type Migration = (old: any) => any;

/** MIGRATIONS[n] turns a version-n save into a version-(n+1) save. */
const MIGRATIONS: Record<number, Migration> = {};

export function serialize(state: GameState): string {
  return JSON.stringify(state);
}

export function deserialize(text: string): GameState {
  let data = JSON.parse(text);
  if (typeof data?.version !== 'number') throw new Error('not a save');
  if (data.version > SAVE_VERSION) throw new Error(`save is from a newer version (${data.version})`);
  while (data.version < SAVE_VERSION) {
    const migrate = MIGRATIONS[data.version];
    if (!migrate) throw new Error(`no migration from version ${data.version}`);
    data = migrate(data);
  }
  return data as GameState;
}

export function exportString(state: GameState): string {
  return btoa(unescape(encodeURIComponent(serialize(state))));
}

export function importString(text: string): GameState {
  return deserialize(decodeURIComponent(escape(atob(text.trim()))));
}
