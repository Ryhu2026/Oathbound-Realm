import { tierItems } from '../data/tiers';
import type { AttackType, EquipmentSlot, Item } from '../data/items';

// How things look (D16): verbs on cards, which flat icon belongs to which action, item or skill.
// Icons are flat images made once from small 3D models (src/assets/icons). Anything without one yet
// shows a plain placeholder tile, so a missing icon is visible rather than broken.

/** The small word above an action's name on its card. */
export const VERB: Record<string, string> = { woodcutting: 'Chop', mining: 'Mine', smithing: 'Smith', prayer: 'Bury', fishing: 'Fish', cooking: 'Cook', thieving: 'Steal', archaeology: 'Dig', farming: 'Farm', runecrafting: 'Craft', crafting: 'Craft' };

/** Icon file (without .png) by action id. */
export const ACTION_ICON: Record<string, string> = {
  chop_normal_tree: 'tree',
  craft_plank: 'plank',
  craft_oak_plank: 'oak_plank',
  craft_willow_plank: 'willow_plank',
  craft_amberwood_plank: 'amberwood_plank',
  craft_duskwood_plank: 'duskwood_plank',
  craft_elderwood_plank: 'elderwood_plank',
  craft_prismwood_plank: 'prismwood_plank',
  craft_aetherbark_plank: 'aetherbark_plank',
  chop_oak_tree: 'tree_oak',
  chop_willow_tree: 'tree_willow',
  chop_amberwood_tree: 'tree_amberwood',
  chop_duskwood_tree: 'tree_duskwood',
  chop_elderwood_tree: 'tree_elderwood',
  chop_prismwood_tree: 'tree_prismwood',
  chop_aetherbark_tree: 'tree_aetherbark',
  mine_copper: 'copper',
  mine_tin: 'tin',
  mine_iron: 'iron',
  mine_coal: 'coal',
  smith_bronze_sword: 'sword',
};

