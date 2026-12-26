# Skills

What is true now. Every skill and action in `src/data/skills.ts` and `src/data/actions.ts` has a row here; the audit checks names, ids and every number.

## XP curve

XP needed to go from level L to L+1 is `EARLY_XP_BASE × EARLY_XP_GROWTH^(L−1)` below level `EARLY_LEVELS` (10) with `EARLY_XP_BASE` 50 and `EARLY_XP_GROWTH` 1.3, a fast start, and from level 10 on `XP_BASE × XP_GROWTH^(L−10)` with `XP_BASE` 2700 and `XP_GROWTH` 1.04 (D1, D39). The numbers are fitted so a character on the best action reaches level 50 in about 10 hours and level 99 in about 40 to 100 hours idle (D39). There is no level cap: any amount of XP maps to a level. Levels are derived from total XP and never stored.

## Skill list

There are 8 skills.

| Id | Name | Kind |
|---|---|---|
| woodcutting | Woodcutting | gathering |
| mining | Mining | gathering |
| smithing | Smithing | crafting |
| attack | Attack | combat |
| strength | Strength | combat |
| defence | Defence | combat |
| hitpoints | Hitpoints | combat |
| prayer | Prayer | support |

Combat skills have no actions of their own; they are trained by fighting (COMBAT.md). Attack raises the chance to hit, Strength the largest hit, Defence lowers the chance to be hit, and Hitpoints the maximum hit points. A new character starts with Hitpoints at level 10 and everything else at level 1 (D14).

## Prayer

Prayer is a support skill (D50): it sits under COMBAT in the panel but is trained like a crafting skill, by burying bones (the action above; the bones come from monster drops). Its page also holds the prayer list and the altar; the prayers themselves are in COMBAT.md. Offering bones at the altar refills prayer points and gives no XP; burying gives XP and no points. Prayer points are at most the Prayer level. The XP and times are placeholders until the balance pass (D6).

## Planned skills

Skills the designer has named that have no mechanics yet (D18). Each has a place in the sidebar under PLANNED and a placeholder page; none can be trained, none is saved, none counts in the skill list above. This is not the full list; more will follow. When one gets mechanics it moves to `src/data/skills.ts` with its actions.

There are 6 planned skills.

| Id | Name | What it will do |
|---|---|---|
| fishing | Fishing | Fish to get food. |
| cooking | Cooking | Cook different resources to make them edible. |
| farming | Farming | Plant seeds to get the resulting plants. |
| archaeology | Archaeology | Search for long-lost relics. |
| runecrafting | Runecrafting | Craft your own magical runes. |
| thieving | Thieving | Pickpocket and open chests to get additional gold or materials. |

## Milestones

Every skill page has a Milestones button that opens a list of what each level gives (D22). A gathering or crafting skill lists its actions in level order with their XP, time and output, taken from the Actions table below; levels already reached are greyed. A combat skill shows what one level does: Attack adds 1 to your accuracy rating per level, Strength adds 1 to your largest hit every 2 levels, Defence adds 1 to your defence rating per level, and Hitpoints adds 5 maximum hit points per level (the numbers come from `ACCURACY_PAD`, `STRENGTH_PER_MAX_HIT` and `HP_PER_LEVEL`). A locked action card shows the level it needs and what it will be (name and XP). The page header also shows XP per hour, the time to the next level and the level of the next unlock, measured over the last `XP_RATE_WINDOW_SECONDS` of play.

