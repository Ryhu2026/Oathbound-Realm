// The baseline configuration (D1). Every variant is a row of multipliers on these, never an edit to them.
// Every constant here must be documented in REFERENCE.md and read somewhere in src/ (the audit checks both).

/** Name of the game (D1, D10). One value, so renaming the game is one line. */
export const GAME_NAME = 'Oathbound Realm';

/** XP needed to go from level L to L+1 is XP_BASE × XP_GROWTH^(L−1) (D1). Open-ended: no level cap. */
export const XP_BASE = 50;
export const XP_GROWTH = 1.08;

/** Offline progress is capped at this many hours before unlocks (D1). */
export const BASE_OFFLINE_HOURS = 12;

/** Character slots an account starts with (D3, placeholder). */
export const BASE_CHARACTER_SLOTS = 2;

/** Offline catch-up advances the simulation in steps of this many milliseconds (D2). */
export const CATCH_UP_STEP_MS = 1000;

/** The browser game saves this often, in seconds (D2). */
export const AUTOSAVE_SECONDS = 10;

/** Save format version; bump it and add a migration in core/save.ts when the shape of the state changes (D2). */
export const SAVE_VERSION = 1;

/** Browser save slot of the released page; the playtest page under /dev/ uses its own (D12). */
export const SAVE_KEY = 'oathbound-save';
export const DEV_SAVE_KEY = 'oathbound-save-dev';
