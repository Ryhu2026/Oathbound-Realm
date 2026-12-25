import type { EquipmentSlot, Item } from '../data/items';

// How things look (D16): verbs on cards, which flat icon belongs to which action, item or skill.
// Icons are flat images made once from small 3D models (src/assets/icons). Anything without one yet
// shows a plain placeholder tile, so a missing icon is visible rather than broken.

/** The small word above an action's name on its card. */
export const VERB: Record<string, string> = { woodcutting: 'Chop', mining: 'Mine', smithing: 'Smith' };

/** Icon file (without .png) by action id. */
export const ACTION_ICON: Record<string, string> = {
  chop_normal_tree: 'tree',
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
  coal: 'coal',
  bronze_sword: 'sword',
  coins: 'coin',
};

/** Icon file by skill id (sidebar). */
export const SKILL_ICON: Record<string, string> = {
  woodcutting: 'tree',
  mining: 'copper',
  smithing: 'sword',
  attack: 'sword_silver',
  strength: 'arm',
  defence: 'shield',
  hitpoints: 'heart',
};

/** Icon file by page id, for pages that are not skills (D30). The Shop page does not exist yet; its icon is ready. */
export const PAGE_ICON: Record<string, string> = { bank: 'chest', shop: 'coin' };

/** Every icon file the game refers to, so the audit can check each exists. */
export const ALL_ICONS = [...new Set([...Object.values(ACTION_ICON), ...Object.values(ITEM_ICON), ...Object.values(SKILL_ICON), ...Object.values(PAGE_ICON)])];

/** An icon as HTML: the flat image, or a placeholder tile with the first letter when there is none yet. */
export function iconHtml(file: string | undefined, label: string, size: number, grey = false): string {
  const style = `width:${size}px;height:${size}px`;
  if (file) return `<img class="icon${grey ? ' grey' : ''}" src="icons/${file}.png" alt="" style="${style}">`;
  return `<span class="icon ph${grey ? ' grey' : ''}" style="${style};font-size:${Math.round(size * 0.5)}px">${label.slice(0, 1)}</span>`;
}

/** Equipment stats as text, always all four so nothing is hidden (D19): "damage +2 · accuracy +4 · defence +0 · reduction 0% · 2.4 s". */
export function gearText(it: Item): string {
  const e = it.equipment;
  if (!e) return '';
  const st = e.stats;
  return `damage +${st.damage} · accuracy +${st.accuracy} · defence +${st.defence} · reduction ${st.reduction}%${e.slot === 'weapon' ? ` · ${e.speedSeconds} s` : ''}`;
}

/** Display name of each equipment slot (D20). */
export const SLOT_NAME: Record<EquipmentSlot, string> = {
  helmet: 'Helmet', cape: 'Cape', amulet: 'Amulet', weapon: 'Weapon', body: 'Body', shield: 'Shield', legs: 'Legs', gloves: 'Gloves', boots: 'Boots', ring: 'Ring',
};

/** Where each slot sits on the Equipment page: three columns, as on Melvor's page. null is an empty cell. Every slot appears once. */
export const EQUIPMENT_LAYOUT: readonly (readonly (EquipmentSlot | null)[])[] = [
  [null, 'helmet', null],
  ['cape', 'amulet', null],
  ['weapon', 'body', 'shield'],
  [null, 'legs', null],
  ['gloves', 'boots', 'ring'],
];
