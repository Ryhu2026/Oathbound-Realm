# Combat

What is true now about combat, monsters, loot tables and active abilities.

## Rules

A character does one thing at a time: a skill action or a fight. A fight is automatic and visible, one attack at a time. The character attacks every weapon-speed seconds (3 seconds with no weapon), the monster every `attackSeconds`; each attack either hits or misses (accuracy rating against the other side's defence rating, formula in `REFERENCE.md`; your own attack is a sure hit whenever your accuracy rating is above the monster's defence rating, D43), and a hit takes 1 up to the largest hit. The Adventure page shows your accuracy rating, defence rating and damage roll with where each comes from, and for each monster its defence, accuracy, max hit and speed, both hit chances and the expected damage per second each way (D19). When a monster dies you get XP, its drops go to the shared bank, and the next monster appears after `MONSTER_RESPAWN_SECONDS`. Hit points regenerate slowly during and between fights: `REGEN_FRACTION` of your maximum every `REGEN_INTERVAL_SECONDS`, rounded up, so 1% every 10 seconds and never less than one hit point (D114). That is about 6% a minute, slow enough that it will not carry a fight on its own. If you are defeated, the fight ends, you recover to full hit points and lose nothing (placeholder, D14). The fight log shows the last lines, and the same fight plays out offline, in the same order, up to the offline cap (D14).

Active abilities reward active play: they work only while the game is open and visible, and never fire offline (D7, D9). Ordinary monsters are always beatable idle at their intended level; a boss may need active abilities while it is a progress boss, and is beatable idle once outgeared (D4). Every ordinary monster is beatable idle with a Bronze Sword and no armor once the character is a few levels above the area's gate; the area ladders (below) put the easy ones at the gate and the hard ones further up. The strongest monster of each area needs more levels or gear (measured in D44).

Kill XP: a monster gives its XP, exactly as the monster table lists it (D90; the D48 multiplier is removed), to each of Attack, Strength and Defence, and a third of that (rounded down) to Hitpoints.

## Areas

The Adventure page has a row of tabs along the top; only **Combat Areas** exists. Slayer Areas, Dungeons and Strongholds are expected later and the page is built so each is one more tab (D20). Combat Areas shows one card per area with its name, difficulty badges and an "Area Info" fold listing its enemies; open an area to see its enemies, each with its stats. Every monster belongs to exactly one area (D15). Each area has a required combat level (D27): below it the area card is greyed with "Needs combat level N", it cannot be opened, and a fight there is refused; its monsters show as "???" in Area Info until you have beaten them. The Area Info fold lists each monster's hit points, max hit, kills so far and loot. Each monster card also shows your kills; the count is stored in the save and shared by all characters. The Slayer Areas, Dungeons and Strongholds tabs exist as named empty slots. When you pick an enemy the area list folds into one bar ("Change enemy" brings it back) and the fight shows you on the left and the enemy on the right. "Area 1" is a placeholder name.

Difficulty is Easy, Normal or Hard, shown as the easiest and, when different, the hardest ("Easy to Hard") in the area.

The areas come from the designer's area table (D44). Each lists its monsters from weak to strong; the strongest is listed last. For now no monster is a boss or an elite: the designer will classify them once everything else is built (D46). Each area has a drop identity: Sunlit Commons gives feathers, hides, grain and seed pouches; Weeping Barrows bones, ectoplasm, tattered cloth and tomb keys; Soot-Choked Grotto ore nuggets, crude clubs and cave mushrooms; Harrowfen Reedlands chitin, swamp herbs, poison sacs and charms. The wetlands are meant to be status-heavy (poison and slows), but monsters have no status effects yet, so for now Harrowfen is only tougher and has poison-themed drops (D44).

