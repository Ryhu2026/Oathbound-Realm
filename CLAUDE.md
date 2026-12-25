# Working on Oathbound Realm

Read `PLAYBOOK.md` first, then this file, then `README.md`.

## The rule that matters most
Every change to the code must be reflected in the documentation, in the same commit.
A change in the game that is not in the documents is an unfinished change. The pre-commit hook refuses one.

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

## Engine rules
- Game logic lives in `src/core/` and never touches the DOM. The UI calls commands; it never edits state.
- Every number lives in `src/data/`. A new constant goes in `REFERENCE.md` and must be read somewhere.
- Offline catch-up is never active. Anything that rewards active play must check `ctx.active`.
- Bosses may need active play only while they are a progress boss; never add a mechanic idle play cannot answer (D4).

## Before committing
npm run audit                  # must pass
npm run mutate                 # on a committed tree; every mutation must be caught
When you add a check, add the mutation that deletes the behaviour, in the same commit.
Check the line that USES a constant, not the constant.

## Measurement
Run at the setting the designer plays. Assert your arms differ. When a test disagrees
with the game, suspect the test. The simulator is a floor, not a verdict.

## Names confirmed with the designer
Inspirations: Melvor Idle, Legends of Idleon. The earlier game: Thornfall.
Voice transcription once produced "Malware Idle", "eidolons" and "Fawnfall"; the audit rejects those spellings.
