# Progression

What paces the player: offline progress, character slots, active play, unlocks, and how the simulator measures them.

## Offline progress

On return, the game runs the same simulation over the time away, in steps of `CATCH_UP_STEP_MS`, capped at the offline cap: `BASE_OFFLINE_HOURS` (12) plus any unlocks (D1, D2). The capped time is then worth `OFFLINE_SHARE` (70%) of the same time played, so a twelve-hour night is banked whole and replayed as 8.4 hours (D103). The share multiplies the time, never the rewards: there are fewer actions and fewer kills, each of them whole and with its honest odds, food use and risk of defeat. Catch-up over a time away therefore equals live play over `OFFLINE_SHARE` of it, exactly, which is what `npm run sim -- --offline-check` asserts. Offline catch-up is never active, so active abilities and active-only bonuses never apply to it (D7).

## Away report

When the game opens after more than `AWAY_REPORT_MIN_SECONDS` away, a dialog shows what the time credited by offline catch-up did (D23). It states the progress credited and, when you were away longer than the cap, how long you were away and the cap. Then one block per character: what they were doing when you left, actions completed, monsters killed, defeats, XP, levels gained (from, to), items gained, loot lost because the 20-slot window was full, and how many loot slots are waiting. The counts are kept per character while ticking, and they add up to the totals. Collect loot and close moves every character's loot window into the bank; Close leaves it waiting; Escape closes. The notices from the same time go to the Notices menu without pop-ups.

## Characters

An account starts with `BASE_CHARACTER_SLOTS` (2) character slots, plus any unlocks (D3). All characters share one bank. Creating a second character is optional.

Characters are made in a small form (name of 1 to `NAME_MAX_LENGTH` letters), renamed and deleted from the Settings page (D35). Deleting needs the exact name typed, removes the character with their skills and worn gear, leaves the shared Bank alone, and is refused for the last character. Characters act at the same time (Q3).

## Active play

A session is active while the game is open and visible on a screen: the browser tab is showing (even unfocused, e.g. on a second screen while the player watches something else), or later the desktop app's window is not minimized. No clicking is needed. A minimized window or a tab behind another tab is not active; that time is credited by offline catch-up instead, with the offline cap (D9). Active abilities use the flag: `useAbility` refuses to work without it (D14).

## Notices and rates

While the game ticks it raises notices (D22): a level reached, an action unlocked by that level, and a rare drop. They appear as pop-up notices for `TOAST_SECONDS`, and the last `NOTICE_HISTORY` stay in the Notices menu in the header; a click opens the page they are about. A tick report keeps at most `EVENT_LIMIT` notices, so a long offline stretch cannot flood it. Offline catch-up collects the same notices for the away report. The Settings page can turn pop-ups off and the loot-loss question off; both are kept in the browser, not in the save.

## Statistics

The Statistics page (key 7, D40) shows lifetime totals for the account: game time (including time away), game time spent playing with the game open (D9), actions finished, monsters defeated, times defeated, coins earned (from drops and sales), items lost to a full loot window, XP earned per skill, and kills per monster. The totals are collected from what each tick reports, so offline progress counts too, and they belong to the account: deleting a character does not remove their share. A save from before the page starts its XP totals from the characters' current XP and everything else from zero.

## Goals

