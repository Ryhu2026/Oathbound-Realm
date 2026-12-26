// Active abilities (COMBAT.md). They need an active session and never fire offline (D7, D9, D14).

export type AbilityEffect = 'power_strike' | 'second_wind';

/** How an ability is earned (D49): an Attack level, a Shop price, or a drop (no source yet). */
export type AbilityUnlock = { kind: 'attack'; level: number } | { kind: 'shop'; price: number } | { kind: 'drop' };

/** How many abilities a character's bar holds (D49). */
export const ABILITY_BAR_SLOTS = 3;

export interface Ability {
  id: string;
  name: string;
  effect: AbilityEffect;
  cooldownSeconds: number;
  /** power_strike: damage multiplier of the next attack. second_wind: fraction of maximum hit points healed. */
  amount: number;
  description: string;
  unlock: AbilityUnlock;
}

export const ABILITIES: readonly Ability[] = [
  { id: 'power_strike', name: 'Power Strike', effect: 'power_strike', cooldownSeconds: 14, amount: 3, description: 'Your next attack deals triple damage if it hits', unlock: { kind: 'attack', level: 1 } },
  { id: 'second_wind', name: 'Second Wind', effect: 'second_wind', cooldownSeconds: 30, amount: 0.3, description: 'Heal 30% of maximum hit points', unlock: { kind: 'attack', level: 5 } },
];

/** The text for an unlock rule, shown on the bar editor and the Shop. */
export const unlockText = (u: AbilityUnlock): string => (u.kind === 'attack' ? `Attack level ${u.level}` : u.kind === 'shop' ? `Shop, ${u.price} coins` : 'Dropped by a boss');

export const ABILITY_BY_ID: Record<string, Ability> = Object.fromEntries(ABILITIES.map((a) => [a.id, a]));
