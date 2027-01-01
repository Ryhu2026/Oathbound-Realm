// Mutation test (PLAYBOOK 3.3). Breaks the game and the documents the way a careless edit would and
// checks that the audit notices every one. MISSED = a hole in the gate. DEAD (target text gone) = failure.
// Restores every file it touched. Run on a committed tree: npm run mutate
//   npm run mutate                 every mutation (the gate for main: release and CI always run this)
//   npm run mutate:changed         only mutations on files changed since the git tag mutate-green, plus new mutations (D33)
//   node --import tsx tools/audit-mutate.ts --check-targets   only check that every mutation's target text still exists (seconds)
// A passing run on a clean tree moves the tag mutate-green to HEAD: everything up to it has been mutation-tested. It also pushes the branch mutate-proven,
// which the workflow .github/workflows/mutate-tag.yml turns into the tag on GitHub (D75); a fresh clone fetches the tag or that branch.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync, execSync } from 'node:child_process';

const ROOT = join(import.meta.dirname, '..');

interface Mutation {
  name: string;
  file: string;
  from: string;
  to: string;
  /** Set on a mutation of this very file: the list below holds the same text, and the list comes first, so the real code
   * is the LAST occurrence. Without this the mutation edits its own entry, the game is untouched and nothing is proven (D100). */
  last?: true;
}

/** Replace the first occurrence of `from`, or the last one for a mutation of this file (D100). */
function applyMutation(text: string, m: Mutation): string {
  if (!m.last) return text.replace(m.from, m.to);
  const at = text.lastIndexOf(m.from);
  return at < 0 ? text : text.slice(0, at) + m.to + text.slice(at + m.from.length);
}