/** Icon file by item id. */
export const ITEM_ICON: Record<string, string> = {
  copper_ore: 'copper',
  tin_ore: 'tin',
  iron_ore: 'iron',
  silver_ore: 'silver_ore',
  gold_ore: 'gold_ore',
  coal: 'coal',
  mithril_ore: 'mithril_ore',
  adamantite_ore: 'adamantite_ore',
  oricalcum_ore: 'oricalcum_ore',
  titanite_ore: 'titanite_ore',
  cinderite_ore: 'cinderite_ore',
  bronze_sword: 'sword',
  bronze_dagger: 'bronze_dagger',
  bronze_mace: 'bronze_mace',
  coins: 'coin',
  normal_logs: 'logs',
  oak_logs: 'logs_oak',
  willow_logs: 'logs_willow',
  amberwood_logs: 'logs_amberwood',
  duskwood_logs: 'logs_duskwood',
  elderwood_logs: 'logs_elderwood',
  prismwood_logs: 'logs_prismwood',
  aetherbark_logs: 'logs_aetherbark',
  bones: 'bones',
  raw_rat_meat: 'rat_meat',
  cooked_rat_meat: 'cooked_rat_meat',
  bread: 'bread',
  raw_beef: 'wolf_meat',
  cooked_beef: 'cooked_beef',
  roast_boar: 'roast_boar',
  iron_sword: 'iron_sword',
  iron_dagger: 'iron_dagger',
  iron_mace: 'iron_mace',
  steel_sword: 'steel_sword',
  steel_dagger: 'steel_dagger',
  steel_mace: 'steel_mace',
  mithril_sword: 'mithril_sword',
  mithril_dagger: 'mithril_dagger',
  mithril_mace: 'mithril_mace',
  bronze_bar: 'bronze_bar',
  bronze_helmet: 'bronze_helmet',
  bronze_boots: 'bronze_boots',
  bronze_gloves: 'bronze_gloves',
  bronze_shield: 'bronze_shield',
  bronze_legs: 'bronze_legs',
  bronze_body: 'bronze_body',
  iron_bar: 'iron_bar',
  silver_bar: 'silver_bar',
  gold_bar: 'gold_bar',
  iron_helmet: 'iron_helmet',
  iron_boots: 'iron_boots',
  iron_gloves: 'iron_gloves',
  iron_shield: 'iron_shield',
  iron_legs: 'iron_legs',
  iron_body: 'iron_body',
  steel_bar: 'steel_bar',
  mithril_bar: 'mithril_bar',
  adamantite_bar: 'adamantite_bar',
  oricalcum_bar: 'oricalcum_bar',
  titanite_bar: 'titanite_bar',
  cinderite_bar: 'cinderite_bar',
  steel_helmet: 'steel_helmet',
  steel_boots: 'steel_boots',
  steel_gloves: 'steel_gloves',
  steel_shield: 'steel_shield',
  steel_legs: 'steel_legs',
  steel_body: 'steel_body',
  mithril_helmet: 'mithril_helmet',
  mithril_boots: 'mithril_boots',
  mithril_gloves: 'mithril_gloves',
  mithril_shield: 'mithril_shield',
  mithril_legs: 'mithril_legs',
  mithril_body: 'mithril_body',
  adamantite_sword: 'adamantite_sword',
  adamantite_dagger: 'adamantite_dagger',
  adamantite_mace: 'adamantite_mace',
  adamantite_helmet: 'adamantite_helmet',
  adamantite_boots: 'adamantite_boots',
  adamantite_gloves: 'adamantite_gloves',
  adamantite_shield: 'adamantite_shield',
  adamantite_legs: 'adamantite_legs',
  adamantite_body: 'adamantite_body',
  oricalcum_sword: 'oricalcum_sword',
  oricalcum_dagger: 'oricalcum_dagger',
  oricalcum_mace: 'oricalcum_mace',
  oricalcum_helmet: 'oricalcum_helmet',
  oricalcum_boots: 'oricalcum_boots',
  oricalcum_gloves: 'oricalcum_gloves',
  oricalcum_shield: 'oricalcum_shield',
  oricalcum_legs: 'oricalcum_legs',
  oricalcum_body: 'oricalcum_body',
  titanite_sword: 'titanite_sword',
  titanite_dagger: 'titanite_dagger',
  titanite_mace: 'titanite_mace',
  titanite_helmet: 'titanite_helmet',
  titanite_boots: 'titanite_boots',
  titanite_gloves: 'titanite_gloves',
  titanite_shield: 'titanite_shield',
  titanite_legs: 'titanite_legs',
  titanite_body: 'titanite_body',
  cinderite_sword: 'cinderite_sword',
  cinderite_dagger: 'cinderite_dagger',
  cinderite_mace: 'cinderite_mace',
  cinderite_helmet: 'cinderite_helmet',
  cinderite_boots: 'cinderite_boots',
  cinderite_gloves: 'cinderite_gloves',
  cinderite_shield: 'cinderite_shield',
  cinderite_legs: 'cinderite_legs',
  cinderite_body: 'cinderite_body',
  egg: 'egg',
  cave_mushroom: 'cave_mushroom',
  raw_crab_meat: 'crab_meat',
  cooked_crab_meat: 'cooked_crab_meat',
  feather: 'feather',
  cowhide: 'cowhide',
  leather: 'leather',
  plank: 'plank',
  oak_plank: 'oak_plank',
  willow_plank: 'willow_plank',
  amberwood_plank: 'amberwood_plank',
  duskwood_plank: 'duskwood_plank',
  elderwood_plank: 'elderwood_plank',
  prismwood_plank: 'prismwood_plank',
  aetherbark_plank: 'aetherbark_plank',
  silver_ring: 'silver_ring',
  silver_necklace: 'silver_necklace',
  silver_key: 'silver_key',
  grain: 'grain',
  seed_pouch: 'seed_pouch',
  tattered_cloth: 'tattered_cloth',
  ectoplasm: 'ectoplasm',
  tomb_key: 'tomb_key',
  ore_nugget: 'ore_nugget',
  crude_club: 'crude_club',
  chitin: 'chitin',
  swamp_herb: 'swamp_herb',
  poison_sac: 'poison_sac',
  fen_charm: 'fen_charm',
  shortbow: 'shortbow',
  longbow: 'longbow',
  composite_bow: 'composite_bow',
  apprentice_staff: 'apprentice_staff',
  mage_staff: 'mage_staff',
  battle_staff: 'battle_staff',
  bronze_arrow: 'bronze_arrow',
  iron_arrow: 'iron_arrow',
  steel_arrow: 'steel_arrow',
  relic_1_1: 'relic_1_1',
  relic_1_2: 'relic_1_2',
  relic_1_3: 'relic_1_3',
  relic_2_1: 'relic_2_1',
  relic_2_2: 'relic_2_2',
  relic_2_3: 'relic_2_3',
  relic_3_1: 'relic_3_1',
  relic_3_2: 'relic_3_2',
  relic_3_3: 'relic_3_3',
  relic_4_1: 'relic_4_1',
  relic_4_2: 'relic_4_2',
  relic_4_3: 'relic_4_3',
  rune_essence: 'rune_essence',
  air_rune: 'air_rune',
  water_rune: 'water_rune',
  earth_rune: 'earth_rune',
  fire_rune: 'fire_rune',
  raw_carp: 'raw_carp',
  cooked_carp: 'cooked_carp',
  raw_tench: 'raw_tench',
  cooked_tench: 'cooked_tench',
  raw_eel: 'raw_eel',
  cooked_eel: 'cooked_eel',
  raw_trout: 'raw_trout',
  cooked_trout: 'cooked_trout',
  raw_salmon: 'raw_salmon',
  cooked_salmon: 'cooked_salmon',
  raw_pike: 'raw_pike',
  cooked_pike: 'cooked_pike',
  raw_shrimp: 'raw_shrimp',
  cooked_shrimp: 'cooked_shrimp',
  raw_sardine: 'raw_sardine',
  cooked_sardine: 'cooked_sardine',
  raw_herring: 'raw_herring',
  cooked_herring: 'cooked_herring',
  raw_crab: 'raw_crab',
  cooked_crab: 'cooked_crab',
  raw_lobster: 'raw_lobster',
  cooked_lobster: 'cooked_lobster',
  raw_tuna: 'raw_tuna',
  cooked_tuna: 'cooked_tuna',
  raw_swordfish: 'raw_swordfish',
  cooked_swordfish: 'cooked_swordfish',
  raw_king_crab: 'raw_king_crab',
  cooked_king_crab: 'cooked_king_crab',
  raw_shark: 'raw_shark',
  cooked_shark: 'cooked_shark',
  // Placeholder tiers 4 to 8 (D59) are tinted from the steel set; see tiers.ts
  ...Object.fromEntries(tierItems().map((i) => [i.id, i.id])),
};

