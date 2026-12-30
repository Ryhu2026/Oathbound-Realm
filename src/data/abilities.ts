// Active abilities (COMBAT.md). They need an active session and never fire offline (D7, D9, D14).

export type AbilityEffect = 'power_strike' | 'second_wind';

/** How an ability is earned (D49): an Attack level, a Shop price, or a drop (no source yet). */
export type AbilityUnlock = { kind: 'attack'; level: number } | { kind: 'shop'; price: number } | { kind: 'drop' };

/** How many abilities a character's bar holds (D49). */
export const ABILITY_BAR_SLOTS = 3;

/** When an ability takes effect (D99): an offensive one arms the next swing, shot or cast; a defensive one works the moment it is used. */
export type AbilityKind = 'offensive' | 'defensive';

export interface Ability {
  id: string;
  name: string;
  effect: AbilityEffect;
  kind: AbilityKind;
  cooldownSeconds: number;
  /** power_strike: how many of the monster's next attacks are delayed. second_wind: fraction of maximum hit points healed. */
  amount: number;
  description: string;
  unlock: AbilityUnlock;
}

export const ABILITIES: readonly Ability[] = [
  { id: 'power_strike', name: 'Power Strike', effect: 'power_strike', kind: 'offensive', cooldownSeconds: 30, amount: 2, description: 'Arms your next swing: when it lands it staggers the monster, delaying each of its next two attacks. It does its normal damage', unlock: { kind: 'attack', level: 1 } },
  { id: 'second_wind', name: 'Second Wind', effect: 'second_wind', kind: 'defensive', cooldownSeconds: 45, amount: 0.15, description: 'Heals 15% of your maximum hit points at once, and clears anything harmful on you. It costs no food', unlock: { kind: 'attack', level: 5 } },
];

/** The text for an ability's kind, shown with its description (D99). */
export const kindText = (k: AbilityKind): string => (k === 'offensive' ? 'Offensive: arms your next attack' : 'Defensive: works at once');

/** The text for an unlock rule, shown on the bar editor and the Shop. */
export const unlockText = (u: AbilityUnlock): string => (u.kind === 'attack' ? `Attack level ${u.level}` : u.kind === 'shop' ? `Shop, ${u.price} coins` : 'Dropped by a boss');

export const ABILITY_BY_ID: Record<string, Ability> = Object.fromEntries(ABILITIES.map((a) => [a.id, a]));
