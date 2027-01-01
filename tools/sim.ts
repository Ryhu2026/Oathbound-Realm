// Fast-forward simulator (PLAYBOOK 3.5, D5). Drives the real engine (src/core) with no human at the controls.
// It is a floor, not a verdict: it compares builds under the same plan; it cannot judge fun or difficulty.
//
//   npm run sim                         time to Woodcutting milestones, 1 character, 24 h
//   npm run sim -- --hours 100 --characters 2 --seeds 10
//   npm run sim -- --skills            time to levels 10..50 in every skill, best action by XP per second
//   npm run sim -- --fights            idle fights against every monster at several levels
//   npm run sim -- --combat           time to combat skill levels when an idle character always fights the best monster it survives
//   npm run sim -- --offline-check      offline catch-up against the same time played live

import { ACTIONS, ACTION_BY_ID } from '../src/data/actions';
import { ITEMS } from '../src/data/items';
import { SKILLS } from '../src/data/skills';
import { newGame, type GameState } from '../src/core/state';
import { createCharacter, equip, startAction, startFight } from '../src/core/commands';
import { emptyReport, tick } from '../src/core/tick';
import { catchUp } from '../src/core/offline';
import { OFFLINE_SHARE } from '../src/data/constants';
import { characterSlots, maxHp as maxHpOf, offlineCapHours, offlineShare, skillLevel, weaponOf } from '../src/core/rules';
import { totalXpForLevel, xpToNext } from '../src/core/xp';
import { MONSTERS, MONSTER_BY_ID } from '../src/data/monsters';
import { SPELLS } from '../src/data/spells';
import { STYLE_TRAINING, combatStyle } from '../src/core/rules';


const args = process.argv.slice(2);
const opt = (name: string, def: number) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? Number(args[i + 1]) : def;
};
const T0 = 1_700_000_000_000;
const STEP_MS = 1000;

/** Print the configuration as the running game reports it, not as this script assumes it (PLAYBOOK 3.5.5). */
function readback(s: GameState): string {
  const ch = s.characters[0];
  const act = ch.action ? ACTION_BY_ID[ch.action.actionId] : null;
  return [
    `xpToNext(1)=${xpToNext(1)}`,
    `xpToNext(2)=${xpToNext(2).toFixed(2)}`,
    `offlineCap=${offlineCapHours(s)}h`,
    `slots=${characterSlots(s)}`,
    `characters=${s.characters.length}`,
    `action=${act ? `${act.id} ${act.seconds}s ${act.xp}xp` : 'none'}`,
  ].join(' ');
}

function offlineCheck(): void {
  console.log(`offline check: catch-up vs live play, same start, plan = chop Normal Tree. Away time is worth ${OFFLINE_SHARE * 100}% without Shop rows (D103, D104), so catch-up over T must equal live play over ${OFFLINE_SHARE} T`);
  let bad = 0;
  for (const hours of [0.5, 1, 6, 12, 20]) {
    const live = newGame(T0);
    const away = newGame(T0);
    startAction(live, 'c1', ACTIONS[0].id);
    startAction(away, 'c1', ACTIONS[0].id);
    const liveMs = Math.round(Math.min(hours, offlineCapHours(live)) * 3600 * 1000 * offlineShare(live));
    for (let t = 0; t < liveMs; t += 50) tick(live, 50, { active: true });
    const r = catchUp(away, T0 + hours * 3600 * 1000);
    const a = live.characters[0].skillXp.woodcutting;
    const b = away.characters[0].skillXp.woodcutting;
    const ok = a === b && r.creditedMs === liveMs;
    if (!ok) bad++;
    console.log(`  away ${String(hours).padStart(4)} h  credited ${(r.creditedMs / 3600000).toFixed(2)} h  live XP ${a}  offline XP ${b}  ${ok ? 'match' : 'MISMATCH'}`);
  }
  console.log('offline check: fighting a Duck with a Bronze Sword (random hits, loot and defeats must agree exactly)');
  for (const hours of [0.5, 3, 12]) {
    const live = newGame(T0, 5);
    const away = newGame(T0, 5);
    for (const g of [live, away]) {
      g.account.bank.bronze_sword = 1;
      equip(g, 'c1', 'bronze_sword');
      startFight(g, 'c1', 'duck');
    }
    const awayMs = hours * 3600 * 1000;
    const liveMs = Math.round(Math.min(awayMs, offlineCapHours(live) * 3600 * 1000) * offlineShare(live));
    for (let t = 0; t < liveMs; t += 50) tick(live, 50, { active: false });
    catchUp(away, T0 + awayMs);
    const same = JSON.stringify([live.characters, live.account.bank, live.rng]) === JSON.stringify([away.characters, away.account.bank, away.rng]);
    if (!same) bad++;
    console.log(`  away ${String(hours).padStart(4)} h  bones in the loot window ${away.characters[0].loot.find((l) => l.item === 'bones')?.qty ?? 0}  ${same ? 'match' : 'MISMATCH'}`);
  }
  console.log(bad ? `offline check: ${bad} mismatches` : 'offline check: all match');
  console.log('not measured: catch-up speed on a slow PC; several characters offline.');
  process.exit(bad ? 1 : 0);
}

