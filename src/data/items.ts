// Items table (ITEMS.md). Placeholder content (D6).

import { tierItems } from './tiers';

export type EquipmentSlot = 'helmet' | 'cape' | 'amulet' | 'weapon' | 'body' | 'shield' | 'legs' | 'gloves' | 'boots' | 'ring';

/** Every slot a character has (D20). Weapons and six armor slots have items so far (D14, D25). A new slot is a name here plus a name in src/ui/look.ts. */
export const EQUIPMENT_SLOTS: readonly EquipmentSlot[] = ['helmet', 'cape', 'amulet', 'weapon', 'body', 'shield', 'legs', 'gloves', 'boots', 'ring'];

/**
 * What a piece of equipment adds to its wearer (D19). Every piece must state all four, even when one is 0,
 * so a new weapon or armor cannot be added without thinking about each of them:
 * - damage: added to the largest hit (weapons mostly);
 * - accuracy: added to the accuracy rating, which sets the chance to hit;
 * - defence: added to the defence rating, which lowers the enemy's chance to hit.
 */
export interface EquipmentStats {
  damage: number;
  accuracy: number;
  defence: number;
  /**
   * Percent taken off every hit a monster lands on the wearer, added across all worn pieces and capped (D26).
   * One number whatever the blow: the armour class decides how much defence answers a blow (D112), this decides how
   * much of what lands is shrugged off, and splitting both by type would charge the same idea twice.
   */
  reduction: number;
}

/** How a weapon fights (D55). A weapon with no style is melee; a bow is ranged and spends arrows; a staff is magic and casts spells that spend runes. */
export type CombatStyle = 'melee' | 'ranged' | 'magic';

/**
 * What kind of blow an attack is (D72). Melee splits into three kinds by weapon: a sword slashes, a mace crushes, a dagger stabs;
 * a bow is ranged and a staff is magic. A monster is weak to one kind and takes more damage from it.
 */
export type AttackType = 'slash' | 'crush' | 'stab' | 'ranged' | 'magic';

/**
 * Which of the three kinds a piece of armour is (D112). The triangle the designer set: ranged beats magic armour,
 * magic beats melee armour, melee beats ranged armour. So each class is weak to exactly one attacking style and
 * holds its full defence against the other two.
 */
export type ArmourClass = CombatStyle;
export const ARMOUR_WEAKNESS: Record<ArmourClass, CombatStyle> = { melee: 'magic', ranged: 'melee', magic: 'ranged' };

/** The styles an attack type belongs to: the three melee blows are all melee (D112). */
export const STYLE_OF_ATTACK: Record<AttackType, CombatStyle> = { slash: 'melee', crush: 'melee', stab: 'melee', ranged: 'ranged', magic: 'magic' };

/** A weapon also has an attack speed; every other slot does not. The union makes a weapon without a speed a type error. */
export type Equipment =
  | { slot: 'weapon'; stats: EquipmentStats; speedSeconds: number; style?: Exclude<CombatStyle, 'melee'>; attack?: 'slash' | 'crush' | 'stab' }
  | { slot: Exclude<EquipmentSlot, 'weapon'>; stats: EquipmentStats; armour: ArmourClass };

export interface Item {
  id: string;
  name: string;
  /** Kind label shown on cards and in the Bank (D16). */
  tag: string;
  /** One plain sentence shown on the item card (D23). */
  description: string;
  /** Coins one is worth when sold (D24). Placeholder numbers (D6). Currency cannot be sold. */
  value: number;
  /** Present on equipment: where it is worn and what it gives (D19). */
  equipment?: Equipment;
  /** Present on food: the hit points one piece heals (D34). */
  food?: { heal: number };
  /** Burned as cooking fuel (D110): the cook's XP is multiplied by this. Only logs have it. */
  fuel?: { xp: number };
  /** Present on arrows (D55): the damage added to the largest hit of a ranged attack. One arrow is spent per attack. */
  ammo?: { damage: number };
  /** An invisible mark on a unique item, such as a special boss drop (D92): it can never be sold, so a stack is never sold by accident. No item has it yet. */
  unique?: true;
}

/** Currency is money, not goods, and a unique item is never sold (D24, D92). */
export const isSellable = (item: Item): boolean => item.tag !== 'Currency' && !item.unique;

const sword = (damage: number, accuracy: number): Equipment => ({ slot: 'weapon', stats: { damage, accuracy, defence: 0, reduction: 0 }, speedSeconds: 2.4, attack: 'slash' });
/** A mace crushes: slower and heavier than a sword (D72). */
const mace = (damage: number, accuracy: number): Equipment => ({ slot: 'weapon', stats: { damage, accuracy, defence: 0, reduction: 0 }, speedSeconds: 2.8, attack: 'crush' });
/** A dagger stabs: faster and lighter than a sword (D72). */
const dagger = (damage: number, accuracy: number): Equipment => ({ slot: 'weapon', stats: { damage, accuracy, defence: 0, reduction: 0 }, speedSeconds: 2.0, attack: 'stab' });

