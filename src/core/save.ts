// Saving and loading (D2). Versioned JSON; each migration lifts a save one version.
// The export string doubles as the run export the designer can paste back (PLAYBOOK 3.7).
import { statsFromCharacters } from './stats';
import { HP_PER_LEVEL, SAVE_VERSION, START_HITPOINTS_LEVEL } from '../data/constants';
import { EQUIPMENT_SLOTS } from '../data/items';
import { MONSTERS } from '../data/monsters';
import { totalXpForLevel } from './xp';
import type { GameState } from './state';

type Migration = (old: any) => any;

/** MIGRATIONS[n] turns a version-n save into a version-(n+1) save. */
const MIGRATIONS: Record<number, Migration> = {
  // Version 2 adds combat: combat skills, hit points, equipment, fight state (D14).
  1: (old) => {
    for (const ch of old.characters) {
      for (const id of ['attack', 'strength', 'defence']) ch.skillXp[id] ??= 0;
      ch.skillXp.hitpoints ??= totalXpForLevel(START_HITPOINTS_LEVEL);
      ch.hp = START_HITPOINTS_LEVEL * HP_PER_LEVEL;
      ch.equipment = Object.fromEntries(EQUIPMENT_SLOTS.map((s) => [s, null]));
      ch.combat = null;
      ch.regenMs = 0;
      ch.abilityCdMs = {};
      ch.log = [];
    }
    old.version = 2;
    return old;
  },
  // Version 3 replaces the single armor slot with the full slot list (D20). Nothing could be worn in the armor slot yet, but
  // anything that was is returned to the bank so no item is lost.
  2: (old) => {
    for (const ch of old.characters) {
      const worn = ch.equipment?.armor;
      if (worn) old.account.bank[worn] = (old.account.bank[worn] ?? 0) + 1;
      const next: Record<string, string | null> = {};
      for (const slot of EQUIPMENT_SLOTS) next[slot] = ch.equipment?.[slot] ?? null;
      ch.equipment = next;
    }
    old.version = 3;
    return old;
  },
  // Version 4 adds the loot window (D21).
  3: (old) => {
    for (const ch of old.characters) ch.loot = [];
    old.version = 4;
    return old;
  },
  // Version 5 adds the per-monster kill counts (D27).
  4: (old) => {
    old.account.kills = {};
    old.version = 5;
    return old;
  },
  // Version 6 adds the goals reached (D28).
  5: (old) => {
    old.account.goals = [];
    old.version = 6;
    return old;
  },
  // Version 7 adds each character's food slot (D34).
  6: (old) => {
    for (const c of old.characters) c.food = null;
    old.version = 7;
    return old;
  },
  // Version 8 adds the loot log (D37).
  7: (old) => {
    for (const c of old.characters) c.lootLog = [];
    old.version = 8;
    return old;
  },
  // Version 9 adds the statistics, started from the characters' XP (D40).
  8: (old) => {
    old.account.stats = statsFromCharacters(old);
    old.version = 9;
    return old;
  },
  // Version 10 replaces the three Bank upgrades with one repeatable Bank Slot row, keeping the same number of slots (D41).
  9: (old) => {
    const slots: Record<string, number> = { bank_1: 10, bank_2: 10, bank_3: 20 };
    const kept: string[] = [];
    let extra = 0;
    for (const id of old.account.unlocks as string[]) {
      if (id in slots) extra += slots[id];
      else kept.push(id);
    }
    for (let i = 0; i < extra; i++) kept.push('bank_slot');
    old.account.unlocks = kept;
    old.version = 10;
    return old;
  },
  // Version 11 replaces the placeholder monsters with the four named areas (D44): Wolf Meat becomes Beef, a fight against a monster
  // that no longer exists ends, and kill counts of removed monsters are dropped.
  10: (old) => {
    const known = new Set(MONSTERS.map((m) => m.id));
    const ren = (id: string) => (id === 'wolf_meat' ? 'beef' : id);
    const bank: Record<string, number> = {};
    for (const [id, n] of Object.entries(old.account.bank as Record<string, number>)) bank[ren(id)] = (bank[ren(id)] ?? 0) + n;
    old.account.bank = bank;
    const kills: Record<string, number> = {};
    for (const [id, n] of Object.entries(old.account.kills as Record<string, number>)) if (known.has(id)) kills[id] = n;
    old.account.kills = kills;
    for (const c of old.characters) {
      if (c.combat && !known.has(c.combat.monsterId)) c.combat = null;
      if (c.food) c.food = ren(c.food);
      for (const l of c.loot) l.item = ren(l.item);
      for (const l of c.lootLog) l.item = ren(l.item);
      for (const slot of Object.keys(c.equipment)) if (c.equipment[slot]) c.equipment[slot] = ren(c.equipment[slot]);
    }
    old.version = 11;
    return old;
  },
  // Version 12 adds the ability bar; null keeps the old behaviour of showing the unlocked abilities (D49).
  11: (old) => {
    for (const c of old.characters) c.abilityBar = null;
    old.version = 12;
    return old;
  },
  // Version 13 adds the Prayer skill: no prayers on, one point (the most a level 1 Prayer holds) (D50).
  12: (old) => {
    for (const c of old.characters) {
      c.skillXp.prayer = 0;
      c.prayers = [];
      c.prayerPoints = 1;
      c.prayerMs = 0;
    }
    old.version = 13;
    return old;
  },
  // Version 14 adds the Farming skill and three empty plots (D54).
  13: (old) => {
    for (const c of old.characters) c.skillXp.farming = 0;
    old.account.farm = Array.from({ length: 3 }, () => ({ seed: null, growMs: 0, watered: false }));
    old.version = 14;
    return old;
  },
  14: (old) => {
    for (const c of old.characters) {
      c.skillXp.ranged = 0;
      c.skillXp.magic = 0;
      c.ammo = null;
      c.spell = null;
    }
    old.version = 15;
    return old;
  },
  15: (old) => {
    for (const c of old.characters) c.focus = 'all';
    old.version = 16;
    return old;
  },
  // Version 17 replaces Longer Rest I and II with one repeatable Longer Rest row of +2 hours, at most 4 times (D63).
  // I was +4 hours (2 purchases) and II +8 more, which now caps at the 4 purchases the row allows.
  16: (old) => {
    const kept: string[] = [];
    let bought = 0;
    for (const id of old.account.unlocks as string[]) {
      if (id === 'rest_1') bought += 2;
      else if (id === 'rest_2') bought += 4;
      else kept.push(id);
    }
    for (let i = 0; i < Math.min(4, bought); i++) kept.push('rest');
    old.account.unlocks = kept;
    old.version = 17;
    return old;
  },
  // Version 18 adds the Crafting skill, at level 1 for every character (D64).
  17: (old) => {
    for (const c of old.characters) c.skillXp.crafting = 0;
    old.version = 18;
    return old;
  },
  // Version 19 adds the stagger a running fight owes the monster (D99); an old fight owes none.
  18: (old) => {
    for (const c of old.characters) if (c.combat) c.combat.stagger = 0;
    old.version = 19;
    return old;
  },
  // Version 20 adds the harmful effects a fight can put on a character (D105).
  19: (old) => {
    for (const c of old.characters) if (c.combat) c.combat.effects = [];
    old.version = 20;
    return old;
  },
  // Version 21: the three meats that drop become raw ingredients, each with a cooked version that is the food (D109).
  // The raw items keep the hoard, and a food slot pointing at one is emptied, since raw meat can no longer be eaten.
  20: (old) => {
    const RAW: Record<string, string> = { beef: 'raw_beef', rat_meat: 'raw_rat_meat', crab_meat: 'raw_crab_meat' };
    const ren = (id: string) => RAW[id] ?? id;
    const bank: Record<string, number> = {};
    for (const [id, n] of Object.entries(old.account.bank as Record<string, number>)) bank[ren(id)] = (bank[ren(id)] ?? 0) + n;
    old.account.bank = bank;
    for (const c of old.characters) {
      if (c.food && RAW[c.food]) c.food = null;
      for (const l of c.loot) l.item = ren(l.item);
      for (const l of c.lootLog) l.item = ren(l.item);
    }
    old.version = 21;
    return old;
  },
  // Version 22 adds the log a character burns as cooking fuel; nobody is burning one yet (D110).
  21: (old) => {
    for (const c of old.characters) c.fuel = null;
    old.version = 22;
    return old;
  },
};

export function serialize(state: GameState): string {
  return JSON.stringify(state);
}

export function deserialize(text: string): GameState {
  let data = JSON.parse(text);
  if (typeof data?.version !== 'number') throw new Error('not a save');
  if (data.version > SAVE_VERSION) throw new Error(`save is from a newer version (${data.version})`);
  while (data.version < SAVE_VERSION) {
    const migrate = MIGRATIONS[data.version];
    if (!migrate) throw new Error(`no migration from version ${data.version}`);
    data = migrate(data);
  }
  return data as GameState;
}

export function exportString(state: GameState): string {
  return btoa(unescape(encodeURIComponent(serialize(state))));
}

export function importString(text: string): GameState {
  return deserialize(decodeURIComponent(escape(atob(text.trim()))));
}
