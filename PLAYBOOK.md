# Playbook

How games get built with this method. It is the project's **memory of method**: the rules we work by, the instruments we build first, and the mistakes that taught each rule. It was learned on Thornfall, an action survivor game, and it is written to apply to **any** game: an incremental game, a puzzle game, a card game, a management sim. Where something is specific to Thornfall it is marked **In Thornfall:** and is an example, not a requirement.

[DECISIONS.md](DECISIONS.md) holds Thornfall's full record. This document is the distilled guide, with a decision number beside each rule so the reasoning behind it is one step away. A new game keeps its own decision log and cites its own numbers.

It is meant to be read **first** by a session starting a new game, and to be kept in a claude.ai Project as its standing instructions.

> **Read this, then `CLAUDE.md`, then `README.md`.** Do not start building until the instruments in [section 3](#3-build-the-instruments-before-the-game-gets-big) exist or are scheduled.

**How to read the rules.** Each rule is one of two kinds. A **method rule** holds for any game (record why, check the docs by script, assert your test arms differ). A **genre rule** came from an action game and carries over only as a principle (cap enemy speed below the player's). Section 10 says how to adapt the second kind.

---

## 1. The six beliefs everything else follows from

1. **A number with no recorded reason gets "fixed" by someone later.** Every balance change goes in the decision log with what was measured and what was rejected. ([CLAUDE.md](CLAUDE.md), D31)
2. **An instrument you have not tested is lying to you.** A test harness forced one setting and four decisions were built on it (D37). The audit passed 170 checks and caught 1 breakage in 19 (D40). Measure the measuring tools. Assume the test is wrong before the game is.
3. **Documentation drifts unless a script checks it.** Care does not scale. Every code change is reflected in the documents in the same commit, and a script enforces it. (D31)
4. **Check the line that *uses* a value, not the value.** Nine checks passed while the code applying their constants was deleted. (D53)
5. **Say what was not measured.** Every decision entry ends with what the evidence does not cover. Honest negative results are worth as much as positive ones. (D28, D30, D37)
6. **The designer's decisions are final and their words are the specification.** Ask when a wrong guess is expensive; otherwise pick the sensible reading, say which one you took, and make it cheap to change. (section 2)

---

## 2. Working with the designer

The person you work with is the designer. They play the game and give direction, often by voice: messages arrive transcribed, with misheard names ("marked for def" was *Marked for Death*). Confirm a transcribed name once, then use the confirmed spelling everywhere.

- **Propose before you build when the request is open.** "Take a look at this and propose suggestions" means a proposal with numbers and a recommendation, **not** a commit. Build only when they say so. A proposal that is not answered stays pending; do not build it on your own.
- **Ask once, with real options, when a wrong guess is costly to redo.** Name the options and recommend one. For things quick to redo, decide, say which reading you took, and keep going. The best questions were found by measuring first.
- **Take the reading that matches precedent.** "Five damage per rank", "3 damage per rank" and "2 per rank" were all built as a slope (level *n* gains *n* times the amount) and the designer confirmed that was meant. When a reading could be flat or a slope, build the precedent and **name the other reading in the decision entry** so switching is one line. (D110, D112, D119)
- **Do the whole job.** A change is code, documents, the decision entry, the audit check, the mutation, the instrument rebuild, the push to the test branch and the playable build, in that order. Reporting "done" before the documents are done is the failure this method exists to prevent.
- **Report short.** What changed, what was measured, what was **not** measured, and the one decision that is theirs. Do not narrate the steps.
- **Say plainly when your own earlier claim was too simple.** "The bot plays worse than a person" was half right: its dodging was better than a human's and its decisions were worse. The accurate answer was more useful than the confident one.
- **Never release on your own.** The release branch moves only when the designer asks. A passing gate is not a request. (D84)

**Standing preferences are per designer and per game.** Record them as they are stated, and carry the *kind* of preference into the next game (what to avoid, what they value) rather than the specifics. In Thornfall: desktop only; no floating damage numbers; no sound on actions that fire about once a second (D19); no glow or trail on one class's projectiles (D103); a choice the player makes is worth more than a reward they receive (D10). A new game asks again.

---

## 3. Build the instruments before the game gets big

Listed in the order they should be built. Each exists because its absence cost real time. **A new game builds the first four in its first week and the rest before it has a balance question.** What each instrument *is* depends on the game; what it must *do* does not.

### 3.1 The documentation set, and a place for every fact

One document per kind of truth, so a reader knows where to look and a script knows what to check. The **roles** below are fixed; the **file names** follow the game. Name the content documents for what the game contains.

| Role | What it holds | Rule | In Thornfall |
|---|---|---|---|
| Entry point | What the game is, controls or how to play, how to run it, the file map | What a newcomer needs | `README.md` |
| Content | What every item, unit, card, recipe, upgrade or level does, with its numbers | Says **what is true now** | `SPELLS.md` |
| Opposition or economy | What pushes back or paces the player: enemies, costs, income, difficulty, scoring | Says what is true now | `ENEMIES.md` |
| Reference | Exact colours, constants, formulas, the code tables that hold them | Every constant, with the table that holds it | `REFERENCE.md` |
| Decision log | **Why**, what was measured, what was rejected | **Append-only.** A reversed decision stays, with the reversal noted beneath | `DECISIONS.md` |
| Backlog | What is not built yet, and how | Items leave when built; the reasoning moves to the log (D85) | `IDEAS.md` |
| Rules for sessions | What a session must read before touching anything | Short, imperative, with the war stories | `CLAUDE.md` |
| Method | This document | The method, distilled | `PLAYBOOK.md` |

A game may need more content documents than one (an incremental game might split resources, generators and prestige; a card game might split cards and decks) or fewer. Keep the **roles**, change the **files**. The audit's checks are written against whichever files the game chose.

Most changes touch two documents: the one that says what is true and the decision log for why. A change with a measurement behind it **always** goes in the decision log.

Keep explanation out of the backlog. A backlog that mixes "what is left" with "why we think so" cannot be read as a list (D85).

### 3.2 The documentation audit (`tools/doc-audit.js`)

A script that reads the game's real data out of its source and checks every name, count, constant, colour and the game's own UI wording against the documents, plus a **blacklist of retired phrases**. It runs in a **pre-commit hook**, which also refuses a commit that changes the game with no document beside it.

Why: a careless section rewrite deleted a whole section for days; one number stayed at ×6 in the code while documented at ×10; the UI said "Relics" while five documents said "Artifacts" and a reader searched for what the game showed and found nothing (D25b, D31).

**It needs the game's data in named, readable tables** (items, units, costs, levels, difficulty, classes), in whatever form the game stores them: a source table, a JSON file, a spreadsheet export. Decide this on day one. Everything the audit can read, it can check; data scattered through logic cannot be audited.

Rules for writing checks:

- **It only catches what it has been told to look at.** A passing count means that many things are right, not that everything is. When a change adds something checkable, add the check in the same commit. (D31)
- **Check behaviour, not just names.** Assert the line that applies a constant. Require every constant the audit names to be read somewhere; that rule found a validated, unused constant on the day it was added. (D40, D53)
- **Check the game's own words**, not only names drawn from data tables, and reject plausible synonyms outright. (D25b)
- **Check prose that states a count.** "Six forks" survived in three documents after the code said seven, through a passing audit. (D31)
- **Link integrity is a check:** every decision number cited in a document must exist in the decision log. (D120)

### 3.3 The mutation test (`tools/audit-mutate.js`)

It breaks the game (and, for document checks, the documents) in ways a careless edit plausibly would and reports any the audit fails to notice. **Every mutation must be caught**; a `MISSED` line is a hole in the gate, not a curiosity. It restores every file it touched.

- Write the mutation in **the same commit as the check**.
- **Make the mutation delete behaviour, not change a number.** A number change is caught by a value check; a deleted line is what slips through. (D40, D53)
- **A mutation whose target text no longer exists is a failure**, not a note (`DEAD`). An orphaned mutation reports success while testing nothing. (D56)
- Run it by hand on a **committed** tree after changing the audit. It is too slow to run on every push (D84). The cadence (D74): the type check, audit, build and smoke test run on **every commit** to the test branch; the **full** mutation test runs **after every third commit that changes the game, the checks or the tools** (a documents-only commit does not count), and the git tag `mutate-green` marks the last commit it proved (a sandbox whose proxy rejects tag pushes pushes the branch `mutate-proven` instead, and a workflow makes the tag from it, D75). A failing batch is fixed forward or rolled back to the tag with git. Promoting to the release branch always runs the full mutation test and the audit, whatever the count.
- **After a run reports misses, fix them and re-run only those** with `npm run mutate:retry` (D100). A run writes what it missed to `.mutate-misses.json`; the retry takes those plus any mutation added since. It is sound only because an *added* check can only make the audit fail more often, so every earlier catch still stands; the tool refuses the shortcut, and runs everything, when a check line was removed or changed or when anything under `src/` changed. Never skip the full run some other way: the cadence above is what the shortcut rests on.
- **The run stops the audit at the first failing check** (`--fail-fast`, D100), since it only needs to know whether any check failed. A person running the audit still sees every failure at once, so one pass fixes them all.
- **Never cut a run short in the working repo.** A mutation is written to a real file and restored at the end, so a killed run leaves the game mutated. Run it in a throwaway worktree, and if a run does die, check `git status` before anything else.
- **Every change that reaches the game gets a card on the board as well as its decision entry** (designer, 2026-12-31). The decision log is the full record and grows long: in a month nobody can tell what D27 was. The card carries the plain-language version and the number beside it, so a person can follow the work without reading the log. Write the entry, add or close the card, and say so when reporting.
- When a check is replaced by a looser one, swap its mutation too. An *equivalent* mutation (one that changes nothing observable) must be replaced by one that does, never kept to pad the count.

Scale reached in Thornfall at D119: **568 checks, 499 of 499 mutations caught**, starting from 170 checks catching 1 of 19.

### 3.4 Release discipline (`tools/release.js`, `pre-commit`, `pre-push`)

All work happens on a test branch (`DEV`). The release branch (`main`) moves only by **fast-forwarding to a commit already on the test branch that has passed every gate**. No commit is made to the release branch, and a `pre-push` hook refuses a direct push. (D84)

```
node tools/release.js status           # where the two branches stand
node tools/release.js dev              # audit + smoke build, then push the test branch. After every commit; the mutation test follows the cadence in 3.3.
node tools/release.js promote          # dry run
node tools/release.js promote --yes    # audit + smoke + mutation test, then the release branch. Only on request.
```

Why fast-forward only: the release branch then never holds a tree that was not tested as that exact tree. Why the quick command skips the mutation test: it takes minutes, and making a push slow makes pushing something to avoid. Never bypass a hook with `--no-verify`. Install the hooks once per clone.

After each push to the test branch, rebuild **the build the designer plays** (a hosted page, an app build, a package): the human playtest happens there. What "build" means depends on the platform; the rule that the test branch is what gets played does not.

### 3.5 The measurement instrument

You need a way to **measure the game without a human at the controls**, so that two versions can be compared under identical conditions. What it is depends on the genre. What it must do does not:

1. **Drive the real game, not a copy of its logic.** Expose test hooks (a way to step time, read state, set up a scenario) in a built harness copy, so a test cannot disagree with the game because it reimplemented it. (D58)
2. **Be repeatable.** Fixed seeds, fixed windows, many runs.
3. **Be a floor, not a verdict.** An automated player is not a human. It says which of two builds is better under the same conditions; it never says how hard or how fun the game is. Say so every time. (D30)
4. **Run at the setting players actually play.** Whatever the harness defaults to (an easy tier, an empty save, a fresh profile) is probably not what the designer plays on. (D29)
5. **Assert that its arms differ.** Read the setting back out of the running game and print it beside every result; flag any run that ran at the wrong one. (D37)
6. **Live in the repository**, checked by reproduction before it is trusted. (D83)
7. **Compare like with like,** and check an item on more than one metric when it can do more than one thing. (D44, D50, D109)

**Which instrument fits which genre** (suggestions to adapt, not decisions already tested):

| Genre | An instrument that answers "is A better than B?" |
|---|---|
| Real-time action | A scripted player in a headless browser, with a drop-in runner and a single-target dummy |
| Incremental or idle | A fast-forward simulator that plays the economy under a stated strategy (greedy, balanced, optimal) and reports time to each milestone; offline progress tested by advancing the clock |
| Turn-based or card | Self-play or AI-versus-AI over many seeds, reporting win rates and game length per matchup |
| Puzzle | A solver that proves every level solvable and reports the shortest solution and branching; a generator check |
| Management or sim | A scripted scenario runner that reports the state of the economy after N simulated days under fixed decisions |

In every case the reports must separate *what the instrument is good at* from *what it cannot see*.

**In Thornfall** (action survivor): a scripted player that scores 24 headings and takes the clearest, never a summed potential field (it cancels to zero when surrounded) or a strict priority table (it tunnels into one upgrade forever) (D30); a **drop-in runner** that fixes one loadout at a clock and measures a fixed window over many seeds, with a `patch` of `[from, to]` strings swapped into the built game so a constant can be varied without editing it (D83); a **single-target dummy** (stationary, enormous health, 30 seconds, no upgrades), which tells you what an item does to one thing where a horde metric cannot (D44, D109); and a **report** that excludes any run at the wrong tier or with a page error.

### 3.6 Developer tooling

Build a way for the designer and for you to **reach any state of the game quickly and set up any scenario**, so that the late game and the rare case are testable in seconds. **Which tool depends on the game.** It might start a run at a chosen minute with a chosen loadout; set resources and the clock of an incremental game; jump to a level; deal a hand; unlock everything; spawn a situation. The requirements are the same:

- **It can give every kind of thing the game has.** Whenever a new kind of thing is added (a class-only item, an item with paths, a new currency), the developer tool must be able to give it, or that part of the game goes untested.
- **It uses the game's own code paths** to grant things, so what it produces is a state the game can really reach.
- **It is separate from play** and cannot be reached by accident.

It replaced a time-skip parameter in Thornfall (D26). **In Thornfall** it is a title-screen panel that drops a run in at 0 to 30 minutes with a composed loadout of spells, ranks, paths, passives and artifacts.

### 3.7 Statistics and the run export

- **Measure what actually happened, not what was attempted.** Damage applied, not damage dealt: dealt flatters what ticks often. (D27)
- **Credit every outcome to the thing that caused it.** One source's output was being credited to four others, so the statistics were quietly wrong. Every new source gets its own row and a check that it has one. (D54, D31)
- **Split counters by time.** Totals hide timing and produced two wrong conclusions. (D28, D44)
- **Let the player send you a run.** A "copy run" button puts a whole session on the clipboard as one string (build, choices, timeline, counters over time, what went wrong); the designer pastes it back and a real run beats a guess. In a game with saves, a save file serves. (D77)
- **A timeline** of the moments that shaped a run helps the player understand it and helps you analyse it. (D70)

---

## 4. The process for every change

```
1.  Understand the request; propose first if it is open-ended.
2.  Read the code that will change. Find every place a value is used.
3.  Make the change. Keep the constant and the line that applies it separate and named.
4.  Measure it (instrument, at the setting players use) if it is balance. Record what you saw.
5.  Update the documents that say what is true.
6.  Append the decision entry: asked / done / why / measured / NOT measured.
7.  Add or adjust the audit check. Add the mutation that deletes the behaviour.
8.  Rebuild any tracked instrument outputs and run the audit.
9.  Commit. Run the mutation test on the committed tree.
10. Push the test branch with the release script -> update the playable build.
11. Report: what changed, what was measured, what was not, the one open decision.
```

**The decision entry template** (every entry, even small ones):

```
## Dnnn: Short title

**What was asked.** The designer's words, in one sentence.
**What was done.** The values, with the old ones.
**Decisions of mine.** The readings I chose, and the alternative, so it can be switched.
**Why.** The evidence or the reasoning.
**Measured / Not measured.** Numbers and their limits.
```

Small changes still get an entry; the cost is a few lines, and the value is that nobody later "corrects" a number they assume was arbitrary.

---

## 5. Measurement discipline

Lessons paid for in wrong conclusions. All are method rules.

- **Measure at the setting the designer plays.** (D29)
- **Assert that your arms differ.** (D37)
- **Totals hide timing.** Split by time before concluding anything about something that ramps or front-loads. (D28)
- **Different metrics answer different questions.** What matters against a crowd is not what matters against one target, and what matters over a minute is not what matters over an hour. Check both before judging. (D44, D50, D109)
- **Noise is real.** Three seeds disagreed with each other by more than the effect under test. Say "the instrument cannot tell this from noise" and report the *share* the effect supplies instead. (D113) Use at least 10 runs, ideally 30, before saying two things differ, and compute the standard error: eight seconds ±11 is a tie.
- **An automated player is a floor, not a verdict.** (D30)
- **When a test disagrees with the game, suspect the test.** It has been the test every time so far: a stale reference captured before a reset, a menu silently freezing the update loop, test subjects placed out of range, a case already pinned to a cap. (D58)
- **Mark your test subjects explicitly** (a recognisable value) rather than finding them by position; the game adds strays of its own.
- **Keep the test scene clear of incidental objects.** A tree blocked projectiles in two separate tests. Aim away from anything seeded.
- **A verified reproduction beats a reasoned one.** When the instrument moves, re-run a known result before trusting it. (D83)
- **Tests go stale when the game legitimately changes.** Fix them or list them; do not let a failing test that everyone ignores teach the next session to distrust the real ones.

---

## 6. Balance principles

Method principles come first; those that came from Thornfall's genre follow, written as principles with the example beside them.

**Any game**

- **Tune against a frozen baseline.** One known-good reference configuration, and every difficulty, mode or variant described as multipliers on it. Never retune a variant by editing the base; change its row. (D1)
- **Prefer the gentle levers.** Of several ways to make a game harder or slower, the sharpest one (speed, in Thornfall) transforms the game with small changes; lean on the blunter ones and say why. A change that raises the reward alongside the challenge partly cancels itself. (D2)
- **Keep one invariant the player can always win by skill.** Decide what the skilled player must always be able to do, and make a hard cap enforce it after every multiplier, so it holds for anything added later. **In Thornfall:** no enemy may outrun a moving player (cap 158 against 170; lowering a base only moves the crossing point later, because the cause was the scaling). (D5)
- **Every ceiling is enforced where offers are generated, and audited.** A capped upgrade was still being offered in 44% of draws, a choice that changes nothing and looks real. (D46)
- **Allow-lists, not exclusion lists**, for anything that must hold. **In Thornfall:** the opening choice is damage items only, via an allow-list, so a new utility item cannot soft-lock a run by omission. (D11)
- **If one option is always correct, it is not a decision.** Multipliers beat flat bonuses at every stage, so the tier of flat-multiplier items was cut. (D18)
- **Front-load the first levels of anything that arrives early.** Early feel is where weakness is noticed; the first level of an upgrade is the number that matters. (D109, D119)
- **Rarity or frequency is a lever on its own.** Moving something from common to rare changes how often it appears and nothing else. Use it to keep the strongest effect out of most sessions. (D115)
- **A percentage-of-maximum effect must not be multiplied by damage bonuses or critical hits**, or it stops being a percentage; and think about the largest target explicitly (a boss). (D113)
- **A feature built for one class, mode or character must be tagged for it**, the tag audited, and a mutation that lets the other see it. (D97, D113)
- **Compare a new element with its nearest sibling** and aim for "slightly below" or "equal" on purpose, stated in the entry. (D109, D119)
- **Do not ship a number you cannot explain.** If a tuning pass overshoots, say so in the entry; the first draft of one item was far too strong and D109 records the numbers.
- **Per-variant starting values live in the variant's own row.** A class faster than the base is untouchable; slower, and the fastest threats close in. State what a changed value does to every cap it touches. (D116)

**Genre examples from Thornfall** (read as "what is the equivalent in my game?")

- **Elites are events, not speed bumps**; their reward is dropped, not forced. (D7, D39)
- **A capped threat needs its own budget** so it cannot be crowded out. (D38)
- **Bosses need the systems told about them.** Anything percent-based, instant or crowd-controlling must be checked against the boss. (D45)

---

## 7. Design principles

Drawn from an action game; the parts that transfer are the shapes of the decisions.

- **A choice the player makes is worth more than a reward they receive.** Thornfall's items fork into two permanent paths at their last level instead of evolving automatically; the short-term cost was accepted on purpose. (D10)
- **Two options should differ in *what they are for*, not in size.** Each answers a different problem, never "more" against "a bit more". (D14, D14b, D52, D113)
- **A boon you pay for must cost the same everywhere.** A curse that cut sight to a fixed radius was rejected because the same pixels cost wildly different amounts on different window sizes. Analyse before building. (D69, D88)
- **A choice screen must not decide for the player.** A shrine once picked the second path for them. (D75)
- **An action the player must remember has to pay off when remembered.** A hold-to-charge attack that players forgot was a tuning problem before it was a skill problem. (D117)
- **Name things once.** One name per thing in the game and in the documents, and the game uses the documented one. (D25b)
- **Describe what a card does, not a count that will go stale.** "More damage" outlasts "+1 volley". (D65, D114)
- **A variant is a row of data.** Name, colour, icon, starting values, and tags on every item; everything variant-specific is filtered by tag, and the selection screen is generated from the table. (D97, D98, D116)
- **Build a mechanism for the general case early.** The first passive with paths needed the path machinery generalised from items to anything; plan for it when designing the first one. (D113)

---

## 8. Presentation: visuals, audio and interface

For anything the game draws or plays. Skip what does not apply.

- **Layer light behind coloured things.** Glow blended additively washes any hue to white; whenever light meets a coloured object, the light goes behind. This recurred three times. (D21)
- **Shape separates better than hue.** Hue is the first thing lost in a busy frame; give each important object a silhouette. (D22)
- **One hue per category, and check its value against the background.** (D23)
- **Two effects of the same colour must not overlap.** Two same-colour rings overlapped; one changed colour and one moved out, with the geometry written down in named constants. (D118)
- **Centre and align by measurement, not by eye.** A five-pixel error was found with a screenshot, not a guess. (D80, D90)
- **Give variable text a rule for overflow.** (D74, D25b)
- **A game's first screen sets its style, and every other screen follows it.** (D61, D62)
- **Look at the screenshot.** After a visual change, render it and read the image. Both overlap bugs in Thornfall's last pass were visible in one screenshot.
- **Audio has a medium.** Short percussive effects fired about once a second are wrong for browser audio, and synthesised versions were rejected twice; use supplied recordings for rare one-shots and music. Check your platform. (D19, D20)
- **Performance is a budget.** Anything that adds things to draw is a point to re-measure. (IDEAS)

---

## 9. Traps already walked into

Method traps first; each has a decision number to read.

| Trap | What happened | Rule |
|---|---|---|
| A fix to the harness hard-coded one setting | Comparisons became one setting against itself; four entries built on it | Read the setting back out of the running game (D37) |
| A stale reference captured before a reset | Every write went into a dead object; the clock froze | Re-read state after any reset (D58) |
| A menu or offer screen froze the update loop | Time stopped silently | Dismiss it before stepping time (D58) |
| A mutation whose text vanished | Reported "84 of 85 caught", exit 0 | DEAD is a failure (D56) |
| A check that read the number | Two behaviours passed with the code deleted | Assert the applying line (D53) |
| A capped item still offered | 44% of draws were dead choices | Filter and audit the cap (D46) |
| A mechanism that finished after the run | It existed and never engaged | Ask when the thing finishes relative to a session (D55) |
| Damage credited to the wrong source | A balance instrument was quietly lying | One row per source, audited (D54) |
| A totals-only reading | Two wrong conclusions | Split by time (D28, D44) |
| A test measuring a cap, not the change | The subject was already pinned at its cap | Check the cap first (D58) |
| "Per level" read two ways | A buff built flat when a slope was meant | Name the other reading in the entry (D119) |
| A synonym in the UI | "Relics" against "Artifacts" | One name per thing (D25b) |
| Prose that outlived a count | "Six forks" after seven | Audit prose that states a count (D31) |
| Voice-transcribed names | "marked for def" | Confirm once, use everywhere |
| Scenery in a test | Bolts stopped by a tree | Keep the test scene clear |

---

## 10. Starting a new game with this knowledge

**Day one**

1. Create the repository with a test branch and a release branch, the hooks, and a `CLAUDE.md` from the template below.
2. Create the document set from section 3.1, named for this game, with empty headings, and start the decision log with D1: the baseline and how variants are described against it.
3. Copy `tools/doc-audit.js`, `tools/audit-mutate.js`, `tools/release.js`, `tools/pre-commit` and `tools/pre-push`, and make them run on the (almost empty) game. A tiny game with a working gate is worth more than a large game without one. The audit's *content* is rewritten for the new game's files and data; its *shape* (read the data, check names, counts, constants, words, links) is kept.
4. Decide the **tables the audit will read** (the game's items, units, costs, levels, variants) and keep the data in named, readable form from the start.

**Week one**

5. Decide what **the measurement instrument** is for this genre (section 3.5), build it, and give it the setting-assertion and the reproduction check.
6. Build **the developer tooling** the game needs (section 3.6) and the **run export** (section 3.7).
7. Write the first reference run, a measured baseline, in the decision log.

**From then on**: every change follows the process in section 4.

**What to copy, what to rewrite**

- **Copy:** the gate tools, `CLAUDE.md`, this playbook, the decision template, the habit of table-driven data (variants as rows, items tagged by variant, options keyed on an id).
- **Rewrite:** all numbers, all names, the file names of the content documents, the measurement instrument, the developer tooling, the art. Do not carry Thornfall's values across; carry the *method that finds them*.
- **Parallel games:** keep one shared copy of the tools and this playbook; each game keeps its own decision log. When two games disagree on a rule, the rule goes here with a decision number from each.

### Starter `CLAUDE.md`

```
# Working on <game>

## The rule that matters most
Every change to the code must be reflected in the documentation, in the same commit.
A change in the game that is not in the documents is an unfinished change.

## Release
All work on the test branch. The release branch only moves by fast-forward to a commit
already on the test branch that passed every gate, and only when the designer asks.

## Which document
<table from PLAYBOOK section 3.1, with this game's file names>

## Before committing
node tools/doc-audit.js        # must pass
node tools/audit-mutate.js     # on a committed tree; every mutation must be caught
When you add a check, add the mutation that deletes the behaviour, in the same commit.
Check the line that USES a constant, not the constant.

## Measurement
Run at the setting the designer plays. Assert your arms differ. When a test disagrees
with the game, suspect the test.
```

---

## 11. Where each lesson lives (decision index, Thornfall's log)

| Theme | Decisions |
|---|---|
| Difficulty and scaling | D1 to D8, D32 to D35, D38, D39, D47, D67, D93 |
| The gate: audit and mutation | D31, D40, D46, D53, D56, D73 |
| Instruments and harnesses | D26 to D30, D37, D58, D83, D84 |
| Items, forks, passives | D9 to D18, D44, D50 to D52, D72, D82, D105 to D113 |
| Variants (classes) and tags | D97 to D101, D116 |
| Rendering and art | D21 to D25, D57, D61 to D64, D66, D80, D81, D90, D118 |
| Audio | D19, D20, D87 |
| Shrines, potions, artifacts | D18, D69, D71, D75, D79, D86, D88, D94 |
| Interface, timeline, export | D36, D70, D74, D76, D77, D98, D100 |
| Release and process | D31, D84, D85, D120, D121 |

When in doubt about *why*, search the decision log for the thing; the reasoning, the measurement and the rejected alternative are all there.
