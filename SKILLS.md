# Skills

What is true now. Every skill and action in `src/data/skills.ts` and `src/data/actions.ts` has a row here; the audit checks names, ids and every number.

## XP curve

The XP curve is the Old School RuneScape table, also used by Melvor Idle (D94): the total XP for level L is `floor(Σ_{l=1}^{L−1} floor(l + XP_CURVE_BASE × 2^(l / XP_CURVE_DOUBLING)) / XP_CURVE_DIVISOR)` with `XP_CURVE_BASE` 300, `XP_CURVE_DOUBLING` 7 and `XP_CURVE_DIVISOR` 4. Level 50 needs 101,333 XP, level 92 6,517,253 and level 99 13,034,431: a quick start that slows down a lot. There is no level cap: the formula continues past 99, and any amount of XP maps to a level. Levels are derived from total XP and never stored.

**Rare finds (D96).** A skill action can carry rare finds: an item and a chance, rolled once per completed action, also while away. A find goes to the Bank with a notice; the card shows "Rare: Item (chance)". No action has one yet.

**Pace (D95, D97).** With the OSRS table, one character always on the best action it may do (its inputs in the Bank) reaches level 99 in: Mining 238 h, Woodcutting 237 h, Fishing 224 h, Thieving 231 h, Archaeology 251 h, Smithing 244 h, Cooking 218 h, Crafting 237 h (level 50 in 1 to 5 h, level 70 in about 16 to 21 h). Higher actions give more XP per hour (the top ore about 7.8 times copper, the top tree about 5.2 times the Normal Tree). A bar gives half its ore's XP and Smithing is trained by making gear; a plank takes its tree's level, XP and time. Prayer and Runecrafting have too few actions to reach the target until their new bones and runes come.

## Skill list

There are 17 skills.

| Id | Name | Kind |
|---|---|---|
| woodcutting | Woodcutting | gathering |
| mining | Mining | gathering |
| smithing | Smithing | crafting |
| crafting | Crafting | crafting |
| fishing | Fishing | gathering |
| cooking | Cooking | crafting |
| thieving | Thieving | gathering |
| archaeology | Archaeology | gathering |
| farming | Farming | gathering |
| runecrafting | Runecrafting | crafting |
| attack | Attack | combat |
| strength | Strength | combat |
| defence | Defence | combat |
| ranged | Ranged | combat |
| magic | Magic | combat |
| hitpoints | Hitpoints | combat |
| prayer | Prayer | support |

Combat skills have no actions of their own; they are trained by fighting (COMBAT.md). Attack raises the chance to hit, Strength the largest hit, Defence lowers the chance to be hit, and Hitpoints the maximum hit points. A new character starts with Hitpoints at level 10 and everything else at level 1 (D14).

## Prayer

Prayer is a support skill (D50): it sits under COMBAT in the panel but is trained like a crafting skill, by burying bones (the action above; the bones come from monster drops). Its page also holds the prayer list and the altar; the prayers themselves are in COMBAT.md. Offering bones at the altar refills prayer points and gives no XP; burying gives XP and no points. Prayer points are at most the Prayer level. The XP and times are placeholders until the balance pass (D6).

## Fishing and Cooking

Fishing (gathering) and Cooking (crafting) came in with D51. The Fishing page has four areas as tabs: **Pond** (carp, tench, eel), **River** (trout, salmon, pike), **Coast** (shrimp, sardine, herring, crab, lobster) and **Ocean** (tuna, swordfish, king crab, shark). Fish and crustaceans sit where they could really be found; the level needed grows across the areas, and an area is never locked, only its fish are. Every catch gives one raw item; Cooking turns one raw item into one cooked item that is food (ITEMS.md, Food). Nothing ever burns: the designer took a burn chance off the table (D109).

**A perfect cook (D111).** Nothing ever burns; instead a cook can come out perfect and give two helpings for one go, using one raw item and one log as usual. Every recipe has the chance: `PERFECT_COOK_BASE` (5%) at the level the recipe asks for, growing by `PERFECT_COOK_PER_LEVEL` (0.4 points) for every level above it and never past `PERFECT_COOK_MAX` (25%). An old recipe therefore keeps paying as the skill grows, which is what the designer asked for in place of a burn chance: a reward rather than a punishment. Each recipe card shows its own chance.

