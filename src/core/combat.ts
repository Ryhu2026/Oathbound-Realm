// Combat (D14): a visible fight, one attack at a time, advanced event by event so the result does not
// depend on how big a tick is. The browser (small ticks) and offline catch-up (1 s ticks) agree exactly.
import { ABILITY_BY_ID } from '../data/abilities';
import { AUTO_EAT_PERCENT, COMBAT_LOG_LINES, LOOT_LOG_SIZE, MONSTER_RESPAWN_SECONDS, RARE_DROP_CHANCE, REGEN_FRACTION, REGEN_INTERVAL_SECONDS } from '../data/constants';
import { ITEM_BY_ID } from '../data/items';
import { MONSTER_BY_ID } from '../data/monsters';
import { eatOne } from './food';
import { needsActivePlay, autoEatUnlocked, accuracyRating, defenceRating, hitChance, reducedDamage, maxHp, playerAttackMs, playerMaxHit, skillLevel } from './rules';
import { pushEvent } from './events';
import { addLoot } from './loot';
import { nextRandom } from './rng';
import type { Character, GameState, LootLogEntry } from './state';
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
  const multiplier = c.powerStrike ? ABILITY_BY_ID.power_strike.amount : 1;
  const strike = c.powerStrike;
  c.powerStrike = false;
  c.playerMs = playerAttackMs(ch);
  if (roll(state) >= hitChance(accuracyRating(ch), m.defence)) {
    say(ch, `You miss the ${m.name}.`);
    return;
  }
  const dmg = rollInt(state, 1, playerMaxHit(ch)) * multiplier;
  c.monsterHp -= dmg;
  say(ch, `${strike ? 'Power Strike! ' : ''}You hit the ${m.name} for ${dmg}.`);
  if (c.monsterHp > 0) return;

  say(ch, `The ${m.name} dies.`);
  credit(report, ch.id, 'kills', m.id, 1);
  state.account.kills[m.id] = (state.account.kills[m.id] ?? 0) + 1;
  for (const id of ['attack', 'strength', 'defence']) {
    ch.skillXp[id] = (ch.skillXp[id] ?? 0) + m.xp;
    credit(report, ch.id, 'xp', id, m.xp);
  }
  const hpXp = Math.floor(m.xp / 3);
  ch.skillXp.hitpoints = (ch.skillXp.hitpoints ?? 0) + hpXp;
  credit(report, ch.id, 'xp', 'hitpoints', hpXp);
  for (const d of m.loot) {
    if (roll(state) >= d.chance) continue;
    const qty = rollInt(state, d.min, d.max);
    const rare = d.chance < RARE_DROP_CHANCE;
    if (addLoot(ch, d.item, qty)) {
      logDrop(ch, { item: d.item, qty, rare, lost: false });
      credit(report, ch.id, 'items', d.item, qty);
      say(ch, `Loot: ${qty} ${ITEM_BY_ID[d.item].name}.`);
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
  c.monsterMs = Math.round(m.attackSeconds * 1000);
  if (roll(state) >= hitChance(m.accuracy, defenceRating(ch))) {
    say(ch, `The ${m.name} misses you.`);
    return;
  }
  const dmg = reducedDamage(ch, rollInt(state, 1, m.maxHit));
  ch.hp -= dmg;
  say(ch, `The ${m.name} hits you for ${dmg}.`);
  if (ch.hp > 0) {
    // Auto-eat (D34): only once bought, only below the threshold, and it needs no active play.
    if (autoEatUnlocked(state) && ch.hp * 100 < maxHp(ch) * AUTO_EAT_PERCENT) {
      const name = ch.food ? ITEM_BY_ID[ch.food]?.name : '';
      const healed = eatOne(state, ch);
      if (healed !== null) say(ch, `You eat ${name} and heal ${healed}.`);
    }
    return;
  }
  // Defeat: the fight ends and the character recovers fully; nothing is lost (placeholder, D14).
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

function regen(ch: Character): void {
  const top = maxHp(ch);
  ch.regenMs = Math.round(REGEN_INTERVAL_SECONDS * 1000);
  ch.hp = Math.min(top, ch.hp + Math.ceil(top * REGEN_FRACTION));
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
    else if (ch.regenMs <= 0) ch.regenMs = Math.round(REGEN_INTERVAL_SECONDS * 1000);

    const timers: number[] = [];
    if (healing) timers.push(ch.regenMs);
    if (c) {
      if (c.respawnMs > 0) timers.push(c.respawnMs);
      else timers.push(c.playerMs, c.monsterMs);
    }
    if (timers.length === 0) return;
    const step = Math.min(left, ...timers);
    left -= step;
    if (healing) ch.regenMs -= step;
    if (c) {
      if (c.respawnMs > 0) c.respawnMs -= step;
      else {
        c.playerMs -= step;
        c.monsterMs -= step;
      }
    }

    // Events that are due, in a fixed order: your attack, the monster's attack, the next monster, regeneration.
    if (ch.combat && ch.combat.respawnMs <= 0 && ch.combat.monsterHp > 0) {
      if (ch.combat.playerMs <= 0) playerAttack(state, ch, report);
      if (ch.combat && ch.combat.respawnMs <= 0 && ch.combat.monsterMs <= 0) monsterAttack(state, ch, report);
    } else if (ch.combat && ch.combat.respawnMs <= 0 && ch.combat.monsterHp <= 0) {
      const m = MONSTER_BY_ID[ch.combat.monsterId];
      ch.combat.monsterHp = m.hitpoints;
      ch.combat.playerMs = playerAttackMs(ch);
      ch.combat.monsterMs = Math.round(m.attackSeconds * 1000);
      say(ch, `A ${m.name} appears.`);
    }
    if (healing && ch.regenMs <= 0) regen(ch);
  }
}
