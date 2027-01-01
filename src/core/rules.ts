// Derived numbers: baseline constants plus whatever the account has unlocked (D1, D3).
import { ABILITIES, ABILITY_BAR_SLOTS, ABILITY_BY_ID, type Ability } from '../data/abilities';
import { PRAYER_BY_ID, prayerWorks, type Prayer } from '../data/prayers';
import { TRAINING_POOL, DEFENCE_WEAK_SHARE, PRAYER_DRAIN_UNIT_SECONDS, REGEN_INTERVAL_SECONDS, ACCURACY_PAD, BOSS_ACTIVE_KILLS, BASE_BANK_SLOTS, DAMAGE_REDUCTION_CAP, COMBAT_LEVEL_BASE_WEIGHT, COMBAT_LEVEL_MELEE_WEIGHT, BASE_CHARACTER_SLOTS, BASE_OFFLINE_HOURS, OFFLINE_SHARE, OFFLINE_SHARE_CAP, DEV_SAVE_KEY, HP_PER_LEVEL, SAVE_KEY, STRENGTH_PER_MAX_HIT, UNARMED_SPEED_SECONDS } from '../data/constants';
import { ITEMS, ITEM_BY_ID, ARMOUR_WEAKNESS, STYLE_OF_ATTACK, type ArmourClass, type AttackType, type CombatStyle, type EquipmentStats } from '../data/items';
import { SPELL_BY_ID, type Spell } from '../data/spells';
import { MONSTER_BY_ID, type Monster } from '../data/monsters';
import { EFFECT_BY_ID } from '../data/effects';
import { UNLOCK_BY_ID } from '../data/unlocks';
import { levelForXp } from './xp';
import type { Character, GameState } from './state';

export function offlineCapHours(state: GameState): number {
  let hours = BASE_OFFLINE_HOURS;
  for (const id of state.account.unlocks) hours += UNLOCK_BY_ID[id]?.offlineHours ?? 0;
  return hours;
}

/** What an hour away is worth against an hour played: the baseline share plus Shop rows, never past the cap (D103, D104). */
export function offlineShare(state: GameState): number {
  let share = OFFLINE_SHARE;
  for (const id of state.account.unlocks) share += UNLOCK_BY_ID[id]?.offlineShare ?? 0;
  return Math.min(share, OFFLINE_SHARE_CAP);
}

/** The logs that can be burned as cooking fuel, weakest first (D110). */
export const FUELS = ITEMS.filter((i) => i.fuel);

/**
 * What the character's chosen fuel multiplies a cook's XP by (D110). Fuel is never required: with none chosen, none
 * held, or a choice that is not a fuel, a cook gives its plain XP and burns nothing.
 */
export function fuelMultiplier(state: GameState, ch: Character): number {
  const f = ch.fuel ? ITEM_BY_ID[ch.fuel]?.fuel : undefined;
  return f && (state.account.bank[ch.fuel!] ?? 0) >= 1 ? f.xp : 1;
}

/** How many times the account bought a row (D41). */
export const ownedCount = (state: GameState, id: string): number => state.account.unlocks.filter((u) => u === id).length;

/** Item types the Bank can hold (D24). */
export function bankSlots(state: GameState): number {
  let slots = BASE_BANK_SLOTS;
  for (const id of state.account.unlocks) slots += UNLOCK_BY_ID[id]?.bankSlots ?? 0;
  return slots;
}

export function characterSlots(state: GameState): number {
  let slots = BASE_CHARACTER_SLOTS;
  for (const id of state.account.unlocks) slots += UNLOCK_BY_ID[id]?.characterSlots ?? 0;
  return slots;
}

/**
 * A session is active while the game is open and visible on a screen, whether or not the player clicks (D9).
 * `visibility` is the browser's document.visibilityState (the desktop app will pass the same for its window).
 */
export function sessionActive(visibility: string): boolean {
  return visibility === 'visible';
}

/** The browser save slot for a page path: the playtest page under /dev/ never shares the released page's save (D12). */
export function saveKeyFor(pathname: string): string {
  return pathname.includes('/dev/') ? DEV_SAVE_KEY : SAVE_KEY;
}

export function skillLevel(ch: Character, skillId: string): number {
  return levelForXp(ch.skillXp[skillId] ?? 0);
}

/** The most prayer points a character holds: the Prayer level (D50). */
export const maxPrayerPoints = (ch: Character): number => skillLevel(ch, 'prayer');

/** The prayers that are on and have a mechanic (D50). */
export function activePrayers(ch: Character): Prayer[] {
  return ch.prayers.map((id) => PRAYER_BY_ID[id]).filter((p): p is Prayer => !!p && prayerWorks(p));
}

