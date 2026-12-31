// Harmful status effects a monster can put on a character during a fight (D105).
// They live on the fight, so stopping the fight, being defeated or the monster dying with you leaves you clean.
// All numbers are placeholders until the balance pass (D6).
import type { CombatStyle } from './items';

export interface StatusEffect {
  id: string;
  name: string;
  /** Milliseconds between this effect's ticks. */
  intervalMs: number;
  /** How many ticks it lasts; a fresh application refreshes it to this. */
  ticks: number;
  /** Damage rolled on each tick, on an effect that hurts. */
  damage?: { min: number; max: number };
  /** On a drain: the style whose damage level it takes levels off. How many is the monster's to say. */
  drains?: CombatStyle;
  /** Shown on the fight window and in the combat log. */
  description: string;
}

export const EFFECTS: readonly StatusEffect[] = [
  { id: 'poison', name: 'Poison', intervalMs: 3000, ticks: 10, damage: { min: 8, max: 15 }, description: 'Hurts you every 3 seconds for 10 ticks' },
  { id: 'toxic', name: 'Toxic', intervalMs: 2000, ticks: 15, damage: { min: 8, max: 15 }, description: 'A stronger poison: the same damage every 2 seconds, for 15 ticks' },
  { id: 'enfeeble', name: 'Enfeeble', intervalMs: 3000, ticks: 10, drains: 'melee', description: 'Takes levels off the Strength that sets your largest hit' },
  { id: 'blind', name: 'Blind', intervalMs: 3000, ticks: 10, drains: 'ranged', description: 'Takes levels off the Ranged that sets your largest hit' },
  { id: 'addled', name: 'Addled', intervalMs: 3000, ticks: 10, drains: 'magic', description: 'Takes levels off the Magic that sets your largest hit' },
];

export const EFFECT_BY_ID: Record<string, StatusEffect> = Object.fromEntries(EFFECTS.map((e) => [e.id, e]));

/** What an effect does, as one line for the document and the fight window. */
export const effectText = (e: StatusEffect): string =>
  e.damage ? `${e.damage.min} to ${e.damage.max} damage every ${e.intervalMs / 1000} s, ${e.ticks} ticks` : `-N ${e.drains} damage levels, ${e.ticks} ticks of ${e.intervalMs / 1000} s`;
