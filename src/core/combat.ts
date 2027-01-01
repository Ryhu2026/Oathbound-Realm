// Combat (D14): a visible fight, one attack at a time, advanced event by event so the result does not
// depend on how big a tick is. The browser (small ticks) and offline catch-up (1 s ticks) agree exactly.
import { ABILITY_BY_ID } from '../data/abilities';
import { EFFECT_BY_ID } from '../data/effects';
import { AUTO_EAT_PERCENT, COMBAT_LOG_LINES, LOOT_LOG_SIZE, MONSTER_RESPAWN_SECONDS, RARE_DROP_CHANCE, REDEMPTION_HEAL, REDEMPTION_PERCENT, REGEN_FRACTION, STAGGER_DELAY_MS } from '../data/constants';
import { ITEM_BY_ID } from '../data/items';
import { MONSTER_BY_ID } from '../data/monsters';
import { eatOne } from './food';
import { defenceAgainst, combatStyle, chosenAmmo, chosenSpell, suppliesLeft, trainingSplit, STYLE_SKILLS, activePrayers, prayerIntervalMs, regenIntervalMs, needsActivePlay, playerHitChance, killXp, autoEatUnlocked, accuracyRating, defenceRating, hitChance, reducedDamage, maxHp, playerAttackMs, playerMaxHit, skillLevel, weaknessMultiplier } from './rules';
import { pushEvent } from './events';
import { addLoot } from './loot';
import { nextRandom } from './rng';
import type { Monster } from '../data/monsters';
import type { Character, Combat, GameState, LootLogEntry } from './state';
import { credit, creditDeath, type TickReport } from './report';

function roll(state: GameState): number {
  const [v, next] = nextRandom(state.rng);
  state.rng = next;
  return v;
}

function rollInt(state: GameState, min: number, max: number): number {
  return min + Math.floor(roll(state) * (max - min + 1));
}

export function say(ch: Character, line: string): void {
  ch.log.push(line);
  if (ch.log.length > COMBAT_LOG_LINES) ch.log.splice(0, ch.log.length - COMBAT_LOG_LINES);
}

function add(map: Record<string, number>, key: string, n: number): void {
  map[key] = (map[key] ?? 0) + n;
}

function playerAttack(state: GameState, ch: Character, report: TickReport): void {
  const c = ch.combat!;
  const m = MONSTER_BY_ID[c.monsterId];
  const style = combatStyle(ch);
  c.playerMs = playerAttackMs(ch);
  // A bow or a staff needs its supplies (D55): with none, no attack happens at all and the monster keeps hitting.
  if (style !== 'melee' && (suppliesLeft(state, ch) ?? 0) < 1) {
    const line = style === 'ranged' ? 'You have no arrows to shoot.' : 'You cannot cast: no spell is chosen or you are out of runes.';
    say(ch, line);
    return;
  }
  if (style === 'ranged') state.account.bank[chosenAmmo(ch)!.id] -= 1;
  if (style === 'magic') for (const r of chosenSpell(ch)!.cost) state.account.bank[r.item] -= r.qty;
  const strike = c.powerStrike;
  c.powerStrike = false;
  if (roll(state) >= playerHitChance(ch, m.defence)) {
    say(ch, `You miss the ${m.name}.`);
    return;
  }
  // D99: Power Strike does its normal damage; a swing that lands staggers the monster, and a miss wastes it.
  if (strike) {
    c.stagger = ABILITY_BY_ID.power_strike.amount;
    stagger(c);
  }
  const dmg = Math.round(rollInt(state, 1, playerMaxHit(ch)) * weaknessMultiplier(ch, m));
  c.monsterHp -= dmg;
  say(ch, `${strike ? `Power Strike! The ${m.name} staggers. ` : ''}${style === 'magic' ? `You cast ${chosenSpell(ch)?.name ?? 'a spell'} and hit` : style === 'ranged' ? 'Your arrow hits' : 'You hit'} the ${m.name} for ${dmg}.`);
  if (c.monsterHp > 0) return;

  say(ch, `The ${m.name} dies.`);
  credit(report, ch.id, 'kills', m.id, 1);
  state.account.kills[m.id] = (state.account.kills[m.id] ?? 0) + 1;
  const xp = killXp(m);
  // Each style trains its own skills (D55) and the player may focus on one of them (D57); Hitpoints is always trained.
  const split = trainingSplit(ch);
  for (const id of split.skills) {
    ch.skillXp[id] = (ch.skillXp[id] ?? 0) + xp * split.share;
    credit(report, ch.id, 'xp', id, xp * split.share);
  }
  const hpXp = Math.floor(xp / 3);
  ch.skillXp.hitpoints = (ch.skillXp.hitpoints ?? 0) + hpXp;
  credit(report, ch.id, 'xp', 'hitpoints', hpXp);
  for (const d of m.loot) {
    if (roll(state) >= d.chance) continue;
    const qty = rollInt(state, d.min, d.max);
    const rare = d.chance < RARE_DROP_CHANCE;
    if (addLoot(ch, d.item, qty)) {
      logDrop(ch, { item: d.item, qty, rare, lost: false });
      credit(report, ch.id, 'items', d.item, qty);
      if (rare) pushEvent(report.events, { kind: 'rare', character: ch.id, text: `${ch.name}: rare drop, ${ITEM_BY_ID[d.item].name}`, page: 'adventure' });
    } else {
      logDrop(ch, { item: d.item, qty, rare, lost: true });
      credit(report, ch.id, 'lost', d.item, qty);
      say(ch, `The loot window is full: ${qty} ${ITEM_BY_ID[d.item].name} lost.`);
    }
  }
  c.respawnMs = Math.round(MONSTER_RESPAWN_SECONDS * 1000);
}

