// What each combat skill does per level (D22). Built from the constants so the text cannot drift from the rules.
import { ACCURACY_PAD, HP_PER_LEVEL, STRENGTH_PER_MAX_HIT } from './constants';

export const COMBAT_EFFECT: Record<string, string> = {
  attack: `Each level adds 1 to your accuracy rating (which starts at the level plus ${ACCURACY_PAD}).`,
  strength: `Every ${STRENGTH_PER_MAX_HIT} levels add 1 to your largest hit.`,
  defence: `Each level adds 1 to your defence rating (which starts at the level plus ${ACCURACY_PAD}).`,
  ranged: `Needs a bow and arrows. Each level adds 1 to your accuracy rating, and every ${STRENGTH_PER_MAX_HIT} levels add 1 to your largest hit.`,
  magic: `Needs a staff and runes. Each level adds 1 to your accuracy rating, and each new level can unlock a stronger spell.`,
  hitpoints: `Each level adds ${HP_PER_LEVEL} to your maximum hit points.`,
};
