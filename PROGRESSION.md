# Progression

What paces the player: offline progress, character slots, active play, unlocks, and how the simulator measures them.

## Offline progress

On return, the game runs the same simulation over the time away, in steps of `CATCH_UP_STEP_MS`, capped at the offline cap: `BASE_OFFLINE_HOURS` (12) plus any unlocks (D1, D2). Offline catch-up is never active, so active abilities and active-only bonuses never apply to it (D7).

## Characters

An account starts with `BASE_CHARACTER_SLOTS` (2) character slots, plus any unlocks (D3). All characters share one bank. Creating a second character is optional.

## Active play

A session is active while the last click or key press was at most `ACTIVE_WINDOW_SECONDS` (60) seconds ago (D7). Nothing uses it yet.

## Unlocks

None yet. The engine already reads `offlineHours` and `characterSlots` from the unlocks table (D3).

## Measurement

`npm run sim` plays the real engine without a human and reports time to skill milestones. It prints the configuration it actually ran at, read back from the running game. `npm run sim -- --offline-check` compares offline catch-up against the same time played live. It is a floor, not a verdict: it says which of two builds is faster under the same plan, never how fun or hard the game is (D5).