**The fire (D110).** A character may choose one log to burn as cooking fuel, and each cook burns one of it and multiplies that cook's XP: Normal ×1.1 up to Aetherbark ×1.8, a tenth per tier up the woodcutting ladder. Fuel is never required. With no log chosen, or none left in the Bank, a cook still happens and gives its plain XP, so a fire that runs out costs the bonus and never the cook. The choice is per character and sits above the recipes on the Cooking page. All levels, times, XP, heal values and prices are placeholders until the balance pass (D6). Cooked food is eaten in a fight like any food (D34).

## Thieving and Runecrafting

**Thieving (gathering, D52)** has eight targets in the Actions table: five people to pickpocket and two chests to open, from a villager at level 1 to a knight at level 60. Most give coins; the chests also give ore. The targets are of my own making, in the order of difficulty a thieving skill usually has; they are not a copy of any other game's list. A try can fail: each action has a *risk*, the chance to fail at the required level, and the chance falls `FAIL_DROP_PER_LEVEL` per level above the requirement and never below `FAIL_MIN`. A failure costs its time and gives nothing, no XP and no coins, and nothing worse happens, so it stays idle-safe. The roll uses the seeded random numbers, so offline catch-up matches playing.

| Id | Risk |
|---|---|
| pickpocket_villager | 0.3 |
| pickpocket_farmer | 0.35 |
| open_rusty_chest | 0.35 |
| pickpocket_merchant | 0.4 |
| pickpocket_guard | 0.45 |
| open_ironbound_chest | 0.45 |
| pickpocket_noble | 0.5 |
| pickpocket_knight | 0.5 |

**Runecrafting (crafting, D52)** turns Rune Essence into runes of the four base elements: air at level 1, water at 5, earth at 9 and fire at 14, two runes per essence. Rune Essence is mined by the Mining skill (level 1). The runes do nothing yet: spells will use them (Batch 9). Special runes are in the backlog.

## Archaeology

Archaeology (gathering, D53) works like Fishing: its page has four dig sites as tabs, each with three finds, and every find is a relic item. **All names are placeholders** (Dig Site 1 to 4, Relic 1-1 to 4-3); the designer will supply the real ones. The levels rise across the sites (site 1 from level 1, site 4 up to level 80) and the times, XP and prices are placeholders too (D6). Relics have no use yet except selling.

## Crafting

The Crafting page has three tabs (D86): **Planks** (the eight planks), **Materials** (Leather and the silver base items) and **Cloth** (no recipe yet: Tattered Cloth is only dropped). The Cooking page has two: **Fish** (every cooking recipe so far) and **Meat** (none yet). An empty tab says that nothing is there yet; a new recipe only needs a `group`.

Crafting (crafting, D64) is in the game as a skill with its own page. Its recipes are **Leather** (D71): level 1, 2 s, 3 XP, one Cowhide (dropped by cows) makes one Leather (worth 7, a Material), and the three silver base items (D76): **Silver Ring**, **Silver Necklace** and **Silver Key**, each level 1, 2 s, 10 XP, one Silver Bar makes one item (worth 55 each). The ring and necklace are worn in the ring and amulet slots and have no stats; they are bases that gems will later turn into melee, magic or non-combat gear. The key is a Material with no use yet. The eight placeholder craftables of D64 are gone. The skill starts at level 1 for every character. It is meant to become the skill that makes bows, staves and arrows (backlog, D56); the designer supplies names, materials, levels and XP through the skill content form.

## Farming

