// Crafting (D64): the skill is in the game, its recipes are not. Each row is a placeholder craftable with a space for its name and the
// materials it will need once those exist. Nothing here can be started, nothing is saved and no item exists for it yet; the designer
// will supply the real names, materials, levels and XP (backlog). Replace a row to make it real.

export interface CraftMaterial {
  /** A placeholder label such as "Material A"; it becomes an item id when the materials exist. */
  name: string;
  qty: number;
}

export interface PlaceholderCraft {
  id: string;
  /** The name of the craftable; empty until the designer supplies it, and the page then shows a space for it. */
  name: string;
  /** Crafting level the recipe will need (placeholder). */
  level: number;
  materials: readonly CraftMaterial[];
}

const A = (qty: number): CraftMaterial => ({ name: 'Material A', qty });
const B = (qty: number): CraftMaterial => ({ name: 'Material B', qty });
const C = (qty: number): CraftMaterial => ({ name: 'Material C', qty });

export const PLACEHOLDER_CRAFTS: readonly PlaceholderCraft[] = [
  { id: 'craft_1', name: '', level: 1, materials: [A(2)] },
  { id: 'craft_2', name: '', level: 10, materials: [A(3), B(1)] },
  { id: 'craft_3', name: '', level: 20, materials: [A(4), B(2)] },
  { id: 'craft_4', name: '', level: 30, materials: [B(3), C(1)] },
  { id: 'craft_5', name: '', level: 45, materials: [A(5), B(3), C(2)] },
  { id: 'craft_6', name: '', level: 60, materials: [B(5), C(3)] },
  { id: 'craft_7', name: '', level: 75, materials: [A(8), B(5), C(4)] },
  { id: 'craft_8', name: '', level: 90, materials: [B(8), C(6)] },
];

/** The text the page shows where the name will go. */
export const CRAFT_NAME_SPACE = 'Name to come';
