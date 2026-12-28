# Skills

What is true now. Every skill and action in `src/data/skills.ts` and `src/data/actions.ts` has a row here; the audit checks names, ids and every number.

## XP curve

XP needed to go from level L to L+1 is `EARLY_XP_BASE × EARLY_XP_GROWTH^(L−1)` below level `EARLY_LEVELS` (10) with `EARLY_XP_BASE` 50 and `EARLY_XP_GROWTH` 1.3, a fast start, and from level 10 on `XP_BASE × XP_GROWTH^(L−10)` with `XP_BASE` 2700 and `XP_GROWTH` 1.04 (D1, D39). The numbers are fitted so a character on the best action reaches level 50 in about 10 hours and level 99 in about 40 to 100 hours idle (D39). There is no level cap: any amount of XP maps to a level. Levels are derived from total XP and never stored.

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

Fishing (gathering) and Cooking (crafting) came in with D51. The Fishing page has four areas as tabs: **Pond** (carp, tench, eel), **River** (trout, salmon, pike), **Coast** (shrimp, sardine, herring, crab, lobster) and **Ocean** (tuna, swordfish, king crab, shark). Fish and crustaceans sit where they could really be found; the level needed grows across the areas, and an area is never locked, only its fish are. Every catch gives one raw item; Cooking turns one raw item into one cooked item that is food (ITEMS.md, Food). Cooking takes no fuel and nothing burns yet; both are in the backlog. All levels, times, XP, heal values and prices are placeholders until the balance pass (D6). Cooked food is eaten in a fight like any food (D34).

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
| chop_normal_tree | woodcutting | Normal Tree | 1 | 3 | 10 | none | 1 normal_logs |
| chop_oak_tree | woodcutting | Oak Tree | 10 | 4 | 25 | none | 1 oak_logs |
| chop_willow_tree | woodcutting | Willow Tree | 25 | 5 | 45 | none | 1 willow_logs |
| mine_copper | mining | Copper Ore | 1 | 3 | 7 | none | 1 copper_ore |
| mine_tin | mining | Tin Ore | 1 | 3 | 7 | none | 1 tin_ore |
| mine_iron | mining | Iron Ore | 15 | 4 | 20 | none | 1 iron_ore |
| mine_silver | mining | Silver Ore | 20 | 3 | 15 | none | 1 silver_ore |
| mine_gold | mining | Gold Ore | 28 | 4 | 18 | none | 1 gold_ore |
| mine_coal | mining | Coal | 30 | 5 | 30 | none | 1 coal |
| mine_mithril | mining | Mithril Ore | 35 | 4 | 35 | none | 1 mithril_ore |
| mine_adamantite | mining | Adamantite Ore | 40 | 4 | 40 | none | 1 adamantite_ore |
| mine_oricalcum | mining | Oricalcum Ore | 50 | 4 | 45 | none | 1 oricalcum_ore |
| smelt_bronze_bar | smithing | Bronze Bar | 1 | 3 | 6 | 1 copper_ore, 1 tin_ore | 1 bronze_bar |
| smelt_iron_bar | smithing | Iron Bar | 15 | 4 | 12 | 1 iron_ore | 1 iron_bar |
| smelt_silver_bar | smithing | Silver Bar | 20 | 5 | 15 | 1 silver_ore | 1 silver_bar |
| smelt_gold_bar | smithing | Gold Bar | 28 | 5 | 18 | 1 gold_ore | 1 gold_bar |
| smelt_steel_bar | smithing | Steel Bar | 30 | 5 | 22 | 1 iron_ore, 2 coal | 1 steel_bar |
| smith_bronze_sword | smithing | Bronze Sword | 3 | 5 | 20 | 2 bronze_bar | 1 bronze_sword |
| smith_bronze_dagger | smithing | Bronze Dagger | 2 | 4 | 13 | 1 bronze_bar | 1 bronze_dagger |
| smith_bronze_mace | smithing | Bronze Mace | 4 | 6 | 30 | 3 bronze_bar | 1 bronze_mace |
| smith_iron_sword | smithing | Iron Sword | 18 | 6 | 45 | 2 iron_bar | 1 iron_sword |
| smith_iron_dagger | smithing | Iron Dagger | 17 | 5 | 28 | 1 iron_bar | 1 iron_dagger |
| smith_iron_mace | smithing | Iron Mace | 19 | 7 | 68 | 3 iron_bar | 1 iron_mace |
| smith_steel_sword | smithing | Steel Sword | 33 | 7 | 80 | 2 steel_bar | 1 steel_sword |
| smith_steel_dagger | smithing | Steel Dagger | 32 | 6 | 50 | 1 steel_bar | 1 steel_dagger |
| smith_steel_mace | smithing | Steel Mace | 34 | 8 | 120 | 3 steel_bar | 1 steel_mace |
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
| smelt_mithril_bar | smithing | Mithril Bar | 35 | 5 | 35 | 1 mithril_ore | 1 mithril_bar |
| smelt_adamantite_bar | smithing | Adamantite Bar | 40 | 5 | 40 | 1 adamantite_ore | 1 adamantite_bar |
| smelt_oricalcum_bar | smithing | Oricalcum Bar | 50 | 5 | 45 | 1 oricalcum_ore | 1 oricalcum_bar |
| smith_mithril_sword | smithing | Mithril Sword | 38 | 7 | 120 | 2 mithril_bar | 1 mithril_sword |
| smith_mithril_dagger | smithing | Mithril Dagger | 37 | 6 | 75 | 1 mithril_bar | 1 mithril_dagger |
| smith_mithril_mace | smithing | Mithril Mace | 39 | 8 | 180 | 3 mithril_bar | 1 mithril_mace |
| smith_mithril_helmet | smithing | Mithril Helmet | 38 | 7 | 75 | 1 mithril_bar | 1 mithril_helmet |
| smith_mithril_boots | smithing | Mithril Boots | 39 | 7 | 75 | 1 mithril_bar | 1 mithril_boots |
| smith_mithril_gloves | smithing | Mithril Gloves | 40 | 7 | 75 | 1 mithril_bar | 1 mithril_gloves |
| smith_mithril_shield | smithing | Mithril Shield | 41 | 8 | 120 | 2 mithril_bar | 1 mithril_shield |
| smith_mithril_legs | smithing | Mithril Legs | 42 | 8 | 120 | 2 mithril_bar | 1 mithril_legs |
| smith_mithril_body | smithing | Mithril Body | 43 | 9 | 180 | 3 mithril_bar | 1 mithril_body |
| smith_adamantite_sword | smithing | Adamantite Sword | 43 | 8 | 160 | 2 adamantite_bar | 1 adamantite_sword |
| smith_adamantite_dagger | smithing | Adamantite Dagger | 42 | 7 | 100 | 1 adamantite_bar | 1 adamantite_dagger |
| smith_adamantite_mace | smithing | Adamantite Mace | 44 | 9 | 240 | 3 adamantite_bar | 1 adamantite_mace |
| smith_adamantite_helmet | smithing | Adamantite Helmet | 43 | 8 | 100 | 1 adamantite_bar | 1 adamantite_helmet |
| smith_adamantite_boots | smithing | Adamantite Boots | 44 | 8 | 100 | 1 adamantite_bar | 1 adamantite_boots |
| smith_adamantite_gloves | smithing | Adamantite Gloves | 45 | 8 | 100 | 1 adamantite_bar | 1 adamantite_gloves |
| smith_adamantite_shield | smithing | Adamantite Shield | 46 | 9 | 160 | 2 adamantite_bar | 1 adamantite_shield |
| smith_adamantite_legs | smithing | Adamantite Legs | 47 | 9 | 160 | 2 adamantite_bar | 1 adamantite_legs |
| smith_adamantite_body | smithing | Adamantite Body | 48 | 10 | 240 | 3 adamantite_bar | 1 adamantite_body |
| smith_oricalcum_sword | smithing | Oricalcum Sword | 53 | 9 | 200 | 2 oricalcum_bar | 1 oricalcum_sword |
| smith_oricalcum_dagger | smithing | Oricalcum Dagger | 52 | 8 | 125 | 1 oricalcum_bar | 1 oricalcum_dagger |
| smith_oricalcum_mace | smithing | Oricalcum Mace | 54 | 10 | 300 | 3 oricalcum_bar | 1 oricalcum_mace |
| smith_oricalcum_helmet | smithing | Oricalcum Helmet | 53 | 9 | 125 | 1 oricalcum_bar | 1 oricalcum_helmet |
| smith_oricalcum_boots | smithing | Oricalcum Boots | 54 | 9 | 125 | 1 oricalcum_bar | 1 oricalcum_boots |
| smith_oricalcum_gloves | smithing | Oricalcum Gloves | 55 | 9 | 125 | 1 oricalcum_bar | 1 oricalcum_gloves |
| smith_oricalcum_shield | smithing | Oricalcum Shield | 56 | 10 | 200 | 2 oricalcum_bar | 1 oricalcum_shield |
| smith_oricalcum_legs | smithing | Oricalcum Legs | 57 | 10 | 200 | 2 oricalcum_bar | 1 oricalcum_legs |
| smith_oricalcum_body | smithing | Oricalcum Body | 58 | 11 | 300 | 3 oricalcum_bar | 1 oricalcum_body |
| bury_bones | prayer | Bury Bones | 1 | 2 | 5 | 1 bones | none |
| fish_carp | fishing | Carp | 1 | 3 | 8 | none | 1 raw_carp |
| fish_tench | fishing | Tench | 12 | 4 | 18 | none | 1 raw_tench |
| fish_eel | fishing | Eel | 22 | 5 | 32 | none | 1 raw_eel |
| fish_trout | fishing | Trout | 15 | 4 | 24 | none | 1 raw_trout |
| fish_salmon | fishing | Salmon | 25 | 5 | 40 | none | 1 raw_salmon |
| fish_pike | fishing | Pike | 35 | 6 | 60 | none | 1 raw_pike |
| fish_shrimp | fishing | Shrimp | 1 | 3 | 8 | none | 1 raw_shrimp |
| fish_sardine | fishing | Sardine | 8 | 3 | 14 | none | 1 raw_sardine |
| fish_herring | fishing | Herring | 15 | 4 | 22 | none | 1 raw_herring |
| fish_crab | fishing | Crab | 25 | 5 | 38 | none | 1 raw_crab |
| fish_lobster | fishing | Lobster | 40 | 6 | 70 | none | 1 raw_lobster |
| fish_tuna | fishing | Tuna | 35 | 6 | 65 | none | 1 raw_tuna |
| fish_swordfish | fishing | Swordfish | 50 | 7 | 100 | none | 1 raw_swordfish |
| fish_king_crab | fishing | King Crab | 60 | 8 | 130 | none | 1 raw_king_crab |
| fish_shark | fishing | Shark | 70 | 9 | 160 | none | 1 raw_shark |
| cook_carp | cooking | Carp | 1 | 3 | 12 | 1 raw_carp | 1 cooked_carp |
| cook_tench | cooking | Tench | 12 | 3 | 27 | 1 raw_tench | 1 cooked_tench |
| cook_eel | cooking | Eel | 22 | 3 | 48 | 1 raw_eel | 1 cooked_eel |
| cook_trout | cooking | Trout | 15 | 3 | 36 | 1 raw_trout | 1 cooked_trout |
| cook_salmon | cooking | Salmon | 25 | 3 | 60 | 1 raw_salmon | 1 cooked_salmon |
| cook_pike | cooking | Pike | 35 | 3 | 90 | 1 raw_pike | 1 cooked_pike |
| cook_shrimp | cooking | Shrimp | 1 | 3 | 12 | 1 raw_shrimp | 1 cooked_shrimp |
| cook_sardine | cooking | Sardine | 8 | 3 | 21 | 1 raw_sardine | 1 cooked_sardine |
| cook_herring | cooking | Herring | 15 | 3 | 33 | 1 raw_herring | 1 cooked_herring |
| cook_crab | cooking | Crab | 25 | 3 | 57 | 1 raw_crab | 1 cooked_crab |
| cook_lobster | cooking | Lobster | 40 | 3 | 105 | 1 raw_lobster | 1 cooked_lobster |
| cook_tuna | cooking | Tuna | 35 | 3 | 98 | 1 raw_tuna | 1 cooked_tuna |
| cook_swordfish | cooking | Swordfish | 50 | 3 | 150 | 1 raw_swordfish | 1 cooked_swordfish |
| cook_king_crab | cooking | King Crab | 60 | 3 | 195 | 1 raw_king_crab | 1 cooked_king_crab |
| cook_shark | cooking | Shark | 70 | 3 | 240 | 1 raw_shark | 1 cooked_shark |
| pickpocket_villager | thieving | Villager | 1 | 2 | 8 | none | 6 coins |
| pickpocket_farmer | thieving | Farmer | 10 | 3 | 20 | none | 14 coins |
| open_rusty_chest | thieving | Rusty Chest | 15 | 4 | 34 | none | 20 coins, 2 copper_ore |
| pickpocket_merchant | thieving | Merchant | 20 | 3 | 36 | none | 30 coins |
| pickpocket_guard | thieving | Guard | 32 | 4 | 60 | none | 55 coins |
| open_ironbound_chest | thieving | Ironbound Chest | 40 | 5 | 85 | none | 70 coins, 2 iron_ore |
| pickpocket_noble | thieving | Noble | 45 | 4 | 95 | none | 100 coins |
| pickpocket_knight | thieving | Knight | 60 | 5 | 140 | none | 160 coins |
| mine_rune_essence | mining | Rune Essence | 1 | 3 | 5 | none | 1 rune_essence |
| craft_air_rune | runecrafting | Air Rune | 1 | 2 | 5 | 1 rune_essence | 2 air_rune |
| craft_water_rune | runecrafting | Water Rune | 5 | 2 | 8 | 1 rune_essence | 2 water_rune |
| craft_earth_rune | runecrafting | Earth Rune | 9 | 2 | 12 | 1 rune_essence | 2 earth_rune |
| craft_fire_rune | runecrafting | Fire Rune | 14 | 2 | 17 | 1 rune_essence | 2 fire_rune |
| craft_silver_ring | crafting | Silver Ring | 1 | 2 | 10 | 1 silver_bar | 1 silver_ring |
| craft_silver_necklace | crafting | Silver Necklace | 1 | 2 | 10 | 1 silver_bar | 1 silver_necklace |
| craft_silver_key | crafting | Silver Key | 1 | 2 | 10 | 1 silver_bar | 1 silver_key |
| craft_leather | crafting | Leather | 1 | 2 | 3 | 1 cowhide | 1 leather |
| dig_1_1 | archaeology | Relic 1-1 | 1 | 5 | 7 | none | 1 relic_1_1 |
| dig_1_2 | archaeology | Relic 1-2 | 8 | 6 | 18 | none | 1 relic_1_2 |
| dig_1_3 | archaeology | Relic 1-3 | 16 | 7 | 31 | none | 1 relic_1_3 |
| dig_2_1 | archaeology | Relic 2-1 | 20 | 6 | 38 | none | 1 relic_2_1 |
| dig_2_2 | archaeology | Relic 2-2 | 28 | 7 | 50 | none | 1 relic_2_2 |
| dig_2_3 | archaeology | Relic 2-3 | 36 | 8 | 63 | none | 1 relic_2_3 |
| dig_3_1 | archaeology | Relic 3-1 | 40 | 7 | 70 | none | 1 relic_3_1 |
| dig_3_2 | archaeology | Relic 3-2 | 48 | 8 | 82 | none | 1 relic_3_2 |
| dig_3_3 | archaeology | Relic 3-3 | 56 | 9 | 95 | none | 1 relic_3_3 |
| dig_4_1 | archaeology | Relic 4-1 | 60 | 8 | 102 | none | 1 relic_4_1 |
| dig_4_2 | archaeology | Relic 4-2 | 70 | 9 | 118 | none | 1 relic_4_2 |
| dig_4_3 | archaeology | Relic 4-3 | 80 | 10 | 134 | none | 1 relic_4_3 |
| chop_tier4_tree | woodcutting | Tier 4 Tree | 40 | 6 | 75 | none | 1 tier4_logs |
| chop_tier5_tree | woodcutting | Tier 5 Tree | 52 | 7 | 105 | none | 1 tier5_logs |
| chop_tier6_tree | woodcutting | Tier 6 Tree | 64 | 8 | 135 | none | 1 tier6_logs |
| mine_tier6_ore | mining | Tier 6 Ore | 64 | 8 | 90 | none | 1 tier6_ore |
| smelt_tier6_bar | smithing | Tier 6 Bar | 64 | 8 | 64 | 1 tier6_ore, 3 coal | 1 tier6_bar |
| smith_tier6_sword | smithing | Tier 6 Sword | 67 | 10 | 224 | 2 tier6_bar | 1 tier6_sword |
| smith_tier6_dagger | smithing | Tier 6 Dagger | 66 | 9 | 140 | 1 tier6_bar | 1 tier6_dagger |
| smith_tier6_mace | smithing | Tier 6 Mace | 68 | 10 | 336 | 3 tier6_bar | 1 tier6_mace |
| smith_tier6_helmet | smithing | Tier 6 Helmet | 67 | 10 | 140 | 1 tier6_bar | 1 tier6_helmet |
| smith_tier6_boots | smithing | Tier 6 Boots | 68 | 10 | 140 | 1 tier6_bar | 1 tier6_boots |
| smith_tier6_gloves | smithing | Tier 6 Gloves | 69 | 10 | 140 | 1 tier6_bar | 1 tier6_gloves |
| smith_tier6_shield | smithing | Tier 6 Shield | 70 | 11 | 224 | 2 tier6_bar | 1 tier6_shield |
| smith_tier6_legs | smithing | Tier 6 Legs | 71 | 11 | 224 | 2 tier6_bar | 1 tier6_legs |
| smith_tier6_body | smithing | Tier 6 Body | 72 | 11 | 336 | 3 tier6_bar | 1 tier6_body |
| chop_tier7_tree | woodcutting | Tier 7 Tree | 76 | 9 | 165 | none | 1 tier7_logs |
| mine_tier7_ore | mining | Tier 7 Ore | 76 | 9 | 110 | none | 1 tier7_ore |
| smelt_tier7_bar | smithing | Tier 7 Bar | 76 | 9 | 78 | 1 tier7_ore, 3 coal | 1 tier7_bar |
| smith_tier7_sword | smithing | Tier 7 Sword | 79 | 11 | 272 | 2 tier7_bar | 1 tier7_sword |
| smith_tier7_dagger | smithing | Tier 7 Dagger | 78 | 10 | 170 | 1 tier7_bar | 1 tier7_dagger |
| smith_tier7_mace | smithing | Tier 7 Mace | 80 | 11 | 408 | 3 tier7_bar | 1 tier7_mace |
| smith_tier7_helmet | smithing | Tier 7 Helmet | 79 | 11 | 170 | 1 tier7_bar | 1 tier7_helmet |
| smith_tier7_boots | smithing | Tier 7 Boots | 80 | 11 | 170 | 1 tier7_bar | 1 tier7_boots |
| smith_tier7_gloves | smithing | Tier 7 Gloves | 81 | 11 | 170 | 1 tier7_bar | 1 tier7_gloves |
| smith_tier7_shield | smithing | Tier 7 Shield | 82 | 12 | 272 | 2 tier7_bar | 1 tier7_shield |
| smith_tier7_legs | smithing | Tier 7 Legs | 83 | 12 | 272 | 2 tier7_bar | 1 tier7_legs |
| smith_tier7_body | smithing | Tier 7 Body | 84 | 12 | 408 | 3 tier7_bar | 1 tier7_body |
| chop_tier8_tree | woodcutting | Tier 8 Tree | 88 | 10 | 195 | none | 1 tier8_logs |
| mine_tier8_ore | mining | Tier 8 Ore | 88 | 10 | 130 | none | 1 tier8_ore |
| smelt_tier8_bar | smithing | Tier 8 Bar | 88 | 10 | 92 | 1 tier8_ore, 3 coal | 1 tier8_bar |
| smith_tier8_sword | smithing | Tier 8 Sword | 91 | 12 | 320 | 2 tier8_bar | 1 tier8_sword |
| smith_tier8_dagger | smithing | Tier 8 Dagger | 90 | 11 | 200 | 1 tier8_bar | 1 tier8_dagger |
| smith_tier8_mace | smithing | Tier 8 Mace | 92 | 12 | 480 | 3 tier8_bar | 1 tier8_mace |
| smith_tier8_helmet | smithing | Tier 8 Helmet | 91 | 12 | 200 | 1 tier8_bar | 1 tier8_helmet |
| smith_tier8_boots | smithing | Tier 8 Boots | 92 | 12 | 200 | 1 tier8_bar | 1 tier8_boots |
| smith_tier8_gloves | smithing | Tier 8 Gloves | 93 | 12 | 200 | 1 tier8_bar | 1 tier8_gloves |
| smith_tier8_shield | smithing | Tier 8 Shield | 94 | 13 | 320 | 2 tier8_bar | 1 tier8_shield |
| smith_tier8_legs | smithing | Tier 8 Legs | 95 | 13 | 320 | 2 tier8_bar | 1 tier8_legs |
| smith_tier8_body | smithing | Tier 8 Body | 96 | 13 | 480 | 3 tier8_bar | 1 tier8_body |

## Ranged and Magic

Ranged and Magic (combat, D55) are trained by fighting with a bow or a staff, see the combat styles in `COMBAT.md`. Ranged sets both accuracy and damage of a bow; Magic sets accuracy and unlocks the four strike spells. Neither has actions, so neither has rows in the Actions table.
