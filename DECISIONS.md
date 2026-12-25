# Decisions

Append-only. A reversed decision stays, with the reversal noted beneath it. Every entry: what was asked, what was done, decisions of mine, why, measured / not measured.

## D1: Baseline, XP curve and offline cap

**What was asked.** Skills follow a level curve with XP thresholds and are open-ended; offline progress is capped, the cap raised by unlocks; base cap 12 hours. Medieval fantasy with magic. Working title Duskfall Realms.
**What was done.** One baseline in `src/data/constants.ts`. XP to go from L to L+1 is `50 × 1.08^(L−1)`; no level cap. `BASE_OFFLINE_HOURS` 12. `GAME_NAME` is one constant so renaming is one line. Every later variant (difficulty, mode, class) is a row of multipliers on the baseline, never an edit to it.
**Decisions of mine.** The exponential curve. Other reading: a polynomial curve `a × L^b`, which grows more slowly at high levels; switching is one function in `src/core/xp.ts`. Levels are derived from XP and never stored, so a curve change re-levels every save consistently.
**Why.** An exponential curve keeps an uncapped level meaningful: about 100k XP per level at level 100 and 2×10⁸ at 200.
**Measured / Not measured.** `npm run sim` with the placeholder action (10 XP every 3 seconds, one character, idle): level 40 at 1.0 h, 50 at 2.2 h, 60 at 4.8 h, 70 at 10.5 h, 80 at 22.7 h. Each 10 levels takes about 2.16 times as long as the last (1.08^10), as the formula says. Not measured: real actions grant different XP, so these hours say nothing about the pace of the real game; the curve's feel is untested.

## D2: Engine architecture

**What was asked.** A framework built before content, with the checks that go with it.
**What was done.** `src/core/` is a pure simulation with no drawing: state, `tick(state, dt)`, commands. The browser game, the simulator and offline catch-up all call the same `tick()`. Offline catch-up runs `tick()` over the time away in 1-second steps (`CATCH_UP_STEP_MS`). The RNG seed lives in the state. Saves are versioned JSON with a migration table; the export string is the run export. Autosave every 10 seconds.
**Decisions of mine.** Big-number support (`break_eternity.js`) is deferred until numbers need it; until then plain numbers. Alternative: add it now behind a wrapper. Offline catch-up steps at 1 second rather than one large step, so it behaves exactly like live play at the cost of 43,200 steps for 12 hours.
**Why.** One simulation for every caller means a test can never disagree with the game because it reimplemented it (Thornfall D58).
**Measured / Not measured.** The offline check (`npm run sim -- --offline-check`) compares catch-up with live play. Catch-up speed on a slow PC with many characters is not measured.

## D3: Several characters and a shared bank

**What was asked.** Build the frame around several characters, but never require more than one. All characters share one storage space and can reach everything at any time.
**What was done.** State is split into the account (shared bank, unlocks) and characters (skill XP, current action). `createCharacter` respects a slot limit of `BASE_CHARACTER_SLOTS` plus unlocks. The unlocks table already feeds the offline cap and slot count.
**Decisions of mine.** Two slots at the start, as a placeholder so the multi-character frame is exercised from day one. How further slots are earned is not decided. Alternative: start with one slot and unlock the second.
**Why.** Changing from one character to many after content exists would touch every system; the frame costs little now.
**Measured / Not measured.** Not measured.

## D4: The idle invariant and bosses

**What was asked.** Gathering, crafting and ordinary fights never require active play. Bosses may require active abilities while they are a progress boss; once outgeared or outlevelled they can be done fully idle or offline, where active play helps but isn't needed. Boss loot is not constrained yet.
**What was done.** Recorded as a design rule in `COMBAT.md`. There is no "requires active" flag: difficulty comes from numbers, never from a mechanic idle play cannot answer.
**Decisions of mine.** When combat exists the simulator gets two checks: every ordinary monster is beatable idle at its intended level, and every boss is beatable idle above its intended level.
**Why.** A flag would make "outgear it" impossible; numbers keep it possible by construction.
**Measured / Not measured.** No combat exists; nothing measured.

## D5: Gate tooling

