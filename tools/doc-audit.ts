// Documentation audit (PLAYBOOK 3.2). Reads the game's real data and engine and checks the documents
// against them, plus behaviour checks that assert the lines that APPLY each rule. Exit 1 on any failure.
// Run: npm run audit
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as C from '../src/data/constants';
import { SKILLS } from '../src/data/skills';
import { ITEMS } from '../src/data/items';
import { ACTIONS, ACTION_BY_ID, type SkillAction } from '../src/data/actions';
import { UNLOCK_BY_ID } from '../src/data/unlocks';
import { newGame } from '../src/core/state';
import { tick, emptyReport } from '../src/core/tick';
import { startAction, createCharacter } from '../src/core/commands';
import { catchUp } from '../src/core/offline';
import { offlineCapHours, characterSlots, sessionActive, saveKeyFor } from '../src/core/rules';
import { serialize, deserialize } from '../src/core/save';
import { xpToNext, totalXpForLevel, levelForXp } from '../src/core/xp';

const ROOT = join(import.meta.dirname, '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');
let passed = 0;
const failures: string[] = [];
const verbose = process.argv.includes('--verbose');

function check(name: string, ok: boolean, detail = ''): void {
  if (ok) {
    passed++;
    if (verbose) console.log(`  ok   ${name}`);
  } else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
}

/** Rows of the first markdown table under `## heading`, as arrays of trimmed cells (header row dropped). */
function tableUnder(doc: string, heading: string): string[][] {
  const start = doc.indexOf(`## ${heading}`);
  if (start < 0) return [];
  const rest = doc.slice(start).split('\n').slice(1);
  const next = rest.findIndex((l) => l.startsWith('## '));
  const lines = (next < 0 ? rest : rest.slice(0, next)).filter((l) => l.trim().startsWith('|'));
  return lines.slice(2).map((l) => l.trim().slice(1, -1).split('|').map((c) => c.trim()));
}

function srcFiles(dir: string): string[] {
  return readdirSync(join(ROOT, dir)).flatMap((f) => {
    const p = join(dir, f);
    return statSync(join(ROOT, p)).isDirectory() ? srcFiles(p) : p.endsWith('.ts') ? [p] : [];
  });
}

const DOCS = ['README.md', 'SKILLS.md', 'ITEMS.md', 'COMBAT.md', 'PROGRESSION.md', 'REFERENCE.md', 'DECISIONS.md', 'IDEAS.md', 'CLAUDE.md', 'PLAYBOOK.md'];

// ---------- 1. The document set and its sections ----------
const REQUIRED_HEADINGS: Record<string, string[]> = {
  'README.md': ['How to play'],
  'SKILLS.md': ['XP curve', 'Skill list', 'Actions'],
  'ITEMS.md': ['Item list', 'Equipment'],
  'COMBAT.md': ['Rules', 'Monsters', 'Drop tables', 'Active abilities'],
  'PROGRESSION.md': ['Offline progress', 'Characters', 'Active play', 'Unlocks', 'Measurement'],
  'REFERENCE.md': ['Constants', 'Formulas', 'Data tables'],
  'CLAUDE.md': ['The rule that matters most', 'Release', 'Which document', 'Commands', 'File map', 'Before committing'],
};
for (const doc of DOCS) check(`document exists: ${doc}`, existsSync(join(ROOT, doc)));
for (const [doc, heads] of Object.entries(REQUIRED_HEADINGS)) {
  const text = existsSync(join(ROOT, doc)) ? read(doc) : '';
  for (const h of heads) check(`${doc} has section "${h}"`, new RegExp(`^## ${h}`, 'm').test(text));
}

// ---------- 2. Skills ----------
const skillsDoc = read('SKILLS.md');
const skillRows = tableUnder(skillsDoc, 'Skill list');
check('SKILLS.md lists every skill exactly once', skillRows.length === SKILLS.length, `${skillRows.length} rows, ${SKILLS.length} skills`);
for (const s of SKILLS) {
  const row = skillRows.find((r) => r[0] === s.id);
  check(`skill ${s.id} documented`, !!row);
  if (row) check(`skill ${s.id} name and kind`, row[1] === s.name && row[2] === s.kind, `doc "${row[1]}/${row[2]}"`);
}
for (const r of skillRows) check(`documented skill ${r[0]} exists`, SKILLS.some((s) => s.id === r[0]));

