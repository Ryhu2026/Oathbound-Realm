# Duskfall Realms

Working title. An idle RPG in a medieval fantasy world with magic, inspired by Melvor Idle and Legends of Idleon. Characters train gathering skills and crafting professions, and fight enemies for materials, XP and rare loot. Combat is automatic, with active abilities that reward active play. Progress continues offline, up to a cap.

**Status:** framework only. The game has one skill, Woodcutting, as a placeholder to exercise the engine (D6). The first playable slice comes next.

## How to play

- Pick a character at the top and press **Start** on a skill action. The character repeats it until stopped.
- Everything goes into the **Bank**, which all characters share (D3).
- Use **+ New character** to add a character while a slot is free. A second character is optional (D3).
- Close the game and come back: progress continues offline for up to 12 hours (D1).
- **Export save** copies the whole game as one string; **Import save** restores it.

## How to run

```
npm install
npm run hooks      # once per clone: installs the pre-commit and pre-push hooks
npm run build      # builds dist/
npm run serve      # serves dist/ at http://localhost:8080 (add ?dev for the developer panel)
```

## Commands

| Command | What it does |
|---|---|
| `npm run audit` | Documentation audit: the documents against the game's data and behaviour |
| `npm run mutate` | Mutation test: breaks the game and documents on purpose; every break must be caught |
| `npm run sim` | Fast-forward simulator (see `PROGRESSION.md`) |
| `npm run typecheck` | TypeScript type check |
| `node --import tsx tools/release.ts status` | Release script: `status`, `dev`, `promote`, `promote --yes` |

## File map

| Path | What it holds |
|---|---|
| `src/data/` | The tables the audit reads: constants, skills, actions, items, unlocks |
| `src/core/` | The simulation: state, tick, commands, XP curve, offline catch-up, saves. No drawing |
| `src/ui/` | The browser front end and the developer panel |
| `tools/` | Audit, mutation test, release, simulator, build, git hooks |
| `.github/workflows/` | Playtest deploy on DEV, release on main |

## Documents

`SKILLS.md`, `ITEMS.md`, `COMBAT.md`, `PROGRESSION.md`, `REFERENCE.md`, `DECISIONS.md`, `IDEAS.md`, `CLAUDE.md`, `PLAYBOOK.md`. Read `PLAYBOOK.md` and `CLAUDE.md` before changing anything.