/** A combat skill's level with the best prayer boost on it, rounded down (D50). */
export function boostedLevel(ch: Character, skillId: 'attack' | 'strength' | 'defence' | 'ranged' | 'magic'): number {
  const pct = Math.max(0, ...activePrayers(ch).map((p) => p.effects[skillId] ?? 0));
  return Math.floor((skillLevel(ch, skillId) * (100 + pct)) / 100);
}

/**
 * Levels a drain effect takes off the skill that sets the largest hit (D105). Only the damage side: a drain never
 * touches accuracy or defence, so Enfeeble, Blind and Addled cost a melee, ranged or magic character the same thing.
 */
export function drainedLevels(ch: Character, skillId: 'strength' | 'ranged' | 'magic'): number {
  let levels = 0;
  for (const e of ch.combat?.effects ?? []) {
    const fx = EFFECT_BY_ID[e.id];
    if (fx?.drains && STYLE_SKILLS[fx.drains].damage === skillId) levels += e.amount;
  }
  return levels;
}

/** The level that sets the largest hit: the prayer-boosted level less any drain, never below 1 (D105). */
export function damageLevel(ch: Character, skillId: 'strength' | 'ranged' | 'magic'): number {
  return Math.max(1, boostedLevel(ch, skillId) - drainedLevels(ch, skillId));
}

/** Milliseconds between hit point regenerations, shorter with Rapid Heal (D50). */
export function regenIntervalMs(ch: Character): number {
  const f = Math.min(1, ...activePrayers(ch).map((p) => p.effects.regen ?? 1));
  return Math.round(REGEN_INTERVAL_SECONDS * 1000 * f);
}

/** Prayer points lost per second by the prayers that are on (D50). */
export const prayerDrainPerSecond = (ch: Character): number => activePrayers(ch).reduce((a, p) => a + p.drain, 0) / PRAYER_DRAIN_UNIT_SECONDS;

/** Milliseconds between prayer points lost while a fight runs, or 0 when no prayer is on (D50). */
export const prayerIntervalMs = (ch: Character): number => (prayerDrainPerSecond(ch) > 0 ? Math.round(1000 / prayerDrainPerSecond(ch)) : 0);

export function maxHp(ch: Character): number {
  return skillLevel(ch, 'hitpoints') * HP_PER_LEVEL;
}

/** What the character's worn equipment adds up to (D19). */
export function equipmentTotals(ch: Character): EquipmentStats {
  const t: EquipmentStats = { damage: 0, accuracy: 0, defence: 0, reduction: 0 };
  for (const id of Object.values(ch.equipment)) {
    const st = id ? ITEM_BY_ID[id]?.equipment?.stats : undefined;
    if (!st) continue;
    t.damage += st.damage;
    t.accuracy += st.accuracy;
    t.defence += st.defence;
    t.reduction += st.reduction;
  }
  return t;
}

/** Percent of each monster hit that worn equipment takes off, at most DAMAGE_REDUCTION_CAP (D26). */
export function damageReduction(ch: Character): number {
  return Math.min(DAMAGE_REDUCTION_CAP, equipmentTotals(ch).reduction);
}

/** The damage left of a landed hit after reduction: never below 1 (D26). */
export function reducedDamage(ch: Character, dmg: number): number {
  return Math.max(1, Math.round((dmg * (100 - damageReduction(ch))) / 100));
}

/** The style the worn weapon fights in (D55): a bow is ranged, a staff is magic, anything else (or nothing) is melee. */
export function combatStyle(ch: Character): CombatStyle {
  const e = weaponOf(ch)?.equipment;
  return e?.slot === 'weapon' && e.style ? e.style : 'melee';
}

/** The kind of blow the worn weapon deals (D72): a sword slashes, a mace crushes, a dagger stabs, a bow is ranged, a staff is magic. With no weapon the fists crush. */
export function attackType(ch: Character): AttackType {
  const style = combatStyle(ch);
  if (style !== 'melee') return style;
  const e = weaponOf(ch)?.equipment;
  return e?.slot === 'weapon' && e.attack ? e.attack : 'crush';
}

/** A hit of the kind a monster is weak to does 1.25 times the damage (D72); every other kind does the normal damage. */
export const WEAKNESS_MULTIPLIER = 1.25;
export function weaknessMultiplier(ch: Character, m: Monster): number {
  return attackType(ch) === m.weakness ? WEAKNESS_MULTIPLIER : 1;
}

/** The skill whose level sets accuracy for a style, and the one that sets damage: Attack and Strength for melee, one skill for each of the others (D55). */
export const STYLE_SKILLS: Record<CombatStyle, { accuracy: 'attack' | 'ranged' | 'magic'; damage: 'strength' | 'ranged' | 'magic' }> = {
  melee: { accuracy: 'attack', damage: 'strength' },
  ranged: { accuracy: 'ranged', damage: 'ranged' },
  magic: { accuracy: 'magic', damage: 'magic' },
};