function milestones(): void {
  const hours = opt('hours', 24);
  const seeds = opt('seeds', 10);
  const chars = opt('characters', 1);
  const MILESTONES = [5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 99];
  const results: Record<number, number | null>[] = [];
  let bank = 0;
  let cfg = '';

  for (let seed = 1; seed <= seeds; seed++) {
    const s = newGame(T0, seed);
    for (let i = 1; i < chars; i++) createCharacter(s, `Sim ${i + 1}`);
    for (const ch of s.characters) startAction(s, ch.id, ACTIONS[0].id);
    cfg = readback(s);
    const hit: Record<number, number | null> = Object.fromEntries(MILESTONES.map((m) => [m, null]));
    for (let t = 0; t < hours * 3600 * 1000; t += STEP_MS) {
      tick(s, STEP_MS, { active: false });
      const lvl = skillLevel(s.characters[0], 'woodcutting');
      for (const m of MILESTONES) if (hit[m] === null && lvl >= m) hit[m] = (t + STEP_MS) / 3600000;
    }
    bank = s.account.bank.normal_logs ?? 0;
    results.push(hit);
  }

  console.log(`config (read back from the game): ${cfg}`);
  console.log(`plan: every character chops Normal Tree for ${hours} h, idle, ${seeds} seeds`);
  const identical = results.every((r) => JSON.stringify(r) === JSON.stringify(results[0]));
  console.log(`seeds: ${identical ? 'all identical (no random content yet, so this is a determinism check)' : 'DIFFER'}`);
  for (const m of MILESTONES) {
    const v = results[0][m];
    console.log(`  Woodcutting ${String(m).padStart(2)}: ${v === null ? `not reached in ${hours} h` : `${v.toFixed(2)} h`}`);
  }
  console.log(`  shared bank after ${hours} h: ${bank} Normal Logs from ${chars} character(s)`);
  console.log('not measured: any real plan (content is placeholder, D6); active play; how it feels.');
  if (!identical) process.exit(1);
}

/** Per skill: one character always takes the unlocked action with the most XP per second (greedy plan). */
function perSkill(): void {
  const hours = opt('hours', 24);
  const MILESTONES = [10, 20, 30, 50, 99];
  console.log(`plan: for each skill, one idle character always takes the unlocked action with the most XP per second, ${hours} h`);
  console.log('crafting inputs are assumed supplied (the bank starts with a huge stock); the gathering needed to feed them is NOT counted.');
  for (const skill of SKILLS) {
    const s = newGame(T0);
    for (const it of ITEMS) s.account.bank[it.id] = 1e12;
    const hit: Record<number, number | null> = Object.fromEntries(MILESTONES.map((m) => [m, null]));
    const mine = ACTIONS.filter((a) => a.skill === skill.id);
    const ch = s.characters[0];
    for (let t = 0; t < hours * 3600 * 1000; t += STEP_MS) {
      const lvl = skillLevel(ch, skill.id);
      const best = mine.filter((a) => a.level <= lvl).sort((a, b) => b.xp / b.seconds - a.xp / a.seconds)[0];
      if (best && ch.action?.actionId !== best.id) startAction(s, ch.id, best.id);
      tick(s, STEP_MS, { active: false });
      const now = skillLevel(ch, skill.id);
      for (const m of MILESTONES) if (hit[m] === null && now >= m) hit[m] = (t + STEP_MS) / 3600000;
    }
    console.log(`  ${skill.name}: ` + MILESTONES.map((m) => `L${m} ${hit[m] === null ? '-' : hit[m]!.toFixed(2) + ' h'}`).join('  '));
  }
  console.log('not measured: real balance (placeholder numbers, D6, D13); active play; how it feels.');
}

