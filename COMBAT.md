# Combat

What is true now about combat, monsters, loot tables and active abilities.

## Rules

A character does one thing at a time: a skill action or a fight. A fight is automatic and visible, one attack at a time. The character attacks every weapon-speed seconds (3 seconds with no weapon), the monster every `attackSeconds`; each attack either hits or misses (accuracy rating against the other side's defence rating, formula in `REFERENCE.md`; your own attack is a sure hit whenever your accuracy rating is above the monster's defence rating, D43), and a hit takes 1 up to the largest hit. The Adventure page shows your accuracy rating, defence rating and damage roll with where each comes from, and for each monster its defence, accuracy, max hit and speed, both hit chances and the expected damage per second each way (D19). When a monster dies you get XP, its drops go to the shared bank, and the next monster appears after `MONSTER_RESPAWN_SECONDS`. Hit points regenerate slowly during and between fights. If you are defeated, the fight ends, you recover to full hit points and lose nothing (placeholder, D14). The fight log shows the last lines, and the same fight plays out offline, in the same order, up to the offline cap (D14).

Active abilities reward active play: they work only while the game is open and visible, and never fire offline (D7, D9). Ordinary monsters are always beatable idle at their intended level; a boss may need active abilities while it is a progress boss, and is beatable idle once outgeared (D4). Both monsters here are ordinary and beatable idle from level 1 with a Bronze Sword.

Kill XP: a monster gives its XP to each of Attack, Strength and Defence, and a third of it (rounded down) to Hitpoints.

## Areas

The Adventure page has a row of tabs along the top; only **Combat Areas** exists. Slayer Areas, Dungeons and Strongholds are expected later and the page is built so each is one more tab (D20). Combat Areas shows one card per area with its name, difficulty badges and an "Area Info" fold listing its enemies; open an area to see its enemies, each with its stats. Every monster belongs to exactly one area (D15). Each area has a required combat level (D27): below it the area card is greyed with "Needs combat level N", it cannot be opened, and a fight there is refused; its monsters show as "???" in Area Info until you have beaten them. The Area Info fold lists each monster's hit points, max hit, kills so far and loot. Each monster card also shows your kills; the count is stored in the save and shared by all characters. The Slayer Areas, Dungeons and Strongholds tabs exist as named empty slots. When you pick an enemy the area list folds into one bar ("Change enemy" brings it back) and the fight shows you on the left and the enemy on the right. "Area 1" is a placeholder name.

Difficulty is Easy, Normal or Hard, shown as the easiest and, when different, the hardest ("Easy to Hard") in the area.

| Id | Name | Difficulty | Required combat level | Monsters |
|---|---|---|---|---|
| area_1 | Area 1 | Easy | 1 | rat, goblin |
| area_2 | Area 2 | Easy | 5 | wolf, bandit |
| area_3 | Area 3 | Normal | 20 | orc, skeleton, spider |
| area_4 | Area 4 | Hard | 40 | troll, ogre |

The fight view (D42) has the fight area in two boxes. Yours: on the left the equipment slots (icons only, click one to see what you can wear there and swap it, the same picker as the Equipment page) with your hit points and attack bar under them; on the right your combat numbers. The monster's box is on the right. Under them the fight log is a narrow column and the loot box is wide and as tall as the log.

## Bosses

A monster can carry a `boss` flag and an area can name it in its `boss` slot (D36). No boss exists yet; the rule is built first (D18) so none can break the idle promise by accident (D4). A boss marked **progress** (the one that stands between the player and the next area) needs an active session, as defined in D9, until the account has beaten it `BOSS_ACTIVE_KILLS` (2) times: while nobody is playing the fight waits, nothing is lost and the character only heals. After that it is as idle-friendly as any monster. A boss that is not marked progress is always idle. Boss cards carry a Boss badge, and an Active play badge while the rule applies.

## Monsters

Accuracy and Defence are ratings (D19), not levels: a monster's accuracy against your defence rating sets its chance to hit you, and your accuracy rating against its defence sets your chance to hit it. A tougher monster has a higher defence rating, so you need more accuracy (Attack level and gear) to hit it as often. Every monster states all of: hitpoints, accuracy, defence, max hit and attack seconds.

