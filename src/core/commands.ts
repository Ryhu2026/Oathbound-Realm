// Everything a player (or the developer panel, or the simulator) can do to the state.
// The UI never changes state directly; it calls these (D2).
import { NAME_MAX_LENGTH } from '../data/constants';
import { ABILITY_BAR_SLOTS, ABILITY_BY_ID } from '../data/abilities';
import { ACTION_BY_ID } from '../data/actions';
import { EFFECT_BY_ID } from '../data/effects';
import { armMonster } from './combat';
import { ITEM_BY_ID, ITEMS, isSellable, weaponLevel, weaponSkill } from '../data/items';
import { SPELLS, SPELL_BY_ID } from '../data/spells';
import { SHOP_GEAR } from '../data/gear-shop';
import { eatOne } from './food';
import { UNLOCK_BY_ID, unlockPrice } from '../data/unlocks';
import { areaOfMonster } from '../data/areas';
import { MONSTER_BY_ID } from '../data/monsters';
import { say } from './combat';
import { SEED_BY_ITEM } from '../data/farming';
import { bankHasRoom, collectLoot as moveLoot } from './loot';
import { BONES, PRAYER_BY_ID, prayerWorks } from '../data/prayers';
import { maxPrayerPoints, prayerIntervalMs, barAbilities, abilityUnlocked, ownedCount, characterSlots, combatLevel, maxHp, playerAttackMs, skillLevel, combatStyle, chosenAmmo, chosenSpell, FOCUS_CHOICES } from './rules';
import { newCharacter, type Character, type GameState } from './state';

export type CommandResult = { ok: true } | { ok: false; reason: string };

/** A fight ends: whatever is still in the loot window is lost (D21). */
function endFight(ch: Character): void {
  if (ch.combat && ch.loot.length) say(ch, 'You stop fighting. The loot you had not collected is lost.');
  ch.combat = null;
  ch.loot = [];
}

export function startAction(state: GameState, charId: string, actionId: string): CommandResult {
  const ch = state.characters.find((c) => c.id === charId);
  const action = ACTION_BY_ID[actionId];
  if (!ch) return { ok: false, reason: 'no such character' };
  if (!action) return { ok: false, reason: 'no such action' };
  if (skillLevel(ch, action.skill) < action.level) return { ok: false, reason: 'level too low' };
  endFight(ch);
  ch.action = { actionId, progressMs: 0 };
  return { ok: true };
}

export function stopAction(state: GameState, charId: string): CommandResult {
  const ch = state.characters.find((c) => c.id === charId);
  if (!ch) return { ok: false, reason: 'no such character' };
  ch.action = null;
  endFight(ch);
  return { ok: true };
}

/** Collect everything in the loot window into the shared bank (D21). */
export function collectLoot(state: GameState, charId: string): CommandResult {
  const ch = state.characters.find((c) => c.id === charId);
  if (!ch) return { ok: false, reason: 'no such character' };
  if (ch.loot.length === 0) return { ok: false, reason: 'no loot to collect' };
  if (moveLoot(state, ch) === 0) return { ok: false, reason: 'the bank is full' };
  return { ok: true };
}

export function createCharacter(state: GameState, name: string): CommandResult {
  if (state.characters.length >= characterSlots(state)) return { ok: false, reason: 'no free character slot' };
  const clean = cleanName(name);
  if (!clean.ok) return clean;
  let n = state.characters.length + 1;
  while (state.characters.some((c) => c.id === `c${n}`)) n += 1; // ids are never reused while a character holds one (D35)
  state.characters.push(newCharacter(`c${n}`, clean.name));
  return { ok: true };
}

/** A name is trimmed and must be 1 to NAME_MAX_LENGTH characters (D35). */
function cleanName(name: string): { ok: true; name: string } | { ok: false; reason: string } {
  const t = name.trim().replace(/\s+/g, ' ');
  if (!t) return { ok: false, reason: 'the name is empty' };
  if (t.length > NAME_MAX_LENGTH) return { ok: false, reason: `the name is longer than ${NAME_MAX_LENGTH} letters` };
  return { ok: true, name: t };
}