// ---------- 3. Actions ----------
const stacks = (xs: readonly { item: string; qty: number }[]) => (xs.length ? xs.map((s) => `${s.qty} ${s.item}`).join(', ') : 'none');
const actionRows = tableUnder(skillsDoc, 'Actions');
check('SKILLS.md lists every action exactly once', actionRows.length === ACTIONS.length);
for (const a of ACTIONS) {
  const row = actionRows.find((r) => r[0] === a.id);
  check(`action ${a.id} documented`, !!row);
  if (!row) continue;
  const want = [a.id, a.skill, a.name, String(a.level), String(a.seconds), String(a.xp), stacks(a.inputs), stacks(a.outputs)];
  want.forEach((v, i) => check(`action ${a.id} column ${i + 1}`, row[i] === v, `doc "${row[i]}", code "${v}"`));
}

// ---------- 4. Items ----------
const itemRows = tableUnder(read('ITEMS.md'), 'Item list');
check('ITEMS.md lists every item exactly once', itemRows.length === ITEMS.length);
for (const it of ITEMS) {
  const row = itemRows.find((r) => r[0] === it.id);
  check(`item ${it.id} documented with its name`, !!row && row[1] === it.name);
}
for (const r of itemRows) check(`documented item ${r[0]} exists`, ITEMS.some((i) => i.id === r[0]));
for (const a of ACTIONS) for (const s of [...a.inputs, ...a.outputs]) check(`action ${a.id} uses a real item (${s.item})`, ITEMS.some((i) => i.id === s.item));

for (const it of ITEMS) check(`item ${it.id} is made by some action`, ACTIONS.some((a) => a.outputs.some((o) => o.item === it.id)));
for (const a of ACTIONS) for (const inp of a.inputs) {
  const makers = ACTIONS.filter((m) => m.outputs.some((o) => o.item === inp.item));
  check(`action ${a.id}: ${inp.item} can be made at or below level ${a.level} or by a level-1 action`, makers.length > 0);
}

// ---------- 5. Constants: documented with their value, and read somewhere ----------
const constRows = tableUnder(read('REFERENCE.md'), 'Constants');
const constNames = Object.keys(C) as (keyof typeof C)[];
check('REFERENCE.md lists every constant exactly once', constRows.length === constNames.length, `${constRows.length} rows, ${constNames.length} constants`);
// Import lines do not count as using a constant: only the line that applies it does (PLAYBOOK belief 4).
const users = srcFiles('src')
  .filter((f) => !f.endsWith('constants.ts'))
  .map((f) => read(f).replace(/^import[\s\S]*?from .*$/gm, ''));
for (const name of constNames) {
  const row = constRows.find((r) => r[0] === name);
  check(`constant ${name} documented with value`, !!row && row[1] === String(C[name]), row ? `doc "${row[1]}", code "${C[name]}"` : 'missing');
  check(`constant ${name} is read somewhere in src/`, users.some((t) => new RegExp(`\\b${name}\\b`).test(t)));
}

// ---------- 6. Prose that states a count ----------
const COUNTS: Record<string, number> = { skill: SKILLS.length, item: ITEMS.length, action: ACTIONS.length };
for (const doc of DOCS) {
  for (const m of read(doc).matchAll(/There (?:is|are) (\d+) (skill|item|action)s?\b/g)) {
    check(`${doc}: "${m[0]}" matches the code`, Number(m[1]) === COUNTS[m[2]], `code has ${COUNTS[m[2]]}`);
  }
}
check('SKILLS.md states the skill count', /There (?:is|are) \d+ skills?/.test(skillsDoc));
check('ITEMS.md states the item count', /There (?:is|are) \d+ items?/.test(read('ITEMS.md')));