const bow = (damage: number, accuracy: number): Equipment => ({ slot: 'weapon', stats: { damage, accuracy, defence: 0, reduction: 0 }, speedSeconds: 2.7, style: 'ranged' });
const staff = (damage: number, accuracy: number): Equipment => ({ slot: 'weapon', stats: { damage, accuracy, defence: 0, reduction: 0 }, speedSeconds: 3, style: 'magic' });

/** Armor: no damage, no accuracy, only defence (D25). Placeholder numbers (D6). */
const armor = (slot: Exclude<EquipmentSlot, 'weapon'>, defence: number, armour: ArmourClass = 'melee'): Equipment => ({ slot, stats: { damage: 0, accuracy: 0, defence, reduction: Math.ceil(defence / 2) }, armour });

export const ITEMS: readonly Item[] = [
  { id: 'normal_logs', name: 'Normal Logs', tag: 'Logs', description: 'Plain timber from an ordinary tree.', value: 2, fuel: { xp: 1.1 } },
  { id: 'oak_logs', name: 'Oak Logs', tag: 'Logs', description: 'Hard, dense wood from an oak.', value: 5, fuel: { xp: 1.2 } },
  { id: 'willow_logs', name: 'Willow Logs', tag: 'Logs', description: 'Pale, flexible wood from a willow.', value: 9, fuel: { xp: 1.3 } },
  { id: 'amberwood_logs', name: 'Amberwood Logs', tag: 'Logs', description: 'Dark amber wood that glows warm in the light.', value: 13, fuel: { xp: 1.4 } },
  { id: 'duskwood_logs', name: 'Duskwood Logs', tag: 'Logs', description: 'Dense plum-dark wood from trees that grow in the gloom.', value: 17, fuel: { xp: 1.5 } },
  { id: 'elderwood_logs', name: 'Elderwood Logs', tag: 'Logs', description: 'Gnarled, grey-green wood from a very old tree.', value: 22, fuel: { xp: 1.6 } },
  { id: 'prismwood_logs', name: 'Prismwood Logs', tag: 'Logs', description: 'Glassy wood that throws a rainbow shimmer.', value: 28, fuel: { xp: 1.7 } },
  { id: 'aetherbark_logs', name: 'Aetherbark Logs', tag: 'Logs', description: 'Pale, weightless bark that hums faintly.', value: 35, fuel: { xp: 1.8 } },
  { id: 'copper_ore', name: 'Copper Ore', tag: 'Ore', description: 'Soft reddish ore. Smelted with tin it makes bronze.', value: 3 },
  { id: 'tin_ore', name: 'Tin Ore', tag: 'Ore', description: 'Pale grey ore. Smelted with copper it makes bronze.', value: 3 },
  { id: 'iron_ore', name: 'Iron Ore', tag: 'Ore', description: 'Heavy ore that smelts into iron.', value: 8 },
  { id: 'silver_ore', name: 'Silver Ore', tag: 'Ore', description: 'A pale, silvery ore.', value: 12 },
  { id: 'gold_ore', name: 'Gold Ore', tag: 'Ore', description: 'A lump of gold ore.', value: 15 },
  { id: 'coal', name: 'Coal', tag: 'Ore', description: 'Black fuel and the second ingredient of steel.', value: 12 },
  { id: 'mithril_ore', name: 'Mithril Ore', tag: 'Ore', description: 'A lump of pale blue ore.', value: 30 },
  { id: 'adamantite_ore', name: 'Adamantite Ore', tag: 'Ore', description: 'A lump of Adamantite', value: 45 },
  { id: 'oricalcum_ore', name: 'Oricalcum Ore', tag: 'Ore', description: 'A lump of Oricalcum', value: 60 },
  { id: 'titanite_ore', name: 'Titanite Ore', tag: 'Ore', description: 'A lump of Titanite', value: 75 },
  { id: 'cinderite_ore', name: 'Cinderite Ore', tag: 'Ore', description: 'A lump of Cinderite', value: 90 },
  { id: 'bronze_bar', name: 'Bronze Bar', tag: 'Bar', description: 'A bar of bronze, the first metal a smith works.', value: 10 },
  { id: 'iron_bar', name: 'Iron Bar', tag: 'Bar', description: 'A bar of iron, stronger than bronze.', value: 24 },
  { id: 'silver_bar', name: 'Silver Bar', tag: 'Bar', description: 'A bar of silver.', value: 30 },
  { id: 'gold_bar', name: 'Gold Bar', tag: 'Bar', description: 'A bar of gold.', value: 25 },
  { id: 'steel_bar', name: 'Steel Bar', tag: 'Bar', description: 'A bar of steel, iron hardened with coal.', value: 40 },
  { id: 'mithril_bar', name: 'Mithril Bar', tag: 'Bar', description: 'A bar of mithril.', value: 60 },
  { id: 'adamantite_bar', name: 'Adamantite Bar', tag: 'Bar', description: 'A bar of adamantite.', value: 90 },
  { id: 'oricalcum_bar', name: 'Oricalcum Bar', tag: 'Bar', description: 'A bar of oricalcum.', value: 120 },
  { id: 'titanite_bar', name: 'Titanite Bar', tag: 'Bar', description: 'A bar of titanite.', value: 150 },
  { id: 'cinderite_bar', name: 'Cinderite Bar', tag: 'Bar', description: 'A bar of cinderite.', value: 180 },
  { id: 'bronze_sword', name: 'Bronze Sword', tag: 'Weapon', description: 'A plain bronze blade. A weapon for beginners.', value: 30, equipment: sword(2, 4) },
  { id: 'bronze_dagger', name: 'Bronze Dagger', tag: 'Weapon', description: 'A short bronze blade that stabs quickly.', value: 15, equipment: dagger(2, 4) },
  { id: 'bronze_mace', name: 'Bronze Mace', tag: 'Weapon', description: 'A heavy bronze mace that crushes slowly.', value: 45, equipment: mace(3, 4) },
  { id: 'iron_sword', name: 'Iron Sword', tag: 'Weapon', description: 'An iron blade that hits harder and truer than bronze.', value: 80, equipment: sword(4, 8) },
  { id: 'iron_dagger', name: 'Iron Dagger', tag: 'Weapon', description: 'A short iron blade that stabs quickly.', value: 40, equipment: dagger(3, 8) },
  { id: 'iron_mace', name: 'Iron Mace', tag: 'Weapon', description: 'A heavy iron mace that crushes slowly.', value: 120, equipment: mace(5, 8) },
  { id: 'steel_sword', name: 'Steel Sword', tag: 'Weapon', description: 'A steel blade, the best sword so far.', value: 160, equipment: sword(6, 12) },
  { id: 'steel_dagger', name: 'Steel Dagger', tag: 'Weapon', description: 'A short steel blade that stabs quickly.', value: 80, equipment: dagger(5, 12) },
  { id: 'steel_mace', name: 'Steel Mace', tag: 'Weapon', description: 'A heavy steel mace that crushes slowly.', value: 240, equipment: mace(8, 12) },
  { id: 'mithril_sword', name: 'Mithril Sword', tag: 'Weapon', description: 'A pale blue blade, the best sword so far.', value: 240, equipment: sword(8, 16) },
  { id: 'mithril_dagger', name: 'Mithril Dagger', tag: 'Weapon', description: 'A short mithril blade that stabs quickly.', value: 120, equipment: dagger(6, 16) },
  { id: 'mithril_mace', name: 'Mithril Mace', tag: 'Weapon', description: 'A heavy mithril mace that crushes slowly.', value: 360, equipment: mace(10, 16) },
  { id: 'bronze_helmet', name: 'Bronze Helmet', tag: 'Armor', description: 'A bronze helmet that guards the head.', value: 10, equipment: armor('helmet', 2) },
  { id: 'bronze_boots', name: 'Bronze Boots', tag: 'Armor', description: 'A pair of bronze boots.', value: 10, equipment: armor('boots', 1) },
  { id: 'bronze_gloves', name: 'Bronze Gloves', tag: 'Armor', description: 'A pair of bronze gauntlets for the hands.', value: 10, equipment: armor('gloves', 1) },
  { id: 'bronze_shield', name: 'Bronze Shield', tag: 'Armor', description: 'A bronze shield held in the off hand.', value: 20, equipment: armor('shield', 3) },
  { id: 'bronze_legs', name: 'Bronze Legs', tag: 'Armor', description: 'A pair of bronze greaves that guard the legs.', value: 20, equipment: armor('legs', 3) },
  { id: 'bronze_body', name: 'Bronze Body', tag: 'Armor', description: 'A bronze breastplate, the sturdiest piece of the set.', value: 30, equipment: armor('body', 5) },
  { id: 'iron_helmet', name: 'Iron Helmet', tag: 'Armor', description: 'A iron helmet that guards the head.', value: 24, equipment: armor('helmet', 4) },
  { id: 'iron_boots', name: 'Iron Boots', tag: 'Armor', description: 'A pair of iron boots.', value: 24, equipment: armor('boots', 2) },
  { id: 'iron_gloves', name: 'Iron Gloves', tag: 'Armor', description: 'A pair of iron gauntlets for the hands.', value: 24, equipment: armor('gloves', 2) },
  { id: 'iron_shield', name: 'Iron Shield', tag: 'Armor', description: 'A iron shield held in the off hand.', value: 48, equipment: armor('shield', 6) },
  { id: 'iron_legs', name: 'Iron Legs', tag: 'Armor', description: 'A pair of iron greaves that guard the legs.', value: 48, equipment: armor('legs', 6) },
  { id: 'iron_body', name: 'Iron Body', tag: 'Armor', description: 'A iron breastplate, the sturdiest piece of the set.', value: 72, equipment: armor('body', 10) },
  { id: 'steel_helmet', name: 'Steel Helmet', tag: 'Armor', description: 'A steel helmet that guards the head.', value: 40, equipment: armor('helmet', 6) },
  { id: 'steel_boots', name: 'Steel Boots', tag: 'Armor', description: 'A pair of steel boots.', value: 40, equipment: armor('boots', 3) },
  { id: 'steel_gloves', name: 'Steel Gloves', tag: 'Armor', description: 'A pair of steel gauntlets for the hands.', value: 40, equipment: armor('gloves', 3) },
  { id: 'steel_shield', name: 'Steel Shield', tag: 'Armor', description: 'A steel shield held in the off hand.', value: 80, equipment: armor('shield', 9) },
  { id: 'steel_legs', name: 'Steel Legs', tag: 'Armor', description: 'A pair of steel greaves that guard the legs.', value: 80, equipment: armor('legs', 9) },
  { id: 'steel_body', name: 'Steel Body', tag: 'Armor', description: 'A steel breastplate, the sturdiest piece of the set.', value: 120, equipment: armor('body', 15) },
  { id: 'mithril_helmet', name: 'Mithril Helmet', tag: 'Armor', description: 'A mithril helmet that guards the head.', value: 60, equipment: armor('helmet', 8) },
  { id: 'mithril_boots', name: 'Mithril Boots', tag: 'Armor', description: 'A pair of mithril boots.', value: 60, equipment: armor('boots', 4) },
  { id: 'mithril_gloves', name: 'Mithril Gloves', tag: 'Armor', description: 'A pair of mithril gauntlets for the hands.', value: 60, equipment: armor('gloves', 4) },
  { id: 'mithril_shield', name: 'Mithril Shield', tag: 'Armor', description: 'A mithril shield held in the off hand.', value: 120, equipment: armor('shield', 12) },
  { id: 'mithril_legs', name: 'Mithril Legs', tag: 'Armor', description: 'A pair of mithril greaves that guard the legs.', value: 120, equipment: armor('legs', 12) },
  { id: 'mithril_body', name: 'Mithril Body', tag: 'Armor', description: 'A mithril breastplate, the sturdiest piece of the set.', value: 180, equipment: armor('body', 20) },
  { id: 'adamantite_sword', name: 'Adamantite Sword', tag: 'Weapon', description: 'A dark green blade, the best sword so far.', value: 360, equipment: sword(10, 20) },
  { id: 'adamantite_dagger', name: 'Adamantite Dagger', tag: 'Weapon', description: 'A short adamantite blade that stabs quickly.', value: 180, equipment: dagger(8, 20) },
  { id: 'adamantite_mace', name: 'Adamantite Mace', tag: 'Weapon', description: 'A heavy adamantite mace that crushes slowly.', value: 540, equipment: mace(13, 20) },
  { id: 'adamantite_helmet', name: 'Adamantite Helmet', tag: 'Armor', description: 'An adamantite helmet that guards the head.', value: 90, equipment: armor('helmet', 10) },
  { id: 'adamantite_boots', name: 'Adamantite Boots', tag: 'Armor', description: 'A pair of adamantite boots.', value: 90, equipment: armor('boots', 5) },
  { id: 'adamantite_gloves', name: 'Adamantite Gloves', tag: 'Armor', description: 'A pair of adamantite gauntlets for the hands.', value: 90, equipment: armor('gloves', 5) },
  { id: 'adamantite_shield', name: 'Adamantite Shield', tag: 'Armor', description: 'An adamantite shield held in the off hand.', value: 180, equipment: armor('shield', 15) },
  { id: 'adamantite_legs', name: 'Adamantite Legs', tag: 'Armor', description: 'A pair of adamantite greaves that guard the legs.', value: 180, equipment: armor('legs', 15) },
  { id: 'adamantite_body', name: 'Adamantite Body', tag: 'Armor', description: 'An adamantite breastplate, the sturdiest piece of the set.', value: 270, equipment: armor('body', 25) },
  { id: 'oricalcum_sword', name: 'Oricalcum Sword', tag: 'Weapon', description: 'A rust red blade, the best sword so far.', value: 480, equipment: sword(12, 24) },
  { id: 'oricalcum_dagger', name: 'Oricalcum Dagger', tag: 'Weapon', description: 'A short oricalcum blade that stabs quickly.', value: 240, equipment: dagger(9, 24) },
  { id: 'oricalcum_mace', name: 'Oricalcum Mace', tag: 'Weapon', description: 'A heavy oricalcum mace that crushes slowly.', value: 720, equipment: mace(15, 24) },
  { id: 'oricalcum_helmet', name: 'Oricalcum Helmet', tag: 'Armor', description: 'An oricalcum helmet that guards the head.', value: 120, equipment: armor('helmet', 12) },
  { id: 'oricalcum_boots', name: 'Oricalcum Boots', tag: 'Armor', description: 'A pair of oricalcum boots.', value: 120, equipment: armor('boots', 6) },
  { id: 'oricalcum_gloves', name: 'Oricalcum Gloves', tag: 'Armor', description: 'A pair of oricalcum gauntlets for the hands.', value: 120, equipment: armor('gloves', 6) },
  { id: 'oricalcum_shield', name: 'Oricalcum Shield', tag: 'Armor', description: 'An oricalcum shield held in the off hand.', value: 240, equipment: armor('shield', 18) },
  { id: 'oricalcum_legs', name: 'Oricalcum Legs', tag: 'Armor', description: 'A pair of oricalcum greaves that guard the legs.', value: 240, equipment: armor('legs', 18) },
  { id: 'oricalcum_body', name: 'Oricalcum Body', tag: 'Armor', description: 'An oricalcum breastplate, the sturdiest piece of the set.', value: 360, equipment: armor('body', 30) },
  { id: 'titanite_sword', name: 'Titanite Sword', tag: 'Weapon', description: 'A violet blade, the best sword so far.', value: 600, equipment: sword(14, 28) },
  { id: 'titanite_dagger', name: 'Titanite Dagger', tag: 'Weapon', description: 'A short titanite blade that stabs quickly.', value: 300, equipment: dagger(10, 28) },
  { id: 'titanite_mace', name: 'Titanite Mace', tag: 'Weapon', description: 'A heavy titanite mace that crushes slowly.', value: 900, equipment: mace(17, 28) },
  { id: 'titanite_helmet', name: 'Titanite Helmet', tag: 'Armor', description: 'A titanite helmet that guards the head.', value: 150, equipment: armor('helmet', 14) },
  { id: 'titanite_boots', name: 'Titanite Boots', tag: 'Armor', description: 'A pair of titanite boots.', value: 150, equipment: armor('boots', 7) },
  { id: 'titanite_gloves', name: 'Titanite Gloves', tag: 'Armor', description: 'A pair of titanite gauntlets for the hands.', value: 150, equipment: armor('gloves', 7) },
  { id: 'titanite_shield', name: 'Titanite Shield', tag: 'Armor', description: 'A titanite shield held in the off hand.', value: 300, equipment: armor('shield', 21) },
  { id: 'titanite_legs', name: 'Titanite Legs', tag: 'Armor', description: 'A pair of titanite greaves that guard the legs.', value: 300, equipment: armor('legs', 21) },
  { id: 'titanite_body', name: 'Titanite Body', tag: 'Armor', description: 'A titanite breastplate, the sturdiest piece of the set.', value: 450, equipment: armor('body', 35) },
  { id: 'cinderite_sword', name: 'Cinderite Sword', tag: 'Weapon', description: 'A ash grey blade, the best sword so far.', value: 720, equipment: sword(16, 32) },
  { id: 'cinderite_dagger', name: 'Cinderite Dagger', tag: 'Weapon', description: 'A short cinderite blade that stabs quickly.', value: 360, equipment: dagger(11, 32) },
  { id: 'cinderite_mace', name: 'Cinderite Mace', tag: 'Weapon', description: 'A heavy cinderite mace that crushes slowly.', value: 1080, equipment: mace(19, 32) },
  { id: 'cinderite_helmet', name: 'Cinderite Helmet', tag: 'Armor', description: 'A cinderite helmet that guards the head.', value: 180, equipment: armor('helmet', 16) },
  { id: 'cinderite_boots', name: 'Cinderite Boots', tag: 'Armor', description: 'A pair of cinderite boots.', value: 180, equipment: armor('boots', 8) },
  { id: 'cinderite_gloves', name: 'Cinderite Gloves', tag: 'Armor', description: 'A pair of cinderite gauntlets for the hands.', value: 180, equipment: armor('gloves', 8) },
  { id: 'cinderite_shield', name: 'Cinderite Shield', tag: 'Armor', description: 'A cinderite shield held in the off hand.', value: 360, equipment: armor('shield', 24) },
  { id: 'cinderite_legs', name: 'Cinderite Legs', tag: 'Armor', description: 'A pair of cinderite greaves that guard the legs.', value: 360, equipment: armor('legs', 24) },
  { id: 'cinderite_body', name: 'Cinderite Body', tag: 'Armor', description: 'A cinderite breastplate, the sturdiest piece of the set.', value: 540, equipment: armor('body', 40) },
  { id: 'raw_rat_meat', name: 'Raw Rat Meat', tag: 'Meat', description: 'A scrap of rat meat. Cook it to eat it.', value: 3 },
  { id: 'cooked_rat_meat', name: 'Cooked Rat Meat', tag: 'Food', description: 'A scrap of rat meat, cooked through. Not tasty, but it fills you up.', value: 5, food: { heal: 5 } },
  { id: 'bread', name: 'Bread', tag: 'Food', description: 'A rough loaf a farm hand was carrying.', value: 4, food: { heal: 6 } },
  { id: 'egg', name: 'Egg', tag: 'Food', description: 'A fresh egg. Better than nothing.', value: 2, food: { heal: 3 } },
  { id: 'raw_beef', name: 'Raw Beef', tag: 'Meat', description: 'A thick cut of beef from a cow. Cook it to eat it.', value: 8 },
  { id: 'cooked_beef', name: 'Cooked Beef', tag: 'Food', description: 'A thick cut of beef, cooked through. It heals hit points.', value: 9, food: { heal: 8 } },
  { id: 'cave_mushroom', name: 'Cave Mushroom', tag: 'Food', description: 'A pale mushroom that grows in the dark. Safe to eat.', value: 8, food: { heal: 16 } },
  { id: 'roast_boar', name: 'Roast Boar', tag: 'Food', description: 'A hot joint of roast boar, taken from a hobgoblin camp.', value: 15, food: { heal: 25 } },
  { id: 'raw_crab_meat', name: 'Raw Crab Meat', tag: 'Meat', description: 'Sweet white meat from a mire crab. Cook it to eat it.', value: 22 },
  { id: 'cooked_crab_meat', name: 'Cooked Crab Meat', tag: 'Food', description: 'Sweet white crab meat, cooked through. It heals hit points.', value: 30, food: { heal: 25 } },
  { id: 'feather', name: 'Feather', tag: 'Material', description: 'A soft feather from a farm bird.', value: 1 },
  { id: 'cowhide', name: 'Cowhide', tag: 'Material', description: 'A raw cowhide. Crafting turns it into leather.', value: 5 },
  { id: 'silver_ring', name: 'Silver Ring', tag: 'Armor', description: 'A ring made out of pure silver.', value: 55, equipment: armor('ring', 0) },
  { id: 'silver_necklace', name: 'Silver Necklace', tag: 'Armor', description: 'An unstrung necklace made out of pure silver.', value: 55, equipment: armor('amulet', 0) },
  { id: 'silver_key', name: 'Silver Key', tag: 'Material', description: 'A key made of silver.', value: 55 },
  { id: 'plank', name: 'Plank', tag: 'Material', description: 'A plain wooden board.', value: 4 },
  { id: 'oak_plank', name: 'Oak Plank', tag: 'Material', description: 'A sturdy oak board.', value: 10 },
  { id: 'willow_plank', name: 'Willow Plank', tag: 'Material', description: 'A pale, flexible willow board.', value: 18 },
  { id: 'amberwood_plank', name: 'Amberwood Plank', tag: 'Material', description: 'A warm amber board.', value: 26 },
  { id: 'duskwood_plank', name: 'Duskwood Plank', tag: 'Material', description: 'A dark board with a blue sheen.', value: 34 },
  { id: 'elderwood_plank', name: 'Elderwood Plank', tag: 'Material', description: 'A dark green board of old wood.', value: 44 },
  { id: 'prismwood_plank', name: 'Prismwood Plank', tag: 'Material', description: 'A glassy light blue board.', value: 56 },
  { id: 'aetherbark_plank', name: 'Aetherbark Plank', tag: 'Material', description: 'A light violet board.', value: 70 },
  { id: 'leather', name: 'Leather', tag: 'Material', description: 'A soft piece of leather.', value: 7 },
  { id: 'grain', name: 'Grain', tag: 'Material', description: 'A handful of farm grain.', value: 2 },
  { id: 'seed_pouch', name: 'Seed Pouch', tag: 'Seeds', description: 'A pouch of mixed seeds. Nothing grows them yet.', value: 8 },
  { id: 'tattered_cloth', name: 'Tattered Cloth', tag: 'Material', description: 'Grave wrappings, rotten but still cloth.', value: 5 },
  { id: 'ectoplasm', name: 'Ectoplasm', tag: 'Material', description: 'Cold, glowing slime left behind by a ghost.', value: 12 },
  { id: 'tomb_key', name: 'Tomb Key', tag: 'Key', description: 'A heavy black key. It opens nothing yet.', value: 30 },
  { id: 'ore_nugget', name: 'Ore Nugget', tag: 'Material', description: 'A rough nugget of mixed ore, too small to smelt on its own.', value: 14 },
  { id: 'crude_club', name: 'Crude Club', tag: 'Weapon', description: 'A knotted club. Slow, but it hits harder than a bronze sword.', value: 25, equipment: { slot: 'weapon', stats: { damage: 3, accuracy: 2, defence: 0, reduction: 0 }, speedSeconds: 3.2 } },
  { id: 'chitin', name: 'Chitin', tag: 'Material', description: 'A hard plate of shell from a fen creature.', value: 18 },
  { id: 'swamp_herb', name: 'Swamp Herb', tag: 'Herb', description: 'A bitter herb that grows in the reeds.', value: 12 },
  { id: 'poison_sac', name: 'Poison Sac', tag: 'Material', description: 'A gland full of green venom. Handle with care.', value: 22 },
  { id: 'fen_charm', name: 'Fen Charm', tag: 'Charm', description: 'A charm of reeds and bone. It has no effect yet.', value: 60 },
  { id: 'raw_carp', name: 'Raw Carp', tag: 'Fish', description: 'A carp that has not been cooked. Cook it to eat it.', value: 2 },
  { id: 'cooked_carp', name: 'Cooked Carp', tag: 'Food', description: 'A cooked carp. It heals hit points.', value: 4, food: { heal: 3 } },
  { id: 'raw_tench', name: 'Raw Tench', tag: 'Fish', description: 'A tench that has not been cooked. Cook it to eat it.', value: 4 },
  { id: 'cooked_tench', name: 'Cooked Tench', tag: 'Food', description: 'A cooked tench. It heals hit points.', value: 6, food: { heal: 5 } },
  { id: 'raw_eel', name: 'Raw Eel', tag: 'Fish', description: 'A eel that has not been cooked. Cook it to eat it.', value: 5 },
  { id: 'cooked_eel', name: 'Cooked Eel', tag: 'Food', description: 'A cooked eel. It heals hit points.', value: 9, food: { heal: 7 } },
  { id: 'raw_trout', name: 'Raw Trout', tag: 'Fish', description: 'A trout that has not been cooked. Cook it to eat it.', value: 6 },
  { id: 'cooked_trout', name: 'Cooked Trout', tag: 'Food', description: 'A cooked trout. It heals hit points.', value: 10, food: { heal: 8 } },
  { id: 'raw_salmon', name: 'Raw Salmon', tag: 'Fish', description: 'A salmon that has not been cooked. Cook it to eat it.', value: 7 },
  { id: 'cooked_salmon', name: 'Cooked Salmon', tag: 'Food', description: 'A cooked salmon. It heals hit points.', value: 13, food: { heal: 10 } },
  { id: 'raw_pike', name: 'Raw Pike', tag: 'Fish', description: 'A pike that has not been cooked. Cook it to eat it.', value: 9 },
  { id: 'cooked_pike', name: 'Cooked Pike', tag: 'Food', description: 'A cooked pike. It heals hit points.', value: 17, food: { heal: 13 } },
  { id: 'raw_shrimp', name: 'Raw Shrimp', tag: 'Fish', description: 'A shrimp that has not been cooked. Cook it to eat it.', value: 2 },
  { id: 'cooked_shrimp', name: 'Cooked Shrimp', tag: 'Food', description: 'A cooked shrimp. It heals hit points.', value: 4, food: { heal: 3 } },
  { id: 'raw_sardine', name: 'Raw Sardine', tag: 'Fish', description: 'A sardine that has not been cooked. Cook it to eat it.', value: 3 },
  { id: 'cooked_sardine', name: 'Cooked Sardine', tag: 'Food', description: 'A cooked sardine. It heals hit points.', value: 5, food: { heal: 4 } },
  { id: 'raw_herring', name: 'Raw Herring', tag: 'Fish', description: 'A herring that has not been cooked. Cook it to eat it.', value: 4 },
  { id: 'cooked_herring', name: 'Cooked Herring', tag: 'Food', description: 'A cooked herring. It heals hit points.', value: 6, food: { heal: 5 } },
  { id: 'raw_crab', name: 'Raw Crab', tag: 'Fish', description: 'A crab that has not been cooked. Cook it to eat it.', value: 6 },
  { id: 'cooked_crab', name: 'Cooked Crab', tag: 'Food', description: 'A cooked crab. It heals hit points.', value: 12, food: { heal: 9 } },
  { id: 'raw_lobster', name: 'Raw Lobster', tag: 'Fish', description: 'A lobster that has not been cooked. Cook it to eat it.', value: 10 },
  { id: 'cooked_lobster', name: 'Cooked Lobster', tag: 'Food', description: 'A cooked lobster. It heals hit points.', value: 20, food: { heal: 15 } },
  { id: 'raw_tuna', name: 'Raw Tuna', tag: 'Fish', description: 'A tuna that has not been cooked. Cook it to eat it.', value: 14 },
  { id: 'cooked_tuna', name: 'Cooked Tuna', tag: 'Food', description: 'A cooked tuna. It heals hit points.', value: 26, food: { heal: 20 } },
  { id: 'raw_swordfish', name: 'Raw Swordfish', tag: 'Fish', description: 'A swordfish that has not been cooked. Cook it to eat it.', value: 18 },
  { id: 'cooked_swordfish', name: 'Cooked Swordfish', tag: 'Food', description: 'A cooked swordfish. It heals hit points.', value: 34, food: { heal: 26 } },
  { id: 'raw_king_crab', name: 'Raw King Crab', tag: 'Fish', description: 'A king crab that has not been cooked. Cook it to eat it.', value: 21 },
  { id: 'cooked_king_crab', name: 'Cooked King Crab', tag: 'Food', description: 'A cooked king crab. It heals hit points.', value: 39, food: { heal: 30 } },
  { id: 'raw_shark', name: 'Raw Shark', tag: 'Fish', description: 'A shark that has not been cooked. Cook it to eat it.', value: 27 },
  { id: 'cooked_shark', name: 'Cooked Shark', tag: 'Food', description: 'A cooked shark. It heals hit points.', value: 49, food: { heal: 38 } },
  { id: 'rune_essence', name: 'Rune Essence', tag: 'Material', description: 'A pale stone that hums with power. It is shaped into runes.', value: 2 },
  { id: 'air_rune', name: 'Air Rune', tag: 'Rune', description: 'A rune of the air element. Spells spend it.', value: 3 },
  { id: 'water_rune', name: 'Water Rune', tag: 'Rune', description: 'A rune of the water element. Spells spend it.', value: 3 },
  { id: 'earth_rune', name: 'Earth Rune', tag: 'Rune', description: 'A rune of the earth element. Spells spend it.', value: 3 },
  { id: 'fire_rune', name: 'Fire Rune', tag: 'Rune', description: 'A rune of the fire element. Spells spend it.', value: 3 },
  { id: 'relic_1_1', name: 'Relic 1-1', tag: 'Relic', description: 'A placeholder relic from Dig Site 1. The designer will name it.', value: 4 },
  { id: 'relic_1_2', name: 'Relic 1-2', tag: 'Relic', description: 'A placeholder relic from Dig Site 1. The designer will name it.', value: 11 },
  { id: 'relic_1_3', name: 'Relic 1-3', tag: 'Relic', description: 'A placeholder relic from Dig Site 1. The designer will name it.', value: 19 },
  { id: 'relic_2_1', name: 'Relic 2-1', tag: 'Relic', description: 'A placeholder relic from Dig Site 2. The designer will name it.', value: 23 },
  { id: 'relic_2_2', name: 'Relic 2-2', tag: 'Relic', description: 'A placeholder relic from Dig Site 2. The designer will name it.', value: 31 },
  { id: 'relic_2_3', name: 'Relic 2-3', tag: 'Relic', description: 'A placeholder relic from Dig Site 2. The designer will name it.', value: 39 },
  { id: 'relic_3_1', name: 'Relic 3-1', tag: 'Relic', description: 'A placeholder relic from Dig Site 3. The designer will name it.', value: 43 },
  { id: 'relic_3_2', name: 'Relic 3-2', tag: 'Relic', description: 'A placeholder relic from Dig Site 3. The designer will name it.', value: 51 },
  { id: 'relic_3_3', name: 'Relic 3-3', tag: 'Relic', description: 'A placeholder relic from Dig Site 3. The designer will name it.', value: 59 },
  { id: 'relic_4_1', name: 'Relic 4-1', tag: 'Relic', description: 'A placeholder relic from Dig Site 4. The designer will name it.', value: 63 },
  { id: 'relic_4_2', name: 'Relic 4-2', tag: 'Relic', description: 'A placeholder relic from Dig Site 4. The designer will name it.', value: 73 },
  { id: 'relic_4_3', name: 'Relic 4-3', tag: 'Relic', description: 'A placeholder relic from Dig Site 4. The designer will name it.', value: 83 },
  { id: 'shortbow', name: 'Shortbow', tag: 'Weapon', description: 'A plain wooden bow. It needs arrows.', value: 40, equipment: bow(2, 3) },
  { id: 'longbow', name: 'Longbow', tag: 'Weapon', description: 'A tall bow that shoots harder and truer. It needs arrows.', value: 110, equipment: bow(4, 7) },
  { id: 'composite_bow', name: 'Composite Bow', tag: 'Weapon', description: 'A bow of horn and wood, the best bow so far. It needs arrows.', value: 220, equipment: bow(6, 11) },
  { id: 'apprentice_staff', name: 'Apprentice Staff', tag: 'Weapon', description: 'A simple staff for a beginner. Spells need runes.', value: 40, equipment: staff(1, 3) },
  { id: 'mage_staff', name: 'Mage Staff', tag: 'Weapon', description: 'A staff that focuses spells better. Spells need runes.', value: 120, equipment: staff(3, 8) },
  { id: 'battle_staff', name: 'Battle Staff', tag: 'Weapon', description: 'A heavy staff, the best staff so far. Spells need runes.', value: 240, equipment: staff(5, 12) },
  { id: 'bronze_arrow', name: 'Bronze Arrow', tag: 'Ammo', description: 'A bronze-tipped arrow. A bow spends one per shot.', value: 1, ammo: { damage: 1 } },
  { id: 'iron_arrow', name: 'Iron Arrow', tag: 'Ammo', description: 'An iron-tipped arrow that hits harder than bronze.', value: 2, ammo: { damage: 2 } },
  { id: 'steel_arrow', name: 'Steel Arrow', tag: 'Ammo', description: 'A steel-tipped arrow, the best arrow so far.', value: 4, ammo: { damage: 3 } },
  { id: 'coins', name: 'Coins', tag: 'Currency', description: 'The common currency of the realm.', value: 1 },
  { id: 'bones', name: 'Bones', tag: 'Bones', description: 'Bones left by a fallen monster.', value: 2 },
  ...tierItems(),
];