const M: Mutation[] = [
  { name: 'rules: a focus that does not fit the style still applies', file: 'src/core/rules.ts', from: 'if (ch.focus !== \'all\' && all.includes(ch.focus))', to: 'if (ch.focus !== \'all\')' },
  { name: 'rules: a focused skill gets one share only', file: 'src/core/rules.ts', from: 'return { skills: [ch.focus], share: TRAINING_POOL };', to: 'return { skills: [ch.focus], share: 1 };' },
  { name: 'rules: a focus on all gives double shares', file: 'src/core/rules.ts', from: 'return { skills: [...all], share: TRAINING_POOL / all.length };', to: 'return { skills: [...all], share: TRAINING_POOL * 2 / all.length };' },
  { name: 'rules: melee trains Hitpoints-like skills only', file: 'src/core/rules.ts', from: 'melee: [\'attack\', \'strength\', \'defence\'],', to: 'melee: [\'attack\', \'strength\'],' },
  { name: 'rules: ranged does not train Defence', file: 'src/core/rules.ts', from: 'ranged: [\'ranged\', \'defence\'],', to: 'ranged: [\'ranged\'],' },
  { name: 'rules: magic trains Ranged', file: 'src/core/rules.ts', from: 'magic: [\'magic\', \'defence\'],', to: 'magic: [\'ranged\', \'defence\'],' },
  { name: 'rules: Strength cannot be chosen as a focus', file: 'src/core/rules.ts', from: '[\'all\', \'attack\', \'strength\', \'defence\', \'ranged\', \'magic\']', to: '[\'all\', \'attack\', \'defence\', \'ranged\', \'magic\']' },
  { name: 'rules: Hitpoints can be chosen as a focus', file: 'src/core/rules.ts', from: '[\'all\', \'attack\', \'strength\', \'defence\', \'ranged\', \'magic\']', to: '[\'all\', \'attack\', \'strength\', \'defence\', \'ranged\', \'magic\', \'hitpoints\']' },
  { name: 'combat: the focus is ignored when the XP is given', file: 'src/core/combat.ts', from: 'const split = trainingSplit(ch);', to: 'const split = { skills: [\'attack\', \'strength\', \'defence\'], share: 1 };' },
  { name: 'combat: the focus share is not applied', file: 'src/core/combat.ts', from: 'ch.skillXp[id] = (ch.skillXp[id] ?? 0) + xp * split.share;', to: 'ch.skillXp[id] = (ch.skillXp[id] ?? 0) + xp;' },
  { name: 'combat: the focus share is not reported', file: 'src/core/combat.ts', from: 'credit(report, ch.id, \'xp\', id, xp * split.share);', to: 'credit(report, ch.id, \'xp\', id, xp);' },
  { name: 'commands: any skill can be a focus', file: 'src/core/commands.ts', from: 'if (!FOCUS_CHOICES.includes(focus)) return { ok: false, reason: \'no such skill to focus on\' };', to: '' },
  { name: 'commands: the focus is not stored', file: 'src/core/commands.ts', from: '  ch.focus = focus;\n', to: '' },
  { name: 'save: the 15 to 16 migration forgets the focus', file: 'src/core/save.ts', from: 'c.focus = \'all\';', to: '' },
  { name: 'data: pages stop sorting actions by level', file: 'src/data/actions.ts', from: '.sort((a, b) => a.level - b.level);\n', to: ';\n' },
  { name: 'ui: the page lists actions in table order', file: 'src/ui/main.ts', from: 'const all = actionsOf(sk.id);', to: 'const all = ACTIONS.filter((a) => a.skill === sk.id);' },
  { name: 'ui: the focus buttons do nothing', file: 'src/ui/main.ts', from: 'if (t.dataset.setFocus) setFocus(state, selected, t.dataset.setFocus);', to: '' },
  { name: 'ui: the Adventure page hides the training choice', file: 'src/ui/main.ts', from: '<div class="heroextra">${trainingHtml(ch)}${fightPrayers(ch)}</div>', to: '<div class="heroextra">${fightPrayers(ch)}</div>' },
  { name: 'css: the notice rows use the header button colours', file: 'index.html', from: 'header #bellmenu button.note { text-align: left; background: var(--panel); color: var(--ink);', to: 'header #bellmenu button.note { text-align: left;' },
  { name: 'rules: a bow or staff does not change the style', file: 'src/core/rules.ts', from: 'return e?.slot === \'weapon\' && e.style ? e.style : \'melee\';', to: 'return \'melee\';' },
  { name: 'rules: ranged accuracy uses Attack', file: 'src/core/rules.ts', from: 'ranged: { accuracy: \'ranged\', damage: \'ranged\' }', to: 'ranged: { accuracy: \'attack\', damage: \'ranged\' }' },
  { name: 'rules: ranged damage uses Strength', file: 'src/core/rules.ts', from: 'ranged: { accuracy: \'ranged\', damage: \'ranged\' }', to: 'ranged: { accuracy: \'ranged\', damage: \'strength\' }' },
  { name: 'rules: magic accuracy uses Attack', file: 'src/core/rules.ts', from: 'magic: { accuracy: \'magic\', damage: \'magic\' }', to: 'magic: { accuracy: \'attack\', damage: \'magic\' }' },
  { name: 'rules: a spell works above the Magic level', file: 'src/core/rules.ts', from: 'return sp && skillLevel(ch, \'magic\') >= sp.level ? sp : undefined;', to: 'return sp;' },
  { name: 'rules: any item counts as arrows', file: 'src/core/rules.ts', from: 'return it?.ammo ? it : undefined;', to: 'return it;' },
  { name: 'rules: supplies of a spell are the dearest rune', file: 'src/core/rules.ts', from: 'Math.min(...sp.cost.map(', to: 'Math.max(...sp.cost.map(' },
  { name: 'rules: supplies ignore the rune quantity', file: 'src/core/rules.ts', from: 'Math.floor((bank[c.item] ?? 0) / c.qty)', to: 'Math.floor(bank[c.item] ?? 0)' },
  { name: 'rules: supplies of a bow are always 1', file: 'src/core/rules.ts', from: 'return a ? Math.max(0, bank[a.id] ?? 0) : 0;', to: 'return a ? 1 : 0;' },
  { name: 'rules: melee reports supplies', file: 'src/core/rules.ts', from: 'if (style === \'melee\') return null;', to: 'if (style === \'melee\') return 0;' },
  { name: 'rules: arrows add no damage', file: 'src/core/rules.ts', from: 'chosenAmmo(ch)?.ammo?.damage ?? 0) : 0;', to: '0) : 0;' },
  { name: 'rules: the staff adds no damage to a spell', file: 'src/core/rules.ts', from: 'return sp ? sp.maxHit + equipmentTotals(ch).damage : 0;', to: 'return sp ? sp.maxHit : 0;' },
  { name: 'rules: Ranged counts once in the combat level', file: 'src/core/rules.ts', from: '2 * skillLevel(ch, \'ranged\')', to: 'skillLevel(ch, \'ranged\')' },
  { name: 'rules: Magic does not count in the combat level', file: 'src/core/rules.ts', from: ', 2 * skillLevel(ch, \'magic\'))', to: ', 0)' },
  { name: 'rules: the worst style counts in the combat level', file: 'src/core/rules.ts', from: 'const style = Math.max(skillLevel(ch, \'attack\')', to: 'const style = Math.min(skillLevel(ch, \'attack\')' },
  { name: 'combat: no supplies still attacks', file: 'src/core/combat.ts', from: '(suppliesLeft(state, ch) ?? 0) < 1', to: 'false' },
  { name: 'combat: arrows are not spent', file: 'src/core/combat.ts', from: 'if (style === \'ranged\') state.account.bank[chosenAmmo(ch)!.id] -= 1;', to: '' },
  { name: 'combat: runes are not spent', file: 'src/core/combat.ts', from: 'if (style === \'magic\') for (const r of chosenSpell(ch)!.cost) state.account.bank[r.item] -= r.qty;', to: '' },
  { name: 'commands: anything can be chosen as arrows', file: 'src/core/commands.ts', from: 'if (itemId !== null && !ITEM_BY_ID[itemId]?.ammo) return { ok: false, reason: \'those are not arrows\' };', to: '' },
  { name: 'commands: a spell can be chosen above the Magic level', file: 'src/core/commands.ts', from: 'if (skillLevel(ch, \'magic\') < sp.level) return { ok: false, reason: `needs Magic level ${sp.level}` };', to: '' },
  { name: 'commands: an unknown spell can be chosen', file: 'src/core/commands.ts', from: 'if (!sp) return { ok: false, reason: \'no such spell\' };', to: '' },
  { name: 'commands: gear can be bought without coins', file: 'src/core/commands.ts', from: 'if ((state.account.bank.coins ?? 0) < row.price) return { ok: false, reason: \'not enough coins\' };', to: '' },
  { name: 'commands: gear costs nothing', file: 'src/core/commands.ts', from: 'state.account.bank.coins -= row.price;', to: '' },
  { name: 'commands: gear gives one, not the bundle', file: 'src/core/commands.ts', from: '(state.account.bank[row.item] ?? 0) + row.qty;', to: '(state.account.bank[row.item] ?? 0) + 1;' },
  { name: 'commands: gear ignores a full Bank', file: 'src/core/commands.ts', from: 'if (!bankHasRoom(state, [{ item: row.item, qty: row.qty }], [{ item: \'coins\', qty: row.price }])) return { ok: false, reason: \'the Bank is full\' };', to: '' },
  { name: 'commands: anything not in the gear list can be bought', file: 'src/core/commands.ts', from: 'if (!row) return { ok: false, reason: \'not for sale\' };', to: 'if (!row) return { ok: true };' },
  { name: 'commands: wearing a bow picks the worst arrows', file: 'src/core/commands.ts', from: 'b.ammo!.damage - a.ammo!.damage', to: 'a.ammo!.damage - b.ammo!.damage' },
  { name: 'commands: wearing a staff picks the weakest spell', file: 'src/core/commands.ts', from: 'b.level - a.level', to: 'a.level - b.level' },
  { name: 'commands: wearing a weapon overrides the arrows chosen', file: 'src/core/commands.ts', from: 'if (style === \'ranged\' && !chosenAmmo(ch)) {', to: 'if (style === \'ranged\') {' },
  { name: 'commands: wearing a staff picks a spell above the level', file: 'src/core/commands.ts', from: 'SPELLS.filter((s) => skillLevel(ch, \'magic\') >= s.level)', to: 'SPELLS.filter(() => true)' },
  { name: 'prayers: a prayer with no mechanic works', file: 'src/data/prayers.ts', from: '!p.effects.later;', to: 'true;' },
  { name: 'save: the 14 to 15 migration forgets Ranged', file: 'src/core/save.ts', from: 'c.skillXp.ranged = 0;', to: '' },
  { name: 'save: the 14 to 15 migration forgets the arrows', file: 'src/core/save.ts', from: 'c.ammo = null;', to: '' },
  { name: 'ui: the fight view hides the supplies', file: 'src/ui/main.ts', from: '${combatStyle(ch) === \'melee\' ? \'\' : statRow(\'Supplies\', suppliesText(ch))}', to: '${\'\'}' },
  { name: 'ui: the arrows buttons do nothing', file: 'src/ui/main.ts', from: 'if (t.dataset.setAmmo) setAmmo(state, selected, t.dataset.setAmmo);', to: '' },
  { name: 'ui: the spell buttons do nothing', file: 'src/ui/main.ts', from: 'if (t.dataset.setSpell) setSpell(state, selected, t.dataset.setSpell);', to: '' },
  { name: 'ui: the Shop gear buttons do nothing', file: 'src/ui/main.ts', from: 'const r = buyGear(state, t.dataset.buyGear);', to: 'const r = { ok: true } as { ok: boolean; reason?: string };' },
  { name: 'actions: the failure chance never drops to the floor', file: 'src/data/actions.ts', from: 'Math.max(FAIL_MIN, a.risk - FAIL_DROP_PER_LEVEL', to: 'Math.max(0, a.risk - FAIL_DROP_PER_LEVEL' },
  { name: 'actions: the failure chance ignores the level', file: 'src/data/actions.ts', from: 'FAIL_DROP_PER_LEVEL * Math.max(0, level - a.level)', to: '0' },
  { name: 'actions: a risky action never fails', file: 'src/core/tick.ts', from: 'if (roll < failChance(action, skillLevel(ch, action.skill))) continue;', to: '' },
  { name: 'tick: a failed try gives the outputs anyway', file: 'src/core/tick.ts', from: 'action.skill))) continue;', to: 'action.skill))) { /* nothing */ }' },
  { name: 'tick: a risky action does not advance the random numbers', file: 'src/core/tick.ts', from: '      state.rng = next;\n      if (roll', to: '      if (roll' },
  { name: 'tick: unwatered plants grow at full speed', file: 'src/core/tick.ts', from: 'plot.watered ? 1 : UNWATERED_SPEED', to: '1' },
  { name: 'tick: watered plants grow at half speed', file: 'src/core/tick.ts', from: 'plot.watered ? 1 : UNWATERED_SPEED', to: 'UNWATERED_SPEED' },
  { name: 'tick: plants never stop growing', file: 'src/core/tick.ts', from: 'Math.min(seed.growSeconds * 1000, plot.growMs', to: 'Math.min(Infinity, plot.growMs' },
  { name: 'commands: planting needs no Farming level', file: 'src/core/commands.ts', from: "if (skillLevel(ch, 'farming') < seed.level)", to: 'if (false)' },
  { name: 'commands: planting needs no seed in the Bank', file: 'src/core/commands.ts', from: "if ((state.account.bank[seed.item] ?? 0) < 1) return { ok: false, reason: 'no seed in the Bank' };", to: '' },
  { name: 'commands: planting keeps the seed', file: 'src/core/commands.ts', from: 'state.account.bank[seed.item] -= 1;', to: '' },
  { name: 'commands: planting over a plant is allowed', file: 'src/core/commands.ts', from: "if (plot.seed) return { ok: false, reason: 'the plot is not empty' };", to: '' },
  { name: 'commands: a plant can be watered twice', file: 'src/core/commands.ts', from: "if (plot.watered) return { ok: false, reason: 'already watered' };", to: '' },
  { name: 'commands: an empty plot can be watered', file: 'src/core/commands.ts', from: "if (!plot.seed) return { ok: false, reason: 'nothing is planted' };\n  if (plot.watered)", to: 'if (plot.watered)' },
  { name: 'commands: a young plant can be harvested', file: 'src/core/commands.ts', from: "if (plot.growMs < seed.growSeconds * 1000) return { ok: false, reason: 'not grown yet' };", to: '' },
  { name: 'commands: harvest ignores a full Bank', file: 'src/core/commands.ts', from: "if (!bankHasRoom(state, seed.yield, [])) return { ok: false, reason: 'the Bank is full' };", to: '' },
  { name: 'commands: harvest gives no Farming XP', file: 'src/core/commands.ts', from: 'ch.skillXp.farming = (ch.skillXp.farming ?? 0) + seed.xp;', to: '' },
  { name: 'commands: harvest leaves the plot planted', file: 'src/core/commands.ts', from: "state.account.farm[plotIndex] = { seed: null, growMs: 0, watered: false };\n  return { ok: true };\n}\n", to: 'return { ok: true };\n}\n' },
  { name: 'save: the 13 to 14 migration makes no plots', file: 'src/core/save.ts', from: 'old.account.farm = Array.from({ length: 3 }', to: 'old.account.farm = Array.from({ length: 0 }' },
  { name: 'save: the 13 to 14 migration gives no Farming XP slot', file: 'src/core/save.ts', from: 'c.skillXp.farming = 0;', to: '' },
  { name: 'ui: the area tabs do nothing', file: 'src/ui/main.ts', from: 'settings.groupTab[page] = t.dataset.spot;', to: '' },
  { name: 'ui: risky cards hide the fail chance', file: 'src/ui/main.ts', from: '% to fail · ', to: ' · ' },
  { name: 'nav: an empty PLANNED group stays', file: 'src/ui/nav.ts', from: 'n.items.length > 0', to: 'true' },
  // --- Engine behaviour: delete the line that applies a rule ---
  { name: 'look: remove the Mine verb', file: 'src/ui/look.ts', from: "mining: 'Mine'", to: "mining: ''" },
  { name: 'look: point the tin icon at a missing file', file: 'src/ui/look.ts', from: "mine_tin: 'tin'", to: "mine_tin: 'tinn'" },
  { name: 'rules: combat level ignores Attack and Strength', file: 'src/core/rules.ts', from: 'const style = Math.max(skillLevel(ch, \'attack\') + skillLevel(ch, \'strength\'), ', to: 'const style = Math.max(0, ' },
  { name: 'build: stop copying the icons', file: 'tools/build.ts', from: "cpSync(join(ROOT, 'src/assets/icons'), join(OUT, 'icons'), { recursive: true });", to: '' },
  { name: 'items: change a tag without the docs', file: 'src/data/items.ts', from: "name: 'Copper Ore', tag: 'Ore'", to: "name: 'Copper Ore', tag: 'Metal'" },
  { name: 'planned: the placeholder page is unwired', file: 'src/ui/main.ts', from: 'renderPlannedPage(page);', to: 'renderSkillPage(ch, page);' },
  { name: 'rules: gear accuracy ignored in the accuracy rating', file: 'src/core/rules.ts', from: '+ ACCURACY_PAD + equipmentTotals(ch).accuracy;', to: '+ ACCURACY_PAD;' },
  { name: 'rules: gear defence ignored in the defence rating', file: 'src/core/rules.ts', from: 'return boostedLevel(ch, \'defence\') + ACCURACY_PAD + worn;', to: 'return boostedLevel(ch, \'defence\') + ACCURACY_PAD;' },
  { name: 'rules: hit chance ignores the defender', file: 'src/core/rules.ts', from: 'return accuracy / (accuracy + defence);', to: 'return accuracy / (accuracy + 10);' },
  { name: 'combat: the monster hits against the wrong rating', file: 'src/core/combat.ts', from: 'hitChance(m.accuracy, defenceAgainst(ch, m.attack))', to: 'hitChance(m.accuracy, m.defence)' },
  { name: 'combat: you hit using the raw Attack level', file: 'src/core/combat.ts', from: 'playerHitChance(ch, m.defence)', to: "hitChance(skillLevel(ch, 'attack'), m.defence)" },
  { name: 'rules: armor stats are not summed', file: 'src/core/rules.ts', from: 't.defence += st.defence;', to: '' },
  { name: 'items: a weapon changes accuracy without the docs', file: 'src/data/items.ts', from: 'equipment: sword(4, 8)', to: 'equipment: sword(4, 9)' },
  { name: 'monsters: a defence rating changed without the docs', file: 'src/data/monsters.ts', from: 'accuracy: 8, defence: 8,', to: 'accuracy: 8, defence: 9,' },
  { name: 'ui: the monster card drops the defence rating', file: 'src/ui/main.ts', from: "statRow('Defence rating', String(mo.defence))", to: "''" },
  { name: 'nav: the Equipment page is dropped from the panel', file: 'src/ui/nav.ts', from: "    { id: EQUIPMENT_PAGE, label: 'Equipment' },\n", to: '' },
  { name: 'look: a slot is left off the Equipment page', file: 'src/ui/look.ts', from: "['gloves', 'boots', 'ring'],", to: "['gloves', 'boots', null]," },
  { name: 'items: a slot is dropped from the slot list', file: 'src/data/items.ts', from: "'legs', 'gloves', 'boots', 'ring'];", to: "'legs', 'gloves', 'boots'];" },
  { name: 'save: the old armor slot item is lost in migration', file: 'src/core/save.ts', from: "if (worn) old.account.bank[worn] = (old.account.bank[worn] ?? 0) + 1;", to: '' },
  { name: 'areas: the difficulty changed without the docs', file: 'src/data/areas.ts', from: "difficulty: ['Easy']", to: "difficulty: ['Hard']" },
  { name: 'areas: the tab list loses Combat Areas', file: 'src/data/areas.ts', from: "label: 'Combat Areas' }," , to: "label: 'Fights' }," },
  { name: 'ui: the enemy list stays open after choosing an enemy', file: 'src/ui/main.ts', from: "pickerOpen = false; // the area list folds away", to: "pickerOpen = true; // the area list folds away" },
  { name: 'loot: drops skip the loot window and go to the bank', file: 'src/core/combat.ts', from: 'if (addLoot(ch, d.item, qty)) {', to: 'if (((state.account.bank[d.item] = (state.account.bank[d.item] ?? 0) + qty), true)) {' },
  { name: 'loot: stacks never merge', file: 'src/core/loot.ts', from: 'if (stack) {', to: 'if (false && stack) {' },
  { name: 'loot: the window has no size limit', file: 'src/core/loot.ts', from: 'if (ch.loot.length >= LOOT_SLOTS) return false;', to: '' },
  { name: 'loot: collecting does not empty the window', file: 'src/core/loot.ts', from: '  ch.loot = left;\n  return moved;', to: '  return moved;' },
  { name: 'loot: stopping a fight keeps the loot', file: 'src/core/commands.ts', from: "  ch.combat = null;\n  ch.loot = [];", to: '  ch.combat = null;' },
  { name: 'loot: defeat keeps the loot', file: 'src/core/combat.ts', from: '  ch.loot = [];\n', to: '' },
  { name: 'loot: switching enemy wipes the window', file: 'src/core/commands.ts', from: "  ch.action = null;\n  ch.combat = { monsterId,", to: "  ch.action = null;\n  ch.loot = [];\n  ch.combat = { monsterId," },
  { name: 'ui: skill cards stop querying the bank', file: 'src/ui/main.ts', from: "(el.textContent = fmtNum(bankCount(state, el.dataset.bank!)))", to: "(el.textContent = '')" },
  { name: 'ui: slots are not clickable', file: 'src/ui/main.ts', from: 'data-slot="${slot}" title="${SLOT_NAME[slot]}: empty. Click to choose an item"', to: 'title="${SLOT_NAME[slot]}: empty. Click to choose an item"' },
  { name: 'monsters: a loot line changes without the docs', file: 'src/data/monsters.ts', from: "chance: 0.05, min: 1, max: 1", to: "chance: 0.5, min: 1, max: 1" },
  { name: 'tick: delete the XP grant', file: 'src/core/tick.ts', from: '    add(ch.skillXp, action.skill, xp);\n', to: '' },
  { name: 'tick: delete outputs into the bank', file: 'src/core/tick.ts', from: '      add(bank, s.item, qty);\n', to: '' },
  { name: 'tick: delete input consumption', file: 'src/core/tick.ts', from: '    for (const s of action.inputs) bank[s.item] -= s.qty;\n', to: '' },
  { name: 'tick: delete the wait for missing inputs', file: 'src/core/tick.ts', from: 'if (!action.inputs.every((s) => (bank[s.item] ?? 0) >= s.qty) || !bankHasRoom(state, action.outputs, action.inputs)) {', to: 'if (false) {' },
  { name: 'tick: only one completion per step', file: 'src/core/tick.ts', from: 'while (ch.action.progressMs >= durationMs) {', to: 'if (ch.action.progressMs >= durationMs) {' },
  { name: 'commands: delete the level requirement', file: 'src/core/commands.ts', from: "  if (skillLevel(ch, action.skill) < action.level) return { ok: false, reason: 'level too low' };\n", to: '' },
  { name: 'commands: delete the slot limit', file: 'src/core/commands.ts', from: "  if (state.characters.length >= characterSlots(state)) return { ok: false, reason: 'no free character slot' };\n", to: '' },
  { name: 'offline: delete the cap', file: 'src/core/offline.ts', from: 'Math.min(awayMs, capMs)', to: 'awayMs' },
  { name: 'offline: delete moving lastSeenMs', file: 'src/core/offline.ts', from: '  state.lastSeenMs = nowMs;\n', to: '' },
  { name: 'offline: catch-up counts as active', file: 'src/core/offline.ts', from: '{ active: false }', to: '{ active: true }' },
  { name: 'rules: delete unlocks raising the offline cap', file: 'src/core/rules.ts', from: '  for (const id of state.account.unlocks) hours += UNLOCK_BY_ID[id]?.offlineHours ?? 0;\n', to: '' },
  { name: 'rules: delete unlocks raising character slots', file: 'src/core/rules.ts', from: '  for (const id of state.account.unlocks) slots += UNLOCK_BY_ID[id]?.characterSlots ?? 0;\n', to: '' },
  { name: 'xp: the curve does not double', file: 'src/core/xp.ts', from: 'XP_CURVE_BASE * Math.pow(2, l / XP_CURVE_DOUBLING)', to: 'XP_CURVE_BASE * l' },
  { name: 'xp: the divisor is ignored', file: 'src/core/xp.ts', from: 'Math.floor(pointsAt(level) / XP_CURVE_DIVISOR)', to: 'Math.floor(pointsAt(level) / 3)' },
  { name: 'xp: the level search stops one too low', file: 'src/core/xp.ts', from: '    if (totalXpForLevel(mid) <= xp) lo = mid;', to: '    if (totalXpForLevel(mid) < xp) lo = mid;' },
  // (Deleting the closed-form estimate itself is an equivalent mutation: the guards still reach the right level,
  // only slower. Replaced by the downward guard, which the one-ulp threshold check proves is needed.)
  { name: 'save: delete refusing newer saves', file: 'src/core/save.ts', from: "  if (data.version > SAVE_VERSION) throw new Error(`save is from a newer version (${data.version})`);\n", to: '' },
  { name: 'state: new games lose SAVE_VERSION', file: 'src/core/state.ts', from: '    version: SAVE_VERSION,', to: '    version: 0,' },
  { name: 'rules: every session counts as active', file: 'src/core/rules.ts', from: "  return visibility === 'visible';", to: '  return true;' },
  { name: 'ui: stop asking the browser whether the page is visible', file: 'src/ui/main.ts', from: 'return sessionActive(document.visibilityState);', to: 'return true;' },
  { name: 'ui: a click timer creeps back in', file: 'src/ui/main.ts', from: 'function isActive(): boolean {', to: "addEventListener('pointerdown', () => 0);\nfunction isActive(): boolean {" },
  { name: 'ui: active flag no longer reaches tick', file: 'src/ui/main.ts', from: 'tick(state, dt, { active: isActive() }).events', to: 'tick(state, dt, { active: false }).events' },
  { name: 'rules: the playtest page shares the released save', file: 'src/core/rules.ts', from: "return pathname.includes('/dev/') ? DEV_SAVE_KEY : SAVE_KEY;", to: 'return SAVE_KEY;' },
  { name: 'ui: the game stops using the per-page save slot', file: 'src/ui/main.ts', from: 'const SAVE_BASE = saveKeyFor(location.pathname);', to: "const SAVE_BASE = 'oathbound-save';" },
  { name: 'data: coal can no longer be mined', file: 'src/data/actions.ts', from: "outputs: [{ item: 'coal', qty: 1 }]", to: "outputs: [{ item: 'copper_ore', qty: 1 }]" },
  { name: 'combat: monsters never hurt you', file: 'src/core/combat.ts', from: "  ch.hp -= dmg;", to: "  ch.hp -= 0;" },
  { name: 'combat: kills give no XP', file: 'src/core/combat.ts', from: 'ch.skillXp[id] = (ch.skillXp[id] ?? 0) + xp * split.share;', to: 'ch.skillXp[id] = (ch.skillXp[id] ?? 0) + 0;' },
  { name: 'combat: loot is never rolled in', file: 'src/core/combat.ts', from: "if (roll(state) >= d.chance) continue;", to: "continue;" },
  { name: 'combat: defeat does not restore hit points', file: 'src/core/combat.ts', from: "  ch.combat = null;\n  ch.hp = maxHp(ch);", to: "  ch.combat = null;\n  ch.hp = 1;" },
  { name: 'combat: hit points never regenerate', file: 'src/core/combat.ts', from: "ch.hp = Math.min(top, ch.hp + Math.ceil(top * REGEN_FRACTION));", to: "ch.hp = ch.hp;" },
  { name: 'combat: events handled once per tick, so tick size matters', file: 'src/core/combat.ts', from: "  while (left > 0) {", to: "  if (left > 0) {" },
  { name: 'rules: worn equipment adds no damage', file: 'src/core/rules.ts', from: '+ equipmentTotals(ch).damage + arrow;', to: '+ arrow;' },
  { name: 'commands: abilities work without an active session', file: 'src/core/commands.ts', from: "  if (!active) return { ok: false, reason: 'abilities need an active session' };", to: "" },
  { name: 'commands: Second Wind heals nothing', file: 'src/core/commands.ts', from: "    ch.hp = Math.min(maxHp(ch), ch.hp + Math.ceil(maxHp(ch) * ab.amount));", to: "    ch.hp = ch.hp;" },
  { name: 'commands: swapping a weapon loses the old one', file: 'src/core/commands.ts', from: "  if (old) state.account.bank[old] = (state.account.bank[old] ?? 0) + 1;\n  ch.equipment[item.equipment.slot] = itemId;", to: "  ch.equipment[item.equipment.slot] = itemId;" },
  { name: 'commands: a skill action no longer ends the fight', file: 'src/core/commands.ts', from: "  endFight(ch);\n  ch.action = { actionId, progressMs: 0 };", to: "  ch.action = { actionId, progressMs: 0 };" },
  { name: 'commands: a fight no longer ends the skill action', file: 'src/core/commands.ts', from: "  ch.action = null;\n  ch.combat = { monsterId,", to: "  ch.combat = { monsterId," },
  { name: 'save: the version-2 migration drops the worn weapon', file: 'src/core/save.ts', from: 'next[slot] = ch.equipment?.[slot] ?? null;', to: 'next[slot] = null;' },
  { name: "docs: a monster's number changed in the document", file: 'COMBAT.md', from: "| duck | Duck | 16 | 8 | 8 | 2 | 3 | 9 |", to: "| duck | Duck | 16 | 8 | 8 | 2 | 3 | 42 |" },
  { name: 'docs: a drop chance changed in the document', file: 'COMBAT.md', from: "| farm_hand | bronze_sword | 0.04 | 1 |", to: "| farm_hand | bronze_sword | 0.1 | 1 |" },
  { name: "data: a monster's hit points changed without the document", file: 'src/data/monsters.ts', from: "id: 'rat', name: 'Rat', hitpoints: 16,", to: "id: 'rat', name: 'Rat', hitpoints: 18," },
  { name: 'nav: the non-combat group is dropped from the panel', file: 'src/ui/nav.ts', from: "    { id: 'non_combat', label: 'NON-COMBAT', items: SKILLS.filter((s) => s.kind !== 'combat' && s.kind !== 'support').map((s) => ({ id: s.id, label: s.name })) },\n", to: '' },
  { name: 'nav: the Bank page is dropped from the panel', file: 'src/ui/nav.ts', from: "    { id: BANK_PAGE, label: 'Bank' },\n", to: '' },
  { name: 'data: a monster left out of every area', file: 'src/data/areas.ts', from: "monsters: ['chicken', 'duck', 'cow', 'farm_hand', 'master_farmer']", to: "monsters: ['chicken', 'duck', 'cow', 'farm_hand']" },
  { name: 'docs: an area lists the wrong monsters', file: 'COMBAT.md', from: '| sunlit_commons | Sunlit Commons | Easy | 1 | chicken, duck, cow, farm_hand, master_farmer | - |', to: '| sunlit_commons | Sunlit Commons | Easy | 1 | chicken, duck, cow, farm_hand | - |' },
  { name: 'ui: the panel can no longer be folded away', file: 'src/ui/main.ts', from: "if (t.id === 'nav-toggle') navCollapsed = !navCollapsed;", to: '' },
  { name: 'ui: stop reading AUTOSAVE_SECONDS', file: 'src/ui/main.ts', from: 'AUTOSAVE_SECONDS * 1000', to: '10000' },
  // --- Batch 1 (D22): notices, rates, milestones, settings, fonts, smoke test ---
  { name: 'tick: a level-up raises no level notice', file: 'src/core/tick.ts', from: 'lvl <= now; lvl++', to: 'lvl < now; lvl++' },
  { name: 'tick: an unlocked action raises no notice', file: 'src/core/tick.ts', from: 'if (a.skill === sk.id && a.level === lvl) pushEvent', to: 'if (false && a.skill === sk.id && a.level === lvl) pushEvent' },
  { name: 'combat: no drop counts as rare', file: 'src/core/combat.ts', from: 'if (rare) pushEvent', to: 'if (false) pushEvent' },
  { name: 'combat: every drop counts as rare', file: 'src/core/combat.ts', from: 'if (rare) pushEvent', to: 'if (true) pushEvent' },
  { name: 'events: the report has no size limit', file: 'src/core/events.ts', from: 'if (events.length < EVENT_LIMIT) events.push(e);', to: 'events.push(e);' },
  { name: 'rate: old samples count toward XP per hour', file: 'src/core/rate.ts', from: 'now - s.t <= windowMs', to: 'true' },
  { name: 'rate: XP per hour uses the wrong unit', file: 'src/core/rate.ts', from: '(last.xp - first.xp) * 3600_000', to: '(last.xp - first.xp) * 60_000' },
  { name: 'rate: time to go divides the wrong way', file: 'src/core/rate.ts', from: '(xpLeft * 3600) / perHour', to: '(perHour * 3600) / xpLeft' },
  { name: 'milestones: the next milestone includes the current level', file: 'src/core/milestones.ts', from: 'm.level > level', to: 'm.level >= level' },
  { name: 'milestones: the Hitpoints text hard-codes a number', file: 'src/data/milestones.ts', from: 'adds ${HP_PER_LEVEL} to your maximum hit points', to: 'adds 1 to your maximum hit points' },
  { name: 'docs: a milestone effect changed in the document', file: 'SKILLS.md', from: 'Hitpoints adds 5 maximum hit points per level', to: 'Hitpoints adds 4 maximum hit points per level' },
  { name: 'data: the rare drop threshold changed without the docs', file: 'src/data/constants.ts', from: 'export const RARE_DROP_CHANCE = 0.1;', to: 'export const RARE_DROP_CHANCE = 0.2;' },
  { name: 'docs: a notice constant row deleted', file: 'REFERENCE.md', from: '| NOTICE_HISTORY | 50 | Notices the bell menu keeps (D22) |\n', to: '' },
  { name: 'settings: the Settings page leaves the panel', file: 'src/ui/nav.ts', from: "    { id: SETTINGS_PAGE, label: 'Settings' },\n", to: '' },
  { name: 'settings: the settings key collides with the save', file: 'src/ui/settings.ts', from: '`${saveKey}-settings`', to: 'saveKey' },
  { name: 'settings: reset no longer needs RESET typed', file: 'src/ui/main.ts', from: "?.value === 'RESET') {", to: '?.value !== undefined) {' },
  { name: 'settings: export moves back to the Bank', file: 'src/ui/main.ts', from: '<p><button id="save-now">Save now</button> <button id="export">Export save</button>', to: '<p><button id="save-now">Save now</button> <button id="xport">Export save</button>' },
  { name: 'settings: the loot question ignores the setting', file: 'src/ui/main.ts', from: 'if (!settings.confirms || !ch.combat', to: 'if (!ch.combat' },
  { name: 'ui: pop-ups never expire', file: 'src/ui/main.ts', from: 'nowMs - n.at < TOAST_SECONDS * 1000', to: 'true' },
  { name: 'ui: pop-ups ignore the setting', file: 'src/ui/main.ts', from: 'if (popup && settings.toasts) toasts.push(n);', to: 'toasts.push(n);' },
  { name: 'ui: the notice history is unbounded', file: 'src/ui/main.ts', from: 'if (notes.length > NOTICE_HISTORY) notes.pop();', to: '' },
  { name: 'ui: the XP rate window is not the constant', file: 'src/ui/main.ts', from: 'nowMs, XP_RATE_WINDOW_SECONDS * 1000)', to: 'nowMs, 5000)' },
  { name: 'ui: catch-up while the tab slept raises no notices', file: 'src/ui/main.ts', from: 'addEvents(catchUp(state, now).report.events);', to: 'catchUp(state, now);' },
  { name: 'ui: the empty strip above pages returns', file: 'index.html', from: '#notice:empty { display: none; }', to: '' },
  { name: 'ui: the developer panel starts open', file: 'src/ui/dev.ts', from: "el.className = 'closed';", to: "el.className = '';" },
  { name: 'fonts: a face names a file the build does not copy', file: 'index.html', from: 'url(./fonts/cinzel-latin-700-normal.woff2)', to: 'url(./fonts/cinzel-latin-800-normal.woff2)' },
  { name: 'fonts: the build stops copying the licences', file: 'tools/build.ts', from: '`LICENSE-${pkg}.txt`', to: '`readme-${pkg}.txt`' },
  { name: 'gate: the playtest workflow stops running the smoke test', file: '.github/workflows/dev.yml', from: '      - run: npm run smoke\n', to: '' },
  { name: 'gate: the release workflow stops running the smoke test', file: '.github/workflows/release.yml', from: '      - run: npm run smoke\n', to: '' },
  { name: 'gate: the smoke command is removed', file: 'package.json', from: '"smoke": "node --import tsx tools/smoke.ts"', to: '"other": "node --import tsx tools/smoke.ts"' },
  // --- Batch 2 (D23): away report, character chips, item card ---
  { name: 'activity: a fight is described wrongly', file: 'src/core/activity.ts', from: '`Fighting ${', to: '`Attacking ${' },
  { name: 'activity: fight progress counts remaining health', file: 'src/core/activity.ts', from: '1 - ch.combat.monsterHp / m.hitpoints', to: 'ch.combat.monsterHp / m.hitpoints' },
  { name: 'report: a completion is not credited to its character', file: 'src/core/report.ts', from: '  mine(report, chId).completions++;', to: '' },
  { name: 'report: a death is not credited to its character', file: 'src/core/report.ts', from: '  mine(report, chId).deaths++;', to: '' },
  { name: 'offline: what a character was doing is not recorded', file: 'src/core/offline.ts', from: 'activity: activityOf(ch),', to: 'activity: { action: null, monster: null },' },
  { name: 'away: the cap flag is never set', file: 'src/core/away.ts', from: 'capped: r.awayMs > r.bankedMs', to: 'capped: false' },
  { name: 'away: levels that did not change are listed', file: 'src/core/away.ts', from: '.filter((l) => l.to > l.from)', to: '.filter(() => true)' },
  { name: 'itemfacts: crafting sources are dropped', file: 'src/core/itemfacts.ts', from: 'a.outputs.some((o) => o.item === itemId)', to: 'a.outputs.length < 0' },
  { name: 'itemfacts: crafting uses are dropped', file: 'src/core/itemfacts.ts', from: 'a.inputs.some((i) => i.item === itemId)', to: 'a.inputs.length < 0' },
  { name: 'items: a description changed without the docs', file: 'src/data/items.ts', from: 'A bar of bronze, the first metal a smith works.', to: 'A bar of bronze.' },
  { name: 'docs: an item description changed in the document', file: 'ITEMS.md', from: 'Bones left by a fallen monster.', to: 'Old bones.' },
  { name: 'data: the away threshold changed without the docs', file: 'src/data/constants.ts', from: 'export const AWAY_REPORT_MIN_SECONDS = 120;', to: 'export const AWAY_REPORT_MIN_SECONDS = 30;' },
  { name: 'ui: the away report opens for any absence', file: 'src/ui/main.ts', from: 'r.awayMs > AWAY_REPORT_MIN_SECONDS * 1000', to: 'r.awayMs > 0' },
  { name: 'ui: collect-and-close only reaches the selected character', file: 'src/ui/main.ts', from: 'for (const c of state.characters) collectLoot(state, c.id);', to: 'collectLoot(state, selected);' },
  { name: 'ui: the character chip no longer shows what they are doing', file: 'src/ui/main.ts', from: 'const doing = describeActivity(activityOf(c));', to: "const doing = '';" },
  { name: 'ui: Escape no longer closes the dialogs', file: 'src/ui/main.ts', from: "if (ev.key === 'Escape') {", to: "if (ev.key === 'Esc') {" },
  { name: 'ui: the Needs line loses its item tooltip', file: 'src/ui/main.ts', from: 'data-needs="${a.id}" title="', to: 'data-needs="${a.id}" data-t="' },
  { name: 'docs: the Away report section is deleted', file: 'PROGRESSION.md', from: '## Away report\n', to: '## Other\n' },
  // --- Batch 3 (D24): selling, the Bank slot limit and tools, combat pages, ability bar ---
  { name: 'items: a value changed without the docs', file: 'src/data/items.ts', from: "name: 'Iron Bar', tag: 'Bar', description: 'A bar of iron, stronger than bronze.', value: 24", to: "name: 'Iron Bar', tag: 'Bar', description: 'A bar of iron, stronger than bronze.', value: 25" },
  { name: 'items: coins become sellable', file: 'src/data/items.ts', from: "item.tag !== 'Currency'", to: 'true' },
  { name: 'docs: an item value changed in the document', file: 'ITEMS.md', from: 'Bones left by a fallen monster. | 2 |', to: 'Bones left by a fallen monster. | 3 |' },
  { name: 'sell: the price ignores the quantity', file: 'src/core/commands.ts', from: 'const coins = qty * item.value;', to: 'const coins = item.value;' },
  { name: 'sell: more than owned can be sold', file: 'src/core/commands.ts', from: "if ((bank[itemId] ?? 0) < qty) return { ok: false, reason: 'not enough in the bank' };", to: '' },
  { name: 'sell: the items are not removed', file: 'src/core/commands.ts', from: '  bank[itemId] -= qty;\n  if (coins > 0 &&', to: '  if (coins > 0 &&' },
  { name: 'bank: unlock rows add no slots', file: 'src/core/rules.ts', from: 'slots += UNLOCK_BY_ID[id]?.bankSlots ?? 0;', to: '' },
  { name: 'bank: quantities count as slots', file: 'src/core/loot.ts', from: 'Object.values(state.account.bank).filter((q) => q > 0).length', to: 'Object.values(state.account.bank).reduce((a, q) => a + q, 0)' },
  { name: 'bank: a full Bank never stops an action', file: 'src/core/tick.ts', from: ' || !bankHasRoom(state, action.outputs, action.inputs)', to: '' },
  { name: 'bank: a used-up input does not free its slot', file: 'src/core/loot.ts', from: 'if ((bank[i.item] ?? 0) === i.qty) used--;', to: '' },
  { name: 'bank: collecting ignores the limit', file: 'src/core/loot.ts', from: 'if (!bankHasRoom(state, [s])) {', to: 'if (false) {' },
  { name: 'bank: wearing ignores a full Bank', file: 'src/core/commands.ts', from: "  if (old && !bankHasRoom(state, [{ item: old, qty: 1 }])) {", to: '  if (false) {' },
  { name: 'bank: taking off ignores a full Bank', file: 'src/core/commands.ts', from: "  if (!bankHasRoom(state, [{ item: old, qty: 1 }])) return { ok: false, reason: 'the bank is full' };\n  state.account.bank[old]", to: "  state.account.bank[old]" },
  { name: 'bankview: the quantity sort is reversed', file: 'src/core/bankview.ts', from: 'quantity: (a, b) => bank[b.id] - bank[a.id],', to: 'quantity: (a, b) => bank[a.id] - bank[b.id],' },
  { name: 'bankview: search is case sensitive', file: 'src/core/bankview.ts', from: 'i.name.toLowerCase().includes(needle)', to: 'i.name.includes(needle)' },
  { name: 'bankview: newest is oldest', file: 'src/core/bankview.ts', from: 'order.indexOf(b.id) - order.indexOf(a.id)', to: 'order.indexOf(a.id) - order.indexOf(b.id)' },
  { name: 'data: the Bank size changed without the docs', file: 'src/data/constants.ts', from: 'export const BASE_BANK_SLOTS = 25;', to: 'export const BASE_BANK_SLOTS = 60;' },
  { name: 'ui: the Bank page forgets the sort', file: 'src/ui/main.ts', from: 'settings.bankSort = el.value;', to: '' },
  { name: 'ui: a full Bank is not shown on the card', file: 'src/ui/main.ts', from: "full ? 'Waiting: the Bank is full'", to: "full ? 'Click to stop'" },
  { name: 'ui: the combat page loses its effect text', file: 'src/ui/main.ts', from: '<p>${COMBAT_EFFECT[sk.id]}</p>', to: '' },
  { name: 'ui: the number keys stop using abilities', file: 'src/ui/main.ts', from: "if (!typing && !ev.altKey && page === ADVENTURE_PAGE && /^[1-9]$/.test(ev.key))", to: "if (!typing && !ev.altKey && page === ADVENTURE_PAGE && /^[a-z]$/.test(ev.key))" },
  { name: 'ui: the ability bar loses its cooldown bars', file: 'src/ui/main.ts', from: '<span class="cdbar"><span data-cdbar="${a.id}"></span></span>', to: '' },
  { name: 'docs: the Bank rules lose the full-Bank wait', file: 'ITEMS.md', from: '("Waiting: the Bank is full")', to: '' },
  // --- Batch 4a (D25): armor ---
  { name: 'armor: the helper gives accuracy instead of only defence', file: 'src/data/items.ts', from: 'stats: { damage: 0, accuracy: 0, defence, reduction:', to: 'stats: { damage: 0, accuracy: defence, defence, reduction:' },
  { name: 'armor: steel legs smithed from iron bars', file: 'src/data/actions.ts', from: "name: 'Steel Legs', level: 37, seconds: 8, xp: 29, inputs: [{ item: 'steel_bar', qty: 2 }]", to: "name: 'Steel Legs', level: 37, seconds: 8, xp: 29, inputs: [{ item: 'iron_bar', qty: 2 }]" },
  { name: 'armor: iron boots as easy as bronze boots', file: 'src/data/actions.ts', from: "name: 'Iron Boots', level: 19,", to: "name: 'Iron Boots', level: 4," },
  { name: 'docs: a defence number changed in the document', file: 'ITEMS.md', from: '| bronze_body | body | 0 | 0 | 5 | 3 | - |', to: '| bronze_body | body | 0 | 0 | 6 | 3 | - |' },
  { name: 'docs: an armor recipe changed in the document', file: 'SKILLS.md', from: '| 3 bronze_bar | 1 bronze_body |', to: '| 2 bronze_bar | 1 bronze_body |' },
  // --- Batch 4b (D26): damage reduction ---
  { name: 'reduction: the cap is ignored', file: 'src/core/rules.ts', from: 'return Math.min(DAMAGE_REDUCTION_CAP, equipmentTotals(ch).reduction);', to: 'return equipmentTotals(ch).reduction;' },
  { name: 'reduction: pieces are not summed', file: 'src/core/rules.ts', from: 't.reduction += st.reduction;', to: '' },
  { name: 'reduction: monsters ignore it', file: 'src/core/combat.ts', from: 'const dmg = reducedDamage(ch, rollInt(state, 1, m.maxHit));', to: 'const dmg = rollInt(state, 1, m.maxHit);' },
  { name: 'reduction: reduction taken off the wrong way round', file: 'src/core/rules.ts', from: '(dmg * (100 - damageReduction(ch))) / 100', to: '(dmg * (100 + damageReduction(ch))) / 100' },
  { name: 'docs: a reduction number changed', file: 'ITEMS.md', from: '| bronze_body | body | 0 | 0 | 5 | 3 | - |', to: '| bronze_body | body | 0 | 0 | 5 | 4 | - |' },
  { name: 'ui: the stats panel drops damage reduction', file: 'src/ui/main.ts', from: "${row('Damage reduction',", to: "${'' && row('Damage reduction'," },
  // --- Batch 4c (D27): area ladder, kills ---
  { name: 'areas: the gate is ignored', file: 'src/core/commands.ts', from: 'if (combatLevel(ch) < need)', to: 'if (false)' },
  { name: 'areas: the gate is off by one', file: 'src/core/commands.ts', from: 'if (combatLevel(ch) < need)', to: 'if (combatLevel(ch) <= need)' },
  { name: 'areas: the Grotto level changed without the docs', file: 'src/data/areas.ts', from: 'requiredCombatLevel: 22,', to: 'requiredCombatLevel: 23,' },
  { name: 'kills: kills are not counted', file: 'src/core/combat.ts', from: '  state.account.kills[m.id] = (state.account.kills[m.id] ?? 0) + 1;\n', to: '' },
  { name: 'kills: the migration forgets the counter', file: 'src/core/save.ts', from: '    old.account.kills = {};\n', to: '' },
  { name: 'kills: new games have no counter', file: 'src/core/state.ts', from: 'unlocks: [], kills: {}, goals: [], stats: emptyStats(), farm:', to: 'unlocks: [], goals: [], stats: emptyStats(), farm:' },
  { name: 'areas: the tab list loses Dungeons', file: 'src/data/areas.ts', from: "  { id: 'dungeons', label: 'Dungeons' },\n", to: '' },
  { name: 'areas: unseen monsters are shown in a locked area', file: 'src/ui/main.ts', from: 'const seen = (id: string) => !locked || (state.account.kills[id] ?? 0) > 0;', to: 'const seen = (id: string) => true;' },
  { name: 'areas: locked area buttons stay enabled', file: 'src/ui/main.ts', from: `\${locked ? ' disabled' : ''}>\${iconHtml(AREA_ICON[a.id], a.name, 56, locked)}`, to: `>\${iconHtml(AREA_ICON[a.id], a.name, 56, locked)}` },
  { name: 'docs: a monster stat changed in the document', file: 'COMBAT.md', from: '| deep_troll | Deep Troll | 135 | 52 | 48 | 17 | 4 | 40 |', to: '| deep_troll | Deep Troll | 135 | 52 | 48 | 18 | 4 | 40 |' },
  { name: 'docs: a loot chance changed in the document', file: 'COMBAT.md', from: '| stone_ogre | iron_bar | 0.1 | 1 |', to: '| stone_ogre | iron_bar | 0.2 | 1 |' },
  // --- Batch 4d (D28): goals ---
  { name: 'goals: reached one short of the amount', file: 'src/core/goals.ts', from: 'if (p.have < p.need) continue;', to: 'if (p.have < p.need - 1) continue;' },
  { name: 'goals: a goal can be completed twice', file: 'src/core/goals.ts', from: 'if (goalDone(state, g)) continue;', to: '' },
  { name: 'goals: skills use the first character, not the best', file: 'src/core/goals.ts', from: 'Math.max(0, ...state.characters.map((ch) => skillLevel(ch, c.skill)))', to: 'skillLevel(state.characters[0], c.skill)' },
  { name: 'goals: worn items are not counted', file: 'src/core/goals.ts', from: 'have: (state.account.bank[c.item] ?? 0) + worn,', to: 'have: state.account.bank[c.item] ?? 0,' },
  { name: 'goals: the tick never checks them', file: 'src/core/tick.ts', from: '  checkGoals(state, report);\n', to: '' },
  { name: 'goals: the migration forgets the list', file: 'src/core/save.ts', from: '    old.account.goals = [];\n', to: '' },
  { name: 'goals: a goal target changed without the docs', file: 'src/data/goals.ts', from: "condition: { type: 'kills', monster: 'deep_troll', count: 10 }", to: "condition: { type: 'kills', monster: 'deep_troll', count: 12 }" },
  { name: 'docs: a goal amount changed in the document', file: 'PROGRESSION.md', from: '| trolls_10 | Troll hunter | kills | deep_troll | 10 |', to: '| trolls_10 | Troll hunter | kills | deep_troll | 11 |' },
  { name: 'goals: the page is not drawn', file: 'src/ui/main.ts', from: '  else if (page === GOALS_PAGE) renderGoalsPage();', to: '' },
  // --- Batch 4e (D29): keys and accessibility ---
  { name: 'keys: digits no longer open pages', file: 'src/ui/main.ts', from: '(ev.altKey || page !== ADVENTURE_PAGE) && SHORTCUT_PAGES', to: '(false) && SHORTCUT_PAGES' },
  { name: 'keys: digits fire while typing', file: 'src/ui/main.ts', from: 'if (!typing && !ev.ctrlKey', to: 'if (!ev.ctrlKey' },
  { name: 'keys: Escape no longer closes the notices menu', file: 'src/ui/main.ts', from: '    else bellOpen = false;\n', to: '' },
  { name: 'keys: the shortcut list loses a page', file: 'src/ui/nav.ts', from: '[BANK_PAGE, EQUIPMENT_PAGE, GOALS_PAGE, ADVENTURE_PAGE, SETTINGS_PAGE, SHOP_PAGE, STATS_PAGE]', to: '[BANK_PAGE, EQUIPMENT_PAGE, GOALS_PAGE, SETTINGS_PAGE, SHOP_PAGE, STATS_PAGE]' },
  { name: 'focus: the keyboard outline is removed', file: 'index.html', from: 'outline:3px solid var(--accent);outline-offset:2px', to: 'outline:none' },
  { name: 'labels: the bell loses its label', file: 'index.html', from: '<button id="bell" aria-label="Notices">', to: '<button id="bell">' },
  { name: 'contrast: the muted text is too pale', file: 'index.html', from: '--muted:#5f4c37', to: '--muted:#9a8a74' },
  { name: 'contrast: the good green is pale again', file: 'index.html', from: '--good:#2a6026', to: '--good:#6fae6a' },
  // --- Icons (D30) ---
  { name: 'icons: attack goes back to the bronze sword', file: 'src/ui/look.ts', from: "attack: 'sword_silver',", to: "attack: 'sword'," },
  { name: 'icons: hitpoints loses its heart', file: 'src/ui/look.ts', from: "hitpoints: 'heart',", to: '' },
  { name: 'icons: the Bank loses its chest', file: 'src/ui/look.ts', from: "bank: 'chest', shop: 'coin'", to: "shop: 'coin'" },
  { name: 'icons: coins lose the coin', file: 'src/ui/look.ts', from: "  coins: 'coin',\n", to: '' },
  { name: 'icons: the panel ignores page icons', file: 'src/ui/main.ts', from: 'SKILL_ICON[id] ?? PAGE_ICON[id] ?? ITEM_ICON[id]', to: 'SKILL_ICON[id] ?? ITEM_ICON[id]' },
  // --- Smithing tabs and Shop (D31, D32) ---
  { name: 'smithing: smelting counts as the wrong metal', file: 'src/data/actions.ts', from: "a.id.startsWith('smelt_') ? bar(a.outputs[0]?.item)", to: "a.id.startsWith('smelt_') ? bar(a.inputs[0]?.item)" },
  { name: 'smithing: the page lists every metal at once', file: 'src/ui/main.ts', from: 'all.filter((a) => metalOf(a) === settings.smithMetal)', to: 'all' },
  { name: 'smithing: the tab choice is not remembered', file: 'src/ui/main.ts', from: '    settings.smithMetal = t.dataset.metal;\n    saveSettings(settingsKey, settings);\n', to: '' },
  { name: 'smithing: a fourth metal is listed without actions', file: 'src/data/actions.ts', from: "...PLACEHOLDER_TIERS.filter((t) => !t.treeOnly).map(tierId)]", to: "...PLACEHOLDER_TIERS.filter((t) => !t.treeOnly).map(tierId), 'mithril']" },
  { name: 'shop: coins are not taken', file: 'src/core/commands.ts', from: '  state.account.bank.coins -= price;\n', to: '' },
  { name: 'shop: the price check is off by one', file: 'src/core/commands.ts', from: "(state.account.bank.coins ?? 0) < price", to: "(state.account.bank.coins ?? 0) <= price" },
    { name: 'food: eating does not heal', file: 'src/core/food.ts', from: 'ch.hp += healed;', to: 'ch.hp += 0;' },
  { name: 'food: eating costs nothing', file: 'src/core/food.ts', from: 'state.account.bank[ch.food] -= 1;', to: 'state.account.bank[ch.food] -= 0;' },
  { name: 'food: healing past the maximum', file: 'src/core/food.ts', from: 'Math.min(food.heal, top - ch.hp)', to: 'food.heal' },
  { name: 'food: any item can be chosen', file: 'src/core/commands.ts', from: "if (itemId !== null && !ITEM_BY_ID[itemId]?.food) return { ok: false, reason: 'that is not food' };", to: '' },
  { name: 'auto-eat: works before it is bought', file: 'src/core/combat.ts', from: 'if (autoEatUnlocked(state) && ch.hp', to: 'if (true && ch.hp' },
  { name: 'auto-eat: eats at any hit points', file: 'src/core/combat.ts', from: 'ch.hp * 100 < maxHp(ch) * AUTO_EAT_PERCENT', to: 'true' },
  { name: 'auto-eat: lock check ignores the unlock list', file: 'src/core/rules.ts', from: 'state.account.unlocks.some((id) => UNLOCK_BY_ID[id]?.autoEat)', to: 'false' },
  { name: 'characters: delete ignores the typed name', file: 'src/core/commands.ts', from: "if (typedName !== ch.name) return { ok: false, reason: 'the typed name does not match' };", to: '' },
  { name: 'characters: the last character can be deleted', file: 'src/core/commands.ts', from: "if (state.characters.length <= 1) return { ok: false, reason: 'the last character cannot be deleted' };", to: '' },
  { name: 'characters: a long name is allowed', file: 'src/core/commands.ts', from: 'if (t.length > NAME_MAX_LENGTH)', to: 'if (false)' },
  { name: 'characters: a blank name is allowed', file: 'src/core/commands.ts', from: 'if (!t) return', to: 'if (false) return' },
  { name: 'characters: new ids can repeat', file: 'src/core/commands.ts', from: 'while (state.characters.some((c) => c.id === `c${n}`)) n += 1;', to: '' },
  { name: 'characters: names are not trimmed', file: 'src/core/commands.ts', from: "const t = name.trim().replace(/\\s+/g, ' ');", to: 'const t = name;' },
  { name: 'save: version 7 migration skipped', file: 'src/core/save.ts', from: 'for (const c of old.characters) c.food = null;', to: '' },
  { name: 'boss: a progress boss never waits', file: 'src/core/combat.ts', from: 'ch.combat && !active && needsActivePlay(state, ch.combat.monsterId) ? null : ch.combat', to: 'ch.combat' },
  { name: 'boss: waiting for active play is always on', file: 'src/core/combat.ts', from: 'ch.combat && !active && needsActivePlay', to: 'ch.combat && needsActivePlay' },
  { name: 'boss: a non-progress boss is gated', file: 'src/core/rules.ts', from: '!!m?.boss?.progress &&', to: '!!m?.boss &&' },
  { name: 'boss: it stays gated forever', file: 'src/core/rules.ts', from: '< BOSS_ACTIVE_KILLS', to: '< 1e9' },
  { name: 'boss: it ungates one kill late', file: 'src/core/rules.ts', from: '< BOSS_ACTIVE_KILLS', to: '<= BOSS_ACTIVE_KILLS' },
  { name: 'boss: the tick drops the active flag', file: 'src/core/tick.ts', from: 'stepCharacter(state, ch, dtMs, report, ctx.active);', to: 'stepCharacter(state, ch, dtMs, report, true);' },
  { name: 'boss: the area slot is not found by area lookup', file: 'src/data/areas.ts', from: ' || a.boss === monsterId', to: '' },
  { name: 'loot log: never trimmed', file: 'src/core/combat.ts', from: 'ch.lootLog.splice(0, ch.lootLog.length - LOOT_LOG_SIZE);', to: 'ch.lootLog.splice(0, 0);' },
  { name: 'loot log: lost drops not marked', file: 'src/core/combat.ts', from: 'logDrop(ch, { item: d.item, qty, rare, lost: true });', to: 'logDrop(ch, { item: d.item, qty, rare, lost: false });' },
  { name: 'loot log: rare flag ignored', file: 'src/core/combat.ts', from: 'const rare = d.chance < RARE_DROP_CHANCE;', to: 'const rare = false;' },
  { name: 'loot log: migration skipped', file: 'src/core/save.ts', from: 'for (const c of old.characters) c.lootLog = [];', to: '' },
  { name: 'icons: a monster loses its icon', file: 'src/ui/look.ts', from: "ogre: 'ogre',", to: '' },
  { name: 'icons: a slot loses its icon', file: 'src/ui/look.ts', from: "ring: 'slot_ring',", to: '' },
  { name: 'mithril: the bar is smelted with coal like an alloy', file: 'src/data/actions.ts', from: "name: 'Mithril Bar', level: 35, seconds: 5, xp: 19, inputs: [{ item: 'mithril_ore', qty: 1 }]", to: "name: 'Mithril Bar', level: 35, seconds: 5, xp: 19, inputs: [{ item: 'mithril_ore', qty: 1 }, { item: 'coal', qty: 2 }]" },
  { name: 'mithril: the ore needs another level', file: 'src/data/actions.ts', from: "name: 'Mithril Ore', level: 35, seconds: 4", to: "name: 'Mithril Ore', level: 36, seconds: 4" },
  { name: 'mithril: the tab is missing from the metal list', file: 'src/data/actions.ts', from: "'steel', 'mithril', 'adamantite'", to: "'steel', 'adamantite'" },
  { name: 'mithril: the body costs two bars like steel instead of three', file: 'src/data/actions.ts', from: "name: 'Mithril Body', level: 43, seconds: 9, xp: 67, inputs: [{ item: 'mithril_bar', qty: 3 }]", to: "name: 'Mithril Body', level: 43, seconds: 9, xp: 67, inputs: [{ item: 'mithril_bar', qty: 2 }]" },
  { name: 'mithril: the sword is no better than steel', file: 'src/data/items.ts', from: "equipment: sword(8, 16)", to: "equipment: sword(6, 12)" },
  { name: 'mithril: the ore is worth another amount', file: 'src/data/items.ts', from: "description: 'A lump of pale blue ore.', value: 30", to: "description: 'A lump of pale blue ore.', value: 31" },
  { name: 'mithril: an icon entry is missing', file: 'src/ui/look.ts', from: "  mithril_legs: 'mithril_legs',\n", to: '' },
  { name: 'silver: the bar is smelted with coal', file: 'src/data/actions.ts', from: "name: 'Silver Bar', level: 20, seconds: 5, xp: 8, inputs: [{ item: 'silver_ore', qty: 1 }]", to: "name: 'Silver Bar', level: 20, seconds: 5, xp: 8, inputs: [{ item: 'silver_ore', qty: 1 }, { item: 'coal', qty: 1 }]" },
  { name: 'silver: the ore is mined at another speed', file: 'src/data/actions.ts', from: "name: 'Silver Ore', level: 20, seconds: 3", to: "name: 'Silver Ore', level: 20, seconds: 4" },
  { name: 'silver: the tab is missing from the metal list', file: 'src/data/actions.ts', from: "'iron', 'silver', 'gold', 'steel'", to: "'iron', 'gold', 'steel'" },
  { name: 'silver: the bar is worth another amount', file: 'src/data/items.ts', from: "description: 'A bar of silver.', value: 30", to: "description: 'A bar of silver.', value: 31" },
  { name: 'silver: the ore loses its icon entry', file: 'src/ui/look.ts', from: "  silver_ore: 'silver_ore',\n", to: '' },
  { name: 'fight view: the prayer pills show locked prayers without a limit', file: 'src/ui/main.ts', from: '.filter((p) => lvl < p.level).slice(0, 2)', to: '.filter((p) => lvl < p.level).slice(0, 20)' },
  { name: 'fight view: a pill no longer carries the prayer command', file: 'src/ui/main.ts', from: 'data-prayer="${p.id}" aria-pressed', to: 'data-pray="${p.id}" aria-pressed' },
  { name: 'fight view: the bones offer is gone', file: 'src/ui/main.ts', from: '<button data-offer="10"${noBones ? \' disabled\' : \'\'}>Offer bones</button>', to: '' },
  { name: 'gold: the bar is smelted with coal', file: 'src/data/actions.ts', from: "name: 'Gold Bar', level: 28, seconds: 5, xp: 10, inputs: [{ item: 'gold_ore', qty: 1 }]", to: "name: 'Gold Bar', level: 28, seconds: 5, xp: 10, inputs: [{ item: 'gold_ore', qty: 1 }, { item: 'coal', qty: 1 }]" },
  { name: 'gold: the ore is mined at another level', file: 'src/data/actions.ts', from: "name: 'Gold Ore', level: 28, seconds: 4", to: "name: 'Gold Ore', level: 29, seconds: 4" },
  { name: 'gold: the tab is missing from the metal list', file: 'src/data/actions.ts', from: "'silver', 'gold', 'steel'", to: "'silver', 'steel'" },
  { name: 'gold: the ore is worth another amount', file: 'src/data/items.ts', from: "description: 'A lump of gold ore.', value: 15", to: "description: 'A lump of gold ore.', value: 10" },
  { name: 'gold: the bar loses its icon entry', file: 'src/ui/look.ts', from: "  gold_bar: 'gold_bar',\n", to: '' },
  { name: 'adamantite: the bar is smelted with coal', file: 'src/data/actions.ts', from: "name: 'Adamantite Bar', level: 40, seconds: 5, xp: 22, inputs: [{ item: 'adamantite_ore', qty: 1 }]", to: "name: 'Adamantite Bar', level: 40, seconds: 5, xp: 22, inputs: [{ item: 'adamantite_ore', qty: 1 }, { item: 'coal', qty: 1 }]" },
  { name: 'adamantite: the ore is mined at another speed', file: 'src/data/actions.ts', from: "name: 'Adamantite Ore', level: 40, seconds: 4", to: "name: 'Adamantite Ore', level: 40, seconds: 5" },
  { name: 'adamantite: the body needs another bar count', file: 'src/data/actions.ts', from: "xp: 91, inputs: [{ item: 'adamantite_bar', qty: 3 }]", to: "xp: 91, inputs: [{ item: 'adamantite_bar', qty: 2 }]" },
  { name: 'adamantite: the sword hits as hard as mithril', file: 'src/data/items.ts', from: "equipment: sword(10, 20)", to: "equipment: sword(8, 16)" },
  { name: 'adamantite: the bar is worth another amount', file: 'src/data/items.ts', from: "description: 'A bar of adamantite.', value: 90", to: "description: 'A bar of adamantite.', value: 91" },
  { name: 'adamantite: the body loses its icon entry', file: 'src/ui/look.ts', from: "  adamantite_body: 'adamantite_body',\n", to: '' },
  { name: 'oricalcum: the bar is smelted with coal', file: 'src/data/actions.ts', from: "name: 'Oricalcum Bar', level: 50, seconds: 5, xp: 26, inputs: [{ item: 'oricalcum_ore', qty: 1 }]", to: "name: 'Oricalcum Bar', level: 50, seconds: 5, xp: 26, inputs: [{ item: 'oricalcum_ore', qty: 1 }, { item: 'coal', qty: 1 }]" },
  { name: 'oricalcum: the ore is mined at another level', file: 'src/data/actions.ts', from: "name: 'Oricalcum Ore', level: 50, seconds: 4", to: "name: 'Oricalcum Ore', level: 51, seconds: 4" },
  { name: 'oricalcum: the shield gives less defence', file: 'src/data/items.ts', from: "equipment: armor('shield', 18)", to: "equipment: armor('shield', 17)" },
  { name: 'oricalcum: the tab is missing from the metal list', file: 'src/data/actions.ts', from: "'adamantite', 'oricalcum', 'titanite', 'cinderite'", to: "'adamantite', 'titanite', 'cinderite'" },
  { name: 'icons: an armor piece loses its icon', file: 'src/ui/look.ts', from: "  steel_body: 'steel_body',\n", to: '' },
  { name: 'stats: active time counted always', file: 'src/core/stats.ts', from: 'if (active) s.activeMs += dtMs;', to: 's.activeMs += dtMs;' },
  { name: 'stats: actions not counted', file: 'src/core/stats.ts', from: 's.actions += report.completions - mark.completions;', to: '' },
  { name: 'stats: deaths not counted', file: 'src/core/stats.ts', from: 's.deaths += report.deaths - mark.deaths;', to: '' },
  { name: 'stats: coins counted from the whole report each tick', file: 'src/core/stats.ts', from: 's.coinsEarned += (report.items.coins ?? 0) - mark.coins;', to: 's.coinsEarned += (report.items.coins ?? 0);' },
  { name: 'stats: lost items not counted', file: 'src/core/stats.ts', from: 's.itemsLost += sum(report.lost) - mark.lost;', to: '' },
  { name: 'stats: XP counted from the whole report each tick', file: 'src/core/stats.ts', from: 'const d = v - (mark.xp[k] ?? 0);', to: 'const d = v;' },
  { name: 'stats: sales not counted', file: 'src/core/commands.ts', from: 'state.account.stats.coinsEarned += coins;', to: '' },
  { name: 'stats: the tick never records', file: 'src/core/tick.ts', from: '  recordStats(state, mark, report, dtMs, ctx.active);\n', to: '' },
  { name: 'stats: migration skips the hitpoints start', file: 'src/core/stats.ts', from: "k === 'hitpoints' ? totalXpForLevel(START_HITPOINTS_LEVEL) : 0", to: '0' },
  { name: 'stats: migration skipped', file: 'src/core/save.ts', from: 'old.account.stats = statsFromCharacters(old);', to: 'old.account.stats = { activeMs: 0, actions: 0, xp: {}, deaths: 0, coinsEarned: 0, itemsLost: 0 };' },
  { name: 'shop: bank slot price never grows', file: 'src/data/unlocks.ts', from: 'Math.pow(u.priceGrowth ?? 1, owned)', to: '1' },
  { name: 'shop: bank slot price counts from one', file: 'src/data/unlocks.ts', from: 'Math.pow(u.priceGrowth ?? 1, owned)', to: 'Math.pow(u.priceGrowth ?? 1, owned + 1)' },
  { name: 'shop: price not rounded', file: 'src/data/unlocks.ts', from: 'Math.round(u.price *', to: '(u.price *' },
  { name: 'shop: the repeatable row sells once', file: 'src/core/commands.ts', from: 'if (owned > 0 && u.priceGrowth === undefined)', to: 'if (owned > 0)' },
  { name: 'shop: every row is repeatable', file: 'src/core/commands.ts', from: "if (owned > 0 && u.priceGrowth === undefined) return { ok: false, reason: 'already bought' };", to: '' },
  { name: 'shop: buying charges the base price', file: 'src/core/commands.ts', from: 'const price = unlockPrice(u, owned);', to: 'const price = u.price;' },
  { name: 'shop: ownedCount counts everything', file: 'src/core/rules.ts', from: 'state.account.unlocks.filter((u) => u === id).length', to: 'state.account.unlocks.length' },
  { name: 'save: old Bank upgrades vanish', file: 'src/core/save.ts', from: "for (let i = 0; i < extra; i++) kept.push('bank_slot');", to: '' },
  { name: 'save: old Bank upgrades give 1 slot', file: 'src/core/save.ts', from: 'bank_3: 20', to: 'bank_3: 1' },
  { name: 'ui: shop shows the base price', file: 'src/ui/main.ts', from: 'const price = unlockPrice(u, count);', to: 'const price = u.price;' },
  { name: 'hit: no sure hit', file: 'src/core/rules.ts', from: 'return acc > monsterDefence ? 1 : hitChance(acc, monsterDefence);', to: 'return hitChance(acc, monsterDefence);' },
  { name: 'hit: equal ratings are a sure hit', file: 'src/core/rules.ts', from: 'acc > monsterDefence ?', to: 'acc >= monsterDefence ?' },
  { name: 'hit: the fight ignores the sure hit', file: 'src/core/combat.ts', from: 'roll(state) >= playerHitChance(ch, m.defence)', to: 'roll(state) >= hitChance(accuracyRating(ch), m.defence)' },
  { name: 'hit: expected damage ignores the sure hit', file: 'src/core/rules.ts', from: '(playerHitChance(ch, m.defence) * averageHit', to: '(hitChance(accuracyRating(ch), m.defence) * averageHit' },
  { name: 'hit: the displayed chance ignores the sure hit', file: 'src/ui/main.ts', from: '100 * playerHitChance(ch, mo.defence)', to: '100 * hitChance(accuracyRating(ch), mo.defence)' },
  { name: 'fight log: loot is logged again', file: 'src/core/combat.ts', from: "      credit(report, ch.id, 'items', d.item, qty);\n", to: "      credit(report, ch.id, 'items', d.item, qty);\n      say(ch, `Loot: ${qty} ${ITEM_BY_ID[d.item].name}.`);\n" },
  { name: 'shop: the chain is ignored', file: 'src/core/commands.ts', from: 'if (u.requires && !state.account.unlocks.includes(u.requires))', to: 'if (false)' },
  { name: 'shop: a price changed without the docs', file: 'src/data/unlocks.ts', from: 'bankSlots: 1, price: 40, priceGrowth: 1.08 }', to: 'bankSlots: 1, price: 50, priceGrowth: 1.08 }' },
  { name: 'shop: an effect changed without the docs', file: 'src/data/unlocks.ts', from: 'offlineHours: 2, price: 3000', to: 'offlineHours: 3, price: 3000' },
  { name: 'docs: a shop price changed in the document', file: 'PROGRESSION.md', from: '| rest | Longer Rest | +2 offline hours | 3000 | - |', to: '| rest | Longer Rest | +2 offline hours | 2900 | - |' },
  { name: 'shop: Buy stays enabled without coins', file: 'src/ui/main.ts', from: 'const can = !owned && !need && coins >= price;', to: 'const can = !owned && !need;' },
  { name: 'shop: the page is not drawn', file: 'src/ui/main.ts', from: '  else if (page === SHOP_PAGE) renderShopPage();', to: '' },
  { name: 'shop: the shop loses its key', file: 'src/ui/nav.ts', from: 'ADVENTURE_PAGE, SETTINGS_PAGE, SHOP_PAGE, STATS_PAGE]', to: 'ADVENTURE_PAGE, SETTINGS_PAGE, STATS_PAGE]' },
  // --- Partial mutation runs (D33) ---
  { name: 'mutate: the release gate stops running the full mutation test', file: 'tools/release.ts', from: "['mutation test', 'npm run -s mutate']", to: "['mutation test', 'npm run -s mutate:changed']" },
  { name: 'mutate: the partial run is no longer documented', file: 'CLAUDE.md', from: '| `npm run mutate:changed` |', to: '| `npm run mutate:x` |' },
  // --- Data without documents ---
  { name: 'data: undocumented, unused constant', file: 'src/data/constants.ts', from: 'export const SAVE_VERSION = 22;', to: 'export const SAVE_VERSION = 22;\nexport const AUDIT_STRAY = 3;' },
  { name: 'data: undocumented skill', file: 'src/data/skills.ts', from: "  { id: 'woodcutting', name: 'Woodcutting', kind: 'gathering' },", to: "  { id: 'woodcutting', name: 'Woodcutting', kind: 'gathering' },\n  { id: 'mining', name: 'Mining', kind: 'gathering' }," },
  { name: 'data: action outputs an item that does not exist', file: 'src/data/actions.ts', from: "outputs: [{ item: 'normal_logs', qty: 1 }]", to: "outputs: [{ item: 'oak_logs', qty: 1 }]" },
  { name: 'data: action XP changed without the document', file: 'src/data/actions.ts', from: "name: 'Normal Tree', level: 1, seconds: 3, xp: 9,", to: "name: 'Normal Tree', level: 1, seconds: 3, xp: 12," },
  { name: 'ui: game name changed in the page title', file: 'index.html', from: '<title>Oathbound Realm</title>', to: '<title>Duskfall Realm</title>' },
  // --- Documents drifting from the game ---
  { name: 'docs: skill row deleted', file: 'SKILLS.md', from: '| woodcutting | Woodcutting | gathering |\n', to: '' },
  { name: 'docs: action seconds wrong', file: 'SKILLS.md', from: '| Normal Tree | 1 | 3 | 9 |', to: '| Normal Tree | 1 | 4 | 9 |' },
  { name: 'docs: item row deleted', file: 'ITEMS.md', from: '| bronze_bar | Bronze Bar | Bar | Smithing: Bronze Bar | A bar of bronze, the first metal a smith works. | 10 |\n', to: '' },
  { name: 'docs: constant row deleted', file: 'REFERENCE.md', from: '| XP_CURVE_DOUBLING | 7 | Levels for the XP per level to double (D94) |\n', to: '' },
  { name: 'docs: constant value wrong', file: 'REFERENCE.md', from: '| BASE_OFFLINE_HOURS | 12 |', to: '| BASE_OFFLINE_HOURS | 10 |' },
  { name: 'docs: prose count wrong', file: 'SKILLS.md', from: 'There are 17 skills.', to: 'There are 2 skills.' },
  { name: 'docs: citation of a decision that does not exist', file: 'SKILLS.md', from: 'placeholders until balanced with the simulator (D6, D13)', to: 'placeholders until balanced with the simulator (D6, D900)' },
  { name: 'docs: retired transcription spelling', file: 'README.md', from: 'inspired by Melvor Idle', to: 'inspired by Malware Idle' },
  { name: 'docs: section deleted', file: 'COMBAT.md', from: '## Monsters\n', to: '' },
  { name: 'docs: decision entry heading deleted', file: 'DECISIONS.md', from: '## D3: Several characters and a shared bank\n', to: '' },
  { name: 'docs: README title is not the game name', file: 'README.md', from: '# Oathbound Realm\n', to: '# Oathbound\n' },
  // D47 to D49: save slots, title screen, XP multiplier, ability bar
  { name: 'slots: slot 2 shares the key of slot 1', file: 'src/core/slots.ts', from: "(n === 1 ? base : `${base}-${n}`)", to: "(base)" },
  { name: 'slots: slot 1 gets a new key and old saves are lost', file: 'src/core/slots.ts', from: "(n === 1 ? base : `${base}-${n}`)", to: "`${base}-${n}`" },
  { name: 'slots: an unreadable save throws instead of giving no summary', file: 'src/core/slots.ts', from: '  } catch {\n    return null;', to: '  } catch (e) {\n    throw e;' },
  { name: 'slots: the card shows no coins', file: 'src/core/slots.ts', from: "coins: s.account.bank.coins ?? 0,", to: "coins: 0," },
  { name: 'title: the game saves while the title screen is open', file: 'src/ui/main.ts', from: "if (screen === 'game') localStorage.setItem(saveKey(), serialize(state));", to: "localStorage.setItem(saveKey(), serialize(state));" },
  { name: 'title: the game starts in a game, not on the title screen', file: 'src/ui/main.ts', from: "let screen: 'title' | 'game' = 'title';", to: "let screen: 'title' | 'game' = 'game';" },
  { name: 'xp: kills give less than the monster XP', file: 'src/core/rules.ts', from: "export const killXp = (m: Monster): number => m.xp;", to: "export const killXp = (m: Monster): number => Math.max(1, Math.round(m.xp * 0.62));" },
  { name: 'abilities: the Attack level rule is ignored', file: 'src/core/rules.ts', from: "skillLevel(ch, 'attack') >= ab.unlock.level", to: "true" },
  { name: 'abilities: the Attack level rule is off by one', file: 'src/core/rules.ts', from: "skillLevel(ch, 'attack') >= ab.unlock.level", to: "skillLevel(ch, 'attack') > ab.unlock.level" },
  { name: 'abilities: a Shop ability counts as owned without buying', file: 'src/core/rules.ts', from: "state.account.unlocks.includes(`ability:${ab.id}`);", to: "true;" },
  { name: 'abilities: a drop-only ability is unlocked', file: 'src/core/rules.ts', from: "  return false;\n}\n\n/** The abilities on the bar", to: "  return true;\n}\n\n/** The abilities on the bar" },
  { name: 'abilities: the automatic bar is longer than the bar slots', file: 'src/core/rules.ts', from: "ABILITIES.filter(ok).slice(0, ABILITY_BAR_SLOTS)", to: "ABILITIES.filter(ok)" },
  { name: 'abilities: a locked ability on a saved bar still counts', file: 'src/core/rules.ts', from: "!!a && ok(a)", to: "!!a" },
  { name: 'abilities: an ability off the bar can be used', file: 'src/core/commands.ts', from: "if (!barAbilities(state, ch).some((a) => a.id === abilityId)) return { ok: false, reason: 'not on the ability bar' };", to: "" },
  { name: 'abilities: a locked ability can be put on the bar', file: 'src/core/commands.ts', from: "if (!abilityUnlocked(state, ch, ab)) return { ok: false, reason: 'not unlocked' };", to: "" },
  { name: 'abilities: a bar slot beyond the end is accepted', file: 'src/core/commands.ts', from: "slot >= ABILITY_BAR_SLOTS", to: "slot >= 99" },
  { name: 'abilities: an ability can sit in two slots', file: 'src/core/commands.ts', from: "if (id === abilityId) bar[i] = bar[slot];", to: "" },
  { name: 'abilities: a Shop ability costs nothing', file: 'src/core/commands.ts', from: "state.account.bank.coins -= ab.unlock.price;", to: "" },
  { name: 'abilities: a Shop ability can be bought again', file: 'src/core/commands.ts', from: "if (state.account.unlocks.includes(`ability:${ab.id}`)) return { ok: false, reason: 'already bought' };", to: "" },
  { name: 'abilities: any ability can be bought, not only Shop ones', file: 'src/core/commands.ts', from: "ab.unlock.kind !== 'shop') return", to: "false) return" },
  { name: 'save: version 12 migration skipped', file: 'src/core/save.ts', from: "for (const c of old.characters) c.abilityBar = null;\n    old.version = 12;", to: "old.version = 12;" },
  // D50: Prayer
  { name: 'prayer: drain runs outside fights', file: 'src/core/combat.ts', from: "const draining = !!c && ch.prayerPoints > 0", to: "const draining = ch.prayerPoints > 0" },
  { name: 'prayer: no drain at all', file: 'src/core/combat.ts', from: "ch.prayerPoints -= 1;", to: "ch.prayerPoints -= 0;" },
  { name: 'prayer: prayers stay on at zero points', file: 'src/core/combat.ts', from: "if (ch.prayerPoints <= 0) prayersFade(ch);", to: "" },
  { name: 'prayer: the drain interval ignores the drain value', file: 'src/core/rules.ts', from: "reduce((a, p) => a + p.drain, 0) / PRAYER_DRAIN_UNIT_SECONDS", to: "reduce((a, p) => a + 1, 0) / PRAYER_DRAIN_UNIT_SECONDS" },
  { name: 'prayer: Redemption never triggers', file: 'src/core/combat.ts', from: "activePrayers(ch).some((p) => p.effects.redemption) &&", to: "false &&" },
  { name: 'prayer: Redemption keeps the prayer points', file: 'src/core/combat.ts', from: "say(ch, 'Redemption heals you.');\n      prayersFade(ch);", to: "say(ch, 'Redemption heals you.');" },
  { name: 'prayer: Rapid Heal does nothing', file: 'src/core/rules.ts', from: "p.effects.regen ?? 1", to: "1" },
  { name: 'prayer: boosts round up', file: 'src/core/rules.ts', from: "return Math.floor((skillLevel(ch, skillId) * (100 + pct)) / 100);", to: "return Math.ceil((skillLevel(ch, skillId) * (100 + pct)) / 100);" },
  { name: 'prayer: accuracy prayers do not raise accuracy', file: 'src/core/rules.ts', from: 'return boostedLevel(ch, STYLE_SKILLS[combatStyle(ch)].accuracy) + ACCURACY_PAD', to: 'return skillLevel(ch, STYLE_SKILLS[combatStyle(ch)].accuracy) + ACCURACY_PAD' },
  { name: 'prayer: damage prayers do not raise the largest hit', file: 'src/core/rules.ts', from: 'Math.floor(damageLevel(ch, STYLE_SKILLS[style].damage) / STRENGTH_PER_MAX_HIT)', to: 'Math.floor(skillLevel(ch, STYLE_SKILLS[style].damage) / STRENGTH_PER_MAX_HIT)' },
  { name: 'prayer: Defence prayers do not raise the defence rating', file: 'src/core/rules.ts', from: "return boostedLevel(ch, 'defence') + ACCURACY_PAD", to: "return skillLevel(ch, 'defence') + ACCURACY_PAD" },
  { name: 'prayer: a prayer can be switched on below its level', file: 'src/core/commands.ts', from: "if (skillLevel(ch, 'prayer') < p.level) return { ok: false, reason: `needs Prayer level ${p.level}` };", to: "" },
  { name: 'prayer: a prayer can be switched on with no points', file: 'src/core/commands.ts', from: "if (ch.prayerPoints <= 0) return { ok: false, reason: 'no prayer points' };", to: "" },
  { name: 'prayer: a prayer without a mechanic can be switched on', file: 'src/core/commands.ts', from: "if (!prayerWorks(p)) return { ok: false, reason: 'it has no effect in the game yet' };", to: "" },
  { name: 'prayer: prayers of one group stack', file: 'src/core/commands.ts', from: "ch.prayers = ch.prayers.filter((id) => !PRAYER_BY_ID[id]?.groups.some((g) => p.groups.includes(g)));", to: "" },
  { name: 'prayer: switching off keeps the old drain timer', file: 'src/core/commands.ts', from: "ch.prayers = ch.prayers.filter((id) => id !== p.id);\n    ch.prayerMs = prayerIntervalMs(ch);", to: "ch.prayers = ch.prayers.filter((id) => id !== p.id);" },
  { name: 'prayer: offering gives too many points', file: 'src/core/commands.ts', from: "ch.prayerPoints + use * per", to: "ch.prayerPoints + use * per * 2" },
  { name: 'prayer: offering keeps the bones', file: 'src/core/commands.ts', from: "state.account.bank.bones = have - use;", to: "" },
  { name: 'prayer: offering takes all the bones asked for', file: 'src/core/commands.ts', from: "Math.min(qty, have, Math.ceil(room / per))", to: "Math.min(qty, have)" },
  { name: 'prayer: offering above the Prayer level', file: 'src/core/commands.ts', from: "Math.min(maxPrayerPoints(ch), ch.prayerPoints + use * per)", to: "ch.prayerPoints + use * per" },
  { name: 'prayer: bones are worth nothing at the altar', file: 'src/data/prayers.ts', from: "bones: { points: 2 }", to: "bones: { points: 0 }" },
  { name: 'prayer: the Prayer max is not the level', file: 'src/core/rules.ts', from: "export const maxPrayerPoints = (ch: Character): number => skillLevel(ch, 'prayer');", to: "export const maxPrayerPoints = (ch: Character): number => 99;" },
  { name: 'prayer: version 13 migration skipped', file: 'src/core/save.ts', from: "      c.prayerPoints = 1;\n", to: "" },
  { name: 'prayer: Ranged prayers cannot be switched on', file: 'src/data/prayers.ts', from: '!p.effects.later;', to: '!p.effects.later && p.effects.ranged === undefined;' },
  { name: 'prayer: Piety is a smaller boost', file: 'src/data/prayers.ts', from: "{ attack: 20, strength: 23, defence: 25 }", to: "{ attack: 10, strength: 23, defence: 25 }" },
  { name: 'prayer: a prayer level changed', file: 'src/data/prayers.ts', from: "P('rock_skin', 'Rock Skin', 10,", to: "P('rock_skin', 'Rock Skin', 11," },
  { name: 'prayer: burying gives no XP', file: 'src/data/actions.ts', from: "name: 'Bury Bones', level: 1, seconds: 2, xp: 5,", to: "name: 'Bury Bones', level: 1, seconds: 2, xp: 0," },
  { name: 'prayer: the page loses the altar', file: 'src/ui/main.ts', from: "${sk.id === 'prayer' ? prayerAltar(ch) : ''}", to: "" },
  // D44: the four named areas
  { name: 'idle: the weakest monster of an area hits too hard for its level', file: 'src/data/monsters.ts', from: "id: 'tunnel_rat', name: 'Tunnel Rat', hitpoints: 40, accuracy: 24, defence: 20, maxHit: 6,", to: "id: 'tunnel_rat', name: 'Tunnel Rat', hitpoints: 40, accuracy: 24, defence: 20, maxHit: 90," },
  { name: 'idle: the strongest monster nobody can beat idle', file: 'src/data/monsters.ts', from: "id: 'swamp_hydra', name: 'Swamp Hydra', hitpoints: 420, accuracy: 80, defence: 72, maxHit: 28,", to: "id: 'swamp_hydra', name: 'Swamp Hydra', hitpoints: 420, accuracy: 80, defence: 72, maxHit: 280," },
  { name: 'save: the version 10 migration forgets the Wolf Meat rename', file: 'src/core/save.ts', from: "const ren = (id: string) => (id === 'wolf_meat' ? 'beef' : id);", to: 'const ren = (id: string) => id;' },
  { name: 'save: the version 10 migration keeps a fight against a removed monster', file: 'src/core/save.ts', from: 'if (c.combat && !known.has(c.combat.monsterId)) c.combat = null;', to: '' },
  { name: 'save: the version 10 migration keeps kill counts of removed monsters', file: 'src/core/save.ts', from: 'if (known.has(id)) kills[id] = n;', to: 'kills[id] = n;' },
  { name: 'icons: a monster is both drawn and on the icon backlog', file: 'src/ui/look.ts', from: 'export const ICON_BACKLOG: readonly string[] = [];', to: "export const ICON_BACKLOG: readonly string[] = ['chicken'];" },
  { name: 'icons: a monster has neither an icon nor a backlog entry', file: 'src/ui/look.ts', from: "  chicken: 'chicken',\n", to: '' },
  { name: 'icons: the fishing skill loses its icon', file: 'src/ui/look.ts', from: "  fishing: 'skill_fishing',\n", to: '' },
  { name: 'icons: the magic skill points at another file', file: 'src/ui/look.ts', from: "magic: 'skill_magic'", to: "magic: 'skill_ranged'" },
  { name: 'icons: the goals page loses its icon', file: 'src/ui/look.ts', from: "goals: 'page_goals', ", to: '' },
  { name: 'icons: statistics points at the equipment file', file: 'src/ui/look.ts', from: "stats: 'page_stats'", to: "stats: 'page_equipment'" },
  { name: 'skill pages: every skill without cards gets the fighting note', file: 'src/ui/main.ts', from: "actions.length || sk.kind !== 'combat'", to: 'actions.length' },
  { name: 'shop: Longer Rest has no limit', file: 'src/core/commands.ts', from: "if (u.maxCount !== undefined && owned >= u.maxCount)", to: "if (false)" },
  { name: 'shop: Longer Rest limit is off by one', file: 'src/core/commands.ts', from: "owned >= u.maxCount", to: "owned > u.maxCount" },
  { name: 'save: Longer Rest II is dropped in the migration', file: 'src/core/save.ts', from: "else if (id === 'rest_2') bought += 4;", to: "else if (id === 'rest_2') bought += 0;" },
  { name: 'save: the migration is not capped', file: 'src/core/save.ts', from: "Math.min(4, bought)", to: "bought" },
  { name: 'shop: the row reads Owned instead of All bought', file: 'src/ui/main.ts', from: "u.maxCount !== undefined ? 'All bought' : 'Owned'", to: "'Owned'" },
  { name: 'leather: the recipe needs two hides', file: 'src/data/actions.ts', from: "xp: 3, group: 'materials', inputs: [{ item: 'cowhide', qty: 1 }]", to: "xp: 3, group: 'materials', inputs: [{ item: 'cowhide', qty: 2 }]" },
  { name: 'leather: the recipe starts at another level', file: 'src/data/actions.ts', from: "name: 'Leather', level: 1, seconds: 2", to: "name: 'Leather', level: 2, seconds: 2" },
  { name: 'leather: the item is worth another amount', file: 'src/data/items.ts', from: "description: 'A soft piece of leather.', value: 7", to: "description: 'A soft piece of leather.', value: 8" },
  { name: 'silver crafting: the ring needs two bars', file: 'src/data/actions.ts', from: "xp: 10, group: 'materials', inputs: [{ item: 'silver_bar', qty: 1 }], outputs: [{ item: 'silver_ring'", to: "xp: 10, group: 'materials', inputs: [{ item: 'silver_bar', qty: 2 }], outputs: [{ item: 'silver_ring'" },
  { name: 'silver crafting: the necklace gives other XP', file: 'src/data/actions.ts', from: "name: 'Silver Necklace', level: 1, seconds: 2, xp: 10", to: "name: 'Silver Necklace', level: 1, seconds: 2, xp: 9" },
  { name: 'silver crafting: the key starts at another level', file: 'src/data/actions.ts', from: "name: 'Silver Key', level: 1, seconds: 2", to: "name: 'Silver Key', level: 2, seconds: 2" },
  { name: 'silver items: the ring is worn in the amulet slot', file: 'src/data/items.ts', from: "armor('ring', 0)", to: "armor('amulet', 0)" },
  { name: 'silver items: the necklace gives defence', file: 'src/data/items.ts', from: "armor('amulet', 0)", to: "armor('amulet', 1)" },
  { name: 'silver items: the key is worth another amount', file: 'src/data/items.ts', from: "description: 'A key made of silver.', value: 55", to: "description: 'A key made of silver.', value: 54" },
  { name: 'silver items: the key loses its icon entry', file: 'src/ui/look.ts', from: "  silver_key: 'silver_key',\n", to: '' },
  { name: 'bank size: small has the wrong icon width', file: 'src/ui/settings.ts', from: "cols: 8, icon: 32", to: "cols: 8, icon: 40" },
  { name: 'bank size: large is not the old size', file: 'src/ui/settings.ts', from: "cols: 4, icon: 56", to: "cols: 4, icon: 52" },
  { name: 'bank size: the default is large', file: 'src/ui/settings.ts', from: "bankSize: 'medium', smithMetal", to: "bankSize: 'large', smithMetal" },
  { name: 'bank size: an unknown size gives the large one', file: 'src/ui/settings.ts', from: "?? BANK_SIZES[1]", to: "?? BANK_SIZES[2]" },
  { name: 'bank size: the Bank tiles ignore the setting', file: 'src/ui/main.ts', from: "i.name, bankSize(settings.bankSize).icon)", to: "i.name, 56)" },
  { name: 'bank size: the Settings page loses the choice', file: 'src/ui/main.ts', from: 'id="set-bank-size"', to: 'id="set-bank-size-x"' },
  { name: 'bank size: the choice is not stored', file: 'src/ui/main.ts', from: "settings.bankSize = bankSize(el.value).id;", to: "" },
  { name: 'bank size: small tiles are seven to a row', file: 'index.html', from: ".grid.bank.size-small { grid-template-columns: repeat(8, minmax(0,1fr)); }", to: ".grid.bank.size-small { grid-template-columns: repeat(7, minmax(0,1fr)); }" },
  { name: 'equipment menu tab: the Food tab shows nothing', file: 'src/ui/main.ts', from: '      return foodPanel(ch);', to: "      return '';" },
  { name: 'equipment menu tab: the Training tab shows nothing', file: 'src/ui/main.ts', from: '      return focusPanel(ch);', to: "      return '';" },
  { name: 'equipment menu tab: the Ability bar tab shows nothing', file: 'src/ui/main.ts', from: '      return abilityPanel(ch);', to: "      return '';" },
  { name: 'equipment menu tab: the Arrows and spells tab shows nothing', file: 'src/ui/main.ts', from: '      return suppliesPanel(ch);', to: "      return '';" },
  { name: 'equipment menu tab: the Ability bar tab is renamed', file: 'src/ui/main.ts', from: "{ id: 'ability', label: 'Ability bar' }", to: "{ id: 'ability', label: 'Abilities' }" },
  { name: 'equipment menu tab: the slot tab loses the slot name', file: 'src/ui/main.ts', from: "t.id === 'gear' && equipSlot ? SLOT_NAME[equipSlot] : t.label", to: 't.label' },
  { name: 'equipment menu slot: a slot click does not open the item menu', file: 'src/ui/main.ts', from: "      equipTab = 'gear';\n", to: '\n' },
  { name: 'equipment menu slot: the filters are not cleared on a new slot', file: 'src/ui/main.ts', from: "        equipAttack = 'all';\n", to: '\n' },
  { name: 'equipment menu menu: the worn piece is not listed', file: 'src/ui/main.ts', from: '(bankCount(state, i.id) > 0 || i.id === wornId))', to: 'bankCount(state, i.id) > 0)' },
  { name: 'equipment menu menu: the best piece is sorted last', file: 'src/ui/main.ts', from: 'const ranked = [...pool].sort((a, b) => gearScore(b) - gearScore(a)', to: 'const ranked = [...pool].sort((a, b) => gearScore(a) - gearScore(b)' },
  { name: 'equipment menu menu: the worn tile can be clicked', file: 'src/ui/main.ts', from: "${isWorn || low ? '' : `data-equip=\"${i.id}\" `}", to: "${low ? '' : `data-equip=\"${i.id}\" `}" },
  { name: 'equipment menu menu: Remove is gone', file: 'src/ui/main.ts', from: "${w ? ` <button data-unequip=\"${slot}\">Remove</button>` : ''}", to: '' },
  { name: 'equipment menu menu: the attack filter is hidden', file: 'src/ui/main.ts', from: 'kinds.length > 1 ?', to: 'kinds.length > 9 ?' },
  { name: 'equipment menu menu: the metal filter is hidden', file: 'src/ui/main.ts', from: 'metals.length > 1 ?', to: 'metals.length > 9 ?' },
  { name: 'equipment menu menu: a bow counts as no kind', file: 'src/ui/main.ts', from: "(e.attack ?? e.style ?? '')", to: "(e.attack ?? '')" },
  { name: 'equipment menu menu: the star marks the worst piece', file: 'src/ui/main.ts', from: "const best = pool.length > 1 ? (ranked.find((i) => canWield(ch, i))?.id ?? '') : '';", to: "const best = pool.length > 1 ? ranked[ranked.length - 1].id : '';" },
  { name: 'weapons: the star goes to a weapon above the level', file: 'src/ui/main.ts', from: "(ranked.find((i) => canWield(ch, i))?.id ?? '')", to: "ranked[0].id" },
  { name: 'equipment menu compare: better and worse are swapped', file: 'src/ui/main.ts', from: "(lowerIsBetter ? -v : v) > 0 ? 'up' : 'down'", to: "(lowerIsBetter ? -v : v) > 0 ? 'down' : 'up'" },
  { name: 'equipment menu compare: a slower weapon counts as better', file: 'src/ui/main.ts', from: "part('speed', speed, ' s', true)", to: "part('speed', speed, ' s', false)" },
  { name: 'equipment menu compare: reduction is left out', file: 'src/ui/main.ts', from: "    part('reduction', e.stats.reduction - (b?.stats.reduction ?? 0), '%'),\n", to: '' },
  { name: 'equipment menu compare: the hover does not write the text', file: 'src/ui/main.ts', from: 'if (box && it?.equipment) box.innerHTML = compareText(', to: 'if (box && !it?.equipment) box.innerHTML = compareText(' },
  { name: 'confirm: buying asks again with the browser box', file: 'src/ui/main.ts', from: "else askConfirm(`Buy ${u.name}?`, `${effectText(u)}. It costs ${unlockPrice(u, ownedCount(state, u.id))} coins.`, 'Buy', doBuy);", to: "else if (confirm(`Buy ${u.name}?`)) doBuy();" },
  { name: 'confirm: buying skips the question', file: 'src/ui/main.ts', from: "if (!settings.confirms) doBuy();\n    else askConfirm(`Buy", to: "if (true) doBuy();\n    else askConfirm(`Buy" },
  { name: 'confirm: a purchase is not saved at once', file: 'src/ui/main.ts', from: "      save(); // a purchase is kept at once, not at the next autosave\n", to: "\n" },
  { name: 'confirm: a sale is not saved at once', file: 'src/ui/main.ts', from: "    sellQty = 1;\n    save();\n  };", to: "    sellQty = 1;\n  };" },
  { name: 'confirm: selling skips the limit', file: 'src/ui/main.ts', from: "!settings.confirms || settings.sellWarnPercent <= 0 || qty * 100 < settings.sellWarnPercent * have", to: "!settings.confirms || qty < 0" },
  { name: 'confirm: stopping a fight never asks', file: 'src/ui/main.ts', from: "if (!settings.confirms || !ch.combat || ch.loot.length === 0) run();", to: "run();" },
  { name: 'confirm: OK does not run the action', file: 'src/ui/main.ts', from: "    c?.run();\n    save();", to: "    save();" },
  { name: 'confirm: Cancel closes the item card too', file: 'src/ui/main.ts', from: "    if (confirmDialog) confirmDialog = null;\n    else {\n      itemOpen = null;", to: "    confirmDialog = null;\n    {\n      itemOpen = null;" },
  { name: 'confirm: Escape skips the question', file: 'src/ui/main.ts', from: "    if (confirmDialog) confirmDialog = null;\n    else if (charDialog) charDialog = null;", to: "    if (charDialog) charDialog = null;" },
  { name: 'confirm: the question hides behind the item card', file: 'src/ui/main.ts', from: "const html = confirmDialog ? confirmDialogHtml(confirmDialog) : charDialog ? charDialogHtml(charDialog) : away ? awayHtml(away) : itemOpen ? itemCardHtml(ch, itemOpen) : '';", to: "const html = charDialog ? charDialogHtml(charDialog) : away ? awayHtml(away) : itemOpen ? itemCardHtml(ch, itemOpen) : confirmDialog ? confirmDialogHtml(confirmDialog) : '';" },
  { name: 'confirm: the dialog has no Cancel', file: 'src/ui/main.ts', from: "<button data-close>Cancel</button></p></section>`;\n}\n\nfunction renderModal", to: "</p></section>`;\n}\n\nfunction renderModal" },
  { name: 'confirm: switching to a skill ignores the loot question', file: 'src/ui/main.ts', from: "stopFightingThen(ch, () => startAction(state, id, action));", to: "startAction(state, id, action);" },
  { name: 'leather: the item loses its icon entry', file: 'src/ui/look.ts', from: "  leather: 'leather',\n", to: '' },
  { name: 'leather: the Crafting card has no verb', file: 'src/ui/look.ts', from: "runecrafting: 'Craft', crafting: 'Craft' }", to: "runecrafting: 'Craft' }" },
  { name: 'weakness: the multiplier is gone from the hit', file: 'src/core/combat.ts', from: " * weaknessMultiplier(ch, m));", to: " * 1);" },
  { name: 'weakness: the bonus is another size', file: 'src/core/rules.ts', from: "export const WEAKNESS_MULTIPLIER = 1.25;", to: "export const WEAKNESS_MULTIPLIER = 1.5;" },
  { name: 'weakness: the dps ignores the weakness', file: 'src/core/rules.ts', from: "* averageHit(playerMaxHit(ch)) * weaknessMultiplier(ch, m))", to: "* averageHit(playerMaxHit(ch)))" },
  { name: 'weakness: bare hands slash instead of crush', file: 'src/core/rules.ts', from: "e.attack ? e.attack : 'crush'", to: "e.attack ? e.attack : 'slash'" },
  { name: 'weakness: the weakness never matches', file: 'src/core/rules.ts', from: "return attackType(ch) === m.weakness ? WEAKNESS_MULTIPLIER : 1;", to: "return attackType(ch) !== m.weakness ? WEAKNESS_MULTIPLIER : 1;" },
  { name: 'weakness: the skeleton is weak to another kind', file: 'src/data/monsters.ts', from: "name: 'Skeleton', hitpoints: 38, accuracy: 20, defence: 28, maxHit: 7, attackSeconds: 3, weakness: 'crush'", to: "name: 'Skeleton', hitpoints: 38, accuracy: 20, defence: 28, maxHit: 7, attackSeconds: 3, weakness: 'slash'" },
  { name: 'types: the mace is as fast as the sword', file: 'src/data/items.ts', from: "speedSeconds: 2.8, attack: 'crush'", to: "speedSeconds: 2.4, attack: 'crush'" },
  { name: 'types: the dagger crushes', file: 'src/data/items.ts', from: "speedSeconds: 2.0, attack: 'stab'", to: "speedSeconds: 2.0, attack: 'crush'" },
  { name: 'types: the steel mace needs two bars', file: 'src/data/actions.ts', from: "name: 'Steel Mace', level: 34, seconds: 8, xp: 43, inputs: [{ item: 'steel_bar', qty: 3 }]", to: "name: 'Steel Mace', level: 34, seconds: 8, xp: 43, inputs: [{ item: 'steel_bar', qty: 2 }]" },
  { name: 'types: the iron dagger loses its icon entry', file: 'src/ui/look.ts', from: "  iron_dagger: 'iron_dagger',\n", to: '' },
  { name: 'types: the weapon text drops the kind of attack', file: 'src/ui/look.ts', from: "${e.attack ? ` · ${ATTACK_NAME[e.attack].toLowerCase()}`", to: "${e.attack ? ''" },
  { name: 'weakness: the fight view hides the weakness row', file: 'src/ui/main.ts', from: "${statRow('Weak to',", to: "${statRow('Strong to',", },
  { name: 'weakness: the fight view shows the plain largest hit', file: 'src/ui/main.ts', from: "weaknessMultiplier(ch, m) > 1 ? `1 – ${playerMaxHitAgainst(ch, m)}", to: "weaknessMultiplier(ch, m) > 1 ? `1 – ${playerMaxHit(ch)}" },
  { name: 'weakness: the largest hit against a monster ignores the weakness', file: 'src/core/rules.ts', from: "return Math.round(playerMaxHit(ch) * weaknessMultiplier(ch, m));", to: "return Math.round(playerMaxHit(ch) * 1);" },
  { name: 'crafting: the skill is not a crafting kind', file: 'src/data/skills.ts', from: "{ id: 'crafting', name: 'Crafting', kind: 'crafting' }", to: "{ id: 'crafting', name: 'Crafting', kind: 'gathering' }" },
  { name: 'crafting: smithing keeps the sword icon', file: 'src/ui/look.ts', from: "smithing: 'skill_smithing'", to: "smithing: 'sword'" },
  { name: 'crafting: the migration leaves Crafting out', file: 'src/core/save.ts', from: "c.skillXp.crafting = 0;", to: "" },
  { name: 'goals: the list never folds', file: 'src/ui/main.ts', from: "${goalsOpen ? rows : ''}", to: "${rows}" },
  { name: 'goals: the toggle does nothing', file: 'src/ui/main.ts', from: "goalsOpen = !goalsOpen;", to: "goalsOpen = goalsOpen;" },
  { name: 'tiers: a tab says Tier4 instead of Tier 4', file: 'src/ui/main.ts', from: '`Tier ${m.slice(4)}`', to: 'm[0].toUpperCase() + m.slice(1)' },
  { name: 'ui: the fight card shows damage per second again', file: 'src/ui/main.ts', from: '${matchupRows(ch, mo)}</dl>', to: "${matchupRows(ch, mo)}${statRow('Damage/s you deal', playerDps(ch, mo).toFixed(2))}</dl>" },
  { name: `fly-in: Bank tiles no longer pick an item`, file: 'src/ui/main.ts', from: `data-pick="\${i.id}" title="Click for details and to sell"`, to: `title="Click for details and to sell"` },
  { name: `fly-in: picking an item does not remember it`, file: 'src/ui/main.ts', from: `    bankPick = t.dataset.pick;
`, to: `    bankPick = bankPick;
` },
  { name: `fly-in: picking another item keeps the old amount`, file: 'src/ui/main.ts', from: `if (bankPick !== t.dataset.pick) sellQty = 1;`, to: `if (bankPick !== t.dataset.pick) sellQty = sellQty;` },
  { name: `fly-in: the panel shows on every page`, file: 'src/ui/main.ts', from: `const show = page === BANK_PAGE && bankPick !== null;`, to: `const show = bankPick !== null;` },
  { name: `fly-in: the slider starts above 1`, file: 'src/ui/main.ts', from: `id="fly-range" type="range" min="1"`, to: `id="fly-range" type="range" min="0"` },
  { name: `fly-in: Max sells nothing extra`, file: 'src/ui/main.ts', from: `sellQty = bankCount(state, bankPick);`, to: `sellQty = 1;` },
  { name: `fly-in: a typed amount is not held at the total`, file: 'src/ui/main.ts', from: `sellQty = Math.max(1, Math.min(bankCount(state, bankPick), v));`, to: `sellQty = Math.max(1, v);` },
  { name: `fly-in: an amount above the Bank stays above after a sale`, file: 'src/ui/main.ts', from: `sellQty = Math.max(1, Math.min(n, sellQty));`, to: `sellQty = Math.max(1, sellQty);` },
  { name: `fly-in: the Sell button sells one only`, file: 'src/ui/main.ts', from: `sellStack(bankPick, Math.max(1, Math.min(bankCount(state, bankPick), sellQty)));`, to: `sellStack(bankPick, 1);` },
  { name: `fly-in: the fold button does nothing`, file: 'src/ui/main.ts', from: `if (t.hasAttribute('data-fly-toggle')) flyOpen = !flyOpen;`, to: `if (t.hasAttribute('data-fly-toggle')) flyOpen = flyOpen;` },
  { name: `fly-in: the page keeps no room for the panel`, file: 'index.html', from: `body.fly-open main { padding-right: 334px; }`, to: `body.fly-open main { padding-right: 0; }` },
  { name: `fly-in: equipment has no Wear button in the panel`, file: 'src/ui/main.ts', from: `\${it.equipment ? \`<button data-equip="\${id}"\${canWield(ch, it) ? '' : ' disabled'}>Wear (\${ch.name})</button>\` : ''}\${sell}`, to: `\${sell}` },
  { name: `fly-in: unsellable items still show the Sell part`, file: 'src/ui/main.ts', from: `const sell = isSellable(it)
    ?`, to: `const sell = true
    ?` },
  { name: `fly-in: the panel overwrites a box being typed in`, file: 'src/ui/main.ts', from: `if (document.activeElement !== r && r.value !== String(sellQty)) r.value = String(sellQty);
  });
  put('#fly-num'`, to: `r.value = String(sellQty);
  });
  put('#fly-num'` },
  { name: `fly-in: tiles carry stat text and a Wear button again`, file: 'src/ui/main.ts', from: `<span class="chip">\${i.tag}</span><b title=`, to: `<span class="chip">\${i.tag}</span>\${i.equipment ? \`<span class="dim small">\${gearText(i)}</span><button class="small" data-equip="\${i.id}">Wear</button>\` : ''}<b title=` },
  { name: `fly-in: a sale above the limit no longer asks`, file: 'src/ui/main.ts', from: `if (!settings.confirms || settings.sellWarnPercent <= 0 || qty * 100 < settings.sellWarnPercent * have) doSell();`, to: `if (true) doSell();` },
  { name: `titanite: the ore takes 4 seconds`, file: 'src/data/actions.ts', from: `name: 'Titanite Ore', level: 64, seconds: 5, xp: 67`, to: `name: 'Titanite Ore', level: 64, seconds: 4, xp: 55` },
  { name: `titanite: the ore gives 50 XP`, file: 'src/data/actions.ts', from: `name: 'Titanite Ore', level: 64, seconds: 5, xp: 67`, to: `name: 'Titanite Ore', level: 64, seconds: 5, xp: 50` },
  { name: `titanite: the bar is smelted with coal`, file: 'src/data/actions.ts', from: `name: 'Titanite Bar', level: 64, seconds: 5, xp: 34, inputs: [{ item: 'titanite_ore', qty: 1 }]`, to: `name: 'Titanite Bar', level: 64, seconds: 5, xp: 34, inputs: [{ item: 'titanite_ore', qty: 1 }, { item: 'coal', qty: 1 }]` },
  { name: `titanite: the body needs two bars`, file: 'src/data/actions.ts', from: `name: 'Titanite Body', level: 72, seconds: 12, xp: 153, inputs: [{ item: 'titanite_bar', qty: 3 }]`, to: `name: 'Titanite Body', level: 72, seconds: 12, xp: 153, inputs: [{ item: 'titanite_bar', qty: 2 }]` },
  { name: `titanite: the shield gives less defence`, file: 'src/data/items.ts', from: `equipment: armor('shield', 21)`, to: `equipment: armor('shield', 20)` },
  { name: `titanite: the tab is missing from the metal list`, file: 'src/data/actions.ts', from: `'oricalcum', 'titanite', 'cinderite'`, to: `'oricalcum', 'cinderite'` },
  { name: `cinderite: the ore is mined at another level`, file: 'src/data/actions.ts', from: `name: 'Cinderite Ore', level: 76, seconds: 5, xp: 78`, to: `name: 'Cinderite Ore', level: 75, seconds: 5, xp: 60` },
  { name: `cinderite: the ore gives the same XP as titanite`, file: 'src/data/actions.ts', from: `name: 'Cinderite Ore', level: 76, seconds: 5, xp: 78`, to: `name: 'Cinderite Ore', level: 76, seconds: 5, xp: 67` },
  { name: `cinderite: the bar is worth less`, file: 'src/data/items.ts', from: `id: 'cinderite_bar', name: 'Cinderite Bar', tag: 'Bar', description: 'A bar of cinderite.', value: 180`, to: `id: 'cinderite_bar', name: 'Cinderite Bar', tag: 'Bar', description: 'A bar of cinderite.', value: 150` },
  { name: `cinderite: the sword hits as hard as titanite's`, file: 'src/data/items.ts', from: `equipment: sword(16, 32)`, to: `equipment: sword(14, 32)` },
  { name: `cinderite: the ore icon is not mapped`, file: 'src/ui/look.ts', from: `  cinderite_ore: 'cinderite_ore',
`, to: `` },
  { name: `trees: Amberwood unlocks at another level`, file: 'src/data/actions.ts', from: `name: 'Amberwood Tree', level: 35, seconds: 4, xp: 37`, to: `name: 'Amberwood Tree', level: 36, seconds: 4, xp: 35` },
  { name: `trees: Duskwood is chopped faster than the ore is mined`, file: 'src/data/actions.ts', from: `name: 'Duskwood Tree', level: 40, seconds: 4, xp: 44`, to: `name: 'Duskwood Tree', level: 40, seconds: 3, xp: 40` },
  { name: `trees: Elderwood is still level 52`, file: 'src/data/actions.ts', from: `name: 'Elderwood Tree', level: 50, seconds: 4, xp: 52`, to: `name: 'Elderwood Tree', level: 52, seconds: 4, xp: 45` },
  { name: `trees: Prismwood gives different XP`, file: 'src/data/actions.ts', from: `name: 'Prismwood Tree', level: 64, seconds: 5, xp: 67`, to: `name: 'Prismwood Tree', level: 64, seconds: 5, xp: 50` },
  { name: `trees: Aetherbark gives two logs`, file: 'src/data/actions.ts', from: `outputs: [{ item: 'aetherbark_logs', qty: 1 }]`, to: `outputs: [{ item: 'aetherbark_logs', qty: 2 }]` },
  { name: `trees: Amberwood logs are worth less`, file: 'src/data/items.ts', from: `id: 'amberwood_logs', name: 'Amberwood Logs', tag: 'Logs', description: 'Dark amber wood that glows warm in the light.', value: 13`, to: `id: 'amberwood_logs', name: 'Amberwood Logs', tag: 'Logs', description: 'Dark amber wood that glows warm in the light.', value: 12` },
  { name: `trees: Prismwood logs have no icon mapped`, file: 'src/ui/look.ts', from: `  prismwood_logs: 'logs_prismwood',
`, to: `` },
  { name: `trees: Willow Tree level changed`, file: 'src/data/actions.ts', from: `name: 'Willow Tree', level: 25,`, to: `name: 'Willow Tree', level: 26,` },
  { name: `trees: Oak shows a log stack on its card again`, file: 'src/ui/look.ts', from: `  chop_oak_tree: 'tree_oak',
`, to: `` },
  { name: `trees: Aetherbark shows the Normal Tree`, file: 'src/ui/look.ts', from: `  chop_aetherbark_tree: 'tree_aetherbark',`, to: `  chop_aetherbark_tree: 'tree',` },
  { name: `trees: Willow logs use the Oak log icon`, file: 'src/ui/look.ts', from: `  willow_logs: 'logs_willow',`, to: `  willow_logs: 'logs_oak',` },
  { name: `planks: a plank needs one log`, file: 'src/data/actions.ts', from: `name: 'Oak Plank', level: 10, seconds: 4, xp: 23, group: 'planks', inputs: [{ item: 'oak_logs', qty: 2 }]`, to: `name: 'Oak Plank', level: 10, seconds: 4, xp: 23, group: 'planks', inputs: [{ item: 'oak_logs', qty: 1 }]` },
  { name: `planks: the Amberwood Plank unlocks at another level`, file: 'src/data/actions.ts', from: `name: 'Amberwood Plank', level: 35`, to: `name: 'Amberwood Plank', level: 34` },
  { name: `planks: the Normal Plank is faster than its tree`, file: 'src/data/actions.ts', from: `name: 'Plank', level: 1, seconds: 3`, to: `name: 'Plank', level: 1, seconds: 2` },
  { name: `planks: the Aetherbark Plank gives different XP`, file: 'src/data/actions.ts', from: `name: 'Aetherbark Plank', level: 76, seconds: 5, xp: 78`, to: `name: 'Aetherbark Plank', level: 76, seconds: 5, xp: 50` },
  { name: `planks: the Willow Plank is worth the same as its logs`, file: 'src/data/items.ts', from: `name: 'Willow Plank', tag: 'Material', description: 'A pale, flexible willow board.', value: 18`, to: `name: 'Willow Plank', tag: 'Material', description: 'A pale, flexible willow board.', value: 9` },
  { name: `planks: the Prismwood Plank is a Logs item`, file: 'src/data/items.ts', from: `name: 'Prismwood Plank', tag: 'Material'`, to: `name: 'Prismwood Plank', tag: 'Logs'` },
  { name: `planks: the Duskwood Plank has no icon mapped`, file: 'src/ui/look.ts', from: `  duskwood_plank: 'duskwood_plank',
`, to: `` },
  { name: `planks: the Elderwood Plank card has no icon mapped`, file: 'src/ui/look.ts', from: `  craft_elderwood_plank: 'elderwood_plank',
`, to: `` },
  { name: `locked card: it says Locked again`, file: 'src/ui/main.ts', from: `<span class="name">\${a.name}</span><span class="chip level">Level \${a.level}</span>`, to: `<span class="name">Locked</span><span class="chip level">Level \${a.level}</span>` },
  { name: `locked card: the XP line is gone`, file: 'src/ui/main.ts', from: `<span class="dim small">\${a.xp} XP</span></div>\`;
      }`, to: `</div>\`;
      }` },
  { name: `sources: the groups are never folded`, file: 'src/ui/main.ts', from: `\`<details class="srcgroup"><summary>\${g} `, to: `\`<div class="srcgroup"><summary>\${g} ` },
  { name: `sources: four sources are still listed plainly`, file: 'src/ui/main.ts', from: `if (src.length <= 3) return src.join('<br>');`, to: `if (src.length <= 30) return src.join('<br>');` },
  { name: `sources: monsters are not grouped together`, file: 'src/ui/main.ts', from: `drop ? ['Monsters', \`\${drop[1]} (\${drop[2]})\`]`, to: `drop ? [drop[1], \`(\${drop[2]})\`]` },
  { name: `sources: the Bank panel lists them plainly again`, file: 'src/ui/main.ts', from: `    <dl>\${row('In the Bank', '<span data-fly-count></span>')}\${row('Comes from', sourcesHtml(src))}`, to: `    <dl>\${row('In the Bank', '<span data-fly-count></span>')}\${row('Comes from', src.join('<br>'))}` },
  { name: `equipment: the food cell is missing`, file: 'src/ui/look.ts', from: `{ '0,2': 'food', '1,2': 'ammo' }`, to: `{ '1,2': 'ammo' }` },
  { name: `equipment: the arrows cell sits left of the amulet`, file: 'src/ui/look.ts', from: `{ '0,2': 'food', '1,2': 'ammo' }`, to: `{ '0,2': 'food', '1,0': 'ammo' }` },
  { name: `equipment: the arrows cell shows the food`, file: 'src/ui/main.ts', from: `const id = kind === 'food' ? ch.food : ch.ammo;`, to: `const id = ch.food;` },
  { name: `equipment: the food cell opens the arrows tab`, file: 'src/ui/main.ts', from: `const tab = kind === 'food' ? 'food' : 'supplies';`, to: `const tab = 'supplies';` },
  { name: `equipment: the empty food cell has no icon`, file: 'src/ui/look.ts', from: `food: 'slot_food', ammo: 'slot_ammo',`, to: `ammo: 'slot_ammo',` },
  { name: `tabs: Crafting has no Cloth tab`, file: 'src/data/actions.ts', from: `    { id: 'materials', name: 'Materials' },
    { id: 'cloth', name: 'Cloth' },
`, to: `    { id: 'materials', name: 'Materials' },
` },
  { name: `tabs: Leather is among the planks`, file: 'src/data/actions.ts', from: `name: 'Leather', level: 1, seconds: 2, xp: 3, group: 'materials'`, to: `name: 'Leather', level: 1, seconds: 2, xp: 3, group: 'planks'` },
  { name: `tabs: the Oak Plank is under materials`, file: 'src/data/actions.ts', from: `name: 'Oak Plank', level: 10, seconds: 4, xp: 23, group: 'planks'`, to: `name: 'Oak Plank', level: 10, seconds: 4, xp: 23, group: 'materials'` },
  { name: `tabs: Lobster is cooked under meat`, file: 'src/data/actions.ts', from: `name: 'Lobster', level: 40, seconds: 3, xp: 20, group: 'fish'`, to: `name: 'Lobster', level: 40, seconds: 3, xp: 20, group: 'meat'` },
  { name: `tabs: Cooking has no Meat tab`, file: 'src/data/actions.ts', from: `    { id: 'fish', name: 'Fish' },
    { id: 'meat', name: 'Meat' },
  ],
  fishing`, to: `    { id: 'fish', name: 'Fish' },
  ],
  fishing` },
  { name: `tabs: an empty tab shows nothing`, file: 'src/ui/main.ts', from: `\${cards || (groups.length ? '<p class="dim">Nothing here yet. Recipes for this group will come later.</p>' : '')}`, to: `\${cards}` },
  { name: `prayer page: the list comes before the Bury Bones card`, file: 'src/ui/main.ts', from: `\${sk.id === 'prayer' ? prayerAltar(ch) : ''}\${sk.id === 'farming'`, to: `\${sk.id === 'prayer' ? prayerAltar(ch) + prayerList(ch) : ''}\${sk.id === 'farming'` },
  { name: `prayer page: the view button does not remember the choice`, file: 'src/ui/main.ts', from: `settings.prayerView = t.dataset.prayerview === 'pills' ? 'pills' : 'list';
    saveSettings(settingsKey, settings);`, to: `settings.prayerView = t.dataset.prayerview === 'pills' ? 'pills' : 'list';` },
  { name: `prayer page: the default view is pills`, file: 'src/ui/settings.ts', from: `prayerView: 'list', sellWarnPercent: SELL_WARN_PERCENT };`, to: `prayerView: 'pills', sellWarnPercent: SELL_WARN_PERCENT };` },
  { name: `prayer page: the button always asks for pills`, file: 'src/ui/main.ts', from: `data-prayerview="\${pills ? 'list' : 'pills'}"`, to: `data-prayerview="pills"` },
  { name: `prayer page: the Settings choice does nothing`, file: 'src/ui/main.ts', from: `if (el.id === 'set-prayer-view') {`, to: `if (el.id === 'set-prayer-view-off') {` },
  { name: `equipment training: the chosen style is not highlighted`, file: 'src/ui/main.ts', from: `class="seg\${id === now ? ' sel' : ''}" data-set-focus="\${id}"\${id === now ? ' disabled' : ''}>\${label}</button>\`;
  const options = [btn('all', names.length === 3 ? 'All three' : names.join(' and ')), ...STYLE_TRAINING[combatStyle(ch)]`, to: `class="seg" data-set-focus="\${id}"\${id === now ? ' disabled' : ''}>\${label}</button>\`;
  const options = [btn('all', names.length === 3 ? 'All three' : names.join(' and ')), ...STYLE_TRAINING[combatStyle(ch)]` },
  { name: `food cards: the chosen food is not highlighted`, file: 'src/ui/main.ts', from: `foodtile\${on ? ' sel' : ''}" data-set-food`, to: `foodtile" data-set-food` },
  { name: `shop cards: the icon is not the Buy button`, file: 'src/ui/main.ts', from: `<button class="shopbuy" \${buy}`, to: `<button class="shopbuy" data-x="1"` },
  { name: `shop cards: the Bank slot has no plus badge`, file: 'src/ui/look.ts', from: `export const SHOP_PLUS: readonly string[] = ['bank_slot', 'character_1'];`, to: `export const SHOP_PLUS: readonly string[] = ['character_1'];` },
  { name: `shop cards: the Bank slot uses another icon`, file: 'src/ui/look.ts', from: `bank_slot: 'chest', rest`, to: `bank_slot: 'coin', rest` },
  { name: `prayer page: Offer Bones is not its own card`, file: 'src/ui/main.ts', from: `\${sk.id === 'prayer' ? offerCard(ch) : ''}</div>`, to: `</div>` },
  { name: `prayer page: no space between the cards and the prayers`, file: 'index.html', from: `#page .grid + .panel{margin-top:16px}`, to: `` },
  { name: `tabs: a page with no tabs says nothing is there`, file: 'src/ui/main.ts', from: `(groups.length ? '<p class="dim">Nothing here yet`, to: `(true ? '<p class="dim">Nothing here yet` },
  { name: `UI: a locked card loses its item icon fallback`, file: 'src/ui/main.ts', from: `ACTION_ICON[a.id] ?? ITEM_ICON[a.outputs[0]?.item ?? '']`, to: `ACTION_ICON[a.id]` },
  { name: `UI: the metal tabs do not wrap`, file: 'index.html', from: `.metaltabs{flex-wrap:wrap}`, to: `.metaltabs{flex-wrap:nowrap}` },
  { name: `UI: an area loses its icon`, file: 'src/ui/look.ts', from: `harrowfen_reedlands: 'area_harrowfen_reedlands' };`, to: `};` },
  { name: `UI: locked areas are centred again`, file: 'index.html', from: `.card.area.locked{justify-content:flex-start}`, to: `` },
  { name: `UI: the plot buttons touch`, file: 'index.html', from: `.plotbtns{display:flex;gap:8px;`, to: `.plotbtns{display:flex;gap:0px;` },
  { name: `UI: preferences share a line`, file: 'index.html', from: `#prefs label{display:block;margin:6px 0}`, to: `` },
  { name: `weapons: the level is not checked when wearing`, file: 'src/core/commands.ts', from: `  if (skillLevel(ch, weaponSkill(item)) < weaponLevel(item)) return`, to: `  if (false) return` },
  { name: `weapons: iron needs level 1`, file: 'src/data/items.ts', from: `iron: 10, steel: 20`, to: `iron: 1, steel: 20` },
  { name: `weapons: a bow needs Attack`, file: 'src/data/items.ts', from: `(it.equipment?.slot === 'weapon' && it.equipment.style ? it.equipment.style : 'attack')`, to: `('attack')` },
  { name: `weapons: the Longbow is not listed`, file: 'src/data/items.ts', from: `longbow: 10, `, to: `` },
  { name: `weapons: the gear menu does not grey what cannot be worn`, file: 'src/ui/main.ts', from: `      const low = !canWield(ch, i);`, to: `      const low = false;` },
  { name: `weapons: a refused wear says nothing`, file: 'src/ui/main.ts', from: `    if (!r.ok) notice = \`Cannot wear that: \${r.reason}.\`;`, to: `` },
  { name: `unique items: a unique item can be sold`, file: 'src/data/items.ts', from: `item.tag !== 'Currency' && !item.unique;`, to: `item.tag !== 'Currency';` },
  { name: `monsters: the chicken crushes`, file: 'src/data/monsters.ts', from: `name: 'Chicken', hitpoints: 10, accuracy: 6, defence: 6, maxHit: 1, attackSeconds: 3, weakness: 'slash', attack: 'slash'`, to: `name: 'Chicken', hitpoints: 10, accuracy: 6, defence: 6, maxHit: 1, attackSeconds: 3, weakness: 'slash', attack: 'crush'` },
  { name: `monsters: the info hides the attack type`, file: 'src/ui/main.ts', from: `\${statRow('It attacks with', ATTACK_NAME[mo.attack])}`, to: `` },
  { name: `pace: the top tree gives far too much XP`, file: 'src/data/actions.ts', from: `name: 'Aetherbark Tree', level: 76, seconds: 5, xp: 78`, to: `name: 'Aetherbark Tree', level: 76, seconds: 5, xp: 300` },
  { name: `pace: the top ore gives as little XP per second as copper`, file: 'src/data/actions.ts', from: `name: 'Cinderite Ore', level: 76, seconds: 5, xp: 78`, to: `name: 'Cinderite Ore', level: 76, seconds: 5, xp: 10` },
  { name: `rare finds: never rolled`, file: 'src/core/tick.ts', from: `    rollRareFinds(state, ch, action.rare, report);\n`, to: `` },
  { name: `rare finds: the chance is inverted`, file: 'src/core/tick.ts', from: `    if (roll >= r.chance) continue;`, to: `    if (roll < r.chance) continue;` },
  { name: `rare finds: no notice`, file: 'src/core/tick.ts', from: `    pushEvent(report.events, { kind: 'rare', character: ch.id, text: \`\${ch.name}: rare find,`, to: `    if (false) pushEvent(report.events, { kind: 'rare', character: ch.id, text: \`\${ch.name}: rare find,` },
  { name: `rare finds: the item card forgets them`, file: 'src/core/itemfacts.ts', from: `  return [...fromActions, ...fromRare, ...fromMonsters];`, to: `  return [...fromActions, ...fromMonsters];` },
  { name: `sell warning: the share is measured against the amount sold, not the stack`, file: 'src/ui/main.ts', from: `qty * 100 < settings.sellWarnPercent * have`, to: `qty * 100 < settings.sellWarnPercent * qty` },
  { name: `sell warning: exactly the threshold no longer asks`, file: 'src/ui/main.ts', from: `qty * 100 < settings.sellWarnPercent * have`, to: `qty * 100 <= settings.sellWarnPercent * have` },
  { name: `sell warning: 0 percent asks about every sale`, file: 'src/ui/main.ts', from: `settings.sellWarnPercent <= 0 ||`, to: ``},
  { name: `sell warning: the default share changed without the documents`, file: 'src/data/constants.ts', from: `export const SELL_WARN_PERCENT = 25;`, to: `export const SELL_WARN_PERCENT = 40;` },
  { name: `sell warning: the setting is not kept`, file: 'src/ui/main.ts', from: `    settings.sellWarnPercent = Math.max(0, Math.min(100, Math.round(Number(el.value) || 0)));\n    saveSettings(settingsKey, settings);`, to: `    settings.sellWarnPercent = Math.max(0, Math.min(100, Math.round(Number(el.value) || 0)));` },
  { name: `sell warning: the setting takes any number`, file: 'src/ui/main.ts', from: `Math.max(0, Math.min(100, Math.round(Number(el.value) || 0)))`, to: `Math.round(Number(el.value) || 0)` },
  { name: `sell warning: no box in Settings`, file: 'src/ui/main.ts', from: `<input type="number" id="set-sell-pct" min="0" max="100" step="5"`, to: `<input type="number" id="set-sell-pctX" min="0" max="100" step="5"` },
  { name: `abilities: a landed Power Strike staggers nothing`, file: 'src/core/combat.ts', from: `  if (strike) {
    c.stagger = ABILITY_BY_ID.power_strike.amount;
    stagger(c);
  }
`, to: `` },
  { name: `abilities: the stagger is never spent`, file: 'src/core/combat.ts', from: `  c.stagger -= 1;
  c.monsterMs += STAGGER_DELAY_MS;`, to: `  c.monsterMs += STAGGER_DELAY_MS;` },
  { name: `abilities: the monster's later attacks are not delayed`, file: 'src/core/combat.ts', from: `  armMonster(state, c, m);
  stagger(c);`, to: `  armMonster(state, c, m);` },
  { name: `abilities: the stagger carries to the next monster`, file: 'src/core/combat.ts', from: `      ch.combat.stagger = 0;
      armMonster(state, ch.combat, m);`, to: `      armMonster(state, ch.combat, m);` },
  { name: `abilities: a miss keeps Power Strike armed`, file: 'src/core/combat.ts', from: `  const strike = c.powerStrike;
  c.powerStrike = false;
  if (roll(state) >= playerHitChance(ch, m.defence)) {`, to: `  const strike = c.powerStrike;
  if (roll(state) >= playerHitChance(ch, m.defence)) {` },
  { name: `abilities: the stagger delay is longer`, file: 'src/data/constants.ts', from: `export const STAGGER_DELAY_MS = 300;`, to: `export const STAGGER_DELAY_MS = 500;` },
  { name: `abilities: Power Strike is defensive`, file: 'src/data/abilities.ts', from: `name: 'Power Strike', effect: 'power_strike', kind: 'offensive'`, to: `name: 'Power Strike', effect: 'power_strike', kind: 'defensive'` },
  { name: `abilities: Second Wind is offensive`, file: 'src/data/abilities.ts', from: `name: 'Second Wind', effect: 'second_wind', kind: 'defensive'`, to: `name: 'Second Wind', effect: 'second_wind', kind: 'offensive'` },
  { name: `abilities: Power Strike delays one attack`, file: 'src/data/abilities.ts', from: `kind: 'offensive', cooldownSeconds: 30, amount: 2`, to: `kind: 'offensive', cooldownSeconds: 30, amount: 1` },
  { name: `abilities: Second Wind heals twice as much`, file: 'src/data/abilities.ts', from: `kind: 'defensive', cooldownSeconds: 45, amount: 0.15`, to: `kind: 'defensive', cooldownSeconds: 45, amount: 0.3` },
  { name: `abilities: the bar editor says nothing about the chosen ability`, file: 'src/ui/main.ts', from: `\${cur ? abilityText(cur) : ''}`, to: `` },
  { name: `abilities: the bar editor hides the cooldown`, file: 'src/ui/main.ts', from: `\${a.description}. \${kindText(a.kind)}. Cooldown \${a.cooldownSeconds} seconds.`, to: `\${a.description}.` },
  { name: `abilities: a new fight owes a stagger`, file: 'src/core/commands.ts', from: `respawnMs: 0, powerStrike: false, stagger: 0, special: null, effects: [] }`, to: `respawnMs: 0, powerStrike: false, stagger: 2, special: null, effects: [] }` },
  { name: `saves: an old fight is left without its stagger`, file: 'src/core/save.ts', from: `    for (const c of old.characters) if (c.combat) c.combat.stagger = 0;
`, to: `` },
  { name: `mutate: the run no longer stops the audit at the first failure`, file: 'tools/audit-mutate.ts', from: `'tools/doc-audit.ts', '--fail-fast'`, to: `'tools/doc-audit.ts'`, last: true },
  { name: `mutate: the audit never stops early`, file: 'tools/doc-audit.ts', from: `  if (failFast) {
    console.log(\`AUDIT FAILED (stopped at the first failure): \${passed} checks passed before it\`);
    console.log(\`  FAIL \${failures[0]}\`);
    process.exit(1);
  }
`, to: `` },
  { name: `mutate: a run keeps no record of what it missed`, file: 'tools/audit-mutate.ts', from: `writeFileSync(join(ROOT, MISSES_FILE), \`\${JSON.stringify({ commit: git('rev-parse HEAD').trim(), missed: missedNames }, null, 2)}\\n\`);`, to: ``, last: true },
  { name: `mutate: the retry ignores a change to the game`, file: 'tools/audit-mutate.ts', from: `    else if (touchedGame.length) console.log(\`mutate: the game changed since \${since.slice(0, 7)} (\${touchedGame.join(', ')}), so running everything.\`);
`, to: ``, last: true },
  { name: `mutate: the retry ignores an edited check line`, file: 'tools/audit-mutate.ts', from: `    const edited = removedOrChangedChecks(since);`, to: `    const edited = 0;`, last: true },
  { name: `mutate: the misses file is committed`, file: '.gitignore', from: `
.mutate-misses.json`, to: `` },
  { name: `bank: the skill sort is gone`, file: 'src/core/bankview.ts', from: `  { id: 'skill', label: 'Skill that uses it' },
`, to: `` },
  { name: `bank: an item is grouped by the skill that makes it`, file: 'src/core/bankview.ts', from: `const action = ACTIONS.find((a) => a.inputs.some((i) => i.item === itemId));`, to: `const action = ACTIONS.find((a) => a.outputs.some((i) => i.item === itemId));` },
  { name: `bank: what nothing uses is listed first`, file: 'src/core/bankview.ts', from: `      if (sa !== sb) return sa === '' ? 1 : sb === '' ? -1 : `, to: `      if (sa !== sb) return sa === '' ? -1 : sb === '' ? 1 : ` },
  { name: `bank: the skill sort ignores the skills' order`, file: 'src/core/bankview.ts', from: `SKILLS.findIndex((s) => s.name === sa) - SKILLS.findIndex((s) => s.name === sb);`, to: `sa.localeCompare(sb);` },
  { name: `bank: from: no longer looks at where an item comes from`, file: 'src/core/bankview.ts', from: `    return asksSource ? droppedFrom(i.id).some((n) => n.includes(needle)) : i.name.toLowerCase().includes(needle);`, to: `    return i.name.toLowerCase().includes(needle);` },
  { name: `bank: from: forgets the area a monster lives in`, file: 'src/core/bankview.ts', from: `    const area = areaOfMonster(m.id);
    if (area) names.push(area.name.toLowerCase());
`, to: `` },
  { name: `bank: from: with nothing after it hides everything`, file: 'src/core/bankview.ts', from: `    if (!needle) return true;`, to: `    if (!needle) return !asksSource;` },
  { name: `bank: the search box says nothing about from:`, file: 'src/ui/main.ts', from: `placeholder="Search items, or from:rat"`, to: `placeholder="Search items"` },
  { name: `numbers: everything is shown compactly`, file: 'src/ui/format.ts', from: `Math.abs(v) < 10_000 ? v.toLocaleString('en') : compact.format(v)`, to: `compact.format(v)` },
  { name: `numbers: nothing is ever shown compactly`, file: 'src/ui/format.ts', from: `Math.abs(v) < 10_000 ? v.toLocaleString('en') : compact.format(v)`, to: `v.toLocaleString('en')` },
  { name: `numbers: the threshold is ten times higher`, file: 'src/ui/format.ts', from: `Math.abs(v) < 10_000 ?`, to: `Math.abs(v) < 100_000 ?` },
  { name: `numbers: no decimal in a compact number`, file: 'src/ui/format.ts', from: `{ notation: 'compact', maximumFractionDigits: 1 }`, to: `{ notation: 'compact', maximumFractionDigits: 0 }` },
  { name: `numbers: the Bank tile loses its exact tooltip`, file: 'src/ui/main.ts', from: `<b title="\${state.account.bank[i.id].toLocaleString('en')}">`, to: `<b>` },
  { name: `numbers: the Bank tile shows raw digits again`, file: 'src/ui/main.ts', from: `">\${fmtNum(state.account.bank[i.id])}</b>`, to: `">\${state.account.bank[i.id]}</b>` },
  { name: `numbers: loot quantities are raw again`, file: 'src/ui/main.ts', from: `<b class="qty">\${fmtNum(l.qty)}`, to: `<b class="qty">\${l.qty}` },
  { name: `numbers: the Shop coins are raw again`, file: 'src/ui/main.ts', from: `Coins <b>\${fmtNum(coins)}</b>`, to: `Coins <b>\${coins}</b>` },
  { name: `numbers: the sell panel rounds the amount it is asking about`, file: 'src/ui/main.ts', from: `\`Sell \${exactNum(sellQty)} for \${exactNum(sellQty * it.value)} coins\``, to: `\`Sell \${fmtNum(sellQty)} for \${fmtNum(sellQty * it.value)} coins\`` },
  { name: `offline: time away is worth a full hour again`, file: 'src/data/constants.ts', from: `export const OFFLINE_SHARE = 0.7;`, to: `export const OFFLINE_SHARE = 1;` },
  { name: `offline: the share is kinder`, file: 'src/data/constants.ts', from: `export const OFFLINE_SHARE = 0.7;`, to: `export const OFFLINE_SHARE = 0.9;` },
  { name: `offline: the share is never applied`, file: 'src/core/offline.ts', from: `  const creditedMs = Math.round(bankedMs * offlineShare(state));`, to: `  const creditedMs = bankedMs;` },
  { name: `offline: the share is applied twice`, file: 'src/core/offline.ts', from: `  const creditedMs = Math.round(bankedMs * offlineShare(state));`, to: `  const creditedMs = Math.round(bankedMs * offlineShare(state) * offlineShare(state));` },
  { name: `offline: the share is applied before the cap instead of after`, file: 'src/core/offline.ts', from: `  const bankedMs = Math.min(awayMs, capMs);
  const creditedMs = Math.round(bankedMs * offlineShare(state));`, to: `  const bankedMs = Math.min(awayMs, capMs);
  const creditedMs = Math.min(Math.round(awayMs * offlineShare(state)), capMs);` },
  { name: `offline: every return is reported as capped`, file: 'src/core/away.ts', from: `capped: r.awayMs > r.bankedMs,`, to: `capped: r.awayMs > r.creditedMs,` },
  { name: `offline: the away report does not say what the rate was`, file: 'src/ui/main.ts', from: `  const shareNote = a.bankedMs > a.creditedMs ? \` That is \${formatDuration(a.bankedMs / 1000)} away at \${a.sharePercent}%, the rate while the game is closed.\` : '';
`, to: `` },
  { name: `offline: the report shows the banked time as progress`, file: 'src/ui/main.ts', from: `\${formatDuration(a.creditedMs / 1000)} of progress.`, to: `\${formatDuration(a.bankedMs / 1000)} of progress.` },
  { name: `shop: the offline share cap allows parity with active play`, file: 'src/data/constants.ts', from: `export const OFFLINE_SHARE_CAP = 0.9;`, to: `export const OFFLINE_SHARE_CAP = 1;` },
  { name: `shop: the offline share cap is not applied`, file: 'src/core/rules.ts', from: `  return Math.min(share, OFFLINE_SHARE_CAP);`, to: `  return share;` },
  { name: `shop: Shop rows do not raise the offline share`, file: 'src/core/rules.ts', from: `  for (const id of state.account.unlocks) share += UNLOCK_BY_ID[id]?.offlineShare ?? 0;`, to: `  for (const id of state.account.unlocks) share += 0;` },
  { name: `shop: Restful Sleep gives twice what it says`, file: 'src/data/unlocks.ts', from: `{ id: 'restful', name: 'Restful Sleep', offlineShare: 0.05,`, to: `{ id: 'restful', name: 'Restful Sleep', offlineShare: 0.1,` },
  { name: `shop: Restful Sleep can be bought without Longer Rest`, file: 'src/data/unlocks.ts', from: `maxCount: 4, requires: 'rest' },`, to: `maxCount: 4 },` },
  { name: `shop: Restful Sleep can be bought without limit`, file: 'src/data/unlocks.ts', from: `offlineShare: 0.05, price: 5000, priceGrowth: 1.7, maxCount: 4`, to: `offlineShare: 0.05, price: 5000, priceGrowth: 1.7` },
  { name: `shop: the Restful Sleep row does not say what it gives`, file: 'src/data/unlocks.ts', from: `  if (u.offlineShare) parts.push(\`+\${Math.round(u.offlineShare * 100)}% of the offline rate\`);
`, to: `` },
  { name: `offline: catch-up ignores the bought share and uses the baseline`, file: 'src/core/offline.ts', from: `  const creditedMs = Math.round(bankedMs * offlineShare(state));`, to: `  const creditedMs = Math.round(bankedMs * 0.7);` },
  { name: `offline: the away report shows the baseline share, not the bought one`, file: 'src/core/away.ts', from: `sharePercent: Math.round(offlineShare(state) * 100)`, to: `sharePercent: 70` },
  { name: `effects: poison ticks faster than it says`, file: 'src/data/effects.ts', from: `{ id: 'poison', name: 'Poison', intervalMs: 3000, ticks: 10,`, to: `{ id: 'poison', name: 'Poison', intervalMs: 2000, ticks: 10,` },
  { name: `effects: poison lasts longer than it says`, file: 'src/data/effects.ts', from: `{ id: 'poison', name: 'Poison', intervalMs: 3000, ticks: 10,`, to: `{ id: 'poison', name: 'Poison', intervalMs: 3000, ticks: 14,` },
  { name: `effects: poison hits harder than it says`, file: 'src/data/effects.ts', from: `damage: { min: 8, max: 15 }, description: 'Hurts you every 3 seconds`, to: `damage: { min: 18, max: 25 }, description: 'Hurts you every 3 seconds` },
  { name: `effects: toxic is no stronger than poison`, file: 'src/data/effects.ts', from: `{ id: 'toxic', name: 'Toxic', intervalMs: 2000, ticks: 15,`, to: `{ id: 'toxic', name: 'Toxic', intervalMs: 3000, ticks: 10,` },
  { name: `effects: Blind drains the wrong style`, file: 'src/data/effects.ts', from: `{ id: 'blind', name: 'Blind', intervalMs: 3000, ticks: 10, drains: 'ranged'`, to: `{ id: 'blind', name: 'Blind', intervalMs: 3000, ticks: 10, drains: 'melee'` },
  { name: `effects: a tick never counts down, so nothing wears off`, file: 'src/core/combat.ts', from: `    e.ticksLeft -= 1;`, to: `` },
  { name: `effects: an effect that has run out is never dropped`, file: 'src/core/combat.ts', from: `      ch.combat.effects = ch.combat.effects.filter((x) => x !== e);`, to: `` },
  { name: `effects: a tick does no damage`, file: 'src/core/combat.ts', from: `      const dmg = rollInt(state, fx.damage.min, fx.damage.max);`, to: `      const dmg = 0;` },
  { name: `effects: a tick is not re-armed, so it fires every step`, file: 'src/core/combat.ts', from: `    e.nextMs = fx.intervalMs;`, to: `` },
  { name: `effects: the tick timer is left out of the step, so ticks drift`, file: 'src/core/combat.ts', from: `      for (const e of c.effects) timers.push(e.nextMs);`, to: `` },
  { name: `effects: the tick timers never count down`, file: 'src/core/combat.ts', from: `      for (const e of c.effects) e.nextMs -= step;`, to: `` },
  { name: `effects: nothing ticks at all`, file: 'src/core/combat.ts', from: `    if (ch.combat) tickEffects(state, ch, report);\n    if (draining`, to: `    if (draining` },
  { name: `effects: a tick skips auto-eat, Redemption and defeat`, file: 'src/core/combat.ts', from: `      takeDamage(state, ch, dmg, report);`, to: `      ch.hp -= dmg;` },
  { name: `effects: a second application stacks instead of refreshing`, file: 'src/core/combat.ts', from: `  if (had) {`, to: `  if (false) {` },
  { name: `effects: a refresh does not restore the ticks`, file: 'src/core/combat.ts', from: `    had.ticksLeft = fx.ticks;`, to: `` },
  { name: `effects: a refresh takes the weaker drain`, file: 'src/core/combat.ts', from: `    had.amount = Math.max(had.amount, amount);`, to: `    had.amount = Math.min(had.amount, amount);` },
  { name: `effects: a drain is ignored`, file: 'src/core/rules.ts', from: `    if (fx?.drains && STYLE_SKILLS[fx.drains].damage === skillId) levels += e.amount;`, to: `    if (false) levels += e.amount;` },
  { name: `effects: a drain hits every style at once`, file: 'src/core/rules.ts', from: `    if (fx?.drains && STYLE_SKILLS[fx.drains].damage === skillId) levels += e.amount;`, to: `    if (fx?.drains) levels += e.amount;` },
  { name: `effects: a drain can take the damage level below 1`, file: 'src/core/rules.ts', from: `  return Math.max(1, boostedLevel(ch, skillId) - drainedLevels(ch, skillId));`, to: `  return boostedLevel(ch, skillId) - drainedLevels(ch, skillId);` },
  { name: `effects: a drain touches accuracy too`, file: 'src/core/rules.ts', from: `  return boostedLevel(ch, STYLE_SKILLS[combatStyle(ch)].accuracy) + ACCURACY_PAD`, to: `  return damageLevel(ch, STYLE_SKILLS[combatStyle(ch)].damage) + ACCURACY_PAD` },
  { name: `effects: the largest hit ignores the drain`, file: 'src/core/rules.ts', from: `  return 1 + Math.floor(damageLevel(ch, STYLE_SKILLS[style].damage) / STRENGTH_PER_MAX_HIT)`, to: `  return 1 + Math.floor(boostedLevel(ch, STYLE_SKILLS[style].damage) / STRENGTH_PER_MAX_HIT)` },
  { name: `effects: Second Wind heals but cures nothing`, file: 'src/core/commands.ts', from: `    ch.combat.effects = [];`, to: `` },
  { name: `effects: a new fight starts with something already on you`, file: 'src/core/commands.ts', from: `respawnMs: 0, powerStrike: false, stagger: 0, special: null, effects: [] }`, to: `respawnMs: 0, powerStrike: false, stagger: 0, special: null, effects: [{ id: 'poison', ticksLeft: 1, nextMs: 1, amount: 0 }] }` },
  { name: `effects: an old save is migrated without them`, file: 'src/core/save.ts', from: `    for (const c of old.characters) if (c.combat) c.combat.effects = [];`, to: `` },
  { name: `effects: the fight window shows nothing of what is on you`, file: 'src/ui/main.ts', from: `          <div class="effects" data-effects></div>
`, to: `` },
  { name: `effects: the chips do not say how many ticks are left`, file: 'src/ui/main.ts', from: `\${fx.name}\${fx.drains ? \` -\${e.amount}\` : ''} · \${e.ticksLeft}`, to: `\${fx.name}` },
  { name: `monster effects: the Bog Toad spits on every attack`, file: 'src/data/monsters.ts', from: `effect: { id: 'poison', chance: 0.2, name: 'Venom Spit' }`, to: `effect: { id: 'poison', chance: 1, name: 'Venom Spit' }` },
  { name: `monster effects: the Fen Hag withers deeper than it says`, file: 'src/data/monsters.ts', from: `effect: { id: 'enfeeble', chance: 0.25, name: 'Withering Touch', levels: 6 }`, to: `effect: { id: 'enfeeble', chance: 0.25, name: 'Withering Touch', levels: 12 }` },
  { name: `monster effects: the Hydra spits the weaker poison`, file: 'src/data/monsters.ts', from: `effect: { id: 'toxic', chance: 0.2, name: 'Venom Spit' }`, to: `effect: { id: 'poison', chance: 0.2, name: 'Venom Spit' }` },
  { name: `monster effects: no monster can apply one at all`, file: 'src/core/combat.ts', from: `  c.special = m.effect && roll(state) < m.effect.chance ? m.effect.id : null;`, to: `  c.special = null;` },
  { name: `monster effects: every attack is the special one`, file: 'src/core/combat.ts', from: `  c.special = m.effect && roll(state) < m.effect.chance ? m.effect.id : null;`, to: `  c.special = m.effect ? m.effect.id : null;` },
  { name: `monster effects: the special is decided as it lands, not as it is armed`, file: 'src/core/combat.ts', from: `  const special = c.special;
  armMonster(state, c, m);`, to: `  armMonster(state, c, m);
  const special = c.special;` },
  { name: `monster effects: the effect is never applied`, file: 'src/core/combat.ts', from: `  if (special) applyEffect(ch, special, m.effect?.levels ?? 0);`, to: `` },
  { name: `monster effects: a drain always arrives at full depth`, file: 'src/core/combat.ts', from: `  if (special) applyEffect(ch, special, m.effect?.levels ?? 0);`, to: `  if (special) applyEffect(ch, special, 99);` },
  { name: `monster effects: a miss applies the effect anyway`, file: 'src/core/combat.ts', from: `    say(ch, \`The \${m.name} \${special ? \`misses you with \${m.effect!.name}\` : 'misses you'}.\`);
    return;`, to: `    say(ch, \`The \${m.name} \${special ? \`misses you with \${m.effect!.name}\` : 'misses you'}.\`);
    if (special) applyEffect(ch, special, m.effect?.levels ?? 0);
    return;` },
  { name: `monster effects: a respawned monster is not armed, so the fight stalls`, file: 'src/core/combat.ts', from: `      armMonster(state, ch.combat, m);`, to: `      ch.combat.monsterMs = Math.round(m.attackSeconds * 1000);` },
  { name: `monster effects: the first attack of a fight is never special`, file: 'src/core/commands.ts', from: `  armMonster(state, ch.combat, m); // D106`, to: `  ch.combat.monsterMs = Math.round(m.attackSeconds * 1000); // D106` },
  { name: `monster effects: the attack bar never turns`, file: 'src/ui/main.ts', from: `  put('[data-matkbar]', (el) => el.classList.toggle('special', !!coming));`, to: `` },
  { name: `monster effects: nothing is named before it lands`, file: 'src/ui/main.ts', from: `  put('[data-telegraph]', (el) => (el.textContent = coming ? \`\${coming.name} incoming\` : ''));`, to: `` },
  { name: `monster effects: the telegraph shows while waiting for the next monster`, file: 'src/ui/main.ts', from: `  const coming = c && m && !waiting && c.special ? m.effect : null;`, to: `  const coming = c && m && c.special ? m.effect : null;` },
  { name: `effects: a tick is skipped while the next monster is on its way`, file: 'src/core/combat.ts', from: `    if (ch.combat) tickEffects(state, ch, report);
    if (draining`, to: `    if (ch.combat && ch.combat.respawnMs <= 0) tickEffects(state, ch, report);
    if (draining` },
  { name: `fight view: your hit points have no value in their bar`, file: 'src/ui/main.ts', from: `<div class="statbar hp"><span class="fill" data-pbar></span><b class="val" data-php></b></div>`, to: `<div class="statbar hp"><span class="fill" data-pbar></span></div>` },
  { name: `fight view: the monster's hit points have no value in their bar`, file: 'src/ui/main.ts', from: `<div class="statbar hp"><span class="fill" data-mbar></span><b class="val" data-mhp></b></div>`, to: `<div class="statbar hp"><span class="fill" data-mbar></span></div>` },
  { name: `fight view: the prayer bar is gone`, file: 'src/ui/main.ts', from: `            <div class="statbar prayer"><span class="fill" data-prayerbar></span><b class="val" data-prayerval></b></div>
`, to: `` },
  { name: `fight view: the attack bars carry no value`, file: 'src/ui/main.ts', from: `            <div class="statbar atk"><span class="fill" data-patk></span><b class="val" data-patkval></b></div></div>`, to: `            <div class="statbar atk"><span class="fill" data-patk></span></div></div>` },
  { name: `fight view: the hit points go back to a line of text`, file: 'src/ui/main.ts', from: `  put('[data-php]', (el) => (el.textContent = \`HP \${Math.ceil(ch.hp)} / \${maxHp(ch)}\`));`, to: `  put('[data-php]', (el) => (el.textContent = \`\${Math.ceil(ch.hp)} / \${maxHp(ch)} HP\`));` },
  { name: `fight view: the prayer value appears only when a prayer is on`, file: 'src/ui/main.ts', from: `  put('[data-prayerval]', (el) => (el.textContent = \`Prayer \${ch.prayerPoints} / \${maxPrayerPoints(ch)}\`));`, to: `  put('[data-prayerval]', (el) => (el.textContent = ch.prayers.length ? \`Prayer \${ch.prayerPoints} / \${maxPrayerPoints(ch)}\` : ''));` },
  { name: `fight view: your attack bar does not count down`, file: 'src/ui/main.ts', from: `\`Attack \${(Math.max(0, c.playerMs) / 1000).toFixed(1)} s\``, to: `'Attack'` },
  { name: `fight view: the monster's attack bar never names the special`, file: 'src/ui/main.ts', from: `\${c.special ? m.effect!.name : 'Attack'} \${(Math.max(0, c.monsterMs) / 1000).toFixed(1)} s`, to: `Attack \${(Math.max(0, c.monsterMs) / 1000).toFixed(1)} s` },
  { name: `fight view: the duplicate prayer bar comes back to the Prayer box`, file: 'src/ui/main.ts', from: `<span class="dim"><span data-prayerpts></span> points</span>`, to: `<span class="dim"><span data-prayerpts></span> points</span><span class="bar slim"><span data-prayerbar></span></span>` },
  { name: `fight view: the bars go back into the narrow equipment column`, file: 'src/ui/main.ts', from: `          <div class="herobars">`, to: `          <div class="heroleft">` },
  { name: `fight view: a bar is too short to hold its value`, file: 'index.html', from: `.statbar{position:relative;align-self:stretch;height:26px`, to: `.statbar{position:relative;align-self:stretch;height:6px` },
  { name: `fight view: a bar's value takes no contrast against the fill`, file: 'index.html', from: `color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.75)`, to: `color:#000;text-shadow:none;unused:0 1px 2px rgba(0,0,0,.75)` },
  { name: `fight view: the hero bars no longer span the box`, file: 'index.html', from: `.herobars { flex: 1 1 100%; order: 1; }`, to: `.herobars { flex: 0 1 172px; order: 1; }` },
  { name: `cooking: raw beef is edible again`, file: 'src/data/items.ts', from: `{ id: 'raw_beef', name: 'Raw Beef', tag: 'Meat', description: 'A thick cut of beef from a cow. Cook it to eat it.', value: 8 },`, to: `{ id: 'raw_beef', name: 'Raw Beef', tag: 'Meat', description: 'A thick cut of beef from a cow. Cook it to eat it.', value: 8, food: { heal: 12 } },` },
  { name: `cooking: cooked beef heals far more than its level earns`, file: 'src/data/items.ts', from: `{ id: 'cooked_beef', name: 'Cooked Beef', tag: 'Food', description: 'A thick cut of beef, cooked through. It heals hit points.', value: 9, food: { heal: 8 } },`, to: `{ id: 'cooked_beef', name: 'Cooked Beef', tag: 'Food', description: 'A thick cut of beef, cooked through. It heals hit points.', value: 9, food: { heal: 40 } },` },
  { name: `cooking: cooked crab meat is worth less than the raw`, file: 'src/data/items.ts', from: `value: 30, food: { heal: 25 } },`, to: `value: 12, food: { heal: 25 } },` },
  { name: `cooking: the crab meat recipe is gone, so a dropped meat cannot be cooked`, file: 'src/data/actions.ts', from: `  { id: 'cook_crab_meat', skill: 'cooking', name: 'Crab Meat', level: 45, seconds: 3, xp: 24, group: 'meat', inputs: [{ item: 'raw_crab_meat', qty: 1 }], outputs: [{ item: 'cooked_crab_meat', qty: 1 }] },
`, to: `` },
  { name: `cooking: a meat recipe is filed under the fish tab`, file: 'src/data/actions.ts', from: `group: 'meat', inputs: [{ item: 'raw_beef', qty: 1 }]`, to: `group: 'fish', inputs: [{ item: 'raw_beef', qty: 1 }]` },
  { name: `cooking: the rat meat recipe needs a level it should not`, file: 'src/data/actions.ts', from: `{ id: 'cook_rat_meat', skill: 'cooking', name: 'Rat Meat', level: 5,`, to: `{ id: 'cook_rat_meat', skill: 'cooking', name: 'Rat Meat', level: 40,` },
  { name: `cooking: the Cow drops the cooked meat straight away`, file: 'src/data/monsters.ts', from: `{ item: 'raw_beef', chance: 0.3`, to: `{ item: 'cooked_beef', chance: 0.3` },
  { name: `save: a hoard of Beef is lost when raw meat is renamed`, file: 'src/core/save.ts', from: `    for (const [id, n] of Object.entries(old.account.bank as Record<string, number>)) bank[ren(id)] = (bank[ren(id)] ?? 0) + n;
    old.account.bank = bank;
    for (const c of old.characters) {
      if (c.food && RAW[c.food]) c.food = null;`, to: `    old.account.bank = bank;
    for (const c of old.characters) {
      if (c.food && RAW[c.food]) c.food = null;` },
  { name: `save: a food slot keeps pointing at meat that can no longer be eaten`, file: 'src/core/save.ts', from: `      if (c.food && RAW[c.food]) c.food = null;`, to: `` },
  { name: `save: the loot window keeps the old meat names`, file: 'src/core/save.ts', from: `      for (const l of c.loot) l.item = ren(l.item);
      for (const l of c.lootLog) l.item = ren(l.item);
    }
    old.version = 21;`, to: `    }
    old.version = 21;` },
  { name: `fuel: a Normal log gives nothing for burning it`, file: 'src/data/items.ts', from: `{ id: 'normal_logs', name: 'Normal Logs', tag: 'Logs', description: 'Plain timber from an ordinary tree.', value: 2, fuel: { xp: 1.1 } }`, to: `{ id: 'normal_logs', name: 'Normal Logs', tag: 'Logs', description: 'Plain timber from an ordinary tree.', value: 2, fuel: { xp: 1 } }` },
  { name: `fuel: the best wood is no better than the worst`, file: 'src/data/items.ts', from: `{ xp: 1.8 } }`, to: `{ xp: 1.1 } }` },
  { name: `fuel: a log that is not fuel at all`, file: 'src/data/items.ts', from: `  { id: 'willow_logs', name: 'Willow Logs', tag: 'Logs', description: 'Pale, flexible wood from a willow.', value: 9, fuel: { xp: 1.3 } },`, to: `  { id: 'willow_logs', name: 'Willow Logs', tag: 'Logs', description: 'Pale, flexible wood from a willow.', value: 9 },` },
  { name: `fuel: the fire burns a log without giving the bonus`, file: 'src/core/tick.ts', from: `        xp = action.xp * mult;`, to: `        xp = action.xp;` },
  { name: `fuel: the bonus is given without burning the log`, file: 'src/core/tick.ts', from: `        bank[ch.fuel!] -= 1;`, to: `` },
  { name: `fuel: a cook burns the whole stack`, file: 'src/core/tick.ts', from: `        bank[ch.fuel!] -= 1;`, to: `        bank[ch.fuel!] = 0;` },
  { name: `fuel: every skill burns the cooking fuel`, file: 'src/core/tick.ts', from: `    if (action.skill === 'cooking') {\n      const mult = fuelMultiplier(state, ch);`, to: `    if (true) {\n      const mult = fuelMultiplier(state, ch);` },
  { name: `fuel: no skill burns it, so the fire does nothing`, file: 'src/core/tick.ts', from: `    if (action.skill === 'cooking') {\n      const mult = fuelMultiplier(state, ch);`, to: `    if (false) {\n      const mult = fuelMultiplier(state, ch);` },
  { name: `fuel: a log is burned even when the Bank has none`, file: 'src/core/rules.ts', from: `  return f && (state.account.bank[ch.fuel!] ?? 0) >= 1 ? f.xp : 1;`, to: `  return f ? f.xp : 1;` },
  { name: `fuel: anything at all can be set as the fire`, file: 'src/core/commands.ts', from: `  if (itemId !== null && !ITEM_BY_ID[itemId]?.fuel) return { ok: false, reason: 'not a fuel' };`, to: `` },
  { name: `fuel: the fire cannot be put out once lit`, file: 'src/core/commands.ts', from: `  ch.fuel = itemId;`, to: `  if (itemId !== null) ch.fuel = itemId;` },
  { name: `fuel: a new character starts with a fire already chosen`, file: 'src/core/state.ts', from: `return { id, name, skillXp, fuel: null,`, to: `return { id, name, skillXp, fuel: 'normal_logs',` },
  { name: `fuel: an old save keeps no fuel field at all`, file: 'src/core/save.ts', from: `    for (const c of old.characters) c.fuel = null;`, to: `` },
  { name: `fuel: the Cooking page offers no fire at all`, file: 'src/ui/main.ts', from: `\${sk.id === 'cooking' ? fuelPanel(ch) : ''}`, to: `` },
  { name: `fuel: the fire offers no way back to cooking bare`, file: 'src/ui/main.ts', from: `[null, ...FUELS.map((f) => f.id)].map(tile)`, to: `FUELS.map((f) => f.id).map(tile)` },
  { name: `perfect cook: the base chance is richer than it says`, file: 'src/data/constants.ts', from: `export const PERFECT_COOK_BASE = 0.05;`, to: `export const PERFECT_COOK_BASE = 0.2;` },
  { name: `perfect cook: the chance does not grow with levels`, file: 'src/data/constants.ts', from: `export const PERFECT_COOK_PER_LEVEL = 0.004;`, to: `export const PERFECT_COOK_PER_LEVEL = 0;` },
  { name: `perfect cook: the cap is lifted`, file: 'src/data/constants.ts', from: `export const PERFECT_COOK_MAX = 0.25;`, to: `export const PERFECT_COOK_MAX = 1;` },
  { name: `perfect cook: the cap is never applied`, file: 'src/data/actions.ts', from: `  return Math.min(PERFECT_COOK_MAX, PERFECT_COOK_BASE + PERFECT_COOK_PER_LEVEL * Math.max(0, level - a.level));`, to: `  return PERFECT_COOK_BASE + PERFECT_COOK_PER_LEVEL * Math.max(0, level - a.level);` },
  { name: `perfect cook: a level below the recipe is punished`, file: 'src/data/actions.ts', from: `Math.max(0, level - a.level));`, to: `level - a.level);` },
  { name: `perfect cook: every skill gets one, not only cooking`, file: 'src/data/actions.ts', from: `  if (a.skill !== 'cooking') return 0;`, to: `` },
  { name: `perfect cook: it never happens`, file: 'src/core/tick.ts', from: `      perfect = roll < perfectCookChance(action, skillLevel(ch, action.skill));`, to: `      perfect = false;` },
  { name: `perfect cook: it always happens`, file: 'src/core/tick.ts', from: `      perfect = roll < perfectCookChance(action, skillLevel(ch, action.skill));`, to: `      perfect = true;` },
  { name: `perfect cook: a perfect cook gives three helpings`, file: 'src/core/tick.ts', from: `      const qty = perfect ? s.qty * 2 : s.qty;`, to: `      const qty = perfect ? s.qty * 3 : s.qty;` },
  { name: `perfect cook: a perfect cook gives nothing extra`, file: 'src/core/tick.ts', from: `      const qty = perfect ? s.qty * 2 : s.qty;`, to: `      const qty = s.qty;` },
  { name: `perfect cook: every skill rolls for one, so the other skills' numbers move`, file: 'src/core/tick.ts', from: `    if (action.skill === 'cooking') {
      const [roll, next] = nextRandom(state.rng);`, to: `    if (true) {
      const [roll, next] = nextRandom(state.rng);` },
  { name: `perfect cook: the recipe card does not say how often it happens`, file: 'src/ui/main.ts', from: `\${a.skill === 'cooking' ? \`\${Math.round(perfectCookChance(a, lvl) * 100)}% perfect · \` : ''}`, to: `` },
  { name: `perfect cook: the fire panel does not explain it`, file: 'src/ui/main.ts', from: `    <p class="dim small">A perfect cook gives two helpings from one go.`, to: `    <p class="dim small">Nothing to say here.</p><p hidden>A perfect cook gives two helpings from one go.` },
  { name: `armour: the triangle is turned the wrong way`, file: 'src/data/items.ts', from: `export const ARMOUR_WEAKNESS: Record<ArmourClass, CombatStyle> = { melee: 'magic', ranged: 'melee', magic: 'ranged' };`, to: `export const ARMOUR_WEAKNESS: Record<ArmourClass, CombatStyle> = { melee: 'ranged', ranged: 'magic', magic: 'melee' };` },
  { name: `armour: melee armour is weak to nothing`, file: 'src/data/items.ts', from: `{ melee: 'magic', ranged: 'melee', magic: 'ranged' }`, to: `{ melee: 'melee', ranged: 'melee', magic: 'ranged' }` },
  { name: `armour: a stab counts as its own style, not melee`, file: 'src/data/items.ts', from: `export const STYLE_OF_ATTACK: Record<AttackType, CombatStyle> = { slash: 'melee', crush: 'melee', stab: 'melee', ranged: 'ranged', magic: 'magic' };`, to: `export const STYLE_OF_ATTACK: Record<AttackType, CombatStyle> = { slash: 'melee', crush: 'ranged', stab: 'magic', ranged: 'ranged', magic: 'magic' };` },
  { name: `armour: the weak share is no weakness at all`, file: 'src/data/constants.ts', from: `export const DEFENCE_WEAK_SHARE = 0.25;`, to: `export const DEFENCE_WEAK_SHARE = 1;` },
  { name: `armour: the triangle is mild rather than sharp`, file: 'src/data/constants.ts', from: `export const DEFENCE_WEAK_SHARE = 0.25;`, to: `export const DEFENCE_WEAK_SHARE = 0.75;` },
  { name: `armour: every blow meets the weak share`, file: 'src/core/rules.ts', from: `  return ARMOUR_WEAKNESS[armour] === STYLE_OF_ATTACK[against] ? DEFENCE_WEAK_SHARE : 1;`, to: `  return DEFENCE_WEAK_SHARE;` },
  { name: `armour: the class is ignored, so armour answers every blow in full`, file: 'src/core/rules.ts', from: `  return ARMOUR_WEAKNESS[armour] === STYLE_OF_ATTACK[against] ? DEFENCE_WEAK_SHARE : 1;`, to: `  return 1;` },
  { name: `armour: worn pieces bring nothing to the rating`, file: 'src/core/rules.ts', from: `    if (e && e.slot !== 'weapon') worn += e.stats.defence * defenceShare(e.armour, against);`, to: `` },
  { name: `armour: the share is never applied to a worn piece`, file: 'src/core/rules.ts', from: `worn += e.stats.defence * defenceShare(e.armour, against);`, to: `worn += e.stats.defence;` },
  { name: `armour: the plain rating is taken against a spell`, file: 'src/core/rules.ts', from: `export function defenceRating(ch: Character): number {
  return defenceAgainst(ch, 'slash');`, to: `export function defenceRating(ch: Character): number {
  return defenceAgainst(ch, 'magic');` },
  { name: `armour: a monster rolls against the wrong blow`, file: 'src/core/combat.ts', from: `hitChance(m.accuracy, defenceAgainst(ch, m.attack))`, to: `hitChance(m.accuracy, defenceAgainst(ch, 'slash'))` },
  { name: `armour: a plate is secretly robes`, file: 'src/data/items.ts', from: `const armor = (slot: Exclude<EquipmentSlot, 'weapon'>, defence: number, armour: ArmourClass = 'melee')`, to: `const armor = (slot: Exclude<EquipmentSlot, 'weapon'>, defence: number, armour: ArmourClass = 'magic')` },
  { name: `armour: the placeholder tiers wear no class of armour`, file: 'src/data/tiers.ts', from: `{ slot: piece as Exclude<Equipment['slot'], 'weapon'>, stats, armour: 'melee' }`, to: `{ slot: piece as Exclude<Equipment['slot'], 'weapon'>, stats, armour: 'ranged' }` },
  { name: `armour: the Equipment page hides the five ratings`, file: 'src/ui/main.ts', from: `    \${(['slash', 'crush', 'stab', 'ranged', 'magic'] as AttackType[]).map((t) => row(\`Defence vs \${t}\`,`, to: `    \${([] as AttackType[]).map((t) => row(\`Defence vs \${t}\`,` },
  { name: `pace: the pool is bigger than it says, so every skill comes faster`, file: 'src/data/constants.ts', from: `export const TRAINING_POOL = 3;`, to: `export const TRAINING_POOL = 5;` },
  { name: `pace: the pool is one share, so focusing gains nothing`, file: 'src/data/constants.ts', from: `export const TRAINING_POOL = 3;`, to: `export const TRAINING_POOL = 1;` },
  { name: `pace: a focused skill gets the style's count again, not the shared pool`, file: 'src/core/rules.ts', from: `  if (ch.focus !== 'all' && all.includes(ch.focus)) return { skills: [ch.focus], share: TRAINING_POOL };`, to: `  if (ch.focus !== 'all' && all.includes(ch.focus)) return { skills: [ch.focus], share: all.length };` },
  { name: `pace: an unfocused style no longer splits the pool evenly`, file: 'src/core/rules.ts', from: `  return { skills: [...all], share: TRAINING_POOL / all.length };`, to: `  return { skills: [...all], share: 1 };` },
  { name: `pace: an unfocused style gets the whole pool into every skill`, file: 'src/core/rules.ts', from: `  return { skills: [...all], share: TRAINING_POOL / all.length };`, to: `  return { skills: [...all], share: TRAINING_POOL };` },
  { name: `pace: the Chicken is worth a Necromancer`, file: 'src/data/monsters.ts', from: `{ id: 'chicken', name: 'Chicken', hitpoints: 10, accuracy: 6, defence: 6, maxHit: 1, attackSeconds: 3, weakness: 'slash', attack: 'slash', xp: 5`, to: `{ id: 'chicken', name: 'Chicken', hitpoints: 10, accuracy: 6, defence: 6, maxHit: 1, attackSeconds: 3, weakness: 'slash', attack: 'slash', xp: 105` },
  { name: `pace: the best monster is worth three times what it says, so a skill comes far too fast`, file: 'src/data/monsters.ts', from: `xp: 105`, to: `xp: 315` },
  { name: `pace: the simulator cripples the character it measures`, file: 'tools/sim.ts', from: `      for (const k of STYLE_TRAINING[combatStyle(ch)]) if (k !== focus) ch.skillXp[k] = totalXpForLevel(lvl);`, to: `` },
  { name: `pace: the simulator has no mode for the pace at all`, file: 'tools/sim.ts', from: `function combatPace(): void {`, to: `function combatPaceUnused(): void {` },
  { name: `regeneration: healing comes back to the old fast rate`, file: 'src/data/constants.ts', from: `export const REGEN_INTERVAL_SECONDS = 10;`, to: `export const REGEN_INTERVAL_SECONDS = 6;` },
  { name: `regeneration: the fraction goes back to what carried fights`, file: 'src/data/constants.ts', from: `export const REGEN_FRACTION = 0.01;`, to: `export const REGEN_FRACTION = 0.05;` },
  { name: `regeneration: healing is twice what it says`, file: 'src/data/constants.ts', from: `export const REGEN_FRACTION = 0.01;`, to: `export const REGEN_FRACTION = 0.02;` },
  { name: `regeneration: the tick is rounded down, so a small health bar never heals`, file: 'src/core/combat.ts', from: `  ch.hp = Math.min(top, ch.hp + Math.ceil(top * REGEN_FRACTION));`, to: `  ch.hp = Math.min(top, ch.hp + Math.floor(top * REGEN_FRACTION));` },
  { name: `regeneration: Rapid Heal no longer shortens the wait`, file: 'src/core/rules.ts', from: `  const f = Math.min(1, ...activePrayers(ch).map((p) => p.effects.regen ?? 1));`, to: `  const f = 1;` },
  { name: `regeneration: the measuring harness stops eating again`, file: 'tools/sim.ts', from: `    ch.food = 'cooked_shark';
  `, to: `  ` },
];

