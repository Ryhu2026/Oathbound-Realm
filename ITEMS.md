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

## Equipment

A character has two slots, a weapon and armor (D14). Equipping takes the item from the shared bank, and what was worn goes back to the bank. There is no armor yet; the armor slot is empty until some exists. Damage is added to the largest hit.

| Id | Slot | Damage | Speed seconds |
|---|---|---|---|
| bronze_sword | weapon | 2 | 2.4 |
| iron_sword | weapon | 4 | 2.4 |
| steel_sword | weapon | 6 | 2.4 |