The Goals page (D28) lists short targets between levels, each a row in `src/data/goals.ts` with a name, a condition and a reward text. A condition is one of three kinds: `skillLevel` (the best of your characters reaches the level), `kills` (the account's total kills of a monster) or `ownItem` (the Bank plus everything worn holds that many). A goal is checked every tick, including offline, and stays done once reached; reaching one raises a gold notice and appears in the away report. Rewards are text only and empty for now; nothing is granted. All numbers are placeholders.

| Id | Name | Kind | Target | Amount |
|---|---|---|---|---|
| first_logs | Timber! | ownItem | normal_logs | 10 |
| woodcutting_5 | Lumberjack | skillLevel | woodcutting | 5 |
| mining_10 | Prospector | skillLevel | mining | 10 |
| first_bar | First bar | ownItem | bronze_bar | 1 |
| smithing_15 | Journeyman smith | skillLevel | smithing | 15 |
| rats_25 | Pest control | kills | rat | 25 |
| goblins_25 | Goblin hunter | kills | cave_goblin | 25 |
| sword_owned | Armed | ownItem | bronze_sword | 1 |
| cows_25 | Cattle drover | kills | cow | 25 |
| attack_20 | Swordsman | skillLevel | attack | 20 |
| steel_set | Steel body | ownItem | steel_body | 1 |
| trolls_10 | Troll hunter | kills | deep_troll | 10 |

## Unlocks

Upgrades are rows in `src/data/unlocks.ts`, sold in the Shop for coins (D32). A row adds to one baseline: `offlineHours` to the offline cap, `characterSlots` to the character slots, `bankSlots` to the Bank slots (D3, D24). Each is bought once, and a row may need another row first, so a series is a chain. The player chooses what to buy; nothing is bought automatically. Skill-level requirements and rows for auto-eat and auto-collect are not designed yet (the designer wants them unlockable later, D32). All numbers are placeholders.

| Id | Name | Effect | Price | Needs |
|---|---|---|---|---|
| bank_slot | Bank Slot | +1 Bank slot | 40 | - |
| rest | Longer Rest | +2 offline hours | 3000 | - |
| restful | Restful Sleep | +5% of the offline rate | 5000 | rest |
| auto_eat | Auto-eat | auto-eat below 50% HP | 20000 | - |
| character_1 | Extra Character Slot | +1 character slot | 5000 | - |

The Bank Slot row is repeatable (D41): it gives one Bank slot each time and stays on sale. The price column is the first purchase; each one after costs 1.08 times the last, rounded (`priceGrowth` in `src/data/unlocks.ts`, placeholder numbers). The Longer Rest row is repeatable too (D63), but only 4 times: +2 offline hours each, so +8 hours at most, and each purchase costs 1.6 times the last (3000, 4800, 7680, 12288; `maxCount` in `src/data/unlocks.ts`). Once all 4 are bought the row reads "All bought". Restful Sleep is repeatable 4 times as well (D104), needs Longer Rest first, and raises the offline share by 5 points each (70% to 90%, which is `OFFLINE_SHARE_CAP`), at 1.7 times the last price (5000, 8500, 14450, 24565). It can never reach 100%: an hour away is always worth less than an hour played. Every other row is bought once. A new account has `BASE_BANK_SLOTS` (25) slots.

## Combat pace (D113)

A kill is worth `TRAINING_POOL` (3) shares of the monster's XP to every style. Focus one skill and it takes all three; leave the focus on everything and the shares are split evenly between the skills the style trains, so melee gets one each and ranged and magic one and a half each. Every style therefore earns the same XP from the same kill, and one skill takes the same time to 99 whichever style it belongs to.

The measurement is `npm run sim -- --combat-pace`: one character per skill, focused on it, the best weapon and armour its levels allow, moving every two hours to the monster that gave the most XP in a trial without a defeat, with the style's other skills kept level with the focused one because a player rotates their focus. It eats, with auto-eat bought and cooked shark in the slot, because since D114 regeneration is far too slow to keep a fighter standing; the figures below are the same with or without food, since a character that eats is never the one regeneration was saving.

| Focused skill | Hours to 99 |
|---|---|
| attack | 235 |
| strength | 231 |
| defence | 232 |
| ranged | 203 |

Magic is not in that table because it is not in the band: a focused magic character needs roughly 865 hours. The strongest staff adds 5 damage where the strongest sword adds 16, and the spells cap low. Monster XP is shared by every style and cannot separate them, so closing that gap means staves, spells and a balance pass of its own.

## Measurement

`npm run sim` plays the real engine without a human and reports time to skill milestones. It prints the configuration it actually ran at, read back from the running game. `npm run sim -- --skills` plays every skill with one idle character on its best action per XP per second and reports the hours to levels 10 to 50 (crafting inputs are assumed supplied, so the time to gather them is not counted). `npm run sim -- --fights` plays each monster idle at several levels and reports kills and defeats per hour. `npm run sim -- --offline-check` compares offline catch-up against the same time played live, for skill actions and for a fight with random hits and drops, which must agree exactly. It is a floor, not a verdict: it says which of two builds is faster under the same plan, never how fun or hard the game is (D5).