function runAudit(): number {
  // The run only needs to know whether any check failed, so the audit may stop at the first one (D100).
  const r = spawnSync(process.execPath, ['--import', 'tsx', 'tools/doc-audit.ts', '--fail-fast'], { cwd: ROOT, encoding: 'utf8', timeout: 120_000 });
  return r.status ?? 1;
}
const git = (cmd: string): string => execSync(`git ${cmd}`, { cwd: ROOT, encoding: 'utf8' });
const TAG = 'mutate-green';
/** The branch that carries the proven commit to GitHub (D75): the sandbox's proxy rejects tags, and a workflow turns this branch into the tag. */
const MARKER_BRANCH = 'mutate-proven';
/** Best effort: a missing network or remote only means the marker is not shared. */
function tryGit(cmd: string): boolean {
  try {
    execSync(`git ${cmd}`, { cwd: ROOT, stdio: 'ignore', timeout: 60_000 });
    return true;
  } catch {
    return false;
  }
}

// 1. Dead targets first: a mutation whose text is gone is a failure, and finding out takes seconds, not ten minutes.
const dead = M.filter((m) => !readFileSync(join(ROOT, m.file), 'utf8').includes(m.from));
for (const m of dead) console.log(`  DEAD   ${m.name} (target text not found in ${m.file})`);
if (dead.length || process.argv.includes('--check-targets')) {
  console.log(`mutate: ${dead.length ? `${dead.length} dead target(s)` : `all ${M.length} targets found`}`);
  process.exit(dead.length ? 1 : 0);
}

