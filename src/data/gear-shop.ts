// Gear the Shop sells for coins (D56): a first bow, a first staff and bronze arrows by the bundle.
// Better bows, staves and arrows are monster drops; a later crafting skill will make the early and middle ones.
// All numbers are placeholders until the balance pass (D6).

export interface ShopGear {
  item: string;
  /** How many of the item one purchase gives. */
  qty: number;
  /** Coins one purchase costs. */
  price: number;
}

export const SHOP_GEAR: readonly ShopGear[] = [
  { item: 'shortbow', qty: 1, price: 60 },
  { item: 'apprentice_staff', qty: 1, price: 60 },
  { item: 'bronze_arrow', qty: 25, price: 30 },
];
