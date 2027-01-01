// Placeholder content up to level 99 (D59, P51): five more trees, ores and metals above the ones that are designed.
// The designer will supply the real names, XP and levels; until then these rows only make the climb to level 99 exist.
// Everything is generated from the table below so a tier is one row, and every number is a placeholder (D6).
import type { Equipment, Item } from './items';
import type { SkillAction } from './actions';

export interface PlaceholderTier {
  /** The tier number: 4 follows steel (bronze, iron and steel are tiers 1 to 3). */
  n: number;
  /** The level that the tree, the ore and the bar of the tier need. */
  level: number;
  /** True when the ore, bar and gear of this tier have been replaced by real metals (D70): only the tree and its logs stay a placeholder. */
  treeOnly?: boolean;
}

/** No placeholder tiers are left: the trees of Tier 4 to 7 became Duskwood, Elderwood, Prismwood and Aetherbark (D82), and the ore, bar and gear were replaced earlier (D70, D81). The generator below stays for any future placeholder tier. */
export const PLACEHOLDER_TIERS: readonly PlaceholderTier[] = [];

/** Smithing level offsets and costs of the seven pieces, as bronze, iron and steel have them (D13, D25): [piece, level offset, bars, XP at steel]. */
const PIECES: readonly (readonly [string, string, number, number, number])[] = [
  ['sword', 'Sword', 3, 2, 80],
  ['dagger', 'Dagger', 2, 1, 50],
  ['mace', 'Mace', 4, 3, 120],
  ['helmet', 'Helmet', 3, 1, 50],
  ['boots', 'Boots', 4, 1, 50],
  ['gloves', 'Gloves', 5, 1, 50],
  ['shield', 'Shield', 6, 2, 80],
  ['legs', 'Legs', 7, 2, 80],
  ['body', 'Body', 8, 3, 120],
];

/** The three melee weapons (D72): damage as a share of the sword's, attack speed, the kind of blow and the sell value in bars. */
const WEAPONS: Record<string, { damage: number; speed: number; attack: 'slash' | 'crush' | 'stab'; valueBars: number }> = {
  sword: { damage: 1, speed: 2.4, attack: 'slash', valueBars: 4 },
  dagger: { damage: 0.75, speed: 2.0, attack: 'stab', valueBars: 2 },
  mace: { damage: 1.25, speed: 2.8, attack: 'crush', valueBars: 6 },
};

/** Defence per tier for each armor piece (bronze, iron and steel give 1, 2 and 3 times this). */
const DEFENCE_PER_TIER: Record<string, number> = { helmet: 2, boots: 1, gloves: 1, shield: 3, legs: 3, body: 5 };

export const tierId = (t: PlaceholderTier): string => `tier${t.n}`;

/** The items of every placeholder tier: logs, ore, bar and the seven pieces of gear. */
export function tierItems(): Item[] {
  const out: Item[] = [];
  for (const t of PLACEHOLDER_TIERS) {
    const id = tierId(t);
    const k = t.n - 3;
    const bar = 40 + 16 * k;
    out.push({ id: `${id}_logs`, name: `Tier ${t.n} Logs`, tag: 'Logs', description: `Placeholder logs from a Tier ${t.n} Tree. The designer will supply the real name.`, value: 9 + 4 * k });
    if (t.treeOnly) continue;
    out.push({ id: `${id}_ore`, name: `Tier ${t.n} Ore`, tag: 'Ore', description: `Placeholder ore of tier ${t.n}. The designer will supply the real name.`, value: 8 + 5 * k });
    out.push({ id: `${id}_bar`, name: `Tier ${t.n} Bar`, tag: 'Bar', description: `A placeholder bar of tier ${t.n}. The designer will supply the real name.`, value: bar });
    for (const [piece, label, , bars] of PIECES) {
      const weapon = WEAPONS[piece];
      const stats = weapon
        ? { damage: Math.max(1, Math.floor((6 + 2 * k) * weapon.damage + 0.5)), accuracy: 12 + 4 * k, defence: 0, reduction: 0 }
        : { damage: 0, accuracy: 0, defence: DEFENCE_PER_TIER[piece] * t.n, reduction: Math.ceil((DEFENCE_PER_TIER[piece] * t.n) / 2) };
      const equipment: Equipment = weapon ? { slot: 'weapon', stats, speedSeconds: weapon.speed, attack: weapon.attack } : { slot: piece as Exclude<Equipment['slot'], 'weapon'>, stats, armour: 'melee' };
      out.push({ id: `${id}_${piece}`, name: `Tier ${t.n} ${label}`, tag: weapon ? 'Weapon' : 'Armor', description: `A placeholder ${label.toLowerCase()} of tier ${t.n}. The designer will supply the real name.`, value: bar * (weapon ? weapon.valueBars : bars), equipment });
    }
  }
  return out;
}

/** The actions of every placeholder tier: the tree, the ore, the bar and the seven pieces. */
export function tierActions(): SkillAction[] {
  const out: SkillAction[] = [];
  for (const t of PLACEHOLDER_TIERS) {
    const id = tierId(t);
    const k = t.n - 3;
    out.push({ id: `chop_${id}_tree`, skill: 'woodcutting', name: `Tier ${t.n} Tree`, level: t.level, seconds: 5 + k, xp: 45 + 30 * k, inputs: [], outputs: [{ item: `${id}_logs`, qty: 1 }] });
    if (t.treeOnly) continue;
    out.push({ id: `mine_${id}_ore`, skill: 'mining', name: `Tier ${t.n} Ore`, level: t.level, seconds: 5 + k, xp: 30 + 20 * k, inputs: [], outputs: [{ item: `${id}_ore`, qty: 1 }] });
    out.push({ id: `smelt_${id}_bar`, skill: 'smithing', name: `Tier ${t.n} Bar`, level: t.level, seconds: 5 + k, xp: 22 + 14 * k, inputs: [{ item: `${id}_ore`, qty: 1 }, { item: 'coal', qty: 3 }], outputs: [{ item: `${id}_bar`, qty: 1 }] });
    for (const [piece, label, offset, bars, steelXp] of PIECES) {
      out.push({ id: `smith_${id}_${piece}`, skill: 'smithing', name: `Tier ${t.n} ${label}`, level: t.level + offset, seconds: 6 + k + Math.floor(offset / 3), xp: Math.round(steelXp * (1 + 0.6 * k)), inputs: [{ item: `${id}_bar`, qty: bars }], outputs: [{ item: `${id}_${piece}`, qty: 1 }] });
    }
  }
  return out;
}
