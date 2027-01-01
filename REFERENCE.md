# Reference

Every constant, with the table that holds it. The audit checks each value here against the code and fails if a constant is not read anywhere in `src/`.

## Constants (`src/data/constants.ts`)

| Constant | Value | Meaning |
|---|---|---|
| GAME_NAME | Oathbound Realm | Name of the game, from the GitHub repository (D1, D10) |
| XP_CURVE_BASE | 300 | The 300 in the OSRS curve: each level adds about 300 × 2^(L/7) points (D94) |
| XP_CURVE_DOUBLING | 7 | Levels for the XP per level to double (D94) |
| XP_CURVE_DIVISOR | 4 | The point sum is divided by this to give XP (D94) |
| OFFLINE_SHARE | 0.7 | What an hour away is worth against an hour played: the banked time is multiplied by this before it is replayed (D103) |
| OFFLINE_SHARE_CAP | 0.9 | The most the Shop's Restful Sleep rows can raise the offline share to (D104) |
| BASE_OFFLINE_HOURS | 12 | Offline cap before unlocks (D1) |
| BASE_CHARACTER_SLOTS | 2 | Character slots before unlocks (D3) |
| CATCH_UP_STEP_MS | 1000 | Offline catch-up step (D2) |
| AUTOSAVE_SECONDS | 10 | Browser autosave interval (D2) |
| SAVE_VERSION | 22 | Save format version; 2 added combat (D2, D14), 3 the full equipment slot list (D20), 4 the loot window (D21), 5 per-monster kill counts (D27), 6 the goals reached (D28), 7 each character's food slot (D34), 8 the loot log (D37), 9 the statistics (D40), 10 one repeatable Bank Slot row (D41), 11 the named areas (D44), 12 the ability bar (D49), 13 the Prayer skill (D50), 14 the farm plots (D54), 15 Ranged, Magic, arrows and spells (D55), 16 the training focus (D57), 17 one repeatable Longer Rest row (D63), 18 the Crafting skill (D64), 19 the stagger a fight owes (D99), 20 the harmful effects on a fight (D105), 21 raw meat and its cooked version (D109), 22 the cooking fuel a character burns (D110) |
| LOOT_SLOTS | 20 | Slots in the loot window; one slot per item type, any quantity (D21) |
| START_HITPOINTS_LEVEL | 10 | A new character's Hitpoints level (D14) |
| HP_PER_LEVEL | 5 | Maximum hit points per Hitpoints level (D14) |
| NAME_MAX_LENGTH | 20 | Longest character name (D35) |
| LOOT_LOG_SIZE | 20 | How many drops the loot log keeps per character (D37) |
| BOSS_ACTIVE_KILLS | 2 | A progress boss needs an active session until the account has beaten it this many times (D36) |
| AUTO_EAT_PERCENT | 50 | Auto-eat eats when hit points fall below this percent of the maximum (D34) |
| TRAINING_POOL | 3 | Shares of a kill's XP every style gets, so one skill takes the same time to 99 in all three (D113) |
| DEFENCE_WEAK_SHARE | 0.25 | What a piece of armour keeps against the style its class is weak to (D112) |
| DAMAGE_REDUCTION_CAP | 50 | Most percent damage reduction worn equipment can give (D26) |
| ACCURACY_PAD | 5 | Added to Attack and Defence level to make your accuracy and defence ratings (D14, D19) |
| STRENGTH_PER_MAX_HIT | 2 | Strength levels per extra maximum hit (D14) |
| UNARMED_SPEED_SECONDS | 3 | Seconds between attacks with no weapon (D14) |
| MONSTER_RESPAWN_SECONDS | 1.5 | Pause before the next monster after a kill (D14) |
| REGEN_INTERVAL_SECONDS | 10 | Seconds between hit point regeneration (D14, D114) |
| REGEN_FRACTION | 0.01 | Fraction of maximum hit points regenerated each time, rounded up (D14, D114) |
| COMBAT_LOG_LINES | 8 | Lines the fight log keeps (D14) |
| COMBAT_LEVEL_BASE_WEIGHT | 0.25 | Weight of Defence + Hitpoints in the combat level (D16) |
| COMBAT_LEVEL_MELEE_WEIGHT | 0.325 | Weight of Attack + Strength in the combat level (D16) |
| RARE_DROP_CHANCE | 0.1 | A drop with a chance below this is rare and raises a notice (D22) |
| PERFECT_COOK_BASE | 0.05 | Chance a cook comes out twice at the recipe's own level (D111) |
| PERFECT_COOK_PER_LEVEL | 0.004 | How much that chance grows per level above the recipe (D111) |
| PERFECT_COOK_MAX | 0.25 | The most a perfect cook chance can reach (D111) |
| FAIL_DROP_PER_LEVEL | 0.01 | A risky action's failure chance falls this much per level above its requirement (D52) |
| FAIL_MIN | 0.05 | A risky action never fails less often than this (D52) |
| PRAYER_DRAIN_UNIT_SECONDS | 36 | A prayer with drain value d loses a prayer point every 36 / d seconds in a fight; values add (D50) |
| REDEMPTION_HEAL | 0.25 | Redemption heals this fraction of maximum hit points (D50) |
| REDEMPTION_PERCENT | 10 | Redemption triggers when a hit leaves you below this percent of maximum hit points (D50) |
| EVENT_LIMIT | 200 | Most notices one tick report keeps (D22) |
| TOAST_SECONDS | 4 | Seconds a pop-up notice stays on screen (D22) |
| NOTICE_HISTORY | 50 | Notices the bell menu keeps (D22) |
| XP_RATE_WINDOW_SECONDS | 300 | XP per hour and time to the next level are measured over this many seconds of play (D22) |
| AWAY_REPORT_MIN_SECONDS | 120 | Time away after which the while-you-were-away report opens (D23) |
| BASE_BANK_SLOTS | 25 | Item types the Bank holds before unlocks; one slot per type, any quantity (D24, placeholder) |
| STAGGER_DELAY_MS | 300 | How long each monster attack a stagger delays is pushed back, in milliseconds (D99) |
| SELL_WARN_PERCENT | 25 | Selling this share of a stack or more asks first; the Settings page changes it, 0 never asks (D24, D98) |
| SAVE_KEY | oathbound-save | Browser save slot of the released page (D12) |
| DEV_SAVE_KEY | oathbound-save-dev | Browser save slot of the playtest page under /dev/ (D12) |

