# Ideas

Ideas that are not decided or scheduled yet. `backlog.markdown` holds what is decided to come later; an idea moves there once the designer commits to it, and leaves this file when it is built (the reasoning then goes to `DECISIONS.md`).

Every entry has the same shape: a title with its references, **Status** (Not started, Partly done or Skipped), **Idea** (what it would be) and **Now** (what exists today).

## Combat

- **Damage types and weaknesses (D19)**
  - Status: Not started.
  - Idea: melee, ranged and magic damage, with each monster having a weakness and a resistance.
  - Now: the three styles exist (D55), but every monster takes damage from all of them equally.
- **Monster level on its card (D19)**
  - Status: Not started.
  - Idea: show a level on each monster's card and in the bestiary.
  - Now: monsters show their stats and drops, no level.
- **Potions that boost accuracy or defence (D19)**
  - Status: Partly done.
  - Idea: potions that temporarily raise accuracy or defence, next to prayers.
  - Now: prayers boost accuracy and defence (D50, D55); no potions exist.
- **Adventure tabs for Slayer Areas, Dungeons and Strongholds**
  - Status: Not started.
  - Idea: more kinds of combat places beside Combat Areas.
  - Now: the Adventure page has only the Combat Areas tab.
- **Idle-beatable checks for bosses (D4)**
  - Status: Partly done.
  - Idea: a simulator check that every boss is beatable idle above its intended level, as a pass or fail gate.
  - Now: `npm run sim -- --fights` and `--combat` measure idle fights against every monster; no pass or fail gate, and no monster is a boss yet.

## Game shape

- **Difficulty and game-mode variants (D1)**
  - Status: Not started.
  - Idea: each variant is a row of multipliers on the baseline in `data/constants.ts`, never an edit to the baseline.
  - Now: the baseline exists; no variant does.
- **Thornfall skills ported in changed form**
  - Status: Not started.
  - Idea: bring some Thornfall skills over, changed to fit this game.
  - Now: none.

## Look and feel

- **Live 3D for fight animations**
  - Status: Not started.
  - Idea: animated 3D fights, while the menus and icons stay flat.
  - Now: undecided; fights are text and bars.

## Skipped

- **Phone layout (P4)**
  - Status: Skipped by the designer; it is not a target.
  - Idea: a layout for small screens.
  - Now: desktop browser only.