**What was asked.** The audit, mutation test and release tools first; GitHub Actions that build a release on every push to main. Releases for the browser, with a Windows installer at Claude's judgement (never Mac or Linux).
**What was done.** `tools/doc-audit.ts`, `tools/audit-mutate.ts`, `tools/release.ts`, `tools/sim.ts`, git hooks in `tools/hooks/`. Workflows: push to DEV builds and deploys the playtest page at `/dev/`; push to main audits, runs the mutation test, builds, publishes a GitHub Release and deploys the live page.
**Decisions of mine.** The tools are TypeScript run with `tsx` rather than the playbook's `.js`, so the audit imports the game's data tables and engine directly instead of parsing source. The Windows installer (Tauri) is deferred until the first slice is playable (IDEAS.md); it will be unsigned, so Windows shows a warning on first run. Alternative: browser only.
**Why.** A tiny game with a working gate is worth more than a large game without one (PLAYBOOK section 10).
**Measured / Not measured.** The audit's check count and the mutation result are printed by the tools. The GitHub workflows have not run: no repository exists yet.

## D6: Placeholder content

**What was asked.** Build the framework before the first slice.
**What was done.** One skill (Woodcutting), one action (Normal Tree: level 1, 3 seconds, 10 XP, 1 Normal Logs) and one item (Normal Logs), so every engine path and audit check has something real to work on.
**Decisions of mine.** All values are placeholders and will be replaced in the first slice.
**Why.** An empty table cannot prove that the audit reads it.
**Measured / Not measured.** Not measured.

## D7: What counts as active play

**What was asked.** Active abilities reward active play; later, bonuses for active sessions.
**What was done.** `tick()` receives an `active` flag. The browser game sets it while the last click or key press was at most 60 seconds ago (`ACTIVE_WINDOW_SECONDS`). Offline catch-up always passes `false`.
**Decisions of mine.** The 60-second window. Alternative: active only while the tab has focus.
**Why.** A visible, focused tab alone does not mean someone is playing.
**Measured / Not measured.** Nothing uses the flag yet.

*Reversed by D9: active now means the game is open and visible, not recent input.*

## D8: Panels rebuild only when they change

**What was asked.** Nothing; found by playing the built game in a headless browser.
**What was done.** The page rebuilt every panel 60 times a second, so a button was replaced between mouse-down and mouse-up and the click was lost. Panels are now replaced only when their markup changes; progress bars are filled in place every frame (`setHtml` in `src/ui/main.ts`).
**Decisions of mine.** No UI framework yet; the real UI style is still to be chosen, and the choice may bring one.
**Why.** A start button that misses clicks makes the game feel broken.
**Measured / Not measured.** After the fix the headless run started an action, simulated 20 h away (credited 12.00 h, 14,400 completions, level 71) and added a character, with no page errors. Not measured: the audit does not check the UI; a browser smoke test is a candidate check (IDEAS.md).

## D9: Active means open and visible, not recent clicks

**What was asked.** An active session is when the web tab or the application is open, not when the last click was some seconds ago: an idle player may keep the game open and watch a series on a second screen without clicking.
**What was done.** Reverses D7. `sessionActive(visibility)` in `src/core/rules.ts` returns true when the page is visible (`document.visibilityState === 'visible'`); the browser game passes it to `tick()` every frame. `ACTIVE_WINDOW_SECONDS` and the input listeners are removed.
**Decisions of mine.** "Open" is read as open and visible on a screen. A tab open but behind another tab, or a minimized window, is not active: browsers pause pages that are not showing, so that time is credited by offline catch-up, never active, and capped at the offline cap. *Other reading:* any open tab counts, even hidden. Rejected for now because a forgotten background tab would then skip the offline cap and collect every active-play bonus forever; switching is one line in `sessionActive` plus crediting hidden time as active in `src/ui/main.ts`.
**Why.** The designer's rule; visibility is what the browser can report reliably.
**Measured / Not measured.** The audit checks the rule and that the game uses it. Not measured: some browsers on some systems also report a page as hidden when another window fully covers it on the same screen; not tested in a real browser yet.

## D10: The game is named Oathbound Realm

**What was asked.** Use the name of the GitHub repository (Oathbound-Realm); "Duskfall Realms" was only a working title.
**What was done.** `GAME_NAME` is now "Oathbound Realm" (one line in `src/data/constants.ts`); the page title, heading, README, CLAUDE.md, package name, release zip name and the audit's mutation text follow. The browser save key changed from `duskfall-save` to `oathbound-save`; no player had a save under the old key.
**Decisions of mine.** D1 is left as written, as the log is append-only; it records the working title. Other reading: keep the old save key so an early save would survive; not needed, since nothing was ever played on a hosted page.
**Why.** One name per thing, in the game and in the documents.
**Measured / Not measured.** The audit checks that the page title, heading, README and CLAUDE.md use `GAME_NAME`. Not measured: how the name looks in the final UI style, which is still undecided.