/** Rename a character (D35). */
export function renameCharacter(state: GameState, charId: string, name: string): CommandResult {
  const ch = state.characters.find((c) => c.id === charId);
  if (!ch) return { ok: false, reason: 'no such character' };
  const clean = cleanName(name);
  if (!clean.ok) return clean;
  ch.name = clean.name;
  return { ok: true };
}

/** Delete a character for good. The player must type the exact name, and the last character cannot be deleted (D35). The Bank is shared, so nothing in it is lost. */
export function deleteCharacter(state: GameState, charId: string, typedName: string): CommandResult {
  const ch = state.characters.find((c) => c.id === charId);
  if (!ch) return { ok: false, reason: 'no such character' };
  if (state.characters.length <= 1) return { ok: false, reason: 'the last character cannot be deleted' };
  if (typedName !== ch.name) return { ok: false, reason: 'the typed name does not match' };
  state.characters = state.characters.filter((c) => c.id !== charId);
  return { ok: true };
}

/** Start fighting a monster. A character does one thing at a time, so this stops any skill action (D14). */
export function startFight(state: GameState, charId: string, monsterId: string): CommandResult {
  const ch = state.characters.find((c) => c.id === charId);
  const m = MONSTER_BY_ID[monsterId];
  if (!ch) return { ok: false, reason: 'no such character' };
  if (!m) return { ok: false, reason: 'no such monster' };
  const need = areaOfMonster(monsterId)?.requiredCombatLevel ?? 1;
  if (combatLevel(ch) < need) return { ok: false, reason: `combat level ${need} needed` };
  ch.action = null;
  ch.combat = { monsterId, monsterHp: m.hitpoints, playerMs: playerAttackMs(ch), monsterMs: 0, respawnMs: 0, powerStrike: false, stagger: 0, special: null, effects: [] };
  armMonster(state, ch.combat, m); // D106: the first attack is armed like every other, telegraph and all
  ch.log = [`You face a ${m.name}.`];
  return { ok: true };
}

/** Put on an item from the shared bank; what was worn goes back to the bank. */
export function equip(state: GameState, charId: string, itemId: string): CommandResult {
  const ch = state.characters.find((c) => c.id === charId);
  const item = ITEM_BY_ID[itemId];
  if (!ch) return { ok: false, reason: 'no such character' };
  if (!item?.equipment) return { ok: false, reason: 'not equipment' };
  if ((state.account.bank[itemId] ?? 0) < 1) return { ok: false, reason: 'not in the bank' };
  if (skillLevel(ch, weaponSkill(item)) < weaponLevel(item)) return { ok: false, reason: `needs ${weaponSkill(item)} level ${weaponLevel(item)}` };
  const old = ch.equipment[item.equipment.slot];
  state.account.bank[itemId] -= 1;
  if (old && !bankHasRoom(state, [{ item: old, qty: 1 }])) {
    state.account.bank[itemId] += 1;
    return { ok: false, reason: 'the bank is full' };
  }
  if (old) state.account.bank[old] = (state.account.bank[old] ?? 0) + 1;
  ch.equipment[item.equipment.slot] = itemId;
  chooseSupplies(state, ch);
  return { ok: true };
}

/** After a weapon change, pick the best arrows or the best spell the character can use if none is chosen yet (D55). The player can change it. */
function chooseSupplies(state: GameState, ch: Character): void {
  const style = combatStyle(ch);
  if (style === 'ranged' && !chosenAmmo(ch)) {
    const best = ITEMS.filter((i) => i.ammo && (state.account.bank[i.id] ?? 0) > 0).sort((a, b) => b.ammo!.damage - a.ammo!.damage)[0];
    if (best) ch.ammo = best.id;
  }
  if (style === 'magic' && !chosenSpell(ch)) {
    const best = SPELLS.filter((s) => skillLevel(ch, 'magic') >= s.level).sort((a, b) => b.level - a.level)[0];
    if (best) ch.spell = best.id;
  }
}

