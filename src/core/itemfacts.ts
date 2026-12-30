// Where an item comes from and what uses it, derived from the tables so the item card can never disagree with the game (D23).
import { ACTIONS } from '../data/actions';
import { ITEM_BY_ID } from '../data/items';
import { MONSTERS } from '../data/monsters';
import { SKILL_BY_ID } from '../data/skills';

const pct = (chance: number) => `${+(chance * 100).toFixed(2)}%`;

/** "Mining: Copper Ore", "Goblin drop (5%)". */
export function itemSources(itemId: string): string[] {
  const fromActions = ACTIONS.filter((a) => a.outputs.some((o) => o.item === itemId)).map((a) => `${SKILL_BY_ID[a.skill].name}: ${a.name}`);
  const fromRare = ACTIONS.flatMap((a) => (a.rare ?? []).filter((r) => r.item === itemId).map((r) => `${SKILL_BY_ID[a.skill].name}: ${a.name}, rare find (${pct(r.chance)})`));
  const fromMonsters = MONSTERS.flatMap((m) => m.loot.filter((d) => d.item === itemId).map((d) => `${m.name} drop (${pct(d.chance)})`));
  return [...fromActions, ...fromRare, ...fromMonsters];
}

/** "Smithing: Bronze Bar", "Worn in the Weapon slot". */
export function itemUses(itemId: string): string[] {
  const inCrafts = ACTIONS.filter((a) => a.inputs.some((i) => i.item === itemId)).map((a) => `${SKILL_BY_ID[a.skill].name}: ${a.name}`);
  const slot = ITEM_BY_ID[itemId]?.equipment?.slot;
  return slot ? [...inCrafts, `Worn in the ${slot} slot`] : inCrafts;
}