The combat skills (Attack, Strength, Defence, Hitpoints) have no actions; their pages explain what a level does, how kill XP is split (the monster's XP to Attack, Strength and Defence, a third of it to Hitpoints), and show your current combat numbers with where each comes from (D24).

## Smithing by metal

The Smithing page (D31) first asks for a metal: three tabs, Bronze, Iron and Steel, each showing how many bars of that metal you hold. Only that metal's cards are shown: the smelting action that makes its bar and everything smithed from that bar. A smelting action belongs to the metal of the bar it makes, a smithing action to the metal of the bar it uses (`metalOf`). The chosen metal is remembered in the browser. A new metal is a new row in the metal list and its actions; no screen code changes.

## Actions

A character repeats its action until stopped. Inputs come from the shared bank; if they run out the action waits. The levels, times and XP are placeholders until balanced with the simulator (D6, D13). Smithing turns ore into bars and bars into swords; the swords are equipment for combat, which comes next.

| Id | Skill | Name | Level | Seconds | XP | Inputs | Outputs |
|---|---|---|---|---|---|---|---|
| chop_normal_tree | woodcutting | Normal Tree | 1 | 3 | 10 | none | 1 normal_logs |
| chop_oak_tree | woodcutting | Oak Tree | 10 | 4 | 25 | none | 1 oak_logs |
| chop_willow_tree | woodcutting | Willow Tree | 25 | 5 | 45 | none | 1 willow_logs |
| mine_copper | mining | Copper Ore | 1 | 3 | 7 | none | 1 copper_ore |
| mine_tin | mining | Tin Ore | 1 | 3 | 7 | none | 1 tin_ore |
| mine_iron | mining | Iron Ore | 15 | 4 | 20 | none | 1 iron_ore |
| mine_coal | mining | Coal | 30 | 5 | 30 | none | 1 coal |
| smelt_bronze_bar | smithing | Bronze Bar | 1 | 3 | 6 | 1 copper_ore, 1 tin_ore | 1 bronze_bar |
| smelt_iron_bar | smithing | Iron Bar | 15 | 4 | 12 | 1 iron_ore | 1 iron_bar |
| smelt_steel_bar | smithing | Steel Bar | 30 | 5 | 22 | 1 iron_ore, 2 coal | 1 steel_bar |
| smith_bronze_sword | smithing | Bronze Sword | 3 | 5 | 20 | 2 bronze_bar | 1 bronze_sword |
| smith_iron_sword | smithing | Iron Sword | 18 | 6 | 45 | 2 iron_bar | 1 iron_sword |
| smith_steel_sword | smithing | Steel Sword | 33 | 7 | 80 | 2 steel_bar | 1 steel_sword |
| smith_bronze_helmet | smithing | Bronze Helmet | 3 | 5 | 12 | 1 bronze_bar | 1 bronze_helmet |
| smith_bronze_boots | smithing | Bronze Boots | 4 | 5 | 12 | 1 bronze_bar | 1 bronze_boots |
| smith_bronze_gloves | smithing | Bronze Gloves | 5 | 5 | 12 | 1 bronze_bar | 1 bronze_gloves |
| smith_bronze_shield | smithing | Bronze Shield | 6 | 6 | 20 | 2 bronze_bar | 1 bronze_shield |
| smith_bronze_legs | smithing | Bronze Legs | 7 | 6 | 20 | 2 bronze_bar | 1 bronze_legs |
| smith_bronze_body | smithing | Bronze Body | 8 | 7 | 30 | 3 bronze_bar | 1 bronze_body |
| smith_iron_helmet | smithing | Iron Helmet | 18 | 6 | 28 | 1 iron_bar | 1 iron_helmet |
| smith_iron_boots | smithing | Iron Boots | 19 | 6 | 28 | 1 iron_bar | 1 iron_boots |
| smith_iron_gloves | smithing | Iron Gloves | 20 | 6 | 28 | 1 iron_bar | 1 iron_gloves |
| smith_iron_shield | smithing | Iron Shield | 21 | 7 | 45 | 2 iron_bar | 1 iron_shield |
| smith_iron_legs | smithing | Iron Legs | 22 | 7 | 45 | 2 iron_bar | 1 iron_legs |
| smith_iron_body | smithing | Iron Body | 23 | 8 | 67 | 3 iron_bar | 1 iron_body |
| smith_steel_helmet | smithing | Steel Helmet | 33 | 7 | 50 | 1 steel_bar | 1 steel_helmet |
| smith_steel_boots | smithing | Steel Boots | 34 | 7 | 50 | 1 steel_bar | 1 steel_boots |
| smith_steel_gloves | smithing | Steel Gloves | 35 | 7 | 50 | 1 steel_bar | 1 steel_gloves |
| smith_steel_shield | smithing | Steel Shield | 36 | 8 | 80 | 2 steel_bar | 1 steel_shield |
| smith_steel_legs | smithing | Steel Legs | 37 | 8 | 80 | 2 steel_bar | 1 steel_legs |
| smith_steel_body | smithing | Steel Body | 38 | 9 | 120 | 3 steel_bar | 1 steel_body |
| bury_bones | prayer | Bury Bones | 1 | 2 | 5 | 1 bones | none |