function monsterAttack(state: GameState, ch: Character, report: TickReport): void {
  const c = ch.combat!;
  const m = MONSTER_BY_ID[c.monsterId];
  const special = c.special;
  armMonster(state, c, m);
  stagger(c);
  if (roll(state) >= hitChance(m.accuracy, defenceAgainst(ch, m.attack))) {
    say(ch, `The ${m.name} ${special ? `misses you with ${m.effect!.name}` : 'misses you'}.`);
    return;
  }
  const dmg = reducedDamage(ch, rollInt(state, 1, m.maxHit));
  say(ch, `The ${m.name} ${special ? `${m.effect!.name}s you` : 'hits you'} for ${dmg}.`);
  // D106: the special lands with the hit that carried it; a miss wastes it, as Power Strike does for the player.
  if (special) applyEffect(ch, special, m.effect?.levels ?? 0);
  takeDamage(state, ch, dmg, report);
}

/**
 * Damage from any source: a monster's hit or an effect's tick (D105). Redemption and auto-eat answer whatever
 * brought the character low, and there is one defeat path, so poison kills exactly the way a monster does.
 */
function takeDamage(state: GameState, ch: Character, dmg: number, report: TickReport): void {
  ch.hp -= dmg;
  if (ch.hp > 0) {
    // Redemption (D50): a hit that leaves you low heals you and empties the prayer points.
    if (activePrayers(ch).some((p) => p.effects.redemption) && ch.hp * 100 < maxHp(ch) * REDEMPTION_PERCENT) {
      ch.hp = Math.min(maxHp(ch), ch.hp + Math.ceil(maxHp(ch) * REDEMPTION_HEAL));
      say(ch, 'Redemption heals you.');
      prayersFade(ch);
    }
    // Auto-eat (D34): only once bought, only below the threshold, and it needs no active play.
    if (autoEatUnlocked(state) && ch.hp * 100 < maxHp(ch) * AUTO_EAT_PERCENT) {
      const name = ch.food ? ITEM_BY_ID[ch.food]?.name : '';
      const healed = eatOne(state, ch);
      if (healed !== null) say(ch, `You eat ${name} and heal ${healed}.`);
    }
    return;
  }
  // Defeat: the fight ends and the character recovers fully; nothing is lost (placeholder, D14). The effects go with the fight (D105).
  say(ch, ch.loot.length ? 'You are defeated and retreat to recover. The loot you had not collected is lost.' : 'You are defeated and retreat to recover.');
  ch.loot = [];
  creditDeath(report, ch.id);
  ch.combat = null;
  ch.hp = maxHp(ch);
  ch.regenMs = 0;
}

/** Remember a drop in the loot log, keeping the newest LOOT_LOG_SIZE (D37). */
function logDrop(ch: Character, e: LootLogEntry): void {
  ch.lootLog.push(e);
  if (ch.lootLog.length > LOOT_LOG_SIZE) ch.lootLog.splice(0, ch.lootLog.length - LOOT_LOG_SIZE);
}

/** The prayer points ran out: every prayer switches off (D50). */
function prayersFade(ch: Character): void {
  ch.prayerPoints = 0;
  ch.prayers = [];
  ch.prayerMs = 0;
  say(ch, 'Your prayer points run out and your prayers fade.');
}

function regen(ch: Character): void {
  const top = maxHp(ch);
  ch.regenMs = regenIntervalMs(ch);
  ch.hp = Math.min(top, ch.hp + Math.ceil(top * REGEN_FRACTION));
}

/**
 * Put a harmful effect on the character, or refresh one already running (D105). A fresh application sets the ticks
 * back to the effect's full length and keeps the stronger drain; nothing stacks, so two Enfeebles are one Enfeeble.
 */
export function applyEffect(ch: Character, id: string, amount: number): void {
  const fx = EFFECT_BY_ID[id];
  if (!fx || !ch.combat) return;
  const had = ch.combat.effects.find((e) => e.id === id);
  if (had) {
    had.ticksLeft = fx.ticks;
    had.amount = Math.max(had.amount, amount);
    return;
  }
  ch.combat.effects.push({ id, ticksLeft: fx.ticks, nextMs: fx.intervalMs, amount });
  say(ch, `${fx.name}: ${fx.description.toLowerCase()}.`);
}

