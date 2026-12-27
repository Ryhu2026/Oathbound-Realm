# Backlog

Everything the designer pushed to later, so no idea is lost. Nothing here is built. When an item is built it moves out of this file and its reasoning goes to `DECISIONS.md`. Proposal numbers (P) and question numbers (Q) refer to the design proposals documents in the Project.

## Order of work the designer set

1. Build everything in the current plan first (prayer, the remaining skills, ranged and magic).
2. Balance tuning and classification of elites and bosses.
3. The first-run guide, as the very last action.
4. A first promote of `main`, only when the designer says so (P56).

## Combat

- **Boss and elite classification (P35, Q12):** no monster is a boss or elite now. The designer will classify every monster once everything else is built.
- **The Swamp Hydra as a progress boss (Q3, Q4):** it is meant to become the one progress boss, and beating it should unlock something (a fifth area was floated). Balance tuning, low priority.
- **Ability balance (Q5):** numbers, cooldowns and costs of the abilities. The framework exists (D49); the balance pass comes later.
- **Special abilities:** abilities that are bought in the Shop or dropped by bosses. The unlock rules exist; no ability uses them yet.
- **Status effects (P47):** poison, bleed, stun and similar effects on fights.
- **Jewelry slots and charm use (P48):** rings and amulets, and what charms do.
- **Area equipment sets (P49):** a set bonus for gear found in one area.
- **Ranged defence and effectiveness tables (P46):** ranged works like melee for now; the tables of what is strong or weak against what come later.
- **Crafting skill for bows, staves and arrows (D56):** a later crafting skill will make the early and middle bows, staves and arrows; the best ones stay drops.
- **Level requirements for weapons, and spell damage that grows (D55):** bows and staves need no level to wear yet, and a spell's damage does not grow with the Magic level (the level only unlocks stronger spells).
- **Ranged and Magic balance (D55):** the style skills get one share of the kill XP and do the work of two melee skills, so they may level too fast; measure with the simulator. Arrow and rune costs are placeholders.
- **Advanced and utility spells (P44):** only the basic elemental spells are planned; everything else is later.
- **Special runes (P43):** beyond the base element runes.
- **Prayers with no mechanic yet (D50):** Protect from Magic, Missiles and Melee, Protect Item, Rapid Restore, Retribution, Smite and Preserve are listed but cannot be switched on. The Ranged and Magic prayers work since Batch 9 (D55); Magic prayers only boost accuracy, since Defence is one skill.
- **More bone types (D50):** only plain Bones exist; bigger bones that give more XP and more prayer points are later. Prayer XP and the points per bone are placeholders.
- **Prayer potion (Q7):** a second way to refill prayer points, to be designed. Bones refill points first.

- **Remove the combat XP scaling (D48):** eventually drop `COMBAT_XP_MULTIPLIER` and set combat levelling only through each monster's own XP value. The 10 h (level 50) and 60 h (level 99) targets are a guideline, not a hard rule.

## Economy and items

- **Auto-collect (Q10):** an upgrade or an item that collects loot automatically. Planned as a reward, later. No auto-collect from the start.
- **Bank tools (P52):** extra tools for managing a full Bank.
- **Shop unlock items (P53):** the Unlocks section exists and is empty. The designer will say what goes there.
- **Higher-tier gathering and crafting content (P51):** the designer will supply names, XP values and level requirements; until then placeholders only. Done as five placeholder tiers (Tier 4 to Tier 8, levels 40 to 88) in `src/data/tiers.ts` (D59): replace a row there with the real name, level and XP. Levels 96 to 99 have no placeholder above them yet.
- **Tomb key, seed pouch and charm uses:** items whose use is not decided yet.
- **Cooking fuel and burning (D51):** cooking takes no fuel and nothing burns; a burn chance and logs as fuel are later.
- **Thieving extras (D52):** a stun or damage on failure, more targets and loot tables.
- **More farm plots, a watering can and seed sources (D54).**
- **Farming seeds (P41):** the plots exist with plant, water and harvest buttons; the seeds come later.
- **Archaeology dig-site names (P45):** placeholders until the designer supplies the names.
- **Ways to earn character slots and offline hours (D3).**

## Progression and play

- **Active-session bonuses (P54):** passives or unlocks that reward playing with the game open (for example double kills while active).
- **Mastery (P16):** a per-action mastery system.
- **First-run guide (P29, P55):** a short guide for a new player. The very last action.

## Saves and platform

- **Hosted or cloud saves (Q1):** saves are local to the browser for now.
- **Windows installer (D5):** via Tauri, once the game is playable end to end.
- **Big numbers (D2):** `break_eternity.js` when values approach 10^15.

## Look and feel

- **Icons (P55):** the items, monsters and skills that still show no icon. The list is `ICON_BACKLOG` in `src/ui/look.ts`; drawn in Batch 10 (D59), so the list is empty. The icons are flat shapes drawn in code (`tools/icons/make-backlog.py`) and can be swapped file by file for better art.
- **Skill and fight animations** in each skill's section.
- **More combat stats (D19):** critical hit chance and multiplier, attack-speed bonus on gear, extra maximum hit points on gear.
