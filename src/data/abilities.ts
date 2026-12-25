// Active abilities (COMBAT.md). They need an active session and never fire offline (D7, D9, D14).

export type AbilityEffect = 'power_strike' | 'second_wind';

export interface Ability {
  id: string;
  name: string;
  effect: AbilityEffect;
  cooldownSeconds: number;
  /** power_strike: damage multiplier of the next attack. second_wind: fraction of maximum hit points healed. */
  amount: number;
  description: string;
}

export const ABILITIES: readonly Ability[] = [
  { id: 'power_strike', name: 'Power Strike', effect: 'power_strike', cooldownSeconds: 14, amount: 3, description: 'Your next attack deals triple damage if it hits' },
  { id: 'second_wind', name: 'Second Wind', effect: 'second_wind', cooldownSeconds: 30, amount: 0.3, description: 'Heal 30% of maximum hit points' },
];

export const ABILITY_BY_ID: Record<string, Ability> = Object.fromEntries(ABILITIES.map((a) => [a.id, a]));