/** Idle fights: every monster against a character with all combat levels at L, wearing a Bronze Sword, 1 h, several seeds. */
function fights(): void {
  const seeds = opt('seeds', 10);
  const li = args.indexOf('--levels');
  const LEVELS = li >= 0 ? args[li + 1].split(',').map(Number) : [1, 5, 10, 20, 30];
  console.log(`plan: one idle character, Bronze Sword, Attack/Strength/Defence at L, Hitpoints at max(10, L), fights each monster for 1 h, ${seeds} seeds`);
  for (const m of MONSTERS) {
    for (const L of LEVELS) {
      let kills = 0;
      let deaths = 0;
      let cfg = '';
      for (let seed = 1; seed <= seeds; seed++) {
        const g = newGame(T0, seed);
        const ch = g.characters[0];
        for (const k of ['attack', 'strength', 'defence']) ch.skillXp[k] = totalXpForLevel(L);
        ch.skillXp.hitpoints = totalXpForLevel(Math.max(10, L));
        ch.hp = maxHpOf(ch);
        g.account.bank.bronze_sword = 1;
        equip(g, 'c1', 'bronze_sword');
        startFight(g, 'c1', m.id);
        cfg = `weapon=${weaponOf(ch)?.id} maxHp=${maxHpOf(ch)} attack=${skillLevel(ch, 'attack')}`;
        const rep = emptyReport();
        for (let t = 0; t < 3600 * 1000; t += STEP_MS) tick(g, STEP_MS, { active: false }, rep);
        kills += rep.kills[m.id] ?? 0;
        deaths += rep.deaths;
      }
      console.log(`  ${m.name.padEnd(15)} L${String(L).padStart(2)}  kills/h ${(kills / seeds).toFixed(0).padStart(4)}  defeats/h ${(deaths / seeds).toFixed(2)}   (${cfg})`);
    }
  }
  console.log('A defeat ends the fight, so an idle character that is beaten stops; "defeats/h 0" is the idle invariant for ordinary monsters (D4).');
  console.log('not measured: Power Strike or Second Wind (active play), armor (none exists yet), real balance (placeholder numbers, D14).');
}

/** One idle character, bronze sword only, re-picks every 30 min the monster that gave the most XP in a 5 minute trial with no defeat (D39). */
function combatLevels(): void {
  const hours = opt('hours', 60);
  const MILES = [10, 20, 30, 50, 99];
  const reached: Record<number, number | null> = Object.fromEntries(MILES.map((m) => [m, null]));
  let s = newGame(T0, 1);
  s.account.bank.bronze_sword = 1;
  equip(s, 'c1', 'bronze_sword');
  const total = (g: GameState) => ['attack', 'strength', 'defence'].reduce((a, k) => a + g.characters[0].skillXp[k], 0);
  console.log(`plan: one idle character, Bronze Sword only (no armor), every 30 min fights the monster that gave the most XP in a 5 minute trial without a defeat, ${hours} h`);
  for (let t = 0; t < hours * 3600 * 1000; t += 30 * 60 * 1000) {
    let best: { id: string; gain: number } | null = null;
    for (const m of MONSTERS) {
      const trial: GameState = JSON.parse(JSON.stringify(s));
      if (startFight(trial, 'c1', m.id).ok === false) continue;
      const before = total(trial);
      const rep = emptyReport();
      for (let u = 0; u < 5 * 60 * 1000; u += STEP_MS) tick(trial, STEP_MS, { active: false }, rep);
      if (rep.deaths === 0 && (!best || total(trial) - before > best.gain)) best = { id: m.id, gain: total(trial) - before };
    }
    if (best) startFight(s, 'c1', best.id);
    for (let u = 0; u < 30 * 60 * 1000; u += STEP_MS) {
      tick(s, STEP_MS, { active: false });
      const lvl = Math.min(...['attack', 'strength', 'defence'].map((k) => skillLevel(s.characters[0], k)));
      for (const m of MILES) if (reached[m] === null && lvl >= m) reached[m] = (t + u + STEP_MS) / 3600000;
    }
  }
  console.log('  Attack, Strength and Defence all at: ' + MILES.map((m) => `L${m} ${reached[m] === null ? '-' : reached[m]!.toFixed(1) + ' h'}`).join('  '));
  console.log('not measured: armor and better weapons (they make fights safer and faster), active abilities, food; real balance (D6).');
}

/**
 * The pace of one combat skill (D113, the Combat pace card): a character who focuses that skill, wears the best
 * weapon and armour their levels allow, and every two hours moves to the monster that gave the most XP in a two
 * minute trial without a defeat. Reports the hours to 99 in the focused skill, the figure the 220-250 h target is
 * about. Run: npm run sim -- --combat-pace [--focus attack] [--hours 400]
 */
