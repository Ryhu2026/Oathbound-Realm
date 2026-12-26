// Combat areas (COMBAT.md): each monster belongs to one area, and the Adventure page lists them by area (D15, D20).
// The four areas and their monsters come from the designer's area table (D44). Each ends in a mini-boss in the boss slot.

export type Difficulty = 'Easy' | 'Normal' | 'Hard';

export interface Area {
  id: string;
  name: string;
  /** One or two difficulties: the easiest and, when different, the hardest monster in it (shown as badges). */
  difficulty: readonly Difficulty[];
  /** Combat level a character needs to fight here (D27). Fights already begun are not interrupted. */
  requiredCombatLevel: number;
  monsters: readonly string[];
  /** The area's boss slot: id of a monster with a `boss` flag, listed apart from the ordinary monsters (D36). Each of the four areas has a mini-boss here (D44). */
  boss?: string;
}

export const AREAS: readonly Area[] = [
  { id: 'sunlit_commons', name: 'Sunlit Commons', difficulty: ['Easy'], requiredCombatLevel: 1, monsters: ['chicken', 'duck', 'cow', 'farm_hand'], boss: 'master_farmer' },
  { id: 'weeping_barrows', name: 'Weeping Barrows', difficulty: ['Easy', 'Normal'], requiredCombatLevel: 10, monsters: ['rat', 'skeleton', 'zombie', 'ghost', 'spectre'], boss: 'necromancer' },
  { id: 'soot_choked_grotto', name: 'Soot-Choked Grotto', difficulty: ['Normal', 'Hard'], requiredCombatLevel: 22, monsters: ['tunnel_rat', 'cave_goblin', 'hobgoblin', 'stone_ogre', 'deep_troll'], boss: 'cavern_wyrm' },
  { id: 'harrowfen_reedlands', name: 'Harrowfen Reedlands', difficulty: ['Hard'], requiredCombatLevel: 40, monsters: ['mire_crab', 'bog_toad', 'reed_stalker', 'drowned_pikeman', 'fen_hag'], boss: 'swamp_hydra' },
];

/** The area a monster lives in (every monster is in exactly one, D15). */
export const areaOfMonster = (monsterId: string): Area | undefined => AREAS.find((a) => a.monsters.includes(monsterId) || a.boss === monsterId);

export const AREA_BY_ID: Record<string, Area> = Object.fromEntries(AREAS.map((a) => [a.id, a]));

/**
 * The tabs along the top of the Adventure page (D20). Only Combat Areas exists. Slayer Areas, Dungeons and Strongholds
 * are expected later: add a row here and a case in `renderCombatTab` (src/ui/main.ts); nothing else changes.
 */
export const COMBAT_TABS: readonly { id: string; label: string }[] = [{ id: 'combat_areas', label: 'Combat Areas' },
  { id: 'slayer_areas', label: 'Slayer Areas' },
  { id: 'dungeons', label: 'Dungeons' },
  { id: 'strongholds', label: 'Strongholds' },
];