/** Choose the arrows a ranged weapon shoots; null clears them. Only arrows can be chosen (D55). */
export function setAmmo(state: GameState, charId: string, itemId: string | null): CommandResult {
  const ch = state.characters.find((c) => c.id === charId);
  if (!ch) return { ok: false, reason: 'no such character' };
  if (itemId !== null && !ITEM_BY_ID[itemId]?.ammo) return { ok: false, reason: 'those are not arrows' };
  ch.ammo = itemId;
  return { ok: true };
}

/** Choose the spell a magic weapon casts; null clears it. It needs the spell's Magic level (D55). */
export function setSpell(state: GameState, charId: string, spellId: string | null): CommandResult {
  const ch = state.characters.find((c) => c.id === charId);
  if (!ch) return { ok: false, reason: 'no such character' };
  if (spellId !== null) {
    const sp = SPELL_BY_ID[spellId];
    if (!sp) return { ok: false, reason: 'no such spell' };
    if (skillLevel(ch, 'magic') < sp.level) return { ok: false, reason: `needs Magic level ${sp.level}` };
  }
  ch.spell = spellId;
  return { ok: true };
}

/** Choose which combat skill a kill trains (D57): 'all' or one skill. Hitpoints is always trained. */
export function setFocus(state: GameState, charId: string, focus: string): CommandResult {
  const ch = state.characters.find((c) => c.id === charId);
  if (!ch) return { ok: false, reason: 'no such character' };
  if (!FOCUS_CHOICES.includes(focus)) return { ok: false, reason: 'no such skill to focus on' };
  ch.focus = focus;
  return { ok: true };
}

/** Choose the log this character burns while cooking, or null to cook bare (D110). Fuel is never required. */
export function setFuel(state: GameState, charId: string, itemId: string | null): CommandResult {
  const ch = state.characters.find((c) => c.id === charId);
  if (!ch) return { ok: false, reason: 'no such character' };
  if (itemId !== null && !ITEM_BY_ID[itemId]?.fuel) return { ok: false, reason: 'not a fuel' };
  ch.fuel = itemId;
  return { ok: true };
}

/** Buy a row of Shop gear for coins (D56): the coins leave the Bank and the goods arrive in it, or nothing happens. */
export function buyGear(state: GameState, itemId: string): CommandResult {
  const row = SHOP_GEAR.find((g) => g.item === itemId);
  if (!row) return { ok: false, reason: 'not for sale' };
  if ((state.account.bank.coins ?? 0) < row.price) return { ok: false, reason: 'not enough coins' };
  if (!bankHasRoom(state, [{ item: row.item, qty: row.qty }], [{ item: 'coins', qty: row.price }])) return { ok: false, reason: 'the Bank is full' };
  state.account.bank.coins -= row.price;
  state.account.bank[row.item] = (state.account.bank[row.item] ?? 0) + row.qty;
  return { ok: true };
}

export function unequip(state: GameState, charId: string, slot: string): CommandResult {
  const ch = state.characters.find((c) => c.id === charId);
  if (!ch) return { ok: false, reason: 'no such character' };
  const old = ch.equipment[slot];
  if (!old) return { ok: false, reason: 'nothing worn there' };
  if (!bankHasRoom(state, [{ item: old, qty: 1 }])) return { ok: false, reason: 'the bank is full' };
  state.account.bank[old] = (state.account.bank[old] ?? 0) + 1;
  ch.equipment[slot] = null;
  return { ok: true };
}

