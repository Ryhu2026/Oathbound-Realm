# Working on Oathbound Realm

Read `PLAYBOOK.md` first, then this file, then `README.md`.

## The rule that matters most
Every change to the code must be reflected in the documentation, in the same commit.
A change in the game that is not in the documents is an unfinished change. The pre-commit hook refuses one.

## Framework first
The designer's priority for this project is to build every framework (UI, navigation, data tables, documents, checks) before the mechanics, so a mechanic is easy to add later. When a skill or system is named but not designed, give it its place now (a table row, a sidebar entry, a placeholder page, a document section, an audit check) and leave the mechanics empty. Do not invent mechanics to fill the frame (D18).

## Release
All work on `DEV`. `main` only moves by fast-forward to a commit already on `DEV` that passed every gate,
and only when the designer asks: `node --import tsx tools/release.ts promote --yes`. Never `--no-verify`.

## Which document

| Role | File |
|---|---|
| Entry point | `README.md` |
| Content | `SKILLS.md`, `ITEMS.md` |
| Opposition / economy | `COMBAT.md`, `PROGRESSION.md` |
| Reference | `REFERENCE.md` |
| Decision log (append-only) | `DECISIONS.md` |
| Backlog | `IDEAS.md` |
| Method | `PLAYBOOK.md` |

## Commands

```
npm install
npm run hooks      # once per clone: installs the pre-commit and pre-push hooks
npm run build      # builds dist/
npm run serve      # serves dist/ at http://localhost:8080 (add ?dev for the developer panel)
```

| Command | What it does |
|---|---|
| `npm run audit` | Documentation audit: the documents against the game's data and behaviour |
| `npm run mutate` | Mutation test: breaks the game and documents on purpose; every break must be caught. The full run; release and CI always use it |
| `npm run mutate:changed` | The same, only for files changed since the git tag `mutate-green`, plus new mutations; a passing run moves the tag and pushes the branch `mutate-proven`, which a workflow turns into the tag on GitHub (D33, D75). Add `-- --check-targets` to just check that every mutation's target text still exists (seconds) |
| `npm run sim` | Fast-forward simulator; `-- --skills` per skill, `-- --combat-pace` hours to 99 in one combat skill, `-- --offline-check` (see `PROGRESSION.md`) |
| `npm run typecheck` | TypeScript type check |
| `npm run smoke` | Browser smoke test: drives the built game in headless Chrome (run `npm run build` first); fails on any page error, a missing font or horizontal scroll |
| `node --import tsx tools/release.ts status` | Release script: `status`, `dev`, `promote`, `promote --yes` |

## File map

| Path | What it holds |
|---|---|
| `src/data/` | The tables the audit reads: constants, skills, planned skills, actions, items, unlocks |
| `src/core/` | The simulation: state, tick, commands, XP curve, offline catch-up, saves. No drawing |
| `src/ui/` | The browser front end and the developer panel |
| `tools/` | Audit, mutation test, release, simulator, build, git hooks |
| `.github/workflows/` | Playtest deploy on DEV, release on main |

## Engine rules
- Game logic lives in `src/core/` and never touches the DOM. The UI calls commands; it never edits state.
- Every number lives in `src/data/`. A new constant goes in `REFERENCE.md` and must be read somewhere.
- Offline catch-up is never active. Anything that rewards active play must check `ctx.active`.
- Bosses may need active play only while they are a progress boss; never add a mechanic idle play cannot answer (D4).

## Before committing
npm run audit                  # must pass
npm run mutate:changed         # on a committed tree: during the work, only what was touched
npm run mutate                 # the full run: after every 3rd game, check or tool commit on DEV (D74), and always before a promote (release and CI run it): every mutation must be caught
When you add a check, add the mutation that deletes the behaviour, in the same commit.
Check the line that USES a constant, not the constant.

## Measurement
Run at the setting the designer plays. Assert your arms differ. When a test disagrees
with the game, suspect the test. The simulator is a floor, not a verdict.

## Names confirmed with the designer
Inspirations: Melvor Idle, Legends of Idleon. The earlier game: Thornfall.
Voice transcription once produced "Malware Idle", "eidolons" and "Fawnfall"; the audit rejects those spellings.
