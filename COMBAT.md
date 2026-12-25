# Combat

What is true now about combat, monsters, loot tables and active abilities.

## Rules

A character does one thing at a time: a skill action or a fight. A fight is automatic and visible, one attack at a time. The character attacks every weapon-speed seconds (3 seconds with no weapon), the monster every `attackSeconds`; each attack either hits or misses (accuracy rating against the other side's defence rating, formula in `REFERENCE.md`), and a hit takes 1 up to the largest hit. The Adventure page shows your accuracy rating, defence rating and damage roll with where each comes from, and for each monster its defence, accuracy, max hit and speed, both hit chances and the expected damage per second each way (D19). When a monster dies you get XP, its drops go to the shared bank, and the next monster appears after `MONSTER_RESPAWN_SECONDS`. Hit points regenerate slowly during and between fights. If you are defeated, the fight ends, you recover to full hit points and lose nothing (placeholder, D14). The fight log shows the last lines, and the same fight plays out offline, in the same order, up to the offline cap (D14).

Active abilities reward active play: they work only while the game is open and visible, and never fire offline (D7, D9). Ordinary monsters are always beatable idle at their intended level; a boss may need active abilities while it is a progress boss, and is beatable idle once outgeared (D4). Both monsters here are ordinary and beatable idle from level 1 with a Bronze Sword.

Kill XP: a monster gives its XP to each of Attack, Strength and Defence, and a third of it (rounded down) to Hitpoints.

## Areas

The Adventure page has a row of tabs along the top; only **Combat Areas** exists. Slayer Areas, Dungeons and Strongholds are expected later and the page is built so each is one more tab (D20). Combat Areas shows one card per area with its name, difficulty badges and an "Area Info" fold listing its enemies; open an area to see its enemies, each with its stats. Every monster belongs to exactly one area (D15). When you pick an enemy the area list folds into one bar ("Change enemy" brings it back) and the fight shows you on the left and the enemy on the right. "Area 1" is a placeholder name.

Difficulty is Easy, Normal or Hard, shown as the easiest and, when different, the hardest ("Easy to Hard") in the area.

| Id | Name | Difficulty | Monsters |
|---|---|---|---|
| area_1 | Area 1 | Easy | rat, goblin |

## Monsters

Accuracy and Defence are ratings (D19), not levels: a monster's accuracy against your defence rating sets its chance to hit you, and your accuracy rating against its defence sets your chance to hit it. A tougher monster has a higher defence rating, so you need more accuracy (Attack level and gear) to hit it as often. Every monster states all of: hitpoints, accuracy, defence, max hit and attack seconds.

| Id | Name | Hitpoints | Accuracy | Defence | Max hit | Attack seconds | XP |
|---|---|---|---|---|---|---|---|
| rat | Rat | 10 | 6 | 6 | 1 | 3 | 10 |
| goblin | Goblin | 20 | 10 | 10 | 3 | 3 | 25 |

## Loot window

Loot from a kill does not go to the Bank. It goes into the character's loot window (D21), shown beside the fight log (Adventure page). The window has `LOOT_SLOTS` slots (20, placeholder) and every item type takes one slot however many there are, so 1 Bones and 100 Bones are one stack. A new item type that finds no free slot is lost (the log says so); stacks already in the window keep growing. **Collect all** moves everything to the shared Bank. Loot not collected when the fight ends is lost: stopping the fight, starting a skill action, or being defeated all end it, and the game asks before you stop a fight that has loot waiting. Switching to another enemy in the same fight keeps the window. Offline, loot piles up in the window the same way and waits for you.

## Loot tables

Every monster has a loot table (D21). The table is required in the data; it may be empty for a monster whose loot is not designed yet, and such a monster simply drops nothing and has no rows below. The UI shows each monster's table on its card.

Each line is rolled separately on every kill. Boss loot has no constraint until a boss exists (D4).

| Monster | Item | Chance | Quantity |
|---|---|---|---|
| rat | bones | 1 | 1 |
| rat | coins | 1 | 1 to 2 |
| goblin | bones | 1 | 1 |
| goblin | coins | 1 | 2 to 6 |
| goblin | bronze_sword | 0.05 | 1 |

A drop with a chance below `RARE_DROP_CHANCE` is rare: when it lands in the loot window the game raises a gold notice (D22). Today only the Goblin's Bronze Sword is rare.

## Active abilities

In a fight the abilities sit in a bar under the two fighters (D24): number key, name, a cooldown bar, and a note that they need the game open and visible and never fire offline. The keys 1, 2, ... use them.

Usable only in a fight and only in an active session; each has its own cooldown, which keeps running offline.

| Id | Name | Effect | Cooldown seconds | Amount |
|---|---|---|---|---|
| power_strike | Power Strike | power_strike | 14 | 3 |
| second_wind | Second Wind | second_wind | 30 | 0.3 |

Power Strike: your next attack deals triple damage if it hits (the attack is used up either way). Second Wind: heal 30% of maximum hit points, rounded up.
