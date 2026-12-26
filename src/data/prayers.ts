// Prayers (COMBAT.md, D50). The list and levels follow the Old School RuneScape prayer list the designer pointed to;
// the percentages and drain values are copied from it and are placeholders until the balance pass (D6).
// A prayer drains prayer points while its character is in a fight; points are refilled by offering bones.

/** What a prayer does. Boosts are percent of the skill level; the others are described next to each field. */
export interface PrayerEffects {
  attack?: number;
  strength?: number;
  defence?: number;
  /** Ranged attack and Ranged strength: no Ranged skill yet, so it has no effect until Batch 9. */
  ranged?: number;
  /** Magic attack and defence: no Magic skill yet. */
  magic?: number;
  /** Hit point regeneration takes this fraction of the usual interval (Rapid Heal). */
  regen?: number;
  /** Heals REDEMPTION_HEAL of maximum hit points when a hit leaves you low, then empties the prayer points. */
  redemption?: true;
  /** Effects the game has no mechanic for yet (protect from a style, keep an item, restore, preserve, retribution, smite). */
  later?: true;
}

export interface Prayer {
  id: string;
  name: string;
  /** Prayer level needed. */
  level: number;
  /** OSRS drain effect: PRAYER_DRAIN_UNIT_SECONDS / drain seconds per prayer point. */
  drain: number;
  effects: PrayerEffects;
  /** Prayers that share a group cannot be on together. */
  groups: readonly string[];
  /** One line shown on the Prayer page. */
  text: string;
}

const P = (id: string, name: string, level: number, drain: number, effects: PrayerEffects, groups: readonly string[], text: string): Prayer => ({ id, name, level, drain, effects, groups, text });

export const PRAYERS: readonly Prayer[] = [
  P('thick_skin', 'Thick Skin', 1, 1, { defence: 5 }, ['defence'], '+5% Defence'),
  P('burst_of_strength', 'Burst of Strength', 4, 1, { strength: 5 }, ['strength'], '+5% Strength'),
  P('clarity_of_thought', 'Clarity of Thought', 7, 1, { attack: 5 }, ['attack'], '+5% Attack'),
  P('sharp_eye', 'Sharp Eye', 8, 1, { ranged: 5 }, ['ranged'], '+5% Ranged attack and strength'),
  P('mystic_will', 'Mystic Will', 9, 1, { magic: 5 }, ['magic'], '+5% Magic attack and defence'),
  P('rock_skin', 'Rock Skin', 10, 6, { defence: 10 }, ['defence'], '+10% Defence'),
  P('superhuman_strength', 'Superhuman Strength', 13, 6, { strength: 10 }, ['strength'], '+10% Strength'),
  P('improved_reflexes', 'Improved Reflexes', 16, 6, { attack: 10 }, ['attack'], '+10% Attack'),
  P('rapid_restore', 'Rapid Restore', 19, 1, { later: true }, [], 'Faster restore of skills other than Hitpoints and Prayer'),
  P('rapid_heal', 'Rapid Heal', 22, 2, { regen: 0.5 }, [], 'Hit points regenerate twice as fast'),
  P('protect_item', 'Protect Item', 25, 2, { later: true }, [], 'Keep one extra item on defeat'),
  P('hawk_eye', 'Hawk Eye', 26, 6, { ranged: 10 }, ['ranged'], '+10% Ranged attack and strength'),
  P('mystic_lore', 'Mystic Lore', 27, 6, { magic: 10 }, ['magic'], '+10% Magic attack and defence, +1% Magic damage'),
  P('steel_skin', 'Steel Skin', 28, 12, { defence: 15 }, ['defence'], '+15% Defence'),
  P('ultimate_strength', 'Ultimate Strength', 31, 12, { strength: 15 }, ['strength'], '+15% Strength'),
  P('incredible_reflexes', 'Incredible Reflexes', 34, 12, { attack: 15 }, ['attack'], '+15% Attack'),
  P('protect_from_magic', 'Protect from Magic', 37, 12, { later: true }, ['overhead'], 'Blocks Magic attacks'),
  P('protect_from_missiles', 'Protect from Missiles', 40, 12, { later: true }, ['overhead'], 'Blocks Ranged attacks'),
  P('protect_from_melee', 'Protect from Melee', 43, 12, { later: true }, ['overhead'], 'Blocks Melee attacks'),
  P('eagle_eye', 'Eagle Eye', 44, 12, { ranged: 15 }, ['ranged'], '+15% Ranged attack and strength'),
  P('mystic_might', 'Mystic Might', 45, 12, { magic: 15 }, ['magic'], '+15% Magic attack and defence, +2% Magic damage'),
  P('retribution', 'Retribution', 46, 3, { later: true }, ['overhead'], 'On defeat, damages the enemy'),
  P('redemption', 'Redemption', 49, 6, { redemption: true }, ['overhead'], 'Heals when hit points run low, then empties the prayer points'),
  P('smite', 'Smite', 52, 18, { later: true }, ['overhead'], 'Drains the enemy\'s prayer points'),
  P('preserve', 'Preserve', 55, 2, { later: true }, [], 'Boosted stats last longer'),
  P('chivalry', 'Chivalry', 60, 12, { attack: 15, strength: 18, defence: 20 }, ['attack', 'strength', 'defence'], '+15% Attack, +18% Strength, +20% Defence'),
  P('deadeye', 'Deadeye', 62, 12, { ranged: 18, defence: 5 }, ['ranged', 'defence'], '+18% Ranged attack and strength, +5% Defence'),
  P('mystic_vigour', 'Mystic Vigour', 63, 12, { magic: 18, defence: 5 }, ['magic', 'defence'], '+18% Magic attack and defence, +5% Defence, +3% Magic damage'),
  P('piety', 'Piety', 70, 24, { attack: 20, strength: 23, defence: 25 }, ['attack', 'strength', 'defence'], '+20% Attack, +23% Strength, +25% Defence'),
  P('rigour', 'Rigour', 74, 24, { ranged: 23, defence: 25 }, ['ranged', 'defence'], '+20% Ranged attack, +23% Ranged strength, +25% Defence'),
  P('augury', 'Augury', 77, 24, { magic: 25, defence: 25 }, ['magic', 'defence'], '+25% Magic attack and defence, +25% Defence, +4% Magic damage'),
  P('zeal', 'Zeal', 84, 24, { attack: 25, strength: 28, defence: 25 }, ['attack', 'strength', 'defence'], '+25% Attack, +28% Strength, +25% Defence'),
];

export const PRAYER_BY_ID: Record<string, Prayer> = Object.fromEntries(PRAYERS.map((p) => [p.id, p]));

/** Does the game have a mechanic for this prayer yet? Ranged and Magic boosts wait for those styles (Batch 9); `later` effects have none. */
export const prayerWorks = (p: Prayer): boolean => !p.effects.later && p.effects.ranged === undefined && p.effects.magic === undefined;

/** What one bone offered or buried is worth. Only plain Bones exist so far; other bones are in the backlog. */
export const BONES: Record<string, { points: number }> = {
  bones: { points: 2 },
};