| Id | Name | Difficulty | Required combat level | Monsters | Boss |
|---|---|---|---|---|---|
| sunlit_commons | Sunlit Commons | Easy | 1 | chicken, duck, cow, farm_hand, master_farmer | - |
| weeping_barrows | Weeping Barrows | Easy to Normal | 10 | rat, skeleton, zombie, ghost, spectre, necromancer | - |
| soot_choked_grotto | Soot-Choked Grotto | Normal to Hard | 22 | tunnel_rat, cave_goblin, hobgoblin, stone_ogre, deep_troll, cavern_wyrm | - |
| harrowfen_reedlands | Harrowfen Reedlands | Hard | 40 | mire_crab, bog_toad, reed_stalker, drowned_pikeman, fen_hag, swamp_hydra | - |

The fight view (D42) has the fight area in two boxes. Yours: on the left the equipment slots (icons only, click one to see what you can wear there and swap it, with the plain list of what fits; the Equipment page has the icon menu of D78) on the right your combat numbers, and under both, running the width of the box, your three bars. The monster's box is on the right. Under them the fight log is a narrow column and the loot box is wide and as tall as the log.

**The bars (D108).** Every bar in the fight view carries its own value inside it, centred, one bar to a line, so nothing has to be read off a separate line of text: yours are hit points, prayer points and your attack, the monster's are its hit points and its attack. The prayer bar is always there, empty at zero, so the window does not change height when a prayer is switched on. An attack bar fills towards the next swing and its value counts the seconds down to it; the monster's reads the name of the special attack instead of "Attack" when one is coming (D106).

## Bosses

A monster can carry a `boss` flag and an area can name it in its `boss` slot (D36). No monster is a boss at the moment (D46): Master Farmer, Necromancer, Cavern Wyrm and Swamp Hydra are ordinary monsters, the strongest of their areas. The Hydra is meant to become a progress boss later. The progress-boss rule is built first (D18) so none can break the idle promise by accident (D4). A boss marked **progress** (the one that stands between the player and the next area) needs an active session, as defined in D9, until the account has beaten it `BOSS_ACTIVE_KILLS` (2) times: while nobody is playing the fight waits, nothing is lost and the character only heals. After that it is as idle-friendly as any monster. A boss that is not marked progress is always idle. Boss cards carry a Boss badge, and an Active play badge while the rule applies.

## Monsters

Accuracy and Defence are ratings (D19), not levels: a monster's accuracy against your defence rating sets its chance to hit you, and your accuracy rating against its defence sets your chance to hit it. A tougher monster has a higher defence rating, so you need more accuracy (Attack level and gear) to hit it as often. Every monster states all of: hitpoints, accuracy, defence, max hit and attack seconds.

| Id | Name | Hitpoints | Accuracy | Defence | Max hit | Attack seconds | XP | Weak to |
|---|---|---|---|---|---|---|---|---|
| chicken | Chicken | 10 | 6 | 6 | 1 | 3 | 5 | slash |
| duck | Duck | 16 | 8 | 8 | 2 | 3 | 9 | slash |
| cow | Cow | 30 | 10 | 14 | 3 | 4 | 16 | crush |
| farm_hand | Farm Hand | 34 | 16 | 14 | 5 | 3 | 22 | slash |
| master_farmer | Master Farmer | 75 | 20 | 18 | 6 | 3 | 50 | stab |
| rat | Rat | 16 | 12 | 10 | 3 | 2.5 | 12 | stab |
| skeleton | Skeleton | 38 | 20 | 28 | 7 | 3 | 22 | crush |
| zombie | Zombie | 70 | 20 | 16 | 10 | 4.5 | 27 | slash |
| ghost | Ghost | 48 | 34 | 32 | 8 | 2.5 | 34 | magic |
| spectre | Spectre | 66 | 40 | 38 | 11 | 3 | 44 | magic |
| necromancer | Necromancer | 160 | 46 | 42 | 14 | 3.5 | 105 | ranged |
| tunnel_rat | Tunnel Rat | 40 | 24 | 20 | 6 | 2.5 | 12 | stab |
| cave_goblin | Cave Goblin | 52 | 28 | 26 | 8 | 3 | 16 | stab |
| hobgoblin | Hobgoblin | 84 | 38 | 36 | 12 | 3.5 | 25 | slash |
| stone_ogre | Stone Ogre | 125 | 40 | 56 | 15 | 4.5 | 34 | crush |
| deep_troll | Deep Troll | 135 | 52 | 48 | 17 | 4 | 40 | slash |
| cavern_wyrm | Cavern Wyrm | 260 | 60 | 56 | 21 | 3.5 | 86 | ranged |
| mire_crab | Mire Crab | 100 | 46 | 54 | 13 | 3.5 | 42 | crush |
| bog_toad | Bog Toad | 90 | 50 | 40 | 14 | 3 | 38 | slash |
| reed_stalker | Reed Stalker | 130 | 66 | 58 | 19 | 3 | 53 | slash |
| drowned_pikeman | Drowned Pikeman | 165 | 68 | 66 | 23 | 4 | 68 | crush |
| fen_hag | Fen Hag | 150 | 84 | 64 | 21 | 3 | 76 | ranged |
| swamp_hydra | Swamp Hydra | 420 | 80 | 72 | 28 | 4 | 183 | magic |

