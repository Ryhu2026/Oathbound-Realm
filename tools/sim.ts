// Fast-forward simulator (PLAYBOOK 3.5, D5). Drives the real engine (src/core) with no human at the controls.
// It is a floor, not a verdict: it compares builds under the same plan; it cannot judge fun or difficulty.
//
//   npm run sim                         time to Woodcutting milestones, 1 character, 24 h
//   npm run sim -- --hours 100 --characters 2 --seeds 10
//   npm run sim -- --offline-check      offline catch-up against the same time played live
import { ACTIONS, ACTION_BY_ID } from '../src/data/actions';
import { newGame, type GameState } from '../src/core/state';
import { createCharacter, startAction } from '../src/core/commands';
import { tick } from '../src/core/tick';
import { catchUp } from '../src/core/offline';
import { characterSlots, offlineCapHours, skillLevel } from '../src/core/rules';
import { xpToNext } from '../src/core/xp';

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
  console.log('offline check: catch-up vs live play, same start, plan = chop Normal Tree');
  let bad = 0;
  for (const hours of [0.5, 1, 6, 12, 20]) {
    const live = newGame(T0);
    const away = newGame(T0);
    startAction(live, 'c1', ACTIONS[0].id);
    startAction(away, 'c1', ACTIONS[0].id);
    const liveMs = Math.min(hours, offlineCapHours(live)) * 3600 * 1000;
    for (let t = 0; t < liveMs; t += 50) tick(live, 50, { active: true });
    const r = catchUp(away, T0 + hours * 3600 * 1000);
    const a = live.characters[0].skillXp.woodcutting;
    const b = away.characters[0].skillXp.woodcutting;
    const ok = a === b && r.creditedMs === liveMs;
    if (!ok) bad++;
    console.log(`  away ${String(hours).padStart(4)} h  credited ${(r.creditedMs / 3600000).toFixed(2)} h  live XP ${a}  offline XP ${b}  ${ok ? 'match' : 'MISMATCH'}`);
  }
  console.log(bad ? `offline check: ${bad} mismatches` : 'offline check: all match');
  console.log('not measured: catch-up speed on a slow PC; actions with inputs; several characters offline.');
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

if (args.includes('--offline-check')) offlineCheck();
else milestones();