/** The effects whose tick is due: each hurts or just counts down, and the one that runs out is dropped (D105). */
function tickEffects(state: GameState, ch: Character, report: TickReport): void {
  const c = ch.combat;
  if (!c) return;
  for (const e of [...c.effects]) {
    if (e.nextMs > 0) continue;
    const fx = EFFECT_BY_ID[e.id];
    e.ticksLeft -= 1;
    e.nextMs = fx.intervalMs;
    if (fx.damage) {
      const dmg = rollInt(state, fx.damage.min, fx.damage.max);
      say(ch, `${fx.name} hurts you for ${dmg}.`);
      takeDamage(state, ch, dmg, report);
    }
    if (!ch.combat) return;
    if (e.ticksLeft <= 0) {
      ch.combat.effects = ch.combat.effects.filter((x) => x !== e);
      say(ch, `${fx.name} wears off.`);
    }
  }
}

/**
 * Arm the monster's next attack (D106): set its timer and decide now whether that attack is the special one, so the
 * fight window can name it while the bar fills. The roll happens here and nowhere else, which keeps the browser and
 * offline catch-up on the same random numbers.
 */
export function armMonster(state: GameState, c: Combat, m: Monster): void {
  c.monsterMs = Math.round(m.attackSeconds * 1000);
  c.special = m.effect && roll(state) < m.effect.chance ? m.effect.id : null;
}

/** Push the monster's next attack back while a stagger is owed (D99), one of its attacks at a time. */
function stagger(c: Combat): void {
  if (c.stagger <= 0) return;
  c.stagger -= 1;
  c.monsterMs += STAGGER_DELAY_MS;
}

/** Advance one character's fight, regeneration and ability cooldowns by `dtMs`, event by event. */
export function advanceCharacter(state: GameState, ch: Character, dtMs: number, report: TickReport, active: boolean): void {
  for (const id of Object.keys(ch.abilityCdMs)) ch.abilityCdMs[id] = Math.max(0, ch.abilityCdMs[id] - dtMs);

  let left = dtMs;
  while (left > 0) {
    // A progress boss waits while nobody is playing (D36); the character only heals.
    const c = ch.combat && !active && needsActivePlay(state, ch.combat.monsterId) ? null : ch.combat;
    const top = maxHp(ch);
    if (ch.hp > top) ch.hp = top;
    const healing = ch.hp < top;
    if (!healing) ch.regenMs = 0;
    else if (ch.regenMs <= 0) ch.regenMs = regenIntervalMs(ch);

    const timers: number[] = [];
    if (healing) timers.push(ch.regenMs);
    // Prayers drain only while the fight runs (D50).
    const draining = !!c && ch.prayerPoints > 0 && prayerIntervalMs(ch) > 0;
    if (draining) {
      if (ch.prayerMs <= 0) ch.prayerMs = prayerIntervalMs(ch);
      timers.push(ch.prayerMs);
    }
    if (c) {
      if (c.respawnMs > 0) timers.push(c.respawnMs);
      else timers.push(c.playerMs, c.monsterMs);
      // D105: an effect keeps ticking between monsters, so its timer counts whether or not one is waiting to appear.
      for (const e of c.effects) timers.push(e.nextMs);
    }
    if (timers.length === 0) return;
    const step = Math.min(left, ...timers);
    left -= step;
    if (healing) ch.regenMs -= step;
    if (draining) ch.prayerMs -= step;
    if (c) {
      if (c.respawnMs > 0) c.respawnMs -= step;
      else {
        c.playerMs -= step;
        c.monsterMs -= step;
      }
      for (const e of c.effects) e.nextMs -= step;
    }

    // Events that are due, in a fixed order: your attack, the monster's attack, the next monster, the effects on you, regeneration.
    if (ch.combat && ch.combat.respawnMs <= 0 && ch.combat.monsterHp > 0) {
      if (ch.combat.playerMs <= 0) playerAttack(state, ch, report);
      if (ch.combat && ch.combat.respawnMs <= 0 && ch.combat.monsterMs <= 0) monsterAttack(state, ch, report);
    } else if (ch.combat && ch.combat.respawnMs <= 0 && ch.combat.monsterHp <= 0) {
      const m = MONSTER_BY_ID[ch.combat.monsterId];
      ch.combat.monsterHp = m.hitpoints;
      ch.combat.playerMs = playerAttackMs(ch);
      ch.combat.stagger = 0;
      armMonster(state, ch.combat, m);
      say(ch, `A ${m.name} appears.`);
    }
    // D105: the effects on you tick whatever the fight is doing, the wait for the next monster included. Were this
    // inside a branch, a tick that fell due during that wait would never be served and the step would stop shrinking.
    if (ch.combat) tickEffects(state, ch, report);
    if (draining && ch.prayerMs <= 0) {
      ch.prayerPoints -= 1;
      ch.prayerMs = prayerIntervalMs(ch);
      if (ch.prayerPoints <= 0) prayersFade(ch);
    }
    if (healing && ch.regenMs <= 0) regen(ch);
  }
}