## D11: README is for players; developer instructions live in CLAUDE.md

**What was asked.** The README should contain only things a person can understand; remove the run commands and file map, and the "read PLAYBOOK.md and CLAUDE.md first" line, which is for Claude.
**What was done.** README keeps the description, status and how to play, with no decision numbers. The commands table and file map moved to `CLAUDE.md`; the audit now requires those headings there instead of in the README. The mutation that tested a fake decision citation in the README now targets `SKILLS.md`.
**Decisions of mine.** Decision numbers are dropped from the README because a player cannot follow them; the log still holds the reasoning. Other reading: keep a short "for developers" link; not done, since the designer asked for human-only text.
**Why.** One audience per document.
**Measured / Not measured.** The audit and mutation test run on the committed tree. Not measured: how the README reads on the GitHub page.

## D12: The playtest page has its own save slot

**What was asked.** Keep the playtest page (/dev/) and the released page from sharing one save.
**What was done.** Both pages are on one site, so they shared the browser save `oathbound-save` (seen on 2026-12-25: a level-2 save made on /dev/ appeared on the live page). `saveKeyFor(pathname)` in `src/core/rules.ts` returns `DEV_SAVE_KEY` (`oathbound-save-dev`) for a path under `/dev/`, otherwise `SAVE_KEY`. The browser game uses it for reading and writing.
**Decisions of mine.** The slot is chosen by the page path, so no setting is needed. Other reading: a button to copy a save from one page to the other; the existing Export and Import save already do that.
**Why.** A playtest build can change the save format before the released one does; a shared slot could break the live game.
**Measured / Not measured.** The audit checks the key for both paths and that the game reads and writes through it. Not measured: a real browser on the hosted pages (checked after the push).

## D13: First slice, part 1: Woodcutting, Mining, Smithing

**What was asked.** "Do the playable slice": a small first slice with gathering and crafting skills (scope agreed: about two gathering skills, one crafting skill, then combat).
**What was done.** Three skills and 13 actions in `src/data/`. Woodcutting: Normal (L1), Oak (L10), Willow (L25). Mining: Copper and Tin (L1), Iron (L15), Coal (L30). Smithing: Bronze, Iron and Steel bars (L1, L15, L30; steel needs 1 iron ore and 2 coal), and Bronze, Iron and Steel swords (L3, L18, L33; 2 bars each). 13 items. The swords are equipment for combat, not yet wearable. `npm run sim -- --skills` added to the simulator.
**Decisions of mine.** Smithing is the crafting skill, chosen because the approved mock-up and icons already show ore and a sword. Ores and tiers follow the mock-up's Mining board (copper, tin, iron, coal first). Bars need one of each ore for bronze and one ore per bar for iron, as in Melvor. Other reading: a different first crafting skill (cooking, fletching); changing it is a table edit. All levels, times and XP are placeholders.
**Why.** A chain gather, smelt, forge gives the shared bank a real purpose and gives combat gear to equip.
**Measured / Not measured.** The simulator (idle, best action per XP per second, crafting inputs supplied): level 50 in Woodcutting 0.89 h, Mining 1.35 h, Smithing 0.79 h. That is far too fast; XP per action has to come down or the curve up when balancing. Not measured: the time to gather the inputs for Smithing, active play, how it feels.

## D14: First slice, part 2: visible auto-combat, weapon slot, Rat and Goblin, two abilities

