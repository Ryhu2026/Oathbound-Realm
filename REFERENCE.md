# Reference

Every constant, with the table that holds it. The audit checks each value here against the code and fails if a constant is not read anywhere in `src/`.

## Constants (`src/data/constants.ts`)

| Constant | Value | Meaning |
|---|---|---|
| GAME_NAME | Oathbound Realm | Name of the game, from the GitHub repository (D1, D10) |
| XP_BASE | 50 | XP from level 1 to 2 (D1) |
| XP_GROWTH | 1.08 | Growth of XP per level (D1) |
| BASE_OFFLINE_HOURS | 12 | Offline cap before unlocks (D1) |
| BASE_CHARACTER_SLOTS | 2 | Character slots before unlocks (D3) |
| CATCH_UP_STEP_MS | 1000 | Offline catch-up step (D2) |
| AUTOSAVE_SECONDS | 10 | Browser autosave interval (D2) |
| SAVE_VERSION | 1 | Save format version (D2) |
| SAVE_KEY | oathbound-save | Browser save slot of the released page (D12) |
| DEV_SAVE_KEY | oathbound-save-dev | Browser save slot of the playtest page under /dev/ (D12) |

## Formulas

- XP to next level: `XP_BASE × XP_GROWTH^(L−1)` (`src/core/xp.ts`).
- Total XP for level L: `XP_BASE × (XP_GROWTH^(L−1) − 1) / (XP_GROWTH − 1)`.
- Active session: the page or app is open and visible on a screen (`sessionActive` in `src/core/rules.ts`, D9).
- Browser save slot: `saveKeyFor(pathname)` in `src/core/rules.ts` gives `DEV_SAVE_KEY` for a path containing `/dev/`, otherwise `SAVE_KEY` (D12).
- Offline credited time: `min(time away, offline cap)` (`src/core/offline.ts`).

## Data tables

| Table | File | Document |
|---|---|---|
| Skills | `src/data/skills.ts` | `SKILLS.md` |
| Actions | `src/data/actions.ts` | `SKILLS.md` |
| Items | `src/data/items.ts` | `ITEMS.md` |
| Unlocks | `src/data/unlocks.ts` | `PROGRESSION.md` |