/** Sell items from the shared bank for coins at their value (D24). Currency and equipment being worn cannot be sold. */
export function sellItem(state: GameState, itemId: string, qty: number): CommandResult {
  const item = ITEM_BY_ID[itemId];
  if (!item) return { ok: false, reason: 'no such item' };
  if (!isSellable(item)) return { ok: false, reason: 'cannot be sold' };
  if (!Number.isInteger(qty) || qty < 1) return { ok: false, reason: 'nothing to sell' };
  const bank = state.account.bank;
  if ((bank[itemId] ?? 0) < qty) return { ok: false, reason: 'not enough in the bank' };
  const coins = qty * item.value;
  bank[itemId] -= qty;
  if (coins > 0 && !bankHasRoom(state, [{ item: 'coins', qty: coins }])) {
    bank[itemId] += qty;
    return { ok: false, reason: 'the bank is full' };
  }
  if (coins > 0) bank.coins = (bank.coins ?? 0) + coins;
  state.account.stats.coinsEarned += coins;
  return { ok: true };
}

/** Buy a Shop row with coins from the Bank (D32). One purchase per row; a row may need another first. */
export function buyUnlock(state: GameState, unlockId: string): CommandResult {
  const u = UNLOCK_BY_ID[unlockId];
  if (!u) return { ok: false, reason: 'no such upgrade' };
  const owned = ownedCount(state, u.id);
  if (owned > 0 && u.priceGrowth === undefined) return { ok: false, reason: 'already bought' };
  if (u.maxCount !== undefined && owned >= u.maxCount) return { ok: false, reason: 'all bought' };
  if (u.requires && !state.account.unlocks.includes(u.requires)) return { ok: false, reason: `needs ${UNLOCK_BY_ID[u.requires]?.name ?? u.requires} first` };
  const price = unlockPrice(u, owned);
  if ((state.account.bank.coins ?? 0) < price) return { ok: false, reason: 'not enough coins' };
  state.account.bank.coins -= price;
  state.account.unlocks.push(u.id);
  return { ok: true };
}

/** Buy a Shop ability for the whole account (D49). Only abilities whose rule is a Shop price can be bought. */
export function buyAbility(state: GameState, abilityId: string): CommandResult {
  const ab = ABILITY_BY_ID[abilityId];
  if (!ab || ab.unlock.kind !== 'shop') return { ok: false, reason: 'not for sale' };
  if (state.account.unlocks.includes(`ability:${ab.id}`)) return { ok: false, reason: 'already bought' };
  if ((state.account.bank.coins ?? 0) < ab.unlock.price) return { ok: false, reason: 'not enough coins' };
  state.account.bank.coins -= ab.unlock.price;
  state.account.unlocks.push(`ability:${ab.id}`);
  return { ok: true };
}

/** Put an unlocked ability in a bar slot, or empty the slot with null (D49). An ability may sit in one slot only. */
export function setAbilitySlot(state: GameState, charId: string, slot: number, abilityId: string | null): CommandResult {
  const ch = state.characters.find((c) => c.id === charId);
  if (!ch) return { ok: false, reason: 'no such character' };
  if (!Number.isInteger(slot) || slot < 0 || slot >= ABILITY_BAR_SLOTS) return { ok: false, reason: 'no such slot' };
  if (abilityId !== null) {
    const ab = ABILITY_BY_ID[abilityId];
    if (!ab) return { ok: false, reason: 'no such ability' };
    if (!abilityUnlocked(state, ch, ab)) return { ok: false, reason: 'not unlocked' };
  }
  const bar: (string | null)[] = Array.from({ length: ABILITY_BAR_SLOTS }, (_, i) => barAbilities(state, ch)[i]?.id ?? null);
  if (ch.abilityBar !== null) ch.abilityBar.forEach((id, i) => { if (i < ABILITY_BAR_SLOTS) bar[i] = id; });
  // An ability already in another slot swaps places with what this slot held.
  if (abilityId !== null) bar.forEach((id, i) => { if (id === abilityId) bar[i] = bar[slot]; });
  bar[slot] = abilityId;
  ch.abilityBar = bar.filter((id): id is string => id !== null);
  return { ok: true };
}