**What was asked.** A proof of concept: automatic combat that is a visible fight (you hit, the enemy hits, and so on), a weapon slot and an armor slot with only the weapon used, a Rat and a Goblin, and the active-ability UI in the combat interface. Not more: the full framework and UI come first.
**What was done.** `src/core/combat.ts` runs a fight event by event: the character attacks every weapon-speed seconds, the monster every `attackSeconds`; each attack hits or misses. Four combat skills (Attack, Strength, Defence, Hitpoints); Hitpoints starts at level 10 and sets maximum hit points (level × `HP_PER_LEVEL`). The weapon slot takes the three swords (damage 2, 4, 6; 2.4 s); the armor slot exists and has no items. Monsters Rat and Goblin with drop tables (Goblin drops a Bronze Sword at 5%); Coins and Bones are new items. Power Strike (next attack triple, 14 s) and Second Wind (heal 30%, 30 s) are real: `useAbility` refuses without an active session and outside a fight, and offline catch-up never calls it. The Combat panel shows equipment, monster buttons, both hit point bars and attack timers, ability buttons with cooldowns, and the last 8 lines of the fight. Save version 2 with a migration from version 1. `npm run sim -- --fights` and a combat case in `--offline-check`.
**Decisions of mine.** (1) Fights advance event by event, so 50 ms ticks (browser) and 1 s ticks (offline) give exactly the same hour: the audit and the offline check compare them. (2) Hit chance is `(attacker + 5) / (attacker + 5 + defender + 5)`; a hit rolls 1 to the largest hit; monsters work the same way. (3) Defeat ends the fight and restores full hit points with no loss, so an idle character that is beaten stops rather than looping; other reading: lose some coins or retry automatically, easy to switch in `monsterAttack`. (4) `HP_PER_LEVEL` 5 (not 1): at 1 a level-1 character with a sword lost to a Goblin. (5) Kill XP goes to Attack, Strength and Defence equally, with a third to Hitpoints; other reading: choose a fighting style per fight, as Melvor does. (6) The armor slot has no items, so nothing reads it yet. (7) Cooldowns keep counting offline but nothing uses them there. (8) The ability UI is real, not a mock, because the engine part is small.
**Why.** A visible fight needs timers and events, not a won/lost calculation; event stepping is what keeps offline play identical to live play.
**Measured / Not measured.** `--fights`, idle, Bronze Sword, 10 seeds, 1 h: Rat 399 to 628 kills/h and Goblin 240 to 422 kills/h from level 1 to 30, with 0 defeats at every level. The offline check matches live play exactly for 0.5, 3 and 12 h of Goblin fights (random hits, drops and all). Headless browser: equipped a sword, fought a Goblin, used both abilities, no page errors. Not measured: real balance (kills barely get faster with level, which is a sign the numbers are placeholders), active-play value of the abilities, armor, how the panel feels, a phone-sized screen, the Combat panel in the playtest page (checked after the push).

## D15: Left-hand navigation panel and one page per skill

**What was asked.** Change the UI layout to the designer's whiteboard: all skills in a collapsible left-hand panel; clicking one opens its actions in the right-hand pane; skills must not all sit below each other in the centre.
**What was done.** The page is now a left panel and a right pane. The panel lists Adventure (Combat), Mining, Woodcutting, a collapsible group "More skills" (Smithing now; "all other skills go here eventually" on the whiteboard), and the Bank. The whole panel folds to a narrow strip with its top button. The right pane shows one page: a skill's level, XP bar and actions; the Bank with Export and Import save; or Adventure, which lists areas (new table `src/data/areas.ts`, "Area 1" with Rat and Goblin, as drawn on the whiteboard), the visible fight, abilities, equipment and the four combat skills. Which skills are top-level and which are grouped lives in `src/ui/nav.ts`, which the audit reads.
**Decisions of mine.** (1) The Bank moved from a right-hand column to a page in the panel, because the whiteboard has only two areas; other reading: keep a slim Bank column on the right. (2) Mining and Woodcutting are the top-level skills because they are the ones drawn; any skill added later lands in "More skills" unless added to `TOP_SKILLS`. (3) Combat skills are reached through Adventure, not the panel. (4) Starting a skill action still stops a fight (one thing at a time, D14), so switching pages never changes what the character does. (5) The panel's open and folded state is not saved. (6) "Area 1" is the whiteboard's placeholder name.
**Why.** One page per skill scales to many skills; the whiteboard is the designer's layout.
**Measured / Not measured.** The audit checks the panel reaches every skill, the Bank and Adventure, has a collapsible group, and that every monster is in exactly one area. A headless browser run opened every page, folded the group and the panel, fought a Rat, mined, and had no page errors. Not measured: appearance (placeholder style; the UI style is still undecided), a narrow or phone screen, whether the panel should remember its state.

## D16: UI skeleton after Melvor Idle's layout, in the Parchment & Ink look