function combatPace(): void {
  const cap = opt('hours', 400);
  const fi = args.indexOf('--focus');
  const FOCI: [string, string | null][] = fi >= 0 ? [[args[fi + 1], args[fi + 1] === 'ranged' ? 'elderwood_bow' : args[fi + 1] === 'magic' ? 'elderwood_staff' : null]]
    : [['attack', null], ['strength', null], ['defence', null], ['ranged', 'elderwood_bow'], ['magic', 'elderwood_staff']];
  console.log(`plan: one idle character per skill, focused on it, best weapon and armour the levels allow, re-picks the best monster every 2 h, ${cap} h cap`);
  for (const [focus, hint] of FOCI) {
    const s = newGame(T0, 1);
    const ch = s.characters[0];
    ch.focus = focus;
    for (const i of ITEMS) if (i.equipment) s.account.bank[i.id] = 1;
    for (const i of ITEMS) if (i.ammo || i.tag === 'Rune') s.account.bank[i.id] = 1_000_000_000;
    // D114: regeneration is 1% every 10 s, so a fighter lives on food now. An idle player has both of these.
    s.account.unlocks.push('auto_eat');
    s.account.bank.cooked_shark = 1_000_000_000;
    ch.food = 'cooked_shark';
    if (hint === 'elderwood_bow') ch.ammo = 'bronze_arrow';
    if (hint === 'elderwood_staff') ch.spell = 'wind_strike';
    // A player rotates their focus, so the style's other skills keep pace with the one being trained: the figure
    // measured is the time one skill takes while the character is as capable as a real one would be (D113).
    const dress = () => {
      const lvl = skillLevel(ch, focus);
      for (const k of STYLE_TRAINING[combatStyle(ch)]) if (k !== focus) ch.skillXp[k] = totalXpForLevel(lvl);
      if (hint === 'elderwood_staff') {
        const best = SPELLS.filter((sp) => sp.level <= skillLevel(ch, 'magic')).at(-1);
        if (best) ch.spell = best.id;
      }
      const want = (slot: string) => ITEMS.filter((i) => i.equipment?.slot === slot && equip(s, 'c1', i.id).ok);
      for (const slot of ['helmet', 'body', 'legs', 'shield', 'gloves', 'boots', 'cape', 'amulet', 'ring']) want(slot);
      const style = hint ? (hint === 'elderwood_bow' ? 'ranged' : 'magic') : undefined;
      const weapons = ITEMS.filter((i) => i.equipment?.slot === 'weapon' && (style ? i.equipment.style === style : !i.equipment.style));
      for (const w of weapons) equip(s, 'c1', w.id);
    };
    const MILES = [50, 70, 85, 92, 99];
    const at: Record<number, number | null> = Object.fromEntries(MILES.map((m) => [m, null]));
    let reached: number | null = null;
    let lastRate = 0;
    for (let t = 0; t < cap * 3600_000 && reached === null; t += 2 * 3600_000) {
      dress();
      let best: { id: string; gain: number } | null = null;
      for (const m of MONSTERS) {
        const trial: GameState = JSON.parse(JSON.stringify(s));
        if (!startFight(trial, 'c1', m.id).ok) continue;
        const before = trial.characters[0].skillXp[focus] ?? 0;
        const rep = emptyReport();
        for (let u = 0; u < 120_000; u += 1000) tick(trial, 1000, { active: false }, rep);
        const gain = (trial.characters[0].skillXp[focus] ?? 0) - before;
        if (rep.deaths === 0 && (!best || gain > best.gain)) best = { id: m.id, gain };
      }
      if (best) startFight(s, 'c1', best.id);
      const before = ch.skillXp[focus] ?? 0;
      for (let u = 0; u < 2 * 3600_000 && reached === null; u += 60_000) {
        tick(s, 60_000, { active: false });
        const lvl = skillLevel(ch, focus);
        for (const m of MILES) if (at[m] === null && lvl >= m) at[m] = (t + u + 60_000) / 3600_000;
        if (lvl >= 99) reached = (t + u + 60_000) / 3600_000;
      }
      lastRate = ((ch.skillXp[focus] ?? 0) - before) / 2;
    }
    const miles = MILES.map((m) => `L${m} ${at[m] === null ? '-' : at[m]!.toFixed(0) + ' h'}`).join('  ');
    console.log(`  ${focus.padEnd(9)} ${miles}   last rate ${lastRate.toFixed(0)} xp/h, ${(ch.skillXp[focus] ?? 0).toFixed(0)} xp in, on ${ch.combat ? MONSTER_BY_ID[ch.combat.monsterId].name : 'none'}`);
  }
  console.log('the character eats (auto-eat, cooked shark) since D114 made regeneration too slow to carry a fight; not measured: active abilities, prayers and potions. Target 220-250 h for one skill (D113).');
}

if (args.includes('--offline-check')) offlineCheck();
else if (args.includes('--combat-pace')) combatPace();
else if (args.includes('--combat')) combatLevels();
else if (args.includes('--fights')) fights();
else if (args.includes('--skills')) perSkill();
else milestones();