/** Icon file by skill id (sidebar). */
export const SKILL_ICON: Record<string, string> = {
  woodcutting: 'tree',
  mining: 'copper',
  smithing: 'skill_smithing',
  crafting: 'skill_crafting',
  attack: 'sword_silver',
  strength: 'arm',
  defence: 'shield',
  hitpoints: 'heart',
  fishing: 'skill_fishing',
  cooking: 'skill_cooking',
  thieving: 'skill_thieving',
  archaeology: 'skill_archaeology',
  farming: 'skill_farming',
  runecrafting: 'skill_runecrafting',
  ranged: 'skill_ranged',
  magic: 'skill_magic',
  prayer: 'skill_prayer',
};

/** Icon file by page id, for pages that are not skills (D30). The Shop page does not exist yet; its icon is ready. */
export const PAGE_ICON: Record<string, string> = {
  bank: 'chest', shop: 'coin', settings: 'page_settings', goals: 'page_goals', stats: 'page_stats', equipment: 'page_equipment', adventure: 'page_adventure',
};

/** Icon file by monster id (D38). */
export const MONSTER_ICON: Record<string, string> = {
  rat: 'rat', skeleton: 'skeleton', cave_goblin: 'goblin', stone_ogre: 'ogre', deep_troll: 'troll',
  chicken: 'chicken',
  duck: 'duck',
  cow: 'cow',
  farm_hand: 'farm_hand',
  master_farmer: 'master_farmer',
  zombie: 'zombie',
  ghost: 'ghost',
  spectre: 'spectre',
  necromancer: 'necromancer',
  tunnel_rat: 'tunnel_rat',
  hobgoblin: 'hobgoblin',
  cavern_wyrm: 'cavern_wyrm',
  mire_crab: 'mire_crab',
  bog_toad: 'bog_toad',
  reed_stalker: 'reed_stalker',
  drowned_pikeman: 'drowned_pikeman',
  fen_hag: 'fen_hag',
  swamp_hydra: 'swamp_hydra',
};

/**
 * Monsters and items that have no icon yet, on the designer's backlog (D44). The pages show a letter tile for them. When an icon is
 * drawn, add it to the map above and delete the id here; the audit fails if an id is in both or in neither.
 */