Farming (gathering, D54) is built as plots, not as repeated actions, so it has no rows in the Actions table. An account has `FARM_PLOTS` (3) plots. A character plants a seed from the Bank in an empty plot (needing the seed's Farming level), waters it, and harvests it once it has grown; the harvest goes to the Bank and gives that character the Farming XP. A plant grows with game time, so it grows offline, and a plant that is not watered grows at `UNWATERED_SPEED` (half speed): it is never lost, only slower. Watering lasts until the harvest. Water and Harvest only work when there is a plant. **There are no seeds yet** (`SEEDS` is empty, so the Bank has nothing to plant); the designer will say which seeds exist. The mechanics are tested with a temporary seed.

## Planned skills

Skills the designer has named that have no mechanics yet (D18). Each has a place in the sidebar under PLANNED and a placeholder page; none can be trained, none is saved, none counts in the skill list above. This is not the full list; more will follow. When one gets mechanics it moves to `src/data/skills.ts` with its actions.

There are 0 planned skills.

| Id | Name | What it will do |
|---|---|---|


## Milestones

Every skill page has a Milestones button that opens a list of what each level gives (D22). A gathering or crafting skill lists its actions in level order with their XP, time and output, taken from the Actions table below; levels already reached are greyed. A combat skill shows what one level does: Attack adds 1 to your accuracy rating per level, Strength adds 1 to your largest hit every 2 levels, Defence adds 1 to your defence rating per level, and Hitpoints adds 5 maximum hit points per level (the numbers come from `ACCURACY_PAD`, `STRENGTH_PER_MAX_HIT` and `HP_PER_LEVEL`). A locked action card shows the level it needs and what it will be (name and XP). The page header also shows XP per hour, the time to the next level and the level of the next unlock, measured over the last `XP_RATE_WINDOW_SECONDS` of play.

The combat skills (Attack, Strength, Defence, Hitpoints) have no actions; their pages explain what a level does, how kill XP is split (the monster's XP to Attack, Strength and Defence, a third of it to Hitpoints), and show your current combat numbers with where each comes from (D24).

## Smithing by metal

The Smithing page (D31) first asks for a metal: eight tabs (then the placeholder tiers 6 to 8): Bronze, Iron, Silver, Gold, Steel, Mithril, Adamantite and Oricalcum, each showing how many bars of that metal you hold. Only that metal's cards are shown: the smelting action that makes its bar and everything smithed from that bar. A smelting action belongs to the metal of the bar it makes, a smithing action to the metal of the bar it uses (`metalOf`). The chosen metal is remembered in the browser. A new metal is a new row in the metal list and its actions; no screen code changes.

## Actions

A character repeats its action until stopped. Inputs come from the shared bank; if they run out the action waits. The levels, times and XP are placeholders until balanced with the simulator (D6, D13). Smithing turns ore into bars and bars into swords; the swords are equipment for combat, which comes next.

| Id | Skill | Name | Level | Seconds | XP | Inputs | Outputs |
|---|---|---|---|---|---|---|---|
| chop_normal_tree | woodcutting | Normal Tree | 1 | 3 | 9 | none | 1 normal_logs |
| chop_oak_tree | woodcutting | Oak Tree | 10 | 4 | 23 | none | 1 oak_logs |
| chop_willow_tree | woodcutting | Willow Tree | 25 | 5 | 46 | none | 1 willow_logs |
| chop_amberwood_tree | woodcutting | Amberwood Tree | 35 | 4 | 37 | none | 1 amberwood_logs |
| chop_duskwood_tree | woodcutting | Duskwood Tree | 40 | 4 | 44 | none | 1 duskwood_logs |
| chop_elderwood_tree | woodcutting | Elderwood Tree | 50 | 4 | 52 | none | 1 elderwood_logs |
| chop_prismwood_tree | woodcutting | Prismwood Tree | 64 | 5 | 67 | none | 1 prismwood_logs |
| chop_aetherbark_tree | woodcutting | Aetherbark Tree | 76 | 5 | 78 | none | 1 aetherbark_logs |
| mine_copper | mining | Copper Ore | 1 | 3 | 6 | none | 1 copper_ore |
| mine_tin | mining | Tin Ore | 1 | 3 | 6 | none | 1 tin_ore |
| mine_iron | mining | Iron Ore | 15 | 4 | 19 | none | 1 iron_ore |
| mine_silver | mining | Silver Ore | 20 | 3 | 15 | none | 1 silver_ore |
| mine_gold | mining | Gold Ore | 28 | 4 | 19 | none | 1 gold_ore |
| mine_coal | mining | Coal | 30 | 5 | 31 | none | 1 coal |
| mine_mithril | mining | Mithril Ore | 35 | 4 | 37 | none | 1 mithril_ore |
| mine_adamantite | mining | Adamantite Ore | 40 | 4 | 44 | none | 1 adamantite_ore |
| mine_oricalcum | mining | Oricalcum Ore | 50 | 4 | 52 | none | 1 oricalcum_ore |
| mine_titanite | mining | Titanite Ore | 64 | 5 | 67 | none | 1 titanite_ore |
| mine_cinderite | mining | Cinderite Ore | 76 | 5 | 78 | none | 1 cinderite_ore |
| smelt_bronze_bar | smithing | Bronze Bar | 1 | 3 | 3 | 1 copper_ore, 1 tin_ore | 1 bronze_bar |
| smelt_iron_bar | smithing | Iron Bar | 15 | 4 | 6 | 1 iron_ore | 1 iron_bar |
| smelt_silver_bar | smithing | Silver Bar | 20 | 5 | 8 | 1 silver_ore | 1 silver_bar |
| smelt_gold_bar | smithing | Gold Bar | 28 | 5 | 10 | 1 gold_ore | 1 gold_bar |
| smelt_steel_bar | smithing | Steel Bar | 30 | 5 | 12 | 1 iron_ore, 2 coal | 1 steel_bar |
| smith_bronze_sword | smithing | Bronze Sword | 3 | 5 | 6 | 2 bronze_bar | 1 bronze_sword |
| smith_bronze_dagger | smithing | Bronze Dagger | 2 | 4 | 4 | 1 bronze_bar | 1 bronze_dagger |
| smith_bronze_mace | smithing | Bronze Mace | 4 | 6 | 9 | 3 bronze_bar | 1 bronze_mace |
| smith_iron_sword | smithing | Iron Sword | 18 | 6 | 15 | 2 iron_bar | 1 iron_sword |
| smith_iron_dagger | smithing | Iron Dagger | 17 | 5 | 9 | 1 iron_bar | 1 iron_dagger |
| smith_iron_mace | smithing | Iron Mace | 19 | 7 | 22 | 3 iron_bar | 1 iron_mace |
| smith_steel_sword | smithing | Steel Sword | 33 | 7 | 28 | 2 steel_bar | 1 steel_sword |
| smith_steel_dagger | smithing | Steel Dagger | 32 | 6 | 18 | 1 steel_bar | 1 steel_dagger |
| smith_steel_mace | smithing | Steel Mace | 34 | 8 | 43 | 3 steel_bar | 1 steel_mace |
| smith_bronze_helmet | smithing | Bronze Helmet | 3 | 5 | 4 | 1 bronze_bar | 1 bronze_helmet |
| smith_bronze_boots | smithing | Bronze Boots | 4 | 5 | 4 | 1 bronze_bar | 1 bronze_boots |
| smith_bronze_gloves | smithing | Bronze Gloves | 5 | 5 | 4 | 1 bronze_bar | 1 bronze_gloves |
| smith_bronze_shield | smithing | Bronze Shield | 6 | 6 | 6 | 2 bronze_bar | 1 bronze_shield |
| smith_bronze_legs | smithing | Bronze Legs | 7 | 6 | 6 | 2 bronze_bar | 1 bronze_legs |
| smith_bronze_body | smithing | Bronze Body | 8 | 7 | 9 | 3 bronze_bar | 1 bronze_body |
| smith_iron_helmet | smithing | Iron Helmet | 18 | 6 | 9 | 1 iron_bar | 1 iron_helmet |
| smith_iron_boots | smithing | Iron Boots | 19 | 6 | 9 | 1 iron_bar | 1 iron_boots |
| smith_iron_gloves | smithing | Iron Gloves | 20 | 6 | 9 | 1 iron_bar | 1 iron_gloves |
| smith_iron_shield | smithing | Iron Shield | 21 | 7 | 15 | 2 iron_bar | 1 iron_shield |
| smith_iron_legs | smithing | Iron Legs | 22 | 7 | 15 | 2 iron_bar | 1 iron_legs |
| smith_iron_body | smithing | Iron Body | 23 | 8 | 22 | 3 iron_bar | 1 iron_body |
| smith_steel_helmet | smithing | Steel Helmet | 33 | 7 | 18 | 1 steel_bar | 1 steel_helmet |
| smith_steel_boots | smithing | Steel Boots | 34 | 7 | 18 | 1 steel_bar | 1 steel_boots |
| smith_steel_gloves | smithing | Steel Gloves | 35 | 7 | 18 | 1 steel_bar | 1 steel_gloves |
| smith_steel_shield | smithing | Steel Shield | 36 | 8 | 29 | 2 steel_bar | 1 steel_shield |
| smith_steel_legs | smithing | Steel Legs | 37 | 8 | 29 | 2 steel_bar | 1 steel_legs |
| smith_steel_body | smithing | Steel Body | 38 | 9 | 43 | 3 steel_bar | 1 steel_body |
| smelt_mithril_bar | smithing | Mithril Bar | 35 | 5 | 19 | 1 mithril_ore | 1 mithril_bar |
| smelt_adamantite_bar | smithing | Adamantite Bar | 40 | 5 | 22 | 1 adamantite_ore | 1 adamantite_bar |
| smelt_oricalcum_bar | smithing | Oricalcum Bar | 50 | 5 | 26 | 1 oricalcum_ore | 1 oricalcum_bar |
| smelt_titanite_bar | smithing | Titanite Bar | 64 | 5 | 34 | 1 titanite_ore | 1 titanite_bar |
| smelt_cinderite_bar | smithing | Cinderite Bar | 76 | 5 | 39 | 1 cinderite_ore | 1 cinderite_bar |
| smith_mithril_sword | smithing | Mithril Sword | 38 | 7 | 43 | 2 mithril_bar | 1 mithril_sword |
| smith_mithril_dagger | smithing | Mithril Dagger | 37 | 6 | 27 | 1 mithril_bar | 1 mithril_dagger |
| smith_mithril_mace | smithing | Mithril Mace | 39 | 8 | 66 | 3 mithril_bar | 1 mithril_mace |
| smith_mithril_helmet | smithing | Mithril Helmet | 38 | 7 | 27 | 1 mithril_bar | 1 mithril_helmet |
| smith_mithril_boots | smithing | Mithril Boots | 39 | 7 | 27 | 1 mithril_bar | 1 mithril_boots |
| smith_mithril_gloves | smithing | Mithril Gloves | 40 | 7 | 27 | 1 mithril_bar | 1 mithril_gloves |
| smith_mithril_shield | smithing | Mithril Shield | 41 | 8 | 44 | 2 mithril_bar | 1 mithril_shield |
| smith_mithril_legs | smithing | Mithril Legs | 42 | 8 | 44 | 2 mithril_bar | 1 mithril_legs |
| smith_mithril_body | smithing | Mithril Body | 43 | 9 | 67 | 3 mithril_bar | 1 mithril_body |
| smith_adamantite_sword | smithing | Adamantite Sword | 43 | 8 | 59 | 2 adamantite_bar | 1 adamantite_sword |
| smith_adamantite_dagger | smithing | Adamantite Dagger | 42 | 7 | 37 | 1 adamantite_bar | 1 adamantite_dagger |
| smith_adamantite_mace | smithing | Adamantite Mace | 44 | 9 | 90 | 3 adamantite_bar | 1 adamantite_mace |
| smith_adamantite_helmet | smithing | Adamantite Helmet | 43 | 8 | 37 | 1 adamantite_bar | 1 adamantite_helmet |
| smith_adamantite_boots | smithing | Adamantite Boots | 44 | 8 | 37 | 1 adamantite_bar | 1 adamantite_boots |
| smith_adamantite_gloves | smithing | Adamantite Gloves | 45 | 8 | 37 | 1 adamantite_bar | 1 adamantite_gloves |
| smith_adamantite_shield | smithing | Adamantite Shield | 46 | 9 | 60 | 2 adamantite_bar | 1 adamantite_shield |
| smith_adamantite_legs | smithing | Adamantite Legs | 47 | 9 | 61 | 2 adamantite_bar | 1 adamantite_legs |
| smith_adamantite_body | smithing | Adamantite Body | 48 | 10 | 91 | 3 adamantite_bar | 1 adamantite_body |
| smith_oricalcum_sword | smithing | Oricalcum Sword | 53 | 9 | 78 | 2 oricalcum_bar | 1 oricalcum_sword |
| smith_oricalcum_dagger | smithing | Oricalcum Dagger | 52 | 8 | 48 | 1 oricalcum_bar | 1 oricalcum_dagger |
| smith_oricalcum_mace | smithing | Oricalcum Mace | 54 | 10 | 117 | 3 oricalcum_bar | 1 oricalcum_mace |
| smith_oricalcum_helmet | smithing | Oricalcum Helmet | 53 | 9 | 49 | 1 oricalcum_bar | 1 oricalcum_helmet |
| smith_oricalcum_boots | smithing | Oricalcum Boots | 54 | 9 | 49 | 1 oricalcum_bar | 1 oricalcum_boots |
| smith_oricalcum_gloves | smithing | Oricalcum Gloves | 55 | 9 | 49 | 1 oricalcum_bar | 1 oricalcum_gloves |
| smith_oricalcum_shield | smithing | Oricalcum Shield | 56 | 10 | 79 | 2 oricalcum_bar | 1 oricalcum_shield |
| smith_oricalcum_legs | smithing | Oricalcum Legs | 57 | 10 | 79 | 2 oricalcum_bar | 1 oricalcum_legs |
| smith_oricalcum_body | smithing | Oricalcum Body | 58 | 11 | 120 | 3 oricalcum_bar | 1 oricalcum_body |
| smith_titanite_sword | smithing | Titanite Sword | 67 | 10 | 100 | 2 titanite_bar | 1 titanite_sword |
| smith_titanite_dagger | smithing | Titanite Dagger | 66 | 9 | 62 | 1 titanite_bar | 1 titanite_dagger |
| smith_titanite_mace | smithing | Titanite Mace | 68 | 11 | 150 | 3 titanite_bar | 1 titanite_mace |
| smith_titanite_helmet | smithing | Titanite Helmet | 67 | 10 | 62 | 1 titanite_bar | 1 titanite_helmet |
| smith_titanite_boots | smithing | Titanite Boots | 68 | 10 | 63 | 1 titanite_bar | 1 titanite_boots |
| smith_titanite_gloves | smithing | Titanite Gloves | 69 | 10 | 63 | 1 titanite_bar | 1 titanite_gloves |
| smith_titanite_shield | smithing | Titanite Shield | 70 | 11 | 101 | 2 titanite_bar | 1 titanite_shield |
| smith_titanite_legs | smithing | Titanite Legs | 71 | 11 | 101 | 2 titanite_bar | 1 titanite_legs |
| smith_titanite_body | smithing | Titanite Body | 72 | 12 | 153 | 3 titanite_bar | 1 titanite_body |
| smith_cinderite_sword | smithing | Cinderite Sword | 79 | 11 | 122 | 2 cinderite_bar | 1 cinderite_sword |
| smith_cinderite_dagger | smithing | Cinderite Dagger | 78 | 10 | 76 | 1 cinderite_bar | 1 cinderite_dagger |
| smith_cinderite_mace | smithing | Cinderite Mace | 80 | 12 | 185 | 3 cinderite_bar | 1 cinderite_mace |
| smith_cinderite_helmet | smithing | Cinderite Helmet | 79 | 11 | 77 | 1 cinderite_bar | 1 cinderite_helmet |
| smith_cinderite_boots | smithing | Cinderite Boots | 80 | 11 | 77 | 1 cinderite_bar | 1 cinderite_boots |
| smith_cinderite_gloves | smithing | Cinderite Gloves | 81 | 11 | 77 | 1 cinderite_bar | 1 cinderite_gloves |
| smith_cinderite_shield | smithing | Cinderite Shield | 82 | 12 | 124 | 2 cinderite_bar | 1 cinderite_shield |
| smith_cinderite_legs | smithing | Cinderite Legs | 83 | 12 | 125 | 2 cinderite_bar | 1 cinderite_legs |
| smith_cinderite_body | smithing | Cinderite Body | 84 | 13 | 188 | 3 cinderite_bar | 1 cinderite_body |
| bury_bones | prayer | Bury Bones | 1 | 2 | 5 | 1 bones | none |
| fish_carp | fishing | Carp | 1 | 3 | 5 | none | 1 raw_carp |
| fish_tench | fishing | Tench | 12 | 4 | 12 | none | 1 raw_tench |
| fish_eel | fishing | Eel | 22 | 5 | 23 | none | 1 raw_eel |
| fish_trout | fishing | Trout | 15 | 4 | 17 | none | 1 raw_trout |
| fish_salmon | fishing | Salmon | 25 | 5 | 30 | none | 1 raw_salmon |
| fish_pike | fishing | Pike | 35 | 6 | 47 | none | 1 raw_pike |
| fish_shrimp | fishing | Shrimp | 1 | 3 | 5 | none | 1 raw_shrimp |
| fish_sardine | fishing | Sardine | 8 | 3 | 9 | none | 1 raw_sardine |
| fish_herring | fishing | Herring | 15 | 4 | 15 | none | 1 raw_herring |
| fish_crab | fishing | Crab | 25 | 5 | 28 | none | 1 raw_crab |
| fish_lobster | fishing | Lobster | 40 | 6 | 56 | none | 1 raw_lobster |
| fish_tuna | fishing | Tuna | 35 | 6 | 51 | none | 1 raw_tuna |
| fish_swordfish | fishing | Swordfish | 50 | 7 | 84 | none | 1 raw_swordfish |
| fish_king_crab | fishing | King Crab | 60 | 8 | 115 | none | 1 raw_king_crab |
| fish_shark | fishing | Shark | 70 | 9 | 148 | none | 1 raw_shark |
| cook_carp | cooking | Carp | 1 | 3 | 2 | 1 raw_carp | 1 cooked_carp |
| cook_tench | cooking | Tench | 12 | 3 | 4 | 1 raw_tench | 1 cooked_tench |
| cook_eel | cooking | Eel | 22 | 3 | 8 | 1 raw_eel | 1 cooked_eel |
| cook_trout | cooking | Trout | 15 | 3 | 6 | 1 raw_trout | 1 cooked_trout |
| cook_salmon | cooking | Salmon | 25 | 3 | 10 | 1 raw_salmon | 1 cooked_salmon |
| cook_pike | cooking | Pike | 35 | 3 | 16 | 1 raw_pike | 1 cooked_pike |
| cook_shrimp | cooking | Shrimp | 1 | 3 | 2 | 1 raw_shrimp | 1 cooked_shrimp |
| cook_sardine | cooking | Sardine | 8 | 3 | 3 | 1 raw_sardine | 1 cooked_sardine |
| cook_herring | cooking | Herring | 15 | 3 | 5 | 1 raw_herring | 1 cooked_herring |
| cook_crab | cooking | Crab | 25 | 3 | 10 | 1 raw_crab | 1 cooked_crab |
| cook_lobster | cooking | Lobster | 40 | 3 | 20 | 1 raw_lobster | 1 cooked_lobster |
| cook_tuna | cooking | Tuna | 35 | 3 | 18 | 1 raw_tuna | 1 cooked_tuna |
| cook_swordfish | cooking | Swordfish | 50 | 3 | 29 | 1 raw_swordfish | 1 cooked_swordfish |
| cook_king_crab | cooking | King Crab | 60 | 3 | 40 | 1 raw_king_crab | 1 cooked_king_crab |
| cook_rat_meat | cooking | Rat Meat | 5 | 3 | 3 | 1 raw_rat_meat | 1 cooked_rat_meat |
| cook_beef | cooking | Beef | 10 | 3 | 4 | 1 raw_beef | 1 cooked_beef |
| cook_crab_meat | cooking | Crab Meat | 45 | 3 | 24 | 1 raw_crab_meat | 1 cooked_crab_meat |
| cook_shark | cooking | Shark | 70 | 3 | 52 | 1 raw_shark | 1 cooked_shark |
| pickpocket_villager | thieving | Villager | 1 | 2 | 4 | none | 6 coins |
| pickpocket_farmer | thieving | Farmer | 10 | 3 | 11 | none | 14 coins |
| open_rusty_chest | thieving | Rusty Chest | 15 | 4 | 20 | none | 20 coins, 2 copper_ore |
| pickpocket_merchant | thieving | Merchant | 20 | 3 | 22 | none | 30 coins |
| pickpocket_guard | thieving | Guard | 32 | 4 | 38 | none | 55 coins |
| open_ironbound_chest | thieving | Ironbound Chest | 40 | 5 | 57 | none | 70 coins, 2 iron_ore |
| pickpocket_noble | thieving | Noble | 45 | 4 | 65 | none | 100 coins |
| pickpocket_knight | thieving | Knight | 60 | 5 | 102 | none | 160 coins |
| mine_rune_essence | mining | Rune Essence | 1 | 3 | 4 | none | 1 rune_essence |
| craft_air_rune | runecrafting | Air Rune | 1 | 2 | 5 | 1 rune_essence | 2 air_rune |
| craft_water_rune | runecrafting | Water Rune | 5 | 2 | 8 | 1 rune_essence | 2 water_rune |
| craft_earth_rune | runecrafting | Earth Rune | 9 | 2 | 12 | 1 rune_essence | 2 earth_rune |
| craft_fire_rune | runecrafting | Fire Rune | 14 | 2 | 17 | 1 rune_essence | 2 fire_rune |
| craft_silver_ring | crafting | Silver Ring | 1 | 2 | 10 | 1 silver_bar | 1 silver_ring |
| craft_silver_necklace | crafting | Silver Necklace | 1 | 2 | 10 | 1 silver_bar | 1 silver_necklace |
| craft_silver_key | crafting | Silver Key | 1 | 2 | 10 | 1 silver_bar | 1 silver_key |
| craft_leather | crafting | Leather | 1 | 2 | 3 | 1 cowhide | 1 leather |
| craft_plank | crafting | Plank | 1 | 3 | 9 | 2 normal_logs | 1 plank |
| craft_oak_plank | crafting | Oak Plank | 10 | 4 | 23 | 2 oak_logs | 1 oak_plank |
| craft_willow_plank | crafting | Willow Plank | 25 | 5 | 46 | 2 willow_logs | 1 willow_plank |
| craft_amberwood_plank | crafting | Amberwood Plank | 35 | 4 | 37 | 2 amberwood_logs | 1 amberwood_plank |
| craft_duskwood_plank | crafting | Duskwood Plank | 40 | 4 | 44 | 2 duskwood_logs | 1 duskwood_plank |
| craft_elderwood_plank | crafting | Elderwood Plank | 50 | 4 | 52 | 2 elderwood_logs | 1 elderwood_plank |
| craft_prismwood_plank | crafting | Prismwood Plank | 64 | 5 | 67 | 2 prismwood_logs | 1 prismwood_plank |
| craft_aetherbark_plank | crafting | Aetherbark Plank | 76 | 5 | 78 | 2 aetherbark_logs | 1 aetherbark_plank |
| dig_1_1 | archaeology | Relic 1-1 | 1 | 5 | 5 | none | 1 relic_1_1 |
| dig_1_2 | archaeology | Relic 1-2 | 8 | 6 | 14 | none | 1 relic_1_2 |
| dig_1_3 | archaeology | Relic 1-3 | 16 | 7 | 25 | none | 1 relic_1_3 |
| dig_2_1 | archaeology | Relic 2-1 | 20 | 6 | 32 | none | 1 relic_2_1 |
| dig_2_2 | archaeology | Relic 2-2 | 28 | 7 | 43 | none | 1 relic_2_2 |
| dig_2_3 | archaeology | Relic 2-3 | 36 | 8 | 57 | none | 1 relic_2_3 |
| dig_3_1 | archaeology | Relic 3-1 | 40 | 7 | 65 | none | 1 relic_3_1 |
| dig_3_2 | archaeology | Relic 3-2 | 48 | 8 | 79 | none | 1 relic_3_2 |
| dig_3_3 | archaeology | Relic 3-3 | 56 | 9 | 95 | none | 1 relic_3_3 |
| dig_4_1 | archaeology | Relic 4-1 | 60 | 8 | 104 | none | 1 relic_4_1 |
| dig_4_2 | archaeology | Relic 4-2 | 70 | 9 | 125 | none | 1 relic_4_2 |
| dig_4_3 | archaeology | Relic 4-3 | 80 | 10 | 148 | none | 1 relic_4_3 |

## Ranged and Magic

Ranged and Magic (combat, D55) are trained by fighting with a bow or a staff, see the combat styles in `COMBAT.md`. Ranged sets both accuracy and damage of a bow; Magic sets accuracy and unlocks the four strike spells. Neither has actions, so neither has rows in the Actions table.