| Id | Name | Hitpoints | Accuracy | Defence | Max hit | Attack seconds | XP |
|---|---|---|---|---|---|---|---|
| rat | Rat | 10 | 6 | 6 | 1 | 3 | 20 |
| goblin | Goblin | 20 | 10 | 10 | 3 | 3 | 50 |
| wolf | Wolf | 25 | 14 | 12 | 4 | 3 | 70 |
| bandit | Bandit | 30 | 16 | 14 | 5 | 3 | 90 |
| orc | Orc | 60 | 28 | 26 | 9 | 3.5 | 180 |
| skeleton | Skeleton | 50 | 26 | 30 | 8 | 3 | 160 |
| spider | Giant Spider | 45 | 30 | 22 | 7 | 2.5 | 150 |
| troll | Troll | 120 | 50 | 48 | 16 | 4 | 400 |
| ogre | Ogre | 150 | 46 | 55 | 18 | 4 | 480 |

## Loot window

Loot from a kill does not go to the Bank. It goes into the character's loot window (D21), shown beside the fight log (Adventure page, D42). Drops are not written to the fight log: the window and the loot log show them (a drop lost to a full window still gets a log line). The window has `LOOT_SLOTS` slots (20, placeholder) and every item type takes one slot however many there are, so 1 Bones and 100 Bones are one stack. A new item type that finds no free slot is lost (the log says so); stacks already in the window keep growing. **Collect all** moves everything to the shared Bank. Loot not collected when the fight ends is lost: stopping the fight, starting a skill action, or being defeated all end it, and the game asks before you stop a fight that has loot waiting. Switching to another enemy in the same fight keeps the window. Offline, loot piles up in the window the same way and waits for you.

The loot log (D37) sits inside the loot box under a **Recent drops** heading that is collapsed until clicked (D42): the last `LOOT_LOG_SIZE` (20) drops of that character, newest first, with rare drops (a chance below `RARE_DROP_CHANCE`) highlighted and a drop lost to a full window struck through. It is saved and is filled while away too. There is still no auto-collect (Q8); the log only shows what happened. Items lost to a full window are also counted in the away report.

## Loot tables

Every monster has a loot table (D21). The table is required in the data; it may be empty for a monster whose loot is not designed yet, and such a monster simply drops nothing and has no rows below. The UI shows each monster's table on its card.

Each line is rolled separately on every kill. Boss loot has no constraint until a boss exists (D4).

| Monster | Item | Chance | Quantity |
|---|---|---|---|
| rat | bones | 1 | 1 |
| rat | coins | 1 | 1 to 2 |
| rat | rat_meat | 0.25 | 1 |
| goblin | bones | 1 | 1 |
| goblin | coins | 1 | 2 to 6 |
| goblin | bronze_sword | 0.05 | 1 |
| goblin | bread | 0.25 | 1 |
| wolf | bones | 1 | 1 |
| wolf | coins | 1 | 3 to 8 |
| wolf | wolf_meat | 0.3 | 1 |
| bandit | coins | 1 | 5 to 15 |
| bandit | iron_ore | 0.2 | 1 to 2 |
| bandit | iron_sword | 0.02 | 1 |
| orc | bones | 1 | 1 |
| orc | coins | 1 | 10 to 25 |
| orc | iron_ore | 0.3 | 1 to 3 |
| orc | steel_bar | 0.05 | 1 |
| orc | roast_boar | 0.2 | 1 |
| skeleton | bones | 1 | 1 to 2 |
| skeleton | coins | 1 | 8 to 20 |
| skeleton | coal | 0.25 | 1 to 2 |
| spider | coins | 1 | 6 to 18 |
| spider | tin_ore | 0.2 | 1 to 2 |
| troll | bones | 1 | 1 to 2 |
| troll | coins | 1 | 30 to 70 |
| troll | coal | 0.5 | 1 to 4 |
| troll | steel_sword | 0.02 | 1 |
| ogre | bones | 1 | 2 to 3 |
| ogre | coins | 1 | 40 to 90 |
| ogre | iron_bar | 0.2 | 1 to 2 |
| ogre | steel_bar | 0.1 | 1 |

A drop with a chance below `RARE_DROP_CHANCE` is rare: when it lands in the loot window the game raises a gold notice (D22). Rare drops today: the Goblin's Bronze Sword, the Bandit's Iron Sword, the Orc's Steel Bar and the Troll's Steel Sword.

## Active abilities

In a fight the abilities sit in a bar under the two fighters (D24): number key, name, a cooldown bar, and a note that they need the game open and visible and never fire offline. The keys 1, 2, ... use them.

Usable only in a fight and only in an active session; each has its own cooldown, which keeps running offline.

| Id | Name | Effect | Cooldown seconds | Amount |
|---|---|---|---|---|
| power_strike | Power Strike | power_strike | 14 | 3 |
| second_wind | Second Wind | second_wind | 30 | 0.3 |

Power Strike: your next attack deals triple damage if it hits (the attack is used up either way). Second Wind: heal 30% of maximum hit points, rounded up.