// 2. Which mutations to run.
const MISSES_FILE = '.mutate-misses.json';
/** Audit check lines removed or changed since `base`: the sign that an earlier catch may no longer hold (D75, D100). */
const removedOrChangedChecks = (base: string): number =>
  git(`diff ${base} -- tools/doc-audit.ts`).split('\n').filter((l) => /^-\s*(check|for \(const .* check)\(?/.test(l) || (l.startsWith('-') && !l.startsWith('---') && l.includes('check('))).length;

let selected = M;
let mode = 'all';
if (process.argv.includes('--changed')) {
  let base = '';
  const readBase = (): string => {
    try {
      return git(`rev-parse --verify -q ${TAG}`).trim();
    } catch {
      return '';
    }
  };
  base = readBase();
  // A fresh clone has no tag: take it from GitHub, or from the marker branch the proof was pushed to (D75).
  if (!base && (tryGit(`fetch -q origin refs/tags/${TAG}:refs/tags/${TAG}`) || (tryGit(`fetch -q origin ${MARKER_BRANCH}`) && tryGit(`tag -f ${TAG} FETCH_HEAD`)))) base = readBase();
  if (!base) {
    console.log(`mutate: no ${TAG} tag yet, so running everything.`);
  } else {
    const changed = new Set([...git(`diff --name-only ${base}`).split('\n'), ...git('ls-files --others --exclude-standard').split('\n')].filter(Boolean));
    const removedChecks = removedOrChangedChecks(base);
    if (removedChecks > 0) {
      console.log(`mutate: ${removedChecks} audit check line(s) were removed or changed since ${TAG}, so running everything.`);
    } else {
      const oldText = changed.has('tools/audit-mutate.ts') ? git(`show ${base}:tools/audit-mutate.ts`) : '';
      selected = M.filter((m) => changed.has(m.file) || (changed.has('tools/audit-mutate.ts') && !oldText.includes(m.name)));
      mode = `changed since ${TAG} (${base.slice(0, 7)}): ${changed.size} file(s)`;
    }
  }
}
// --retry: run again only what the last run missed, plus any mutation added since it (D100). Safe only while the fix
// adds checks: an added check can only make the audit fail more often, so every earlier catch still stands. A check that
// was removed or changed, or any change under src/, can undo one, and then everything runs.
if (process.argv.includes('--retry')) {
  let last: { commit: string; missed: string[] } | null = null;
  try {
    last = JSON.parse(readFileSync(join(ROOT, MISSES_FILE), 'utf8'));
  } catch {
    last = null;
  }
  if (!last) {
    console.log(`mutate: no ${MISSES_FILE} from an earlier run, so running everything.`);
  } else {
    const since = last.commit;
    const changed = new Set([...git(`diff --name-only ${since}`).split('\n'), ...git('ls-files --others --exclude-standard').split('\n')].filter(Boolean));
    const touchedGame = [...changed].filter((f) => f.startsWith('src/'));
    const edited = removedOrChangedChecks(since);
    if (edited > 0) console.log(`mutate: ${edited} audit check line(s) were removed or changed since ${since.slice(0, 7)}, so running everything.`);
    else if (touchedGame.length) console.log(`mutate: the game changed since ${since.slice(0, 7)} (${touchedGame.join(', ')}), so running everything.`);
    else {
      const oldText = changed.has('tools/audit-mutate.ts') ? git(`show ${since}:tools/audit-mutate.ts`) : '';
      const missed = new Set(last.missed);
      selected = M.filter((m) => missed.has(m.name) || (oldText && !oldText.includes(m.name)));
      mode = `retry of ${last.missed.length} missed since ${since.slice(0, 7)}, plus mutations added since`;
    }
  }
}
console.log(`mutate: running ${selected.length} of ${M.length} mutations (${mode})`);

if (!process.argv.includes('--allow-dirty')) {
  const dirty = git('status --porcelain').trim();
  if (dirty) {
    console.log('mutate: working tree is not clean; commit first (or pass --allow-dirty).');
    process.exit(1);
  }
}
if (runAudit() !== 0) {
  console.log('mutate: the audit fails on the unmutated tree; fix that first.');
  process.exit(1);
}

let caught = 0;
const problems: string[] = [];
for (const m of selected) {
  const path = join(ROOT, m.file);
  const original = readFileSync(path, 'utf8');
  try {
    writeFileSync(path, applyMutation(original, m));
    if (runAudit() !== 0) caught++;
    else problems.push(`MISSED ${m.name}`);
  } finally {
    writeFileSync(path, original);
  }
}

console.log(`mutate: ${caught} of ${selected.length} mutations caught${selected.length < M.length ? ` (${M.length - selected.length} untouched code skipped)` : ''}`);
for (const p of problems) console.log(`  ${p}`);
// Keep what this run missed, so --retry can run just those once they are fixed (D100).
const missedNames = problems.map((x) => x.replace(/^MISSED /, ''));
writeFileSync(join(ROOT, MISSES_FILE), `${JSON.stringify({ commit: git('rev-parse HEAD').trim(), missed: missedNames }, null, 2)}\n`);
if (missedNames.length) console.log(`mutate: once they are fixed, npm run mutate:retry runs just these ${missedNames.length} again.`);
if (!problems.length && !process.argv.includes('--allow-dirty')) {
  git(`tag -f ${TAG}`);
  console.log(`mutate: tag ${TAG} moved to ${git('rev-parse --short HEAD').trim()}`);
  // Share it: a branch push gets through the sandbox's proxy and a workflow moves the tag on GitHub (D75).
  console.log(tryGit(`push -q -f origin HEAD:refs/heads/${MARKER_BRANCH}`) ? `mutate: pushed ${MARKER_BRANCH}; GitHub moves the tag from it.` : `mutate: could not push ${MARKER_BRANCH}; the tag stays local.`);
}
process.exit(problems.length ? 1 : 0);