**What was asked.** Replicate the Melvor Idle Mining page (screenshot) from a UI point of view as the foundation of how the UI will be modelled, keeping our own art style. A skeleton frame, not final.
**What was done.** (1) Left sidebar with a Bank row on top, then sections COMBAT (Adventure with the combat level, then Attack, Strength, Defence, Hitpoints with levels) and NON-COMBAT (Woodcutting, Mining, Smithing with levels); each section header folds, and the whole panel still folds to icons. This replaces D15's "More skills" group. (2) A skill page has a top strip (skill level, skill XP, XP bar) and a grid of action cards, four per row: verb, name, chips (item tag, XP, seconds), flat icon, what it needs (crafting) with how many you have, progress bar, what it gives, and a click hint. Clicking a card starts or stops it; the running card is highlighted and a card short of materials has a dashed edge. A locked action shows a grey icon, "Locked" and a red "Level N" chip. (3) The Bank is a grid of item tiles with icon, name, tag and count. (4) Adventure uses the same cards for monsters. (5) Parchment & Ink colours from the approved mock-up (system serif fonts stand in for Cinzel and EB Garamond, which cannot be loaded offline). (6) Items have a `tag` (Logs, Ore, Bar, Weapon, Currency, Bones), shown in `ITEMS.md`. `src/ui/look.ts` holds the verbs, and which icon belongs to which action and item. Six flat icons (tree, copper, tin, iron, coal, sword) are copied into `dist/icons` by the build; anything without an icon yet shows a dashed placeholder tile with its first letter. (7) The combat level is `floor(0.25 × (Defence + Hitpoints) + 0.325 × (Attack + Strength))`, Melvor's shape without Ranged, Magic or Prayer; a new character is level 3, as in the screenshot.
**Decisions of mine.** (1) Left out on purpose, because we have no such design yet: mastery, "View Checkpoints", "Spend Mastery Pool XP", Shop, the PASSIVE section (Farming, Township), the eye toggles on headers, and skills we do not have (Ranged, Magic, Prayer, Slayer, Fishing, Cooking, and the rest). Each lands when its system does. (2) The Bank stays in the sidebar, as Melvor has it; its number is how many kinds of item it holds (Melvor shows used slots out of a limit; we have no limit). (3) Combat skills appear in the sidebar as rows that open the Adventure page's skill section; they have no actions of their own. (4) A card's footer shows output and a click hint instead of Melvor's mastery trophy. (5) The icons are flat images from the 3D pipeline, as agreed; missing ones are visible placeholders rather than reused wrong icons. Other reading: reuse the sword icon for every sword tier; I chose the placeholder so gaps are not hidden.
**Why.** The designer wants the Melvor frame as the base of the UI, so later systems have a place to go.
**Measured / Not measured.** Audit checks: every item has a tag documented in `ITEMS.md`; every icon the UI names exists in `src/assets/icons`; every skill with actions has a verb; the combat level formula and a new character's level 3; the build copies icons. A headless browser run opened Adventure, Mining, Smithing and the Bank, mined, fought a Rat and folded the panel, with no page errors (only a missing favicon). Not measured: a phone-sized screen, the look of the real fonts, the Smithing chain end to end in a browser, balance (all numbers are still placeholders).

## D17: Stop a browser from mixing a new page with an old script

**What was asked.** The designer saw the Mining page with no visible progress bars after the D16 update (screenshot: old Start/Stop rows in the new colours).
**What was done.** The cause was a cached `main.js` from before D16 loaded by the new `index.html`; the old markup's bar fill had no style in the new stylesheet. The build now writes `main.js?v=<build time>` into `dist/index.html`, so every release loads its own script. A hard refresh also fixes an already-open page.
**Decisions of mine.** A query string rather than hashed file names, because it is one line and the page and script always come from the same build. Other reading: hashed names via esbuild, more files to track.
**Why.** GitHub Pages lets browsers cache scripts for a while; a mixed pair breaks silently.
**Measured / Not measured.** The audit checks the build writes the version into the page. Not measured: the designer's browser after the fix (needs one hard refresh to drop the old script).

## D18: Planned skills in the sidebar, and "framework first" as a project rule