## Formulas

- Total XP for level L: `floor(Σ_{l=1}^{L−1} floor(l + XP_CURVE_BASE × 2^(l / XP_CURVE_DOUBLING)) / XP_CURVE_DIVISOR)`, the OSRS table (`src/core/xp.ts`, D94). Level 99 is 13,034,431 XP; level 92 is about half of it.
- Total XP for level L: the sum of those, each part a geometric series.
- Active session: the page or app is open and visible on a screen (`sessionActive` in `src/core/rules.ts`, D9).
- Browser save slot: `saveKeyFor(pathname)` in `src/core/rules.ts` gives `DEV_SAVE_KEY` for a path containing `/dev/`, otherwise `SAVE_KEY` (D12).
- Accuracy rating (you): `Attack level (Ranged or Magic level with a bow or a staff, D55) + ACCURACY_PAD + accuracy of worn equipment` (`accuracyRating`, D19). Defence rating (you): `Defence level + ACCURACY_PAD + defence of worn equipment` (`defenceRating`). A monster's ratings are the numbers in its table row.
- Hit chance: `accuracy rating / (accuracy rating + defence rating)` of attacker and defender (`hitChance` in `src/core/rules.ts`); your attacks use your accuracy against the monster's defence, its attacks use its accuracy against your defence rating.
- Largest hit you deal: `1 + floor(Strength / STRENGTH_PER_MAX_HIT) + damage of worn equipment`; a hit rolls 1 to that (`playerMaxHit`). With a bow the same, from Ranged, plus the damage of the chosen arrow; with a staff it is the chosen spell's largest hit plus the damage of worn equipment (D55). A monster's hit rolls 1 to its maximum hit.
- Average hit: `(1 + largest hit) / 2` (`averageHit`). Expected damage per second: `hit chance × average hit / seconds between attacks`, for you (`playerDps`) and for a monster (`monsterDps`); abilities are not counted.
- Combat level: `floor(COMBAT_LEVEL_BASE_WEIGHT × (Defence + Hitpoints) + COMBAT_LEVEL_MELEE_WEIGHT × the best of (Attack + Strength), 2 × Ranged, 2 × Magic)` (`combatLevel` in `src/core/rules.ts`, D16); a new character is level 3.
- Maximum hit points: `Hitpoints level × HP_PER_LEVEL` (`maxHp`).
- Offline credited time: `min(time away, offline cap)` (`src/core/offline.ts`).

## Data tables

| Table | File | Document |
|---|---|---|
| Skills | `src/data/skills.ts` | `SKILLS.md` |
| Actions | `src/data/actions.ts` | `SKILLS.md` |
| Items | `src/data/items.ts` | `ITEMS.md` |
| Unlocks | `src/data/unlocks.ts` | `PROGRESSION.md` |
