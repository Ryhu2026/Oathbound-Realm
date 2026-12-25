// Items table (ITEMS.md). Placeholder content (D6).

export type EquipmentSlot = 'helmet' | 'cape' | 'amulet' | 'weapon' | 'body' | 'shield' | 'legs' | 'gloves' | 'boots' | 'ring';

/** Every slot a character has (D20). Only the weapon slot has items so far (D14). A new slot is a name here plus a name in src/ui/look.ts. */
export const EQUIPMENT_SLOTS: readonly EquipmentSlot[] = ['helmet', 'cape', 'amulet', 'weapon', 'body', 'shield', 'legs', 'gloves', 'boots', 'ring'];

/**
 * What a piece of equipment adds to its wearer (D19). Every piece must state all three, even when one is 0,
 * so a new weapon or armor cannot be added without thinking about each of them:
 * - damage: added to the largest hit (weapons mostly);
 * - accuracy: added to the accuracy rating, which sets the chance to hit;
 * - defence: added to the defence rating, which lowers the enemy's chance to hit.
 */
export interface EquipmentStats {
  damage: number;
  accuracy: number;
  defence: number;
}

/** A weapon also has an attack speed; every other slot does not. The union makes a weapon without a speed a type error. */
export type Equipment =
  | { slot: 'weapon'; stats: EquipmentStats; speedSeconds: number }
  | { slot: Exclude<EquipmentSlot, 'weapon'>; stats: EquipmentStats };

export interface Item {
  id: string;
  name: string;
  /** Kind label shown on cards and in the Bank (D16). */
  tag: string;
  /** One plain sentence shown on the item card (D23). */
  description: string;
  /** Present on equipment: where it is worn and what it gives (D19). */
  equipment?: Equipment;
}

const sword = (damage: number, accuracy: number): Equipment => ({ slot: 'weapon', stats: { damage, accuracy, defence: 0 }, speedSeconds: 2.4 });

export const ITEMS: readonly Item[] = [
  { id: 'normal_logs', name: 'Normal Logs', tag: 'Logs', description: 'Plain timber from an ordinary tree.' },
  { id: 'oak_logs', name: 'Oak Logs', tag: 'Logs', description: 'Hard, dense wood from an oak.' },
  { id: 'willow_logs', name: 'Willow Logs', tag: 'Logs', description: 'Pale, flexible wood from a willow.' },
  { id: 'copper_ore', name: 'Copper Ore', tag: 'Ore', description: 'Soft reddish ore. Smelted with tin it makes bronze.' },
  { id: 'tin_ore', name: 'Tin Ore', tag: 'Ore', description: 'Pale grey ore. Smelted with copper it makes bronze.' },
  { id: 'iron_ore', name: 'Iron Ore', tag: 'Ore', description: 'Heavy ore that smelts into iron.' },
  { id: 'coal', name: 'Coal', tag: 'Ore', description: 'Black fuel and the second ingredient of steel.' },
  { id: 'bronze_bar', name: 'Bronze Bar', tag: 'Bar', description: 'A bar of bronze, the first metal a smith works.' },
  { id: 'iron_bar', name: 'Iron Bar', tag: 'Bar', description: 'A bar of iron, stronger than bronze.' },
  { id: 'steel_bar', name: 'Steel Bar', tag: 'Bar', description: 'A bar of steel, iron hardened with coal.' },
  { id: 'bronze_sword', name: 'Bronze Sword', tag: 'Weapon', description: 'A plain bronze blade. A weapon for beginners.', equipment: sword(2, 4) },
  { id: 'iron_sword', name: 'Iron Sword', tag: 'Weapon', description: 'An iron blade that hits harder and truer than bronze.', equipment: sword(4, 8) },
  { id: 'steel_sword', name: 'Steel Sword', tag: 'Weapon', description: 'A steel blade, the best sword so far.', equipment: sword(6, 12) },
  { id: 'coins', name: 'Coins', tag: 'Currency', description: 'The common currency of the realm.' },
  { id: 'bones', name: 'Bones', tag: 'Bones', description: 'Bones left by a fallen monster.' },
];

export const ITEM_BY_ID: Record<string, Item> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