/** Switch a prayer on or off (D50). It needs the Prayer level, prayer points and a mechanic; it switches off any prayer in the same group. Works without an active session. */
export function setPrayer(state: GameState, charId: string, prayerId: string, on: boolean): CommandResult {
  const ch = state.characters.find((c) => c.id === charId);
  const p = PRAYER_BY_ID[prayerId];
  if (!ch) return { ok: false, reason: 'no such character' };
  if (!p) return { ok: false, reason: 'no such prayer' };
  if (!on) {
    ch.prayers = ch.prayers.filter((id) => id !== p.id);
    ch.prayerMs = prayerIntervalMs(ch);
    return { ok: true };
  }
  if (!prayerWorks(p)) return { ok: false, reason: 'it has no effect in the game yet' };
  if (skillLevel(ch, 'prayer') < p.level) return { ok: false, reason: `needs Prayer level ${p.level}` };
  if (ch.prayerPoints <= 0) return { ok: false, reason: 'no prayer points' };
  if (ch.prayers.includes(p.id)) return { ok: true };
  ch.prayers = ch.prayers.filter((id) => !PRAYER_BY_ID[id]?.groups.some((g) => p.groups.includes(g)));
  ch.prayers.push(p.id);
  ch.prayerMs = prayerIntervalMs(ch);
  return { ok: true };
}

/** Offer bones from the Bank at the altar: each refills prayer points, up to the most the Prayer level holds (D50). No XP; burying gives that. */
export function offerBones(state: GameState, charId: string, qty: number): CommandResult {
  const ch = state.characters.find((c) => c.id === charId);
  if (!ch) return { ok: false, reason: 'no such character' };
  if (!Number.isInteger(qty) || qty < 1) return { ok: false, reason: 'nothing to offer' };
  const room = maxPrayerPoints(ch) - ch.prayerPoints;
  if (room <= 0) return { ok: false, reason: 'prayer points are full' };
  const have = state.account.bank.bones ?? 0;
  if (have < 1) return { ok: false, reason: 'no bones' };
  const per = BONES.bones.points;
  const use = Math.min(qty, have, Math.ceil(room / per));
  state.account.bank.bones = have - use;
  ch.prayerPoints = Math.min(maxPrayerPoints(ch), ch.prayerPoints + use * per);
  return { ok: true };
}

/** Plant a seed from the Bank in an empty plot (D54). The character needs the seed's Farming level. */
export function plantSeed(state: GameState, charId: string, plotIndex: number, seedItem: string): CommandResult {
  const ch = state.characters.find((c) => c.id === charId);
  const plot = state.account.farm[plotIndex];
  const seed = SEED_BY_ITEM(seedItem);
  if (!ch) return { ok: false, reason: 'no such character' };
  if (!plot) return { ok: false, reason: 'no such plot' };
  if (!seed) return { ok: false, reason: 'not a seed' };
  if (plot.seed) return { ok: false, reason: 'the plot is not empty' };
  if (skillLevel(ch, 'farming') < seed.level) return { ok: false, reason: `needs Farming level ${seed.level}` };
  if ((state.account.bank[seed.item] ?? 0) < 1) return { ok: false, reason: 'no seed in the Bank' };
  state.account.bank[seed.item] -= 1;
  state.account.farm[plotIndex] = { seed: seed.item, growMs: 0, watered: false };
  return { ok: true };
}

/** Water a planted plot (D54): it grows at full speed from now. Nothing to water in an empty plot. */
export function waterPlot(state: GameState, plotIndex: number): CommandResult {
  const plot = state.account.farm[plotIndex];
  if (!plot) return { ok: false, reason: 'no such plot' };
  if (!plot.seed) return { ok: false, reason: 'nothing is planted' };
  if (plot.watered) return { ok: false, reason: 'already watered' };
  plot.watered = true;
  return { ok: true };
}