export const ICON_BACKLOG: readonly string[] = [];

/** Icon file by equipment slot: a plain silhouette shown while the slot is empty (D38). */
export const SLOT_ICON: Record<string, string> = {
  weapon: 'slot_weapon', shield: 'slot_shield', helmet: 'slot_helmet', body: 'slot_body', legs: 'slot_legs', boots: 'slot_boots', gloves: 'slot_gloves', cape: 'slot_cape', amulet: 'slot_amulet', ring: 'slot_ring', food: 'slot_food', ammo: 'slot_ammo',
};

/** The icon of each combat area (D89). */
export const AREA_ICON: Record<string, string> = { sunlit_commons: 'area_sunlit_commons', weeping_barrows: 'area_weeping_barrows', soot_choked_grotto: 'area_soot_choked_grotto', harrowfen_reedlands: 'area_harrowfen_reedlands' };

/** The icon of each Shop upgrade (D88): the Bank chest for a Bank slot, a moon for a longer rest, a heart for auto-eat, a hero head for a character slot. A plus badge is drawn over the ones that add a slot. */
export const SHOP_ICON: Record<string, string> = { bank_slot: 'chest', rest: 'shop_rest', auto_eat: 'heart', character_1: 'shop_character' };
export const SHOP_PLUS: readonly string[] = ['bank_slot', 'character_1'];

/** Every icon file the game refers to, so the audit can check each exists. */
export const ALL_ICONS = [...new Set([...Object.values(ACTION_ICON), ...Object.values(ITEM_ICON), ...Object.values(SKILL_ICON), ...Object.values(PAGE_ICON), ...Object.values(MONSTER_ICON), ...Object.values(SLOT_ICON), ...Object.values(SHOP_ICON), ...Object.values(AREA_ICON)])];

/** An icon as HTML: the flat image, or a placeholder tile with the first letter when there is none yet. */
export function iconHtml(file: string | undefined, label: string, size: number, grey = false): string {
  const style = `width:${size}px;height:${size}px`;
  if (file) return `<img class="icon${grey ? ' grey' : ''}" src="icons/${file}.png" alt="" style="${style}">`;
  return `<span class="icon ph${grey ? ' grey' : ''}" style="${style};font-size:${Math.round(size * 0.5)}px">${label.slice(0, 1)}</span>`;
}

/** Display name of each kind of attack (D72). */
export const ATTACK_NAME: Record<AttackType, string> = { slash: 'Slashing', crush: 'Crushing', stab: 'Stabbing', ranged: 'Ranged', magic: 'Magic' };

/** Equipment stats as text, always all four so nothing is hidden (D19): "damage +2 · accuracy +4 · defence +0 · reduction 0% · 2.4 s". */
export function gearText(it: Item): string {
  const e = it.equipment;
  if (!e) return '';
  const st = e.stats;
  return `damage +${st.damage} · accuracy +${st.accuracy} · defence +${st.defence} · reduction ${st.reduction}%${e.slot === 'weapon' ? ` · ${e.speedSeconds} s${e.attack ? ` · ${ATTACK_NAME[e.attack].toLowerCase()}` : e.style ? ` · ${ATTACK_NAME[e.style].toLowerCase()}` : ''}` : ''}`;
}

/** Display name of each equipment slot (D20). */
export const SLOT_NAME: Record<EquipmentSlot, string> = {
  helmet: 'Helmet', cape: 'Cape', amulet: 'Amulet', weapon: 'Weapon', body: 'Body', shield: 'Shield', legs: 'Legs', gloves: 'Gloves', boots: 'Boots', ring: 'Ring',
};

/** Where each slot sits on the Equipment page: three columns, as on Melvor's page. null is an empty cell. Every slot appears once. */
/** Two extra cells of the Equipment grid (D85), by "row,column": the food the character eats, above and to the right of the head, and the arrows, to the right of the amulet. They are not slots; they open the Food and the Arrows and spells tabs. */
export const EQUIPMENT_EXTRAS: Record<string, 'food' | 'ammo'> = { '0,2': 'food', '1,2': 'ammo' };

export const EQUIPMENT_LAYOUT: readonly (readonly (EquipmentSlot | null)[])[] = [
  [null, 'helmet', null],
  ['cape', 'amulet', null],
  ['weapon', 'body', 'shield'],
  [null, 'legs', null],
  ['gloves', 'boots', 'ring'],
];