/** The skills each style trains by default, and the focus choices it offers besides 'all' (D57). Hitpoints is always trained, whatever the choice. */
export const STYLE_TRAINING: Record<CombatStyle, readonly string[]> = {
  melee: ['attack', 'strength', 'defence'],
  ranged: ['ranged', 'defence'],
  magic: ['magic', 'defence'],
};

/** Every value a character's focus can hold. */
export const FOCUS_CHOICES: readonly string[] = ['all', 'attack', 'strength', 'defence', 'ranged', 'magic'];

/**
 * The skills a kill trains and how many shares of the XP each gets (D57, D113). A kill is worth TRAINING_POOL shares
 * to every style: with focus 'all' they are split evenly between the style's skills, and with one skill chosen it
 * takes the lot, so choosing never costs XP and no style reaches 99 in a skill faster than another.
 * A focus that does not belong to the style worn (Attack with a bow) counts as 'all'.
 */
export function trainingSplit(ch: Character): { skills: string[]; share: number } {
  const all = STYLE_TRAINING[combatStyle(ch)];
  // D113: the pool is TRAINING_POOL shares whatever the style, so one skill takes the same time to 99 in all three.
  if (ch.focus !== 'all' && all.includes(ch.focus)) return { skills: [ch.focus], share: TRAINING_POOL };
  return { skills: [...all], share: TRAINING_POOL / all.length };
}

/** The spell a magic character will cast: the chosen one, if their Magic level allows it (D55). */
export function chosenSpell(ch: Character): Spell | undefined {
  const sp = ch.spell ? SPELL_BY_ID[ch.spell] : undefined;
  return sp && skillLevel(ch, 'magic') >= sp.level ? sp : undefined;
}

/** The arrows a ranged character will shoot, if the chosen item is really an arrow (D55). */
export function chosenAmmo(ch: Character) {
  const it = ch.ammo ? ITEM_BY_ID[ch.ammo] : undefined;
  return it?.ammo ? it : undefined;
}

/** Attacks the Bank can still pay for with the chosen arrows or spell (D55): null for melee, which needs nothing. */
export function suppliesLeft(state: GameState, ch: Character): number | null {
  const style = combatStyle(ch);
  if (style === 'melee') return null;
  const bank = state.account.bank;
  if (style === 'ranged') {
    const a = chosenAmmo(ch);
    return a ? Math.max(0, bank[a.id] ?? 0) : 0;
  }
  const sp = chosenSpell(ch);
  if (!sp) return 0;
  return Math.max(0, Math.min(...sp.cost.map((c) => Math.floor((bank[c.item] ?? 0) / c.qty))));
}

/** Accuracy rating: the style's accuracy skill level + ACCURACY_PAD + the accuracy of worn equipment (D19, D55). */
export function accuracyRating(ch: Character): number {
  return boostedLevel(ch, STYLE_SKILLS[combatStyle(ch)].accuracy) + ACCURACY_PAD + equipmentTotals(ch).accuracy;
}

/**
 * How much of its defence a piece of armour brings against one kind of blow (D112): all of it, unless the blow is of
 * the style its class is weak to, and then DEFENCE_WEAK_SHARE of it.
 */
export function defenceShare(armour: ArmourClass, against: AttackType): number {
  return ARMOUR_WEAKNESS[armour] === STYLE_OF_ATTACK[against] ? DEFENCE_WEAK_SHARE : 1;
}

/**
 * Defence rating against one kind of blow (D19, D112): Defence level + ACCURACY_PAD + what each worn piece brings
 * against that blow. Every piece in the game is melee armour today, so this is the old single rating against a sword
 * and a quarter of it against a spell; hide and robes will make the other two classes matter.
 */
export function defenceAgainst(ch: Character, against: AttackType): number {
  let worn = 0;
  for (const id of Object.values(ch.equipment)) {
    const e = id ? ITEM_BY_ID[id]?.equipment : undefined;
    if (e && e.slot !== 'weapon') worn += e.stats.defence * defenceShare(e.armour, against);
  }
  return boostedLevel(ch, 'defence') + ACCURACY_PAD + worn;
}

/** Defence rating against an ordinary melee blow, which is what every monster deals today (D19, D112). */
export function defenceRating(ch: Character): number {
  return defenceAgainst(ch, 'slash');
}

/** Chance to hit: attacker's accuracy rating / (accuracy rating + defender's defence rating) (D14, D19). */
export function hitChance(accuracy: number, defence: number): number {
  return accuracy / (accuracy + defence);
}

/** The player's chance to hit a monster (D43, P33): a sure hit when the accuracy rating is above the monster's defence rating, otherwise the usual ratio. */
export function playerHitChance(ch: Character, monsterDefence: number): number {
  const acc = accuracyRating(ch);
  return acc > monsterDefence ? 1 : hitChance(acc, monsterDefence);
}