**What was asked.** Prepare the other skills: a section in the left panel for the skills the game will have, named by the designer (Fishing, Cooking, Farming, Archaeology, Prayer, Runecrafting, Thieving), doing nothing yet. Make a note in the technical documentation that the focus is building all frameworks first so mechanics are easy to add later. The list is not complete.
**What was done.** New table `src/data/planned-skills.ts` (id, name, and the designer's one-line description). The sidebar has a third section, PLANNED, with a row for each; each opens a placeholder page showing the description and "not in the game yet". They are separate from `SKILLS`: no XP, no level, not in saves, not in the simulator. `SKILLS.md` has a "Planned skills" section with the table; `CLAUDE.md` has a "Framework first" section: name the place for a system now (table row, sidebar entry, placeholder page, document section, audit check) and do not invent mechanics to fill it.
**Decisions of mine.** (1) Planned skills are a separate table rather than entries in `SKILLS`, so saves, levels and the audit's skill rules are untouched; promoting one later is moving a row and adding actions. (2) One PLANNED section rather than sorting them into combat / non-combat now, because their kinds are not designed (Prayer may belong beside combat). (3) The row shows "soon" instead of a level. (4) The rule is in `CLAUDE.md` (working rules for me) and not in the player README. (5) No icons yet: the sidebar shows placeholder tiles.
**Why.** A named skill with a ready place costs little and keeps later work to the mechanics only.
**Measured / Not measured.** The audit checks every planned skill is in `SKILLS.md` with its name and text, is not also a real skill, and has a page in the panel, and that the placeholder page is wired. Not measured: how the longer sidebar looks on small screens.

## D19: Equipment stats, accuracy and defence ratings, and the combat stats UI

**What was asked.** A skeleton framework for equipment and weapons that give stats (a weapon has a damage value and an accuracy value) which set how much damage the player does and the chance to hit against an enemy's defence rating, so higher-level enemies need more accuracy. Any future weapon must have this information. Give every enemy a defence rating and a hit chance against the player's defence rating, both ways. Think about which other stats are needed. Build the UI: each enemy shows its defence, max hit, and so on; the player can see their own damage rolls, hit rating and the like.
**What was done.** (1) `EquipmentStats` = `damage`, `accuracy`, `defence`, all three required on every piece of equipment (zero allowed). Equipment is a union: a weapon also requires `speedSeconds`, armor does not; leaving a stat out is a type error, and the audit checks each piece is documented with all its numbers. The old `slot`, `damage` and `speedSeconds` fields on items moved into `item.equipment`. (2) Ratings: your accuracy rating is Attack level + 5 + worn accuracy; your defence rating is Defence level + 5 + worn defence. A monster's `accuracy` and `defence` are now ratings stored in its row (Rat 6/6, Goblin 10/10, which equal the old levels plus the pad, so unarmed play is unchanged). (3) Hit chance is `accuracy / (accuracy + defence)` for both directions: your attack against the monster's defence, its attack against your defence rating. (4) The largest hit is 1 + Strength/2 + worn damage; weapon speed is unchanged. (5) Swords now carry accuracy: Bronze 2 damage / 4 accuracy, Iron 4 / 8, Steel 6 / 12 (placeholders). (6) New derived numbers: average hit, expected damage per second for you and for a monster. (7) UI, Adventure page: a "Your combat stats" panel (accuracy rating, defence rating, damage roll 1 – max, average hit, attack speed, hit points, each with where it comes from); each monster card shows defence rating, accuracy rating, max hit, attack speed, your chance to hit it, its chance to hit you (green or red) and damage per second each way; worn gear and "Wear" options show all stats; Bank tiles for equipment show them too. The full list of stats I considered but left out is in `IDEAS.md`.
**Decisions of mine.** (1) Ratings, not levels, as the stored enemy numbers, so an enemy can be made harder than its level suggests and gear can feed straight in. (2) All three stats mandatory on every piece, so a sword states its defence 0 and a breastplate its accuracy 0; other reading: optional fields default to 0, shorter but a stat is easy to forget. (3) Stats only add up; no gear-slot multipliers. (4) Accuracy and defence share one formula, so there is one thing to balance. (5) Needed to make this work and added: the two ratings, average hit and damage per second. Left out on purpose: damage reduction, critical hits, attack speed on gear, hit point bonuses, damage types, monster level. Each is one field and one formula line later. (6) No armor item exists yet (still only the weapon in play, D14); the audit proves the armor path with a made-up piece. (7) The ratings change balance slightly in your favour: a Bronze Sword now hits a Goblin 50% of the time instead of about 37%.
**Why.** Ratings on both sides make "higher-level enemy needs more accuracy" a data change, and mandatory stats make a new weapon impossible to add half-described.
**Measured / Not measured.** Audit: every piece of equipment and every monster documented with all stats, the formula, rising accuracy raises and rising defence lowers the chance, ratings include worn gear (weapon and a made-up armor), expected damage per second, and the damage seen over 100 simulated hours of fighting matches hit chance × average hit within 3%. See `npm run sim -- --fights` for the idle results. Not measured: real balance, how the stats panel looks on a phone, active-play value.