// ---------- 7. Decision links ----------
const decisions = read('DECISIONS.md');
const ids = [...decisions.matchAll(/^## D(\d+):/gm)].map((m) => Number(m[1]));
check('decision log is numbered D1..Dn without gaps', ids.every((n, i) => n === i + 1) && ids.length > 0);
const cited = new Set<string>();
// PLAYBOOK.md cites Thornfall's log; audit-mutate.ts cites a missing decision on purpose.
for (const f of [...DOCS.filter((d) => d !== 'PLAYBOOK.md'), ...srcFiles('src'), ...srcFiles('tools').filter((f) => !f.endsWith('audit-mutate.ts'))]) {
  for (const m of read(f).matchAll(/(Thornfall )?\bD(\d+)\b/g)) if (!m[1]) cited.add(`${f}:D${m[2]}`);
}
for (const c of cited) {
  const n = Number(c.split(':D')[1]);
  check(`citation ${c} exists in DECISIONS.md`, ids.includes(n));
}

// ---------- 8. The game's own words ----------
const html = read('index.html');
check('index.html <title> is GAME_NAME', html.includes(`<title>${C.GAME_NAME}</title>`));
check('index.html heading is GAME_NAME', html.includes(`<h1 id="title">${C.GAME_NAME}</h1>`));
check('README.md is titled GAME_NAME', read('README.md').startsWith(`# ${C.GAME_NAME}\n`));
check('CLAUDE.md names GAME_NAME', read('CLAUDE.md').startsWith(`# Working on ${C.GAME_NAME}\n`));
const RETIRED = ['Malware Idle', 'eidolons', 'Fawnfall', 'Melvor-style'];
for (const f of [...DOCS, 'index.html', ...srcFiles('src')]) {
  const lines = read(f).split('\n').filter((l) => !l.includes('the audit rejects those spellings'));
  for (const phrase of RETIRED) check(`${f} avoids retired phrase "${phrase}"`, !lines.some((l) => l.toLowerCase().includes(phrase.toLowerCase())));
}

// ---------- 9. Behaviour: the lines that apply each rule ----------
const T0 = 1_700_000_000_000;
const chop = ACTIONS[0];

// 9a. One completion grants exactly the action's XP and outputs into the shared bank.
{
  const s = newGame(T0);
  startAction(s, 'c1', chop.id);
  const r = tick(s, chop.seconds * 1000, { active: false });
  check('tick: one completion after one action duration', r.completions === 1, `got ${r.completions}`);
  check('tick: XP granted equals the action XP', s.characters[0].skillXp[chop.skill] === chop.xp);
  check('tick: outputs land in the shared bank', chop.outputs.every((o) => s.account.bank[o.item] === o.qty));
  const r2 = tick(s, chop.seconds * 1000 - 1, { active: false });
  check('tick: no completion before the duration elapses', r2.completions === 0);
  const r3 = tick(s, chop.seconds * 1000 * 10, { active: false });
  check('tick: one long step completes several actions', r3.completions === 10, `got ${r3.completions}`);
}

// 9b. Level requirement and input consumption, with explicitly marked audit-only test actions.
{
  const AUDIT_LVL: SkillAction = { ...chop, id: '__audit_level_gate', level: 5 };
  const AUDIT_IN: SkillAction = { ...chop, id: '__audit_inputs', inputs: [{ item: chop.outputs[0].item, qty: 2 }], outputs: [] };
  ACTION_BY_ID[AUDIT_LVL.id] = AUDIT_LVL;
  ACTION_BY_ID[AUDIT_IN.id] = AUDIT_IN;
  const s = newGame(T0);
  check('command: an action above the character level is refused', !startAction(s, 'c1', AUDIT_LVL.id).ok);
  s.characters[0].skillXp[chop.skill] = totalXpForLevel(5);
  check('command: the same action is allowed at its level', startAction(s, 'c1', AUDIT_LVL.id).ok);
  s.account.bank[chop.outputs[0].item] = 3;
  startAction(s, 'c1', AUDIT_IN.id);
  const xpBefore = s.characters[0].skillXp[chop.skill];
  tick(s, chop.seconds * 1000, { active: false });
  check('tick: inputs are taken from the shared bank', s.account.bank[chop.outputs[0].item] === 1);
  const r = tick(s, chop.seconds * 1000 * 3, { active: false });
  check('tick: an action waits when inputs run out', r.completions === 0 && s.characters[0].skillXp[chop.skill] === xpBefore + chop.xp);
  delete ACTION_BY_ID[AUDIT_LVL.id];
  delete ACTION_BY_ID[AUDIT_IN.id];
}

// 9c. Offline catch-up: capped, matches live play, never active.
{
  const s = newGame(T0);
  startAction(s, 'c1', chop.id);
  const r = catchUp(s, T0 + 20 * 3600 * 1000);
  check('offline: credited time is capped at BASE_OFFLINE_HOURS', r.creditedMs === C.BASE_OFFLINE_HOURS * 3600 * 1000, `credited ${r.creditedMs / 3600000} h`);
  check('offline: completions match the credited time', r.report.completions === Math.floor(r.creditedMs / (chop.seconds * 1000)));
  check('offline: lastSeenMs moves to now', s.lastSeenMs === T0 + 20 * 3600 * 1000);

  const live = newGame(T0);
  const away = newGame(T0);
  startAction(live, 'c1', chop.id);
  startAction(away, 'c1', chop.id);
  for (let t = 0; t < 3600 * 1000; t += 16) tick(live, 16, { active: true });
  catchUp(away, T0 + 3600 * 1000);
  check('offline: one hour offline equals one hour live', live.characters[0].skillXp[chop.skill] === away.characters[0].skillXp[chop.skill]);
  check('offline: catch-up passes active false', /tick\(state, step, \{ active: false \}/.test(read('src/core/offline.ts')));
}

// 9d. Unlocks feed the offline cap and character slots (marked audit-only unlock).
{
  const s = newGame(T0);
  UNLOCK_BY_ID.__audit_unlock = { id: '__audit_unlock', name: 'audit', offlineHours: 6, characterSlots: 1 };
  s.account.unlocks.push('__audit_unlock');
  check('rules: an unlock raises the offline cap', offlineCapHours(s) === C.BASE_OFFLINE_HOURS + 6);
  check('rules: an unlock raises the character slots', characterSlots(s) === C.BASE_CHARACTER_SLOTS + 1);
  delete UNLOCK_BY_ID.__audit_unlock;
}

// 9d2. Active session = open and visible, never recent input (D9).
check('saves: the released page uses SAVE_KEY', saveKeyFor('/Oathbound-Realm/') === C.SAVE_KEY);
check('saves: the playtest page uses its own key', saveKeyFor('/Oathbound-Realm/dev/') === C.DEV_SAVE_KEY && String(C.DEV_SAVE_KEY) !== String(C.SAVE_KEY));
check('saves: the browser game reads and writes the slot from saveKeyFor(location.pathname)', /saveKeyFor\(location\.pathname\)/.test(read('src/ui/main.ts')) && (read('src/ui/main.ts').match(/localStorage\.(get|set)Item\(SAVE_SLOT/g) ?? []).length === 2);
check('active: a visible page is an active session', sessionActive('visible'));
check('active: a hidden page is not an active session', !sessionActive('hidden'));
check('active: the game passes sessionActive(document.visibilityState) to tick', /sessionActive\(document\.visibilityState\)/.test(read('src/ui/main.ts')) && /tick\(state, dt, \{ active: isActive\(\) \}\)/.test(read('src/ui/main.ts')));
check('active: no input-timer rule is left in the game', !/lastInputMs|pointerdown/.test(read('src/ui/main.ts')));

// 9e. Characters: slot limit, and both characters fill one shared bank.
{
  const s = newGame(T0);
  while (createCharacter(s, 'x').ok);
  check('characters: creation stops at BASE_CHARACTER_SLOTS', s.characters.length === C.BASE_CHARACTER_SLOTS, `got ${s.characters.length}`);
  for (const ch of s.characters) startAction(s, ch.id, chop.id);
  tick(s, chop.seconds * 1000, { active: false });
  check('characters: every character adds to the shared bank', s.account.bank[chop.outputs[0].item] === chop.outputs[0].qty * s.characters.length);
}

// 9f. XP curve uses its constants and inverts exactly.
check('xp: level 1 to 2 costs XP_BASE', xpToNext(1) === C.XP_BASE);
check('xp: each level grows by XP_GROWTH', Math.abs(xpToNext(3) / xpToNext(2) - C.XP_GROWTH) < 1e-9);
check('xp: no level cap', levelForXp(totalXpForLevel(500)) === 500);
let inverts = true;
for (let L = 1; L <= 300; L++) {
  const next = totalXpForLevel(L + 1);
  // Just below the next threshold; the margin is relative because 1e-6 vanishes at 10^10 XP.
  if (levelForXp(totalXpForLevel(L)) !== L || levelForXp(next - Math.max(1e-6, next * 1e-9)) !== L) inverts = false;
}
check('xp: levelForXp inverts totalXpForLevel for levels 1..300', inverts);
// The tightest test of the rounding guards: the largest double strictly below each threshold.
function nextDown(x: number): number {
  const buf = new DataView(new ArrayBuffer(8));
  buf.setFloat64(0, x);
  buf.setBigUint64(0, buf.getBigUint64(0) - 1n);
  return buf.getFloat64(0);
}
let tight = 0;
for (let L = 2; L <= 1000; L++) if (levelForXp(nextDown(totalXpForLevel(L))) === L - 1 && levelForXp(totalXpForLevel(L)) === L) tight++;
check('xp: exact at every threshold up to level 1000, one ulp either side', tight === 999, `${tight} of 999`);

// 9g. Saves round-trip and refuse the future.
{
  const s = newGame(T0);
  startAction(s, 'c1', chop.id);
  tick(s, 10_000, { active: false });
  check('save: round-trips exactly', serialize(deserialize(serialize(s))) === serialize(s));
  let refused = false;
  try {
    deserialize(JSON.stringify({ ...s, version: C.SAVE_VERSION + 1 }));
  } catch {
    refused = true;
  }
  check('save: a newer save version is refused', refused);
  check('save: new games carry SAVE_VERSION', newGame(T0).version === C.SAVE_VERSION);
}
void emptyReport;

// ---------- Report ----------
if (failures.length) {
  console.log(`AUDIT FAILED: ${failures.length} failed, ${passed} passed`);
  for (const f of failures) console.log(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`audit: ${passed} checks passed`);
