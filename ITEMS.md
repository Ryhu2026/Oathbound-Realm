# Items

What is true now. Every item in `src/data/items.ts` has a row here; the audit checks both directions.

## Item list

The tag is the kind label shown on cards and in the Bank (D16).

There are 15 items.

| Id | Name | Tag | Comes from | Description | Value |
|---|---|---|---|---|---|
| normal_logs | Normal Logs | Logs | Woodcutting: Normal Tree | Plain timber from an ordinary tree. | 2 |
| oak_logs | Oak Logs | Logs | Woodcutting: Oak Tree | Hard, dense wood from an oak. | 5 |
| willow_logs | Willow Logs | Logs | Woodcutting: Willow Tree | Pale, flexible wood from a willow. | 9 |
| copper_ore | Copper Ore | Ore | Mining: Copper Ore | Soft reddish ore. Smelted with tin it makes bronze. | 3 |
| tin_ore | Tin Ore | Ore | Mining: Tin Ore | Pale grey ore. Smelted with copper it makes bronze. | 3 |
| iron_ore | Iron Ore | Ore | Mining: Iron Ore | Heavy ore that smelts into iron. | 8 |
| coal | Coal | Ore | Mining: Coal | Black fuel and the second ingredient of steel. | 12 |
| bronze_bar | Bronze Bar | Bar | Smithing: Bronze Bar | A bar of bronze, the first metal a smith works. | 10 |
| iron_bar | Iron Bar | Bar | Smithing: Iron Bar | A bar of iron, stronger than bronze. | 24 |
| steel_bar | Steel Bar | Bar | Smithing: Steel Bar | A bar of steel, iron hardened with coal. | 40 |
| bronze_sword | Bronze Sword | Weapon | Smithing: Bronze Sword; Goblin drop | A plain bronze blade. A weapon for beginners. | 30 |
| iron_sword | Iron Sword | Weapon | Smithing: Iron Sword | An iron blade that hits harder and truer than bronze. | 80 |
| steel_sword | Steel Sword | Weapon | Smithing: Steel Sword | A steel blade, the best sword so far. | 160 |
| coins | Coins | Currency | Monster loot | The common currency of the realm. | 1 |
| bones | Bones | Bones | Monster loot | Bones left by a fallen monster. | 2 |

## Item card

Clicking an item in the Bank, or a loot cell, opens its card (D23): name and tag, the description above, how many are in the bank, where it comes from (the actions that make it and the monsters that drop it, with the chance), what it is used for (crafting actions that need it, the slot it is worn in), what equipment gives, and a Wear button for equipment. The sources and uses are read from the tables, never typed. Hovering the "Needs" line on a crafting card shows each input's name and description. Bank tiles for equipment also keep a Wear button.

## Selling and the Bank

Every item has a `value` in coins, shown in the Value column above and on its card (D24). The card sells 1, 10 or all of an item at that value; the game asks first when the total is `SELL_CONFIRM_VALUE` coins or more (the Settings page can turn the question off). Coins cannot be sold, and worn equipment is not in the Bank so it cannot be sold either. The Bank has `BASE_BANK_SLOTS` slots, one per kind of item, plus any bank-slot unlocks. When the Bank is full, an action that would make a new kind of item waits ("Waiting: the Bank is full") until there is room, and collecting loot leaves the stacks that do not fit in the loot window; wearing or taking off equipment is refused when the other item has nowhere to go. A crafting action that uses up the last of an input counts that slot as free. The Bank page has a search box, a filter by kind, and a sort (newest first, name, quantity, value each); the choices are remembered in the browser.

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