/** Harvest a grown plot (D54): the yield goes to the Bank and the character gets the Farming XP. */
export function harvestPlot(state: GameState, charId: string, plotIndex: number): CommandResult {
  const ch = state.characters.find((c) => c.id === charId);
  const plot = state.account.farm[plotIndex];
  if (!ch) return { ok: false, reason: 'no such character' };
  if (!plot) return { ok: false, reason: 'no such plot' };
  const seed = plot.seed ? SEED_BY_ITEM(plot.seed) : undefined;
  if (!seed) return { ok: false, reason: 'nothing is planted' };
  if (plot.growMs < seed.growSeconds * 1000) return { ok: false, reason: 'not grown yet' };
  if (!bankHasRoom(state, seed.yield, [])) return { ok: false, reason: 'the Bank is full' };
  for (const s of seed.yield) state.account.bank[s.item] = (state.account.bank[s.item] ?? 0) + s.qty;
  ch.skillXp.farming = (ch.skillXp.farming ?? 0) + seed.xp;
  state.account.farm[plotIndex] = { seed: null, growMs: 0, watered: false };
  return { ok: true };
}

/** Choose the food a character eats; null clears it. Only food items can be chosen (D34). */
export function setFood(state: GameState, charId: string, itemId: string | null): CommandResult {
  const ch = state.characters.find((c) => c.id === charId);
  if (!ch) return { ok: false, reason: 'no such character' };
  if (itemId !== null && !ITEM_BY_ID[itemId]?.food) return { ok: false, reason: 'that is not food' };
  ch.food = itemId;
  return { ok: true };
}

/** Eat by hand (D34). Refused with no food chosen, none in the Bank, or at full hit points. */
export function eat(state: GameState, charId: string): CommandResult {
  const ch = state.characters.find((c) => c.id === charId);
  if (!ch) return { ok: false, reason: 'no such character' };
  if (!ch.food) return { ok: false, reason: 'no food chosen' };
  if ((state.account.bank[ch.food] ?? 0) < 1) return { ok: false, reason: 'no food in the bank' };
  if (ch.hp >= maxHp(ch)) return { ok: false, reason: 'already at full hit points' };
  eatOne(state, ch);
  return { ok: true };
}

/** Use an active ability. It needs an active session and a fight; offline catch-up never calls this (D14). */
export function useAbility(state: GameState, charId: string, abilityId: string, active: boolean): CommandResult {
  const ch = state.characters.find((c) => c.id === charId);
  const ab = ABILITY_BY_ID[abilityId];
  if (!ch) return { ok: false, reason: 'no such character' };
  if (!ab) return { ok: false, reason: 'no such ability' };
  if (!barAbilities(state, ch).some((a) => a.id === abilityId)) return { ok: false, reason: 'not on the ability bar' };
  if (!active) return { ok: false, reason: 'abilities need an active session' };
  if (!ch.combat) return { ok: false, reason: 'not in a fight' };
  if ((ch.abilityCdMs[abilityId] ?? 0) > 0) return { ok: false, reason: 'on cooldown' };
  if (ab.effect === 'power_strike') ch.combat.powerStrike = true;
  else {
    ch.hp = Math.min(maxHp(ch), ch.hp + Math.ceil(maxHp(ch) * ab.amount));
    // D105: "clears anything harmful on you", as the ability has said since D99.
    if (ch.combat.effects.length) say(ch, `Second Wind clears ${ch.combat.effects.map((e) => EFFECT_BY_ID[e.id].name).join(', ')}.`);
    ch.combat.effects = [];
  }
  ch.abilityCdMs[abilityId] = ab.cooldownSeconds * 1000;
  say(ch, `You use ${ab.name}.`);
  return { ok: true };
}