export function weaponOf(ch: Character) {
  const id = ch.equipment.weapon;
  return id ? ITEM_BY_ID[id] : undefined;
}

/**
 * Largest hit (D14, D19, D55). Melee and ranged: 1, plus one per STRENGTH_PER_MAX_HIT levels of the damage skill, plus the damage of worn equipment;
 * ranged adds the damage of the chosen arrow. Magic: the chosen spell's largest hit plus the damage of worn equipment (0 with no usable spell).
 */
export function playerMaxHit(ch: Character): number {
  const style = combatStyle(ch);
  if (style === 'magic') {
    const sp = chosenSpell(ch);
    return sp ? sp.maxHit + equipmentTotals(ch).damage : 0;
  }
  const arrow = style === 'ranged' ? (chosenAmmo(ch)?.ammo?.damage ?? 0) : 0;
  return 1 + Math.floor(damageLevel(ch, STYLE_SKILLS[style].damage) / STRENGTH_PER_MAX_HIT) + equipmentTotals(ch).damage + arrow;
}

/** The largest hit against a given monster (D72): the usual largest hit, times 1.25 when the worn weapon deals the kind the monster is weak to, rounded like a hit. */
export function playerMaxHitAgainst(ch: Character, m: Monster): number {
  return Math.round(playerMaxHit(ch) * weaknessMultiplier(ch, m));
}

export function playerAttackMs(ch: Character): number {
  const w = weaponOf(ch)?.equipment;
  return Math.round((w?.slot === 'weapon' ? w.speedSeconds : UNARMED_SPEED_SECONDS) * 1000);
}

/** A hit rolls 1 to the largest hit, so it averages (1 + largest) / 2. */
export function averageHit(maxHit: number): number {
  return (1 + maxHit) / 2;
}

/** Expected damage per second the character deals to a monster (hits and misses averaged, no abilities). */
export function playerDps(ch: Character, m: Monster): number {
  return (playerHitChance(ch, m.defence) * averageHit(playerMaxHit(ch)) * weaknessMultiplier(ch, m)) / (playerAttackMs(ch) / 1000);
}

/** Expected damage per second a monster deals to the character. */
export function monsterDps(ch: Character, m: Monster): number {
  return (hitChance(m.accuracy, defenceRating(ch)) * averageHit(m.maxHit)) / m.attackSeconds;
}

/** Is the ability usable by this character (D49)? Attack-level rules read the character; shop rules read the account. */
export function abilityUnlocked(state: GameState, ch: Character, ab: Ability): boolean {
  if (ab.unlock.kind === 'attack') return skillLevel(ch, 'attack') >= ab.unlock.level;
  if (ab.unlock.kind === 'shop') return state.account.unlocks.includes(`ability:${ab.id}`);
  return false;
}

/** The abilities on the bar, in key order: the chosen ones that are still unlocked, or the first unlocked ones when automatic (D49). */
export function barAbilities(state: GameState, ch: Character): Ability[] {
  const ok = (a: Ability) => abilityUnlocked(state, ch, a);
  if (ch.abilityBar === null) return ABILITIES.filter(ok).slice(0, ABILITY_BAR_SLOTS);
  return ch.abilityBar.map((id) => ABILITY_BY_ID[id]).filter((a): a is Ability => !!a && ok(a)).slice(0, ABILITY_BAR_SLOTS);
}

/** The XP one kill gives to each combat skill: the monster's own XP (D90; the D48 multiplier is gone). */
export const killXp = (m: Monster): number => m.xp;

/** Combat level: Defence and Hitpoints, plus the best of the three styles; Ranged and Magic count twice because one skill does the work of two (D55). */
export function combatLevel(ch: Character): number {
  const base = COMBAT_LEVEL_BASE_WEIGHT * (skillLevel(ch, 'defence') + skillLevel(ch, 'hitpoints'));
  const style = Math.max(skillLevel(ch, 'attack') + skillLevel(ch, 'strength'), 2 * skillLevel(ch, 'ranged'), 2 * skillLevel(ch, 'magic'));
  return Math.floor(base + COMBAT_LEVEL_MELEE_WEIGHT * style);
}

/** Whether the account has bought auto-eat (D34). */
export function autoEatUnlocked(state: GameState): boolean {
  return state.account.unlocks.some((id) => UNLOCK_BY_ID[id]?.autoEat);
}

/** Whether fighting this monster needs an active session: only a progress boss, and only until the account has beaten it BOSS_ACTIVE_KILLS times (D36, D4, D9). */
export function needsActivePlay(state: GameState, monsterId: string): boolean {
  const m = MONSTER_BY_ID[monsterId];
  return !!m?.boss?.progress && (state.account.kills[monsterId] ?? 0) < BOSS_ACTIVE_KILLS;
}
