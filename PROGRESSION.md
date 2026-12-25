# Progression

What paces the player: offline progress, character slots, active play, unlocks, and how the simulator measures them.

## Offline progress

On return, the game runs the same simulation over the time away, in steps of `CATCH_UP_STEP_MS`, capped at the offline cap: `BASE_OFFLINE_HOURS` (12) plus any unlocks (D1, D2). Offline catch-up is never active, so active abilities and active-only bonuses never apply to it (D7).

## Away report

When the game opens after more than `AWAY_REPORT_MIN_SECONDS` away, a dialog shows what the time credited by offline catch-up did (D23). It states the progress credited and, when you were away longer than the cap, how long you were away and the cap. Then one block per character: what they were doing when you left, actions completed, monsters killed, defeats, XP, levels gained (from, to), items gained, loot lost because the 20-slot window was full, and how many loot slots are waiting. The counts are kept per character while ticking, and they add up to the totals. Collect loot and close moves every character's loot window into the bank; Close leaves it waiting; Escape closes. The notices from the same time go to the Notices menu without pop-ups.

## Characters

An account starts with `BASE_CHARACTER_SLOTS` (2) character slots, plus any unlocks (D3). All characters share one bank. Creating a second character is optional.

## Active play

A session is active while the game is open and visible on a screen: the browser tab is showing (even unfocused, e.g. on a second screen while the player watches something else), or later the desktop app's window is not minimized. No clicking is needed. A minimized window or a tab behind another tab is not active; that time is credited by offline catch-up instead, with the offline cap (D9). Active abilities use the flag: `useAbility` refuses to work without it (D14).

## Notices and rates

While the game ticks it raises notices (D22): a level reached, an action unlocked by that level, and a rare drop. They appear as pop-up notices for `TOAST_SECONDS`, and the last `NOTICE_HISTORY` stay in the Notices menu in the header; a click opens the page they are about. A tick report keeps at most `EVENT_LIMIT` notices, so a long offline stretch cannot flood it. Offline catch-up collects the same notices for the away report. The Settings page can turn pop-ups off and the loot-loss question off; both are kept in the browser, not in the save.

## Unlocks

None yet. The engine already reads `offlineHours`, `characterSlots` and `bankSlots` from the unlocks table (D3, D24).

## Measurement

`npm run sim` plays the real engine without a human and reports time to skill milestones. It prints the configuration it actually ran at, read back from the running game. `npm run sim -- --skills` plays every skill with one idle character on its best action per XP per second and reports the hours to levels 10 to 50 (crafting inputs are assumed supplied, so the time to gather them is not counted). `npm run sim -- --fights` plays each monster idle at several levels and reports kills and defeats per hour. `npm run sim -- --offline-check` compares offline catch-up against the same time played live, for skill actions and for a fight with random hits and drops, which must agree exactly. It is a floor, not a verdict: it says which of two builds is faster under the same plan, never how fun or hard the game is (D5).