export const ITEM_BY_ID: Record<string, Item> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

/** Level needed to wield a metal weapon (D91): Bronze 1, then ten levels per tier. Placeholder numbers for the balance pass. */
export const WEAPON_TIER_LEVEL: Record<string, number> = { bronze: 1, iron: 10, steel: 20, mithril: 30, adamantite: 40, oricalcum: 50, titanite: 60, cinderite: 70 };
/** Level needed to wield the weapons that are not made of a metal (D91), matched by their damage to a metal tier. */
export const OTHER_WEAPON_LEVEL: Record<string, number> = { crude_club: 1, shortbow: 1, apprentice_staff: 1, longbow: 10, mage_staff: 10, composite_bow: 20, battle_staff: 20 };
/** The level a weapon needs (D91); 0 for anything that is not a weapon. Every weapon is listed in one of the two tables above (the audit checks it). */
export const weaponLevel = (it: Item): number => (it.equipment?.slot !== 'weapon' ? 0 : WEAPON_TIER_LEVEL[it.id.split('_')[0]] ?? OTHER_WEAPON_LEVEL[it.id] ?? 1);
/** The skill whose level a weapon needs (D91): Ranged for a bow, Magic for a staff, Attack for a melee weapon. */
export const weaponSkill = (it: Item): 'attack' | 'ranged' | 'magic' => (it.equipment?.slot === 'weapon' && it.equipment.style ? it.equipment.style : 'attack');
