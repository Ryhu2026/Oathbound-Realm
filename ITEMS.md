# Items

What is true now. Every item in `src/data/items.ts` has a row here; the audit checks both directions.

## Item list

The tag is the kind label shown on cards and in the Bank (D16).

There are 15 items.

| Id | Name | Tag | Comes from |
|---|---|---|---|
| normal_logs | Normal Logs | Logs | Woodcutting: Normal Tree |
| oak_logs | Oak Logs | Logs | Woodcutting: Oak Tree |
| willow_logs | Willow Logs | Logs | Woodcutting: Willow Tree |
| copper_ore | Copper Ore | Ore | Mining: Copper Ore |
| tin_ore | Tin Ore | Ore | Mining: Tin Ore |
| iron_ore | Iron Ore | Ore | Mining: Iron Ore |
| coal | Coal | Ore | Mining: Coal |
| bronze_bar | Bronze Bar | Bar | Smithing: Bronze Bar |
| iron_bar | Iron Bar | Bar | Smithing: Iron Bar |
| steel_bar | Steel Bar | Bar | Smithing: Steel Bar |
| bronze_sword | Bronze Sword | Weapon | Smithing: Bronze Sword; Goblin drop |
| iron_sword | Iron Sword | Weapon | Smithing: Iron Sword |
| steel_sword | Steel Sword | Weapon | Smithing: Steel Sword |
| coins | Coins | Currency | Monster drops |
| bones | Bones | Bones | Monster drops |

## Slots

A character has ten equipment slots (D20), laid out on the Equipment page like Melvor's. Only the weapon slot has items so far; the rest are empty until armor and accessories are designed.

| Id | Name |
|---|---|
| helmet | Helmet |
| cape | Cape |
| amulet | Amulet |
| weapon | Weapon |
| body | Body |
| shield | Shield |
| legs | Legs |
| gloves | Gloves |
| boots | Boots |
| ring | Ring |

## Equipment

Equipping takes the item from the shared bank, and what was worn goes back to the bank. Only weapons exist so far; the other slots are empty until items for them exist.

Every piece of equipment must state all three stats, even when one is 0 (D19; the code refuses a piece that leaves one out, and a weapon also needs an attack speed):

- **Damage** is added to the largest hit you can deal.
- **Accuracy** is added to your accuracy rating, which sets your chance to hit a monster (formula in `REFERENCE.md`).
- **Defence** is added to your defence rating, which lowers a monster's chance to hit you.

The stats of everything worn add up. Only weapons have an attack speed; every other slot writes `-`. All numbers are placeholders until balanced.

| Id | Slot | Damage | Accuracy | Defence | Speed seconds |
|---|---|---|---|---|---|
| bronze_sword | weapon | 2 | 4 | 0 | 2.4 |
| iron_sword | weapon | 4 | 8 | 0 | 2.4 |
| steel_sword | weapon | 6 | 12 | 0 | 2.4 |