## Attack types and weaknesses (D72)

Every monster also has the kind of attack it makes (D93), shown in its info as "It attacks with". All of them slash for now; the real kinds come with the balance pass and are what the protection prayers will check.

Every attack is one of five kinds. Melee has three, chosen by the weapon: a **sword slashes**, a **mace crushes**, a **dagger stabs**; with no weapon the fists crush. A **bow** is ranged and a **staff** is magic. A monster is **weak to** exactly one kind (the last column of the Monsters table) and a hit of that kind does **1.25 times** the damage, rounded to a whole number; the damage roll and everything else stay as they are, so the other four kinds do normal damage. There is no resistance yet. The weakness is always shown (and the fight view's Damage roll includes the bonus, D73): on the monster's card and in the fight view, next to the kind of attack the worn weapon deals.

| Weapon | Kind | Attack speed | Damage compared with the sword | Smithing bars |
|---|---|---|---|---|
| sword | slash | 2.4 s | 1 times | 2 |
| mace | crush | 2.8 s | 1.25 times | 3 |
| dagger | stab | 2.0 s | 0.75 times | 1 |

Every metal that makes armor and weapons makes all three melee weapons (Silver and Gold make none, and every new metal with gear will). The Smithing level of a dagger is one below its sword and a mace one above it. The damage multiplier is a placeholder for balancing (D6); the weaknesses follow common fantasy logic (skeletons and shells crushed, rats and goblins stabbed, ghosts and the hydra burned or dispelled, casters shot) and are meant to be rebalanced later.

## Combat styles

A character fights in the style of the weapon worn (D55): a sword, a club or no weapon is **melee**, a bow is **ranged**, a staff is **magic**. The weapon's attack speed and stats work the same in every style. Training follows the style: a kill gives its XP (see Rules) to Attack and Strength, to Ranged, or to Magic, always to Defence, and a third to Hitpoints. Ranged and Magic are one skill each, so one skill sets both accuracy and damage. The combat level uses the best style, counting Ranged and Magic twice.

**Training focus (D57).** Each character chooses which skill a kill trains, inside the hero window of the fight view (D68) and on the Equipment page. With **all** every skill of the style gets the kill XP as described in Rules. With one skill chosen, that skill gets the whole pool, the shares of all the skills of the style together, so choosing never costs XP: with a sword Attack only, Strength only or Defence only gives three times the XP to that skill; with a bow Ranged only or Defence only, and with a staff Magic only or Defence only, gives two times. Hitpoints is always trained, with the same third of the kill XP whatever the choice. A choice that does not fit the weapon worn (Attack only with a bow) counts as all until a fitting weapon is worn.

**Supplies.** A bow spends one arrow and a staff spends the runes of the chosen spell on every attack, hit or miss, taken from the shared Bank. With no arrows or runes, **no attack happens at all** and the monster keeps hitting, so a character should be stocked before it is left idle. The Adventure page shows how many attacks the Bank can still pay for. A character picks its arrows and spell on the Equipment page; wearing a bow or staff picks the best the Bank and the Magic level allow if nothing is chosen. Prayers that boost Ranged or Magic work.

The spells are the four basic elemental strikes; advanced and utility spells come later. A cast's largest hit is the spell's value plus the damage of the staff.

| Id | Name | Level | Max hit | Cost |
|---|---|---|---|---|
| wind_strike | Wind Strike | 1 | 3 | 1 air_rune |
| water_strike | Water Strike | 5 | 5 | 1 air_rune, 1 water_rune |
| earth_strike | Earth Strike | 9 | 7 | 1 air_rune, 1 earth_rune |
| fire_strike | Fire Strike | 13 | 9 | 1 air_rune, 1 fire_rune |

Arrows add their damage to the largest hit of a ranged attack.

| Id | Damage |
|---|---|
| bronze_arrow | 1 |
| iron_arrow | 2 |
| steel_arrow | 3 |

Which weapon fights in which style:

| Id | Style |
|---|---|
| shortbow | ranged |
| longbow | ranged |
| composite_bow | ranged |
| apprentice_staff | magic |
| mage_staff | magic |
| battle_staff | magic |

The first bow, the first staff and bronze arrows are sold in the Shop (D56); the rest are monster drops (see the loot tables). A later crafting skill is expected to make early and middle bows and staves; the best ones will stay drops.

| Item | Quantity | Price |
|---|---|---|
| shortbow | 1 | 60 |
| apprentice_staff | 1 | 60 |
| bronze_arrow | 25 | 30 |

## Loot window

Loot from a kill does not go to the Bank. It goes into the character's loot window (D21), shown beside the fight log (Adventure page, D42). Drops are not written to the fight log: the window and the loot log show them (a drop lost to a full window still gets a log line). The window has `LOOT_SLOTS` slots (20, placeholder) and every item type takes one slot however many there are, so 1 Bones and 100 Bones are one stack. A new item type that finds no free slot is lost (the log says so); stacks already in the window keep growing. **Collect all** moves everything to the shared Bank. Loot not collected when the fight ends is lost: stopping the fight, starting a skill action, or being defeated all end it, and the game asks before you stop a fight that has loot waiting. Switching to another enemy in the same fight keeps the window. Offline, loot piles up in the window the same way and waits for you.

The loot log (D37) sits inside the loot box under a **Recent drops** heading that is collapsed until clicked (D42): the last `LOOT_LOG_SIZE` (20) drops of that character, newest first, with rare drops (a chance below `RARE_DROP_CHANCE`) highlighted and a drop lost to a full window struck through. It is saved and is filled while away too. There is still no auto-collect (Q8); the log only shows what happened. Items lost to a full window are also counted in the away report.

## Loot tables

Every monster has a loot table (D21). The table is required in the data; it may be empty for a monster whose loot is not designed yet, and such a monster simply drops nothing and has no rows below. The UI shows each monster's table on its card.

Each line is rolled separately on every kill. Boss loot has no constraint until a boss exists (D4).

| Monster | Item | Chance | Quantity |
|---|---|---|---|
| chicken | bones | 1 | 1 |
| chicken | coins | 1 | 1 to 2 |
| chicken | feather | 0.5 | 1 to 2 |
| chicken | egg | 0.2 | 1 |
| duck | bones | 1 | 1 |
| duck | coins | 1 | 1 to 3 |
| duck | feather | 0.6 | 1 to 3 |
| duck | egg | 0.25 | 1 |
| cow | bones | 1 | 1 |
| cow | coins | 1 | 2 to 5 |
| cow | cowhide | 0.6 | 1 |
| cow | raw_beef | 0.3 | 1 |
| farm_hand | bones | 1 | 1 |
| farm_hand | coins | 1 | 4 to 10 |
| farm_hand | grain | 0.5 | 1 to 3 |
| farm_hand | bread | 0.25 | 1 |
| farm_hand | seed_pouch | 0.1 | 1 |
| farm_hand | bronze_sword | 0.04 | 1 |
| farm_hand | bronze_arrow | 0.35 | 4 to 10 |
| master_farmer | bones | 1 | 1 to 2 |
| master_farmer | coins | 1 | 15 to 40 |
| master_farmer | grain | 1 | 3 to 6 |
| master_farmer | cowhide | 0.5 | 1 to 2 |
| master_farmer | seed_pouch | 0.4 | 1 to 2 |
| master_farmer | iron_sword | 0.03 | 1 |
| master_farmer | bronze_arrow | 0.4 | 6 to 14 |
| rat | bones | 1 | 1 |
| rat | coins | 1 | 3 to 8 |
| rat | raw_rat_meat | 0.3 | 1 |
| skeleton | bones | 1 | 1 to 2 |
| skeleton | coins | 1 | 5 to 14 |
| skeleton | coal | 0.15 | 1 to 2 |
| skeleton | tattered_cloth | 0.1 | 1 |
| skeleton | iron_arrow | 0.3 | 4 to 10 |
| zombie | bones | 1 | 1 to 2 |
| zombie | coins | 1 | 6 to 16 |
| zombie | tattered_cloth | 0.5 | 1 to 2 |
| zombie | longbow | 0.04 | 1 |
| ghost | coins | 1 | 8 to 20 |
| ghost | ectoplasm | 0.4 | 1 |
| ghost | mage_staff | 0.04 | 1 |
| spectre | coins | 1 | 10 to 25 |
| spectre | ectoplasm | 0.5 | 1 to 2 |
| spectre | tattered_cloth | 0.3 | 1 to 2 |
| spectre | tomb_key | 0.03 | 1 |
| necromancer | bones | 1 | 2 to 3 |
| necromancer | coins | 1 | 40 to 90 |
| necromancer | ectoplasm | 1 | 2 to 4 |
| necromancer | tattered_cloth | 1 | 2 to 4 |
| necromancer | tomb_key | 0.25 | 1 |
| necromancer | steel_bar | 0.1 | 1 |
| tunnel_rat | bones | 1 | 1 |
| tunnel_rat | coins | 1 | 8 to 20 |
| tunnel_rat | ore_nugget | 0.2 | 1 |
| tunnel_rat | cave_mushroom | 0.1 | 1 |
| cave_goblin | bones | 1 | 1 |
| cave_goblin | coins | 1 | 10 to 25 |
| cave_goblin | ore_nugget | 0.2 | 1 |
| cave_goblin | cave_mushroom | 0.25 | 1 |
| cave_goblin | crude_club | 0.05 | 1 |
| cave_goblin | iron_arrow | 0.35 | 6 to 14 |
| hobgoblin | bones | 1 | 1 |
| hobgoblin | coins | 1 | 14 to 35 |
| hobgoblin | iron_ore | 0.3 | 1 to 3 |
| hobgoblin | roast_boar | 0.15 | 1 |
| hobgoblin | crude_club | 0.03 | 1 |
| hobgoblin | steel_arrow | 0.25 | 4 to 10 |
| stone_ogre | bones | 1 | 2 to 3 |
| stone_ogre | coins | 1 | 20 to 50 |
| stone_ogre | ore_nugget | 0.5 | 1 to 3 |
| stone_ogre | coal | 0.4 | 1 to 3 |
| stone_ogre | iron_bar | 0.1 | 1 |
| stone_ogre | composite_bow | 0.03 | 1 |
| deep_troll | bones | 1 | 1 to 2 |
| deep_troll | coins | 1 | 25 to 60 |
| deep_troll | cave_mushroom | 0.3 | 1 to 2 |
| deep_troll | coal | 0.5 | 1 to 4 |
| deep_troll | steel_sword | 0.02 | 1 |
| deep_troll | battle_staff | 0.03 | 1 |
| cavern_wyrm | bones | 1 | 2 to 4 |
| cavern_wyrm | coins | 1 | 80 to 180 |
| cavern_wyrm | ore_nugget | 1 | 3 to 6 |
| cavern_wyrm | steel_bar | 0.3 | 1 to 2 |
| cavern_wyrm | steel_sword | 0.05 | 1 |
| mire_crab | coins | 1 | 20 to 45 |
| mire_crab | chitin | 0.5 | 1 to 2 |
| mire_crab | raw_crab_meat | 0.25 | 1 |
| bog_toad | coins | 1 | 20 to 45 |
| bog_toad | poison_sac | 0.35 | 1 |
| bog_toad | swamp_herb | 0.3 | 1 to 2 |
| reed_stalker | bones | 1 | 1 |
| reed_stalker | coins | 1 | 28 to 60 |
| reed_stalker | swamp_herb | 0.5 | 1 to 2 |
| reed_stalker | chitin | 0.2 | 1 |
| drowned_pikeman | bones | 1 | 1 to 2 |
| drowned_pikeman | coins | 1 | 35 to 80 |
| drowned_pikeman | chitin | 0.3 | 1 to 2 |
| drowned_pikeman | steel_bar | 0.1 | 1 |
| drowned_pikeman | steel_arrow | 0.4 | 6 to 14 |
| fen_hag | coins | 1 | 35 to 80 |
| fen_hag | poison_sac | 0.4 | 1 to 2 |
| fen_hag | swamp_herb | 0.5 | 1 to 2 |
| fen_hag | fen_charm | 0.04 | 1 |
| swamp_hydra | bones | 1 | 3 to 5 |
| swamp_hydra | coins | 1 | 150 to 320 |
| swamp_hydra | poison_sac | 1 | 2 to 4 |
| swamp_hydra | chitin | 0.8 | 2 to 4 |
| swamp_hydra | fen_charm | 0.2 | 1 |
| swamp_hydra | steel_sword | 0.05 | 1 |

A drop with a chance below `RARE_DROP_CHANCE` is rare: when it lands in the loot window the game raises a gold notice (D22). Rare drops today: the Farm Hand's Bronze Sword and the Master Farmer's Iron Sword, the Spectre's Tomb Key, the Crude Club from the Cave Goblin and the Hobgoblin, the Deep Troll's, Cavern Wyrm's and Swamp Hydra's Steel Sword and the Fen Hag's Fen Charm.

## Active abilities

In a fight the abilities sit in a bar under the two fighters (D24): number key, name, a cooldown bar, and a note that they need the game open and visible and never fire offline. The keys 1, 2, ... use them.

Usable only in a fight and only in an active session; each has its own cooldown, which keeps running offline.

**Unlocking and the bar (D49).** An ability is earned one of three ways: an Attack level, a Shop price, or a boss drop (no ability uses the last two yet). A character's bar holds `ABILITY_BAR_SLOTS` (3) abilities; until the player edits it, the bar is automatic and shows the first unlocked abilities in table order. The Equipment page edits the bar slot by slot; a slot can only hold an unlocked ability, and one ability sits in one slot. The number keys follow the bar. Using an ability that is not on the bar is refused. Balance and special abilities are for later; the table above is the framework with two placeholder abilities.

| Id | Name | Effect | Cooldown seconds | Amount | Unlock |
|---|---|---|---|---|---|
| power_strike | Power Strike | power_strike | 30 | 2 | Attack level 1 |
| second_wind | Second Wind | second_wind | 45 | 0.15 | Attack level 5 |

**Offensive and defensive (D99).** An offensive ability arms the next swing, shot or cast and takes effect when that attack lands; a defensive one works the moment it is used. The bar editor shows each ability's kind, what it does and its cooldown.

Power Strike (offensive): the next attack keeps its normal damage, and when it lands the monster staggers, so each of its next `amount` attacks comes `STAGGER_DELAY_MS` later. A swing that misses wastes it, and the cooldown runs either way. Second Wind (defensive): heals `amount` of maximum hit points at once, rounded up, and clears anything harmful on the character; it costs no food. Nothing harmful exists yet, so that part has nothing to clear until status effects are built.

## Armour classes

Every piece of armour belongs to one of three classes, and the triangle decides what it is weak to (D112): **ranged beats magic armour, magic beats melee armour, melee beats ranged armour.** A piece brings all of its defence against the two styles it answers and `DEFENCE_WEAK_SHARE` (a quarter) against the style that beats it. The three melee blows — slash, crush and stab — all count as melee here; the attack types still decide damage through a monster's weakness (D72), which is a separate thing.

| Armour class | Weak to | Holds full defence against |
|---|---|---|
| melee | magic | slash, crush, stab, ranged |
| ranged | melee | ranged, magic |
| magic | ranged | slash, crush, stab, magic |

A monster's attack type chooses which rating it is hitting against, so a spell-casting monster would meet a quarter of a plate wearer's armour. **Every piece in the game today is melee armour and every monster attacks with slash (D93), so the triangle changes no fight yet.** It bites when two things arrive: hide and robe sets, so there is something else to wear, and monsters whose attacks are not all slash. Until then this is the frame, and the Equipment page shows your rating against each of the five kinds so the difference is visible.

Damage reduction stays one number whatever the blow: the class decides how much defence answers an attack, reduction decides how much of what lands is shrugged off, and splitting both by type would charge the same idea twice.

## Status effects

Harmful effects a monster can put on a character during a fight. They live on the fight: stopping the fight, being defeated, or the monster being changed leaves the character clean, so nothing follows a character into gathering or into an offline night. Nothing applies them yet; the monsters that can, and how often, come next (P60).

| Id | Name | Interval ms | Ticks | Damage | Drains | What it does |
|---|---|---|---|---|---|---|
| poison | Poison | 3000 | 10 | 8 to 15 | - | Hurts you every 3 seconds for 10 ticks |
| toxic | Toxic | 2000 | 15 | 8 to 15 | - | A stronger poison: the same damage every 2 seconds, for 15 ticks |
| enfeeble | Enfeeble | 3000 | 10 | - | melee | Takes levels off the Strength that sets your largest hit |
| blind | Blind | 3000 | 10 | - | ranged | Takes levels off the Ranged that sets your largest hit |
| addled | Addled | 3000 | 10 | - | magic | Takes levels off the Magic that sets your largest hit |

**Damage.** A tick rolls its damage and takes it through the same path as a monster's hit, so Redemption, auto-eat and defeat all answer a poison tick exactly as they answer a sword. Poison can kill; the defeat that follows ends the fight and so ends the poison.

**Drains.** A drain takes `amount` levels off the damage side only — never off accuracy or defence — so Enfeeble costs a melee character what Blind costs a ranged one and Addled a magic one, even though ranged and magic use the one skill for both halves. The level that sets the largest hit never falls below 1. How many levels a drain takes is the monster's to say, not the effect's: a more dangerous monster drains more.

**Stacking.** One of each at a time. A fresh application refreshes the ticks to full and keeps the larger drain, so two Enfeebles are one Enfeeble.

**Removing one.** Second Wind clears everything on you at once, as its description has said since D99. Antitoxin and the other potions wait on the Alchemy skill.

## Monster effects

The monsters that can put a status effect on you (D106): the three Harrowfen monsters that already drop a Poison Sac.

| Monster | Attack | Effect | Chance per attack | Levels |
|---|---|---|---|---|
| bog_toad | Venom Spit | poison | 0.2 | - |
| fen_hag | Withering Touch | enfeeble | 0.25 | 6 |
| swamp_hydra | Venom Spit | toxic | 0.2 | - |

**The telegraph.** Whether an attack is the special one is decided when the monster arms it, not when it lands, so the fight window can turn the monster's attack bar and name the attack while the bar fills. The effect lands with the hit that carried it; an attack that misses wastes it, the way a wasted Power Strike does for the player. The chances and the Fen Hag's six levels are placeholders for the balance pass.

## Prayers

The Prayer skill (SKILLS.md) is trained by burying bones. A character holds at most as many prayer points as its Prayer level, and a new character starts with 1. The page of the skill lists the prayers; the list, the levels and the percentages come from the Old School RuneScape prayer list the designer pointed to (D50), and are placeholders until the balance pass.

- A prayer is switched on by hand and needs its level and at least one prayer point. It works without an active session. The fight view manages prayers too (D68): in the hero window, one pill per prayer the character can use (switching one on or off works as on the Prayer page), the next two locked ones greyed with their level, the points and a bar, an Offer bones button, and a line naming the prayers that are on. The Prayer page keeps its full list with the effect texts.
- A prayer with drain value d loses one prayer point every `PRAYER_DRAIN_UNIT_SECONDS` / d seconds, and prayers that are on add their values. Points drain **only while that character is in a fight**, offline too (the drain is part of the same catch-up). At 0 points every prayer switches off.
- Offering bones at the altar gives `bones` 2 prayer points each, up to the most the level holds; the bones come from the shared Bank. A prayer potion is planned for later (backlog).
- Attack, Strength and Defence prayers raise that skill's level for fights by the percentage, rounded down; the best one on each skill counts. They do not change the combat level. Prayers of one group cannot be on together (the Groups column), which is why Piety replaces the three small ones.
- Rapid Heal makes hit points regenerate twice as fast. Redemption heals 25% of maximum hit points when a hit leaves you under 10%, then empties the prayer points.
- Works = no means the game has no mechanic for it yet, so the prayer cannot be switched on: Ranged and Magic prayers wait for those combat styles; Protect from a style, Protect Item, Rapid Restore, Retribution, Smite and Preserve need things the game does not have.

| Id | Name | Level | Drain | Groups | Effects | Works |
|---|---|---|---|---|---|---|
| thick_skin | Thick Skin | 1 | 1 | defence | defence 5 | yes |
| burst_of_strength | Burst of Strength | 4 | 1 | strength | strength 5 | yes |
| clarity_of_thought | Clarity of Thought | 7 | 1 | attack | attack 5 | yes |
| sharp_eye | Sharp Eye | 8 | 1 | ranged | ranged 5 | yes |
| mystic_will | Mystic Will | 9 | 1 | magic | magic 5 | yes |
| rock_skin | Rock Skin | 10 | 6 | defence | defence 10 | yes |
| superhuman_strength | Superhuman Strength | 13 | 6 | strength | strength 10 | yes |
| improved_reflexes | Improved Reflexes | 16 | 6 | attack | attack 10 | yes |
| rapid_restore | Rapid Restore | 19 | 1 | - | later | no |
| rapid_heal | Rapid Heal | 22 | 2 | - | regen 0.5 | yes |
| protect_item | Protect Item | 25 | 2 | - | later | no |
| hawk_eye | Hawk Eye | 26 | 6 | ranged | ranged 10 | yes |
| mystic_lore | Mystic Lore | 27 | 6 | magic | magic 10 | yes |
| steel_skin | Steel Skin | 28 | 12 | defence | defence 15 | yes |
| ultimate_strength | Ultimate Strength | 31 | 12 | strength | strength 15 | yes |
| incredible_reflexes | Incredible Reflexes | 34 | 12 | attack | attack 15 | yes |
| protect_from_magic | Protect from Magic | 37 | 12 | overhead | later | no |
| protect_from_missiles | Protect from Missiles | 40 | 12 | overhead | later | no |
| protect_from_melee | Protect from Melee | 43 | 12 | overhead | later | no |
| eagle_eye | Eagle Eye | 44 | 12 | ranged | ranged 15 | yes |
| mystic_might | Mystic Might | 45 | 12 | magic | magic 15 | yes |
| retribution | Retribution | 46 | 3 | overhead | later | no |
| redemption | Redemption | 49 | 6 | overhead | redemption | yes |
| smite | Smite | 52 | 18 | overhead | later | no |
| preserve | Preserve | 55 | 2 | - | later | no |
| chivalry | Chivalry | 60 | 12 | attack, strength, defence | attack 15, strength 18, defence 20 | yes |
| deadeye | Deadeye | 62 | 12 | ranged, defence | ranged 18, defence 5 | yes |
| mystic_vigour | Mystic Vigour | 63 | 12 | magic, defence | magic 18, defence 5 | yes |
| piety | Piety | 70 | 24 | attack, strength, defence | attack 20, strength 23, defence 25 | yes |
| rigour | Rigour | 74 | 24 | ranged, defence | ranged 23, defence 25 | yes |
| augury | Augury | 77 | 24 | magic, defence | magic 25, defence 25 | yes |
| zeal | Zeal | 84 | 24 | attack, strength, defence | attack 25, strength 28, defence 25 | yes |
