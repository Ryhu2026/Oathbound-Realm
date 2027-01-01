// Documentation audit (PLAYBOOK 3.2). Reads the game's real data and engine and checks the documents
// against them, plus behaviour checks that assert the lines that APPLY each rule. Exit 1 on any failure.
// Run: npm run audit
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as C from '../src/data/constants';
import { SKILLS } from '../src/data/skills';
import { PLANNED_SKILLS } from '../src/data/planned-skills';
import { EQUIPMENT_SLOTS, ITEMS, ITEM_BY_ID } from '../src/data/items';
import { MONSTERS, MONSTER_BY_ID } from '../src/data/monsters';
import { SHOP_GEAR } from '../src/data/gear-shop';
import { SPELLS, SPELL_BY_ID } from '../src/data/spells';
import { SEEDS, FARM_PLOTS, UNWATERED_SPEED, type Seed } from '../src/data/farming';
import { harvestPlot, plantSeed, waterPlot } from '../src/core/commands';
import { PRAYERS, PRAYER_BY_ID, BONES, prayerWorks } from '../src/data/prayers';
import { ABILITIES, ABILITY_BAR_SLOTS, ABILITY_BY_ID, kindText, unlockText, type Ability } from '../src/data/abilities';
import { AREAS, COMBAT_TABS, areaOfMonster } from '../src/data/areas';
import { GOALS } from '../src/data/goals';
import { UNLOCKS, effectText, unlockPrice } from '../src/data/unlocks';
import { buyUnlock } from '../src/core/commands';
import { METALS, metalOf, ACTION_GROUPS, failChance, actionsOf } from '../src/data/actions';
import { PLACEHOLDER_TIERS, tierId } from '../src/data/tiers';
import { SHOP_PAGE } from '../src/ui/nav';
import { checkGoals, goalDone, goalProgress, goalText } from '../src/core/goals';
import { GOALS_PAGE, STATS_PAGE, SHORTCUT_PAGES, shortcutKey } from '../src/ui/nav';
import { navPages, navTree, isGroup, ADVENTURE_PAGE, BANK_PAGE, EQUIPMENT_PAGE } from '../src/ui/nav';
import { ACTION_ICON, ALL_ICONS, EQUIPMENT_EXTRAS, EQUIPMENT_LAYOUT, ITEM_ICON, MONSTER_ICON, ICON_BACKLOG, SLOT_ICON, PAGE_ICON, SKILL_ICON, SHOP_ICON, SHOP_PLUS, AREA_ICON, SLOT_NAME, VERB, ATTACK_NAME, gearText } from '../src/ui/look';
import { ACTIONS, ACTION_BY_ID, type SkillAction } from '../src/data/actions';
import { UNLOCK_BY_ID } from '../src/data/unlocks';
import { newGame, type GameState } from '../src/core/state';
import { tick, emptyReport } from '../src/core/tick';
import { SAVE_SLOT_COUNT, slotKey, slotSummary } from '../src/core/slots';
import { setAmmo, setSpell, buyGear, setFocus } from '../src/core/commands';
import { offerBones, setPrayer, buyAbility, setAbilitySlot, eat, setFood, renameCharacter, deleteCharacter, startAction, createCharacter, startFight, stopAction, equip, unequip, useAbility, collectLoot } from '../src/core/commands';
import { bankCount } from '../src/core/loot';
import { catchUp } from '../src/core/offline';
import { offlineShare, boostedLevel, maxPrayerPoints, prayerIntervalMs, prayerDrainPerSecond, regenIntervalMs, abilityUnlocked, barAbilities, playerHitChance, killXp, accuracyRating, averageHit, damageReduction, reducedDamage, defenceRating, equipmentTotals, monsterDps, playerDps, combatLevel, offlineCapHours, characterSlots, sessionActive, saveKeyFor, maxHp, skillLevel, playerMaxHit, hitChance, playerAttackMs } from '../src/core/rules';
import { serialize, deserialize } from '../src/core/save';
import { xpToNext, totalXpForLevel, levelForXp } from '../src/core/xp';
import { pushEvent, type GameEvent } from '../src/core/events';
import { formatDuration, secondsToGo, xpPerHour } from '../src/core/rate';
import { milestones, nextMilestone } from '../src/core/milestones';
import { COMBAT_EFFECT } from '../src/data/milestones';
import { exactNum, fmtNum } from '../src/ui/format';
import { settingsKeyFor, BANK_SIZES, DEFAULT_SETTINGS, bankSize } from '../src/ui/settings';
import { activityProgress, describeActivity, activityOf } from '../src/core/activity';
import { awaySummary } from '../src/core/away';
import { bankView, droppedFrom, usingSkill, BANK_SORTS, BANK_TAGS } from '../src/core/bankview';
import { bankHasRoom, bankUsed } from '../src/core/loot';
import { sellItem, setFuel } from '../src/core/commands';
import { applyEffect } from '../src/core/combat';
import { EFFECTS, EFFECT_BY_ID } from '../src/data/effects';
import { perfectCookChance } from '../src/data/actions';
import { nextRandom } from '../src/core/rng';
import { ARMOUR_WEAKNESS, STYLE_OF_ATTACK, type ArmourClass, type AttackType } from '../src/data/items';
import { tierItems } from '../src/data/tiers';
import { defenceAgainst, defenceShare, FUELS, drainedLevels, damageLevel, attackType, playerMaxHitAgainst, weaknessMultiplier, WEAKNESS_MULTIPLIER, trainingSplit, combatStyle, chosenSpell, chosenAmmo, suppliesLeft, bankSlots, ownedCount, autoEatUnlocked, needsActivePlay } from '../src/core/rules';
import { isSellable, weaponLevel, weaponSkill, WEAPON_TIER_LEVEL, OTHER_WEAPON_LEVEL } from '../src/data/items';
import { itemSources, itemUses } from '../src/core/itemfacts';

// D44: the fight tests use two fixed fixture monsters (the old placeholder Rat and Goblin, not in any area), so tuning the real monsters
// in src/data/monsters.ts never breaks a fight test. They are only in MONSTER_BY_ID, never in MONSTERS, so the document checks do not see them.
const fixtureMonster = (m: (typeof MONSTERS)[number]) => { (MONSTER_BY_ID as Record<string, (typeof MONSTERS)[number]>)[m.id] = m; };
fixtureMonster({ id: 't_rat', name: 'Rat', hitpoints: 10, accuracy: 6, defence: 6, maxHit: 1, attackSeconds: 3, weakness: 'stab', attack: 'slash', xp: 20, loot: [{ item: 'bones', chance: 1, min: 1, max: 1 }, { item: 'coins', chance: 1, min: 1, max: 2 }, { item: 'raw_rat_meat', chance: 0.25, min: 1, max: 1 }] });
fixtureMonster({ id: 't_dummy', name: 'Dummy', hitpoints: 99999, accuracy: 0, defence: 100000, maxHit: 1, attackSeconds: 99999, weakness: 'stab', attack: 'slash', xp: 0, loot: [] });
fixtureMonster({ id: 't_wall', name: 'Wall', hitpoints: 1000, accuracy: 1, defence: 100000, maxHit: 1, attackSeconds: 3, weakness: 'stab', attack: 'slash', xp: 0, loot: [] });
fixtureMonster({ id: 't_goblin', name: 'Goblin', hitpoints: 20, accuracy: 10, defence: 10, maxHit: 3, attackSeconds: 3, weakness: 'stab', attack: 'slash', xp: 50, loot: [{ item: 'bones', chance: 1, min: 1, max: 1 }, { item: 'coins', chance: 1, min: 2, max: 6 }, { item: 'bronze_sword', chance: 0.05, min: 1, max: 1 }, { item: 'bread', chance: 0.25, min: 1, max: 1 }] });

const ROOT = join(import.meta.dirname, '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');
let passed = 0;
const failures: string[] = [];
/** How long to be away for `ms` of simulation to be credited, now that away time is worth OFFLINE_SHARE of it (D103). */
const awayFor = (ms: number) => Math.round(ms / C.OFFLINE_SHARE);

const verbose = process.argv.includes('--verbose');
// The mutation test only needs to know whether any check fails, so it passes --fail-fast and the audit stops at the first
// one (D100). A person running the audit always sees every failure, which is what makes a fix one pass of work.
const failFast = process.argv.includes('--fail-fast');

function check(name: string, ok: boolean, detail = ''): void {
  if (ok) {
    passed++;
    if (verbose) console.log(`  ok   ${name}`);
    return;
  }
  failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
  if (failFast) {
    console.log(`AUDIT FAILED (stopped at the first failure): ${passed} checks passed before it`);
    console.log(`  FAIL ${failures[0]}`);
    process.exit(1);
  }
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
  'SKILLS.md': ['XP curve', 'Skill list', 'Planned skills', 'Milestones', 'Smithing by metal', 'Actions'],
  'ITEMS.md': ['Item list', 'Item card', 'Food', 'Selling and the Bank', 'Slots', 'Equipment'],
  'COMBAT.md': ['Rules', 'Areas', 'Bosses', 'Monsters', 'Loot tables', 'Active abilities', 'Armour classes', 'Status effects', 'Monster effects', 'Prayers'],
  'PROGRESSION.md': ['Offline progress', 'Away report', 'Characters', 'Active play', 'Statistics', 'Goals', 'Unlocks', 'Measurement'],
  'REFERENCE.md': ['Constants', 'Formulas', 'Data tables'],
  'CLAUDE.md': ['The rule that matters most', 'Framework first', 'Release', 'Which document', 'Commands', 'File map', 'Before committing'],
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

// ---------- 2b. Planned skills (D18) ----------
const plannedRows = tableUnder(skillsDoc, 'Planned skills');
check('SKILLS.md lists every planned skill exactly once', plannedRows.length === PLANNED_SKILLS.length, `${plannedRows.length} rows, ${PLANNED_SKILLS.length} planned`);
check('SKILLS.md states the planned skill count', new RegExp(`There (?:is|are) ${PLANNED_SKILLS.length} planned skills?`).test(skillsDoc));
for (const p of PLANNED_SKILLS) {
  const row = plannedRows.find((r) => r[0] === p.id);
  check(`planned skill ${p.id} documented with name and summary`, !!row && row[1] === p.name && row[2] === p.summary, `doc "${row?.[1]}/${row?.[2]}"`);
  check(`planned skill ${p.id} is not also a real skill`, !SKILLS.some((s) => s.id === p.id));
  check(`planned skill ${p.id} has a page in the panel`, navPages().includes(p.id));
}
const mainSrc = read('src/ui/main.ts');
check('characters UI: create is a dialog, not a browser prompt', /charDialog = \{ kind: 'create' \}/.test(mainSrc) && !/prompt\('Character name/.test(mainSrc));
check('characters UI: delete stays locked until the exact name is typed', /disabled = !target_ \|\| el\.value !== target_\.name/.test(mainSrc) && /id="char-delete"[^>]* disabled>/.test(mainSrc));
check('food UI: Equipment page has the food panel, Adventure has an Eat button, both use the commands', /foodPanel\(ch\)/.test(mainSrc) && /<button data-eat /.test(mainSrc) && /eat\(state, selected\)/.test(mainSrc) && /setFood\(state, selected/.test(mainSrc));
check('UI: each monster card shows its defence rating, accuracy rating and max hit (D19)', /statRow\('Defence rating', String\(mo\.defence\)\)/.test(mainSrc) && /statRow\('Accuracy rating', String\(mo\.accuracy\)\)/.test(mainSrc) && /statRow\('Max hit', String\(mo\.maxHit\)\)/.test(mainSrc));
for (const label of ['Defence rating', 'Accuracy rating', 'Max hit', 'You hit it', 'It hits you', 'Damage roll', 'Average hit', 'Attack speed']) check(`UI shows "${label}" (D19)`, mainSrc.includes(`'${label}'`));
check('planned skills render a placeholder page', /renderPlannedPage\(page\)/.test(read('src/ui/main.ts')));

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

// ---------- 3b. Look (D16) ----------
for (const f of ALL_ICONS) check(`icon ${f}.png exists in src/assets/icons`, existsSync(join(ROOT, 'src/assets/icons', `${f}.png`)));
{
  // D30: the combat skills, the Bank and the Shop have their own icons
  check('icons: attack is a silver sword, strength an arm, defence a shield, hitpoints a heart', SKILL_ICON.attack === 'sword_silver' && SKILL_ICON.strength === 'arm' && SKILL_ICON.defence === 'shield' && SKILL_ICON.hitpoints === 'heart');
  check('icons: the Bank is a chest, the Shop and coins a coin', PAGE_ICON.bank === 'chest' && PAGE_ICON.shop === 'coin' && ITEM_ICON.coins === 'coin');
  check('icons: every combat skill and the Bank page have an icon, so no first-letter tile shows for them', ['attack', 'strength', 'defence', 'hitpoints'].every((id) => !!SKILL_ICON[id]) && !!PAGE_ICON[BANK_PAGE]);
  check('icons: ranged, magic and prayer have their own sidebar icons', ['ranged', 'magic', 'prayer'].every((id) => SKILL_ICON[id] === `skill_${id}`));
  // D64: the Crafting skill and its placeholder craftables
  check('crafting: a crafting-kind skill whose actions are Leather and the three silver base items (D71, D76), an anvil for Smithing and nails and a hammer for Crafting', SKILLS.find((k) => k.id === 'crafting')?.kind === 'crafting' && ACTIONS.filter((a) => a.skill === 'crafting').map((a) => a.id).join() === 'craft_silver_ring,craft_silver_necklace,craft_silver_key,craft_leather,craft_plank,craft_oak_plank,craft_willow_plank,craft_amberwood_plank,craft_duskwood_plank,craft_elderwood_plank,craft_prismwood_plank,craft_aetherbark_plank' && SKILL_ICON.smithing === 'skill_smithing' && SKILL_ICON.crafting === 'skill_crafting' && existsSync(join(ROOT, 'src/assets/icons/skill_smithing.png')) && existsSync(join(ROOT, 'src/assets/icons/skill_crafting.png')));
  {
    // D76: silver ring, necklace and key, one Silver Bar each, no placeholder craftables left
    const sv = ['ring', 'necklace', 'key'].map((k) => ACTION_BY_ID[`craft_silver_${k}`]);
    check('silver crafting (D76): three recipes at Crafting level 1, 2 seconds, 10 XP, one existing Silver Bar makes one item each', sv.every((a, i) => a?.skill === 'crafting' && a.level === 1 && a.seconds === 2 && a.xp === 10 && a.inputs.length === 1 && a.inputs[0].item === 'silver_bar' && a.inputs[0].qty === 1 && a.outputs.length === 1 && a.outputs[0].item === `silver_${['ring', 'necklace', 'key'][i]}` && a.outputs[0].qty === 1) && ITEMS.filter((i) => i.name === 'Silver Bar').length === 1 && ITEM_BY_ID['silver_bar'].value === 30);
    const sr = ITEM_BY_ID['silver_ring'], sn = ITEM_BY_ID['silver_necklace'], sk2 = ITEM_BY_ID['silver_key'];
    check('silver items (D76): ring in the ring slot and necklace in the amulet slot with no stats, key a Material, all worth 55 with icon files', sr.equipment?.slot === 'ring' && sn.equipment?.slot === 'amulet' && [sr, sn].every((i) => i.tag === 'Armor' && i.value === 55 && i.equipment!.stats.damage === 0 && i.equipment!.stats.accuracy === 0 && i.equipment!.stats.defence === 0 && i.equipment!.stats.reduction === 0) && sk2.tag === 'Material' && sk2.value === 55 && sk2.description === 'A key made of silver.' && !sk2.equipment && ['silver_ring', 'silver_necklace', 'silver_key'].every((id) => ITEM_ICON[id] === id && existsSync(join(ROOT, `src/assets/icons/${id}.png`))));
    check('crafting page (D76): the placeholder craftables are gone from the page and the data', !existsSync(join(ROOT, 'src/data/crafting.ts')) && !/PLACEHOLDER_CRAFTS|craftPanel/.test(read('src/ui/main.ts')));
    const lc = ACTION_BY_ID['craft_leather'];
    check('leather (D71): Crafting level 1, 2 seconds, 3 XP, one existing Cowhide makes one Leather', lc?.skill === 'crafting' && lc.level === 1 && lc.seconds === 2 && lc.xp === 3 && lc.inputs.length === 1 && lc.inputs[0].item === 'cowhide' && lc.inputs[0].qty === 1 && lc.outputs.length === 1 && lc.outputs[0].item === 'leather' && lc.outputs[0].qty === 1);
    check('leather (D71): a Material worth 7 with its own icon, and no second hide item', ITEM_BY_ID['leather'].tag === 'Material' && ITEM_BY_ID['leather'].value === 7 && ITEM_BY_ID['cowhide'].value === 5 && ITEM_ICON['leather'] === 'leather' && existsSync(join(ROOT, 'src/assets/icons/leather.png')) && ITEMS.filter((i) => /hide/i.test(i.name)).length === 1);
  }
  {
    // D84: a plank for every wood, two logs each
    const planks = [['plank', 'normal', 'chop_normal_tree', 2], ['oak_plank', 'oak', 'chop_oak_tree', 5], ['willow_plank', 'willow', 'chop_willow_tree', 9], ['amberwood_plank', 'amberwood', 'chop_amberwood_tree', 13], ['duskwood_plank', 'duskwood', 'chop_duskwood_tree', 17], ['elderwood_plank', 'elderwood', 'chop_elderwood_tree', 22], ['prismwood_plank', 'prismwood', 'chop_prismwood_tree', 28], ['aetherbark_plank', 'aetherbark', 'chop_aetherbark_tree', 35]] as const;
    for (const [id, w, treeId, logValue] of planks) {
      const a = ACTION_BY_ID[`craft_${id}`], tree = ACTION_BY_ID[treeId], it = ITEM_BY_ID[id];
      check(`${id} (D84): Crafting at the level, XP and time of the ${w} tree (D97), two ${w} logs make one plank`, a?.skill === 'crafting' && a.level === tree.level && a.xp === tree.xp && a.seconds === tree.seconds && a.inputs.length === 1 && a.inputs[0].item === `${w}_logs` && a.inputs[0].qty === 2 && a.outputs.length === 1 && a.outputs[0].item === id && a.outputs[0].qty === 1);
      check(`${id} (D84): a Material worth double its logs (${2 * logValue}) with its own icon file`, it?.tag === 'Material' && it.value === 2 * logValue && ITEM_BY_ID[`${w}_logs`].value === logValue && ITEM_ICON[id] === id && ACTION_ICON[`craft_${id}`] === id && existsSync(join(ROOT, 'src/assets/icons', `${id}.png`)));
    }
  }
  check('crafting and cooking (D86, D109): Crafting has Planks, Materials and Cloth tabs and Cooking has Fish and Meat tabs, every recipe is in a listed tab, Cloth is still an empty framework', ACTION_GROUPS.crafting.map((g) => g.id).join() === 'planks,materials,cloth' && ACTION_GROUPS.cooking.map((g) => g.id).join() === 'fish,meat' && ['crafting', 'cooking'].every((sk) => ACTIONS.filter((a) => a.skill === sk).every((a) => ACTION_GROUPS[sk].some((g) => g.id === a.group))) && ACTIONS.filter((a) => a.skill === 'crafting').every((a) => (a.group === 'planks') === a.id.endsWith('plank')) && ACTIONS.filter((a) => a.id.startsWith('craft_') && a.id.endsWith('plank')).length === 8 && ACTIONS.filter((a) => a.skill === 'crafting' && a.group === 'materials').map((a) => a.id).join() === 'craft_silver_ring,craft_silver_necklace,craft_silver_key,craft_leather' && !ACTIONS.some((a) => a.group === 'cloth'));
  // D109: the Meat tab is filled, one recipe for each meat a monster drops, and every raw thing that can be cooked has its cooked item
  check('cooking (D109): the Meat tab holds a recipe for each of the three meats that drop', ACTIONS.filter((a) => a.skill === 'cooking' && a.group === 'meat').map((a) => a.id).join() === 'cook_rat_meat,cook_beef,cook_crab_meat');
  check('cooking (D109): every meat a monster drops can be cooked, and no raw meat is edible', (() => {
    const dropped = new Set(MONSTERS.flatMap((m) => m.loot.map((d) => d.item)).filter((id) => ITEM_BY_ID[id]?.tag === 'Meat'));
    return dropped.size === 3 && [...dropped].every((raw) => !ITEM_BY_ID[raw].food
      && ACTIONS.some((a) => a.skill === 'cooking' && a.inputs.some((i) => i.item === raw) && a.outputs.every((o) => !!ITEM_BY_ID[o.item].food)));
  })());
  check('cooking (D109): every fish that can be caught can be cooked, and no raw fish is edible', (() => {
    const caught = ACTIONS.filter((a) => a.skill === 'fishing').flatMap((a) => a.outputs.map((o) => o.item));
    return caught.length === 15 && caught.every((raw) => !ITEM_BY_ID[raw].food
      && ACTIONS.some((a) => a.skill === 'cooking' && a.inputs.some((i) => i.item === raw) && a.outputs.every((o) => !!ITEM_BY_ID[o.item].food)));
  })());
  check('cooking (D109): a cooked meat heals on the curve the fish use, roughly half its cooking level plus three', ACTIONS.filter((a) => a.skill === 'cooking' && a.group === 'meat').every((a) => {
    const heal = ITEM_BY_ID[a.outputs[0].item].food!.heal;
    return Math.abs(heal - (a.level / 2 + 3)) <= 3;
  }));
  check('cooking (D109): a cooked meat is worth more than the raw one, and heals less than the Shark', ACTIONS.filter((a) => a.skill === 'cooking' && a.group === 'meat').every((a) =>
    ITEM_BY_ID[a.outputs[0].item].value > ITEM_BY_ID[a.inputs[0].item].value && ITEM_BY_ID[a.outputs[0].item].food!.heal < ITEM_BY_ID.cooked_shark.food!.heal));
  { const mainSrc = read('src/ui/main.ts');
  check('equipment (D88): the Training choice on the Equipment page uses the same highlighted seg buttons as the fight window', /function focusPanel[^]*?class="seg\$\{id === now \? ' sel' : ''\}" data-set-focus/.test(mainSrc));
  check('equipment (D88): Food is shown as icon cards that choose the food, the chosen one highlighted and disabled', /function foodPanel[^]*?class="slotcell filled foodtile\$\{on \? ' sel' : ''\}" data-set-food="\$\{f\.id\}"\$\{on \? ' disabled' : ''\}/.test(mainSrc) && /<div class="foodgrid">/.test(mainSrc));
  check('shop (D88): every upgrade, gear and ability is a card whose icon is the Buy button, a Bank slot shows the chest with a plus badge and a price', /<button class="shopbuy" \$\{buy\}/.test(mainSrc) && /SHOP_ICON\[u\.id\]/.test(mainSrc) && SHOP_ICON.bank_slot === 'chest' && SHOP_PLUS.includes('bank_slot') && SHOP_PLUS.includes('character_1') && /plusbadge/.test(mainSrc) && (mainSrc.match(/<div class="shopgrid">/g) ?? []).length >= 3);
  check('prayer page (D88): Offer Bones is its own card in the cards grid, with the same offer commands', /<div class="grid">[^`]*prayer' \? offerCard\(ch\)/.test(mainSrc) && /function offerCard[^]*?data-offer="1"[^]*?data-offer="10"/.test(mainSrc) && !mainSrc.slice(mainSrc.indexOf('function prayerAltar'), mainSrc.indexOf('function offerCard')).includes('data-offer') && /#page \.grid \+ \.panel\{margin-top/.test(read('index.html')));
  }
  { const mainSrc = read('src/ui/main.ts'), css = read('index.html');
  check('UI (D89): a locked card falls back to the icon of the item it makes', /ACTION_ICON\[a\.id\] \?\? ITEM_ICON\[a\.outputs\[0\]\?\.item \?\? ''\]/.test(mainSrc));
  check('UI (D89): every combat area has its own icon on its card', AREAS.every((a) => !!AREA_ICON[a.id]) && /iconHtml\(AREA_ICON\[a\.id\], a\.name, 56, locked\)/.test(mainSrc));
  check('UI (D89): the Smithing metal tabs wrap and show the bar count on its own line; locked areas keep their title at the top; plot buttons and preferences are spaced', /\.metaltabs\{flex-wrap:wrap\}/.test(css) && /barcount/.test(mainSrc) && /\.card\.area\.locked\{justify-content:flex-start\}/.test(css) && /\.plotbtns\{display:flex;gap:8px/.test(css) && /#prefs label\{display:block/.test(css) && /id="prefs"/.test(mainSrc)); }
  { const mainSrc = read('src/ui/main.ts');
  const weapons = ITEMS.filter((i) => i.equipment?.slot === 'weapon');
  check('weapons (D91): every weapon has a level, Bronze 1 then ten per metal tier, and the bows, staves and club are listed too', weapons.every((w) => WEAPON_TIER_LEVEL[w.id.split('_')[0]] !== undefined || OTHER_WEAPON_LEVEL[w.id] !== undefined) && Object.values(WEAPON_TIER_LEVEL).join() === '1,10,20,30,40,50,60,70' && weaponLevel(ITEM_BY_ID.bronze_sword) === 1 && weaponLevel(ITEM_BY_ID.iron_mace) === 10 && weaponLevel(ITEM_BY_ID.cinderite_dagger) === 70 && weaponLevel(ITEM_BY_ID.bronze_helmet) === 0);
  check('weapons (D91): a bow needs Ranged, a staff Magic, a melee weapon Attack', weaponSkill(ITEM_BY_ID.longbow) === 'ranged' && weaponSkill(ITEM_BY_ID.mage_staff) === 'magic' && weaponSkill(ITEM_BY_ID.steel_sword) === 'attack');
  check('weapons (D91): wearing a weapon below its level is refused and leaves it in the Bank; at the level it works', (() => { const g = newGame(0); g.account.bank.iron_sword = 1; const r = equip(g, 'c1', 'iron_sword'); const refused = !r.ok && g.account.bank.iron_sword === 1 && !g.characters[0].equipment.weapon; g.characters[0].skillXp.attack = totalXpForLevel(10); return refused && equip(g, 'c1', 'iron_sword').ok && g.characters[0].equipment.weapon === 'iron_sword'; })());
  check('weapons (D91): the item card, the fly-in and the gear menu show the level needed and grey or disable what cannot be worn yet', /row\('Needs', /.test(mainSrc) && /\$\{weaponLevel\(it\) \? `<p class="small">Needs/.test(mainSrc) && /const low = !canWield\(ch, i\);/.test(mainSrc) && /class="req\$\{low \? ' bad' : ''\}"/.test(mainSrc) && /if \(!r\.ok\) notice = `Cannot wear that: \$\{r\.reason\}\.`;/.test(mainSrc)); }
  check('unique items (D92): an item marked unique cannot be sold by the card, the fly-in or the command, and keeps its stack; no item is marked yet', (() => {
    const it = ITEM_BY_ID.cowhide as { unique?: true };
    const g = newGame(0); g.account.bank.cowhide = 5;
    it.unique = true;
    const r = sellItem(g, 'cowhide', 1); const blocked = !r.ok && g.account.bank.cowhide === 5 && !isSellable(ITEM_BY_ID.cowhide);
    delete it.unique;
    return blocked && isSellable(ITEM_BY_ID.cowhide) && !ITEMS.some((i) => i.unique);
  })());
  check('monsters (D93): every monster has an attack type, Slashing for all of them for now, and the monster info shows it', MONSTERS.every((m) => m.attack === 'slash') && /statRow\('It attacks with', ATTACK_NAME\[mo\.attack\]\)/.test(read('src/ui/main.ts')));
  { // D95: hours to level 99 for one character always on the best action it may do (failures counted)
    const hoursTo99 = (sk: string) => { const acts = ACTIONS.filter((a) => a.skill === sk); let h = 0; for (let L = 1; L < 99; L++) { const best = Math.max(...acts.filter((a) => a.level <= L).map((a) => (a.xp * (1 - failChance(a, L))) / a.seconds * 3600)); h += xpToNext(L) / best; } return h; };
    const pace = ['mining', 'woodcutting', 'fishing', 'thieving', 'archaeology', 'smithing', 'cooking', 'crafting'].map((s) => [s, Math.round(hoursTo99(s))] as const);
    check('pace (D95, D97): each gathering and production skill reaches level 99 in 215 to 255 hours on its best action', pace.every(([, h]) => h >= 215 && h <= 255), JSON.stringify(pace));
    check('pace (D95): the top tier gives at least five times the XP per hour of the first', [['mine_copper', 'mine_cinderite'], ['chop_normal_tree', 'chop_aetherbark_tree']].every(([a, b]) => ACTION_BY_ID[b].xp / ACTION_BY_ID[b].seconds >= 5 * (ACTION_BY_ID[a].xp / ACTION_BY_ID[a].seconds))); }
  { // D96: rare finds on skill actions, with a temporary entry since no action has one yet
    const act = ACTION_BY_ID.mine_copper as SkillAction & { rare?: { item: string; chance: number }[] };
    const run = (chance: number, ms: number, offline = false) => {
      act.rare = [{ item: 'bones', chance }];
      const g = newGame(0); startAction(g, 'c1', 'mine_copper');
      const r = offline ? (g.lastSeenMs = 0, catchUp(g, ms).report) : tick(g, ms, { active: true });
      delete act.rare;
      return { g, r };
    };
    const sure = run(1, act.seconds * 1000 * 3);
    const never = run(0, act.seconds * 1000 * 3);
    const away = run(1, 3_600_000, true);
    check('rare finds (D96): a sure find adds one per completed action and raises a rare-find notice; a zero chance never does', sure.g.account.bank.bones === 3 && sure.r.events.some((e) => e.kind === 'rare' && /rare find, Bones/.test(e.text)) && !never.g.account.bank.bones);
    check('rare finds (D96): they are also rolled while away', (away.g.account.bank.bones ?? 0) > 100);
    act.rare = [{ item: 'bones', chance: 0.05 }];
    const src = itemSources('bones');
    delete act.rare;
    check('rare finds (D96): the item card lists the action as a source with its chance, and no action has a rare find yet', src.some((s) => s === 'Mining: Copper Ore, rare find (5%)') && !ACTIONS.some((a) => a.rare?.length));
    check('rare finds (D96): a skill card shows its rare finds and chances', /data-rare="\$\{a\.id\}">Rare: /.test(read('src/ui/main.ts'))); }
  { const mainSrc = read('src/ui/main.ts');
  { const mainSrc = read('src/ui/main.ts');
  check('abilities (D99): each ability is offensive or defensive, and the two in the game are set', ABILITIES.every((a) => a.kind === 'offensive' || a.kind === 'defensive') && ABILITY_BY_ID.power_strike.kind === 'offensive' && ABILITY_BY_ID.second_wind.kind === 'defensive' && kindText('offensive').startsWith('Offensive') && kindText('defensive').startsWith('Defensive'));
  check('abilities (D99): the bar editor prints what each ability does, its kind and its cooldown, for the chosen and the locked ones', /function abilityText[^]*?\$\{a\.description\}\. \$\{kindText\(a\.kind\)\}\. Cooldown \$\{a\.cooldownSeconds\} seconds\./.test(mainSrc) && /\$\{cur \? abilityText\(cur\) : ''\}/.test(mainSrc) && /unlockText\(a\.unlock\)\}<\/div>\$\{abilityText\(a\)\}/.test(mainSrc));
  check('abilities (D99): the next monster is not born staggered', /ch\.combat\.stagger = 0;\s+armMonster\(state, ch\.combat, m\);\s+say\(ch, `A \$\{m\.name\} appears\.`\)/.test(read('src/core/combat.ts'))); }
  check('numbers (D102): exact with commas below 10,000, then K, M and B, rolling up at a thousand of a unit', [[0, '0'], [999, '999'], [1000, '1,000'], [9999, '9,999'], [10000, '10K'], [12345, '12.3K'], [999999, '1M'], [1234567, '1.2M'], [3027456000, '3B'], [-12345, '-12.3K']].every(([v, want]) => fmtNum(v as number) === want), [0, 999, 1000, 9999, 10000, 12345, 999999, 1234567, 3027456000].map(fmtNum).join(' '));
  { const mainSrc = read('src/ui/main.ts');
  check('numbers (D102): the places a player reads a count use it, and a Bank tile keeps the exact number on hover', /<b title="\$\{state\.account\.bank\[i\.id\]\.toLocaleString\('en'\)\}">\$\{fmtNum\(state\.account\.bank\[i\.id\]\)\}<\/b>/.test(mainSrc) && /put\('\[data-bank\]', \(el\) => \(el\.textContent = fmtNum\(/.test(mainSrc) && /<b class="qty">\$\{fmtNum\(l\.qty\)\}/.test(mainSrc) && /Coins <b>\$\{fmtNum\(coins\)\}<\/b>/.test(mainSrc) && (mainSrc.match(/fmtNum\(/g) ?? []).length >= 12);
  check('numbers (D102): the sell panel shows every digit, since an amount is agreed to there, not just read', exactNum(3027456000) === '3,027,456,000' && exactNum(999) === '999' && /put\('\[data-fly-count\]', \(el\) => \(el\.textContent = exactNum\(n\)\)\);/.test(mainSrc) && /`Sell \$\{exactNum\(sellQty\)\} for \$\{exactNum\(sellQty \* it\.value\)\} coins`/.test(mainSrc) && !/fmtNum/.test(read('src/core/bankview.ts'))); }
  check('sell warning (D98): a sale asks at this share of the stack or more, from any sell button, and the coin value no longer decides', C.SELL_WARN_PERCENT === 25 && DEFAULT_SETTINGS.sellWarnPercent === C.SELL_WARN_PERCENT && /qty \* 100 < settings\.sellWarnPercent \* have/.test(mainSrc) && /const have = bankCount\(state, id\);/.test(mainSrc) && !/SELL_CONFIRM_VALUE/.test(mainSrc) && !mainSrc.includes('total < '));
  check('sell warning (D98): the question names the share and the stack', /That is \$\{Math\.round\(\(qty \/ have\) \* 100\)\}% of the \$\{have\} you have\./.test(mainSrc));
  check('sell warning (D98): Settings has a share box from 0 to 100 that is kept, and 0 never asks', /id="set-sell-pct" min="0" max="100"/.test(mainSrc) && /settings\.sellWarnPercent = Math\.max\(0, Math\.min\(100, Math\.round\(Number\(el\.value\) \|\| 0\)\)\);\s+saveSettings\(settingsKey, settings\);/.test(mainSrc) && /settings\.sellWarnPercent <= 0 \|\|/.test(mainSrc)); }
  check('crafting and cooking (D86): pages without tabs, such as Farming and the combat skills, show no empty-tab message', /\(groups\.length \? '<p class="dim">Nothing here yet[^']*' : ''\)/.test(read('src/ui/main.ts')));
  check('crafting and cooking (D86): an empty tab says that nothing is there yet instead of showing a blank page', /\$\{cards \|\| \(groups\.length \? '<p class="dim">Nothing here yet\./.test(read('src/ui/main.ts')));
  { const mainSrc = read('src/ui/main.ts');
  check('prayer page (D87): the altar, then the cards grid, then the prayer list, and a View button switches between list and pills, kept in the settings', /prayerAltar\(ch\) : ''\}[^`]*<div class="grid">[^`]*<\/div>\$\{sk\.id === 'prayer' \? prayerList\(ch\) : ''\}/.test(mainSrc) && /data-prayerview="\$\{pills \? 'list' : 'pills'\}"/.test(mainSrc) && /settings\.prayerView = t\.dataset\.prayerview === 'pills' \? 'pills' : 'list';\s+saveSettings\(settingsKey, settings\)/.test(mainSrc) && /prayerView: 'list'/.test(read('src/ui/settings.ts')));
  check('prayer page (D87): the fight window and the Prayer page build their pills with one shared prayerPill', (mainSrc.match(/=> prayerPill\(ch, p\)/g) ?? []).length === 2 && /function prayerPill[^]*?data-prayer="\$\{p\.id\}" aria-pressed/.test(mainSrc));
  check('prayer page (D87): the Settings page has a Prayer page choice', /id="set-prayer-view"/.test(mainSrc) && /el\.id === 'set-prayer-view'/.test(mainSrc)); }
  check('goals page: a toggle folds the list, the list starts open and the toggle is wired', /let goalsOpen = true;/.test(read('src/ui/main.ts')) && /goalsOpen \? rows : ''/.test(read('src/ui/main.ts')) && /goalsOpen = !goalsOpen/.test(read('src/ui/main.ts')));
  check('icons: every skill has its own sidebar icon file, so no first-letter tile shows for a skill', SKILLS.every((k) => !!SKILL_ICON[k.id] && existsSync(join(ROOT, 'src/assets/icons', `${SKILL_ICON[k.id]}.png`))));
  check('icons: fishing is a reel, cooking a pot, thieving a sack, archaeology a brush, farming a seedling, runecrafting a circle', ['fishing', 'cooking', 'thieving', 'archaeology', 'farming', 'runecrafting'].every((id) => SKILL_ICON[id] === `skill_${id}`));
  check('icons: every page of the sidebar has an icon file, so no first-letter tile shows for a page', navPages().every((id) => !!(SKILL_ICON[id] ?? PAGE_ICON[id] ?? ITEM_ICON[id])));
  check('icons: settings, goals, statistics, equipment and adventure use their own page icons', ['settings', 'goals', 'stats', 'equipment', 'adventure'].every((id) => PAGE_ICON[id] === `page_${id}` && existsSync(join(ROOT, 'src/assets/icons', `page_${id}.png`))));
  check('skill pages: only a combat skill shows the trained-by-fighting note, so Farming has no Open Adventure button or combat stats', /const note = actions\.length \|\| sk\.kind !== 'combat'/.test(read('src/ui/main.ts')) && SKILLS.filter((k) => k.kind !== 'combat' && !ACTIONS.some((a) => a.skill === k.id)).every((k) => k.id === 'farming' || k.id === 'crafting'));
  check('icons: the panel looks in SKILL_ICON, then PAGE_ICON, then ITEM_ICON', /SKILL_ICON\[id\] \?\? PAGE_ICON\[id\] \?\? ITEM_ICON\[id\]/.test(read('src/ui/main.ts')));
  const png = (f: string) => readFileSync(join(ROOT, 'src/assets/icons', `${f}.png`));
  check('icons: the silver sword is a different picture from the bronze one', !png('sword').equals(png('sword_silver')));
  check('icons: new icons are 256 by 256 PNGs', ['heart', 'arm', 'shield', 'sword_silver', 'chest', 'coin'].every((f) => png(f).readUInt32BE(16) === 256 && png(f).readUInt32BE(20) === 256));
  // D38: no placeholder letter tiles for items, monsters or equipment slots; a new row without an icon fails
  // D44: a row has an icon or is on the icon backlog, never both and never neither
  for (const i of ITEMS) check(`icons: item ${i.id} has an icon or is on the backlog`, !!ITEM_ICON[i.id] !== ICON_BACKLOG.includes(i.id));
  for (const m of MONSTERS) check(`icons: monster ${m.id} has an icon or is on the backlog`, !!MONSTER_ICON[m.id] !== ICON_BACKLOG.includes(m.id));
  check('icons: every backlog id is a real item or monster', ICON_BACKLOG.every((id) => ITEMS.some((i) => i.id === id) || MONSTERS.some((m) => m.id === id)));
  check('icons: the backlog has no repeated id', new Set(ICON_BACKLOG).size === ICON_BACKLOG.length);
  for (const sl of EQUIPMENT_SLOTS) check(`icons: slot ${sl} has an icon`, !!SLOT_ICON[sl]);
  check('icons: every icon file is a 256 by 256 PNG', ALL_ICONS.every((f) => png(f).readUInt32BE(16) === 256 && png(f).readUInt32BE(20) === 256));
  check('icons: the pages draw monsters and empty slots with their icons', /MONSTER_ICON\[mo\.id\]/.test(read('src/ui/main.ts')) && /MONSTER_ICON\[m\.id\]/.test(read('src/ui/main.ts')) && /SLOT_ICON\[slot\]/.test(read('src/ui/main.ts')));
  check('icons: the second drawing script is kept in tools/icons', existsSync(join(ROOT, 'tools/icons/make-set.py')));
  check('icons: the drawing script is kept in tools/icons', existsSync(join(ROOT, 'tools/icons/make-icons.py')));
}
for (const sk of SKILLS.filter((x) => ACTIONS.some((a) => a.skill === x.id))) check(`skill ${sk.id} has a card verb`, !!VERB[sk.id]);
check('build stamps the script address with a version (D17)', /main\.js\?v=/.test(read('tools/build.ts')));
check('build copies the icons into dist', /src\/assets\/icons/.test(read('tools/build.ts')));
{
  const probe = newGame(0, 1).characters[0];
  check('a new character is combat level 3', combatLevel(probe) === 3, `got ${combatLevel(probe)}`);
  probe.skillXp.attack = totalXpForLevel(40);
  probe.skillXp.strength = totalXpForLevel(40);
  check('combat level follows the formula (attack 40, strength 40 gives 28)', combatLevel(probe) === 28, `got ${combatLevel(probe)}`);
}

// ---------- 4. Items ----------
const itemRows = tableUnder(read('ITEMS.md'), 'Item list');
check('ITEMS.md lists every item exactly once', itemRows.length === ITEMS.length);
for (const it of ITEMS) {
  const row = itemRows.find((r) => r[0] === it.id);
  check(`item ${it.id} documented with its name`, !!row && row[1] === it.name);
  check(`item ${it.id} has its tag documented (D16)`, !!it.tag && !!row && row[2] === it.tag, `doc "${row?.[2]}", code "${it.tag}"`);
}
for (const r of itemRows) check(`documented item ${r[0]} exists`, ITEMS.some((i) => i.id === r[0]));
for (const a of ACTIONS) for (const s of [...a.inputs, ...a.outputs]) check(`action ${a.id} uses a real item (${s.item})`, ITEMS.some((i) => i.id === s.item));

for (const it of ITEMS) check(`item ${it.id} is made by an action or dropped by a monster`, ACTIONS.some((a) => a.outputs.some((o) => o.item === it.id)) || SHOP_GEAR.some((g) => g.item === it.id) || MONSTERS.some((m) => m.loot.some((d) => d.item === it.id)));
for (const a of ACTIONS) for (const inp of a.inputs) {
  const makers = ACTIONS.filter((m) => m.outputs.some((o) => o.item === inp.item));
  check(`action ${a.id}: ${inp.item} can be made at or below level ${a.level} or by a level-1 action, or dropped by a monster`, makers.length > 0 || MONSTERS.some((m) => m.loot.some((d) => d.item === inp.item)));
}


// ---------- 4b. Combat tables: monsters, drops, abilities, equipment (D14) ----------
const combatDoc = read('COMBAT.md');
const monsterRows = tableUnder(combatDoc, 'Monsters');
check('COMBAT.md lists every monster exactly once', monsterRows.length === MONSTERS.length);
for (const m of MONSTERS) {
  const row = monsterRows.find((r) => r[0] === m.id);
  check(`monster ${m.id} documented`, !!row);
  if (!row) continue;
  const want = [m.id, m.name, String(m.hitpoints), String(m.accuracy), String(m.defence), String(m.maxHit), String(m.attackSeconds), String(m.xp)];
  want.forEach((v, i) => check(`monster ${m.id} column ${i + 1}`, row[i] === v, `doc "${row[i]}", code "${v}"`));
}
const areaRows = tableUnder(combatDoc, 'Areas');
check('COMBAT.md lists every area exactly once', areaRows.length === AREAS.length);
for (const a of AREAS) {
  const row = areaRows.find((r) => r[0] === a.id);
  check(`area ${a.id} documented with its monsters`, !!row && row[1] === a.name && row[2] === a.difficulty.join(' to ') && row[3] === String(a.requiredCombatLevel) && row[4] === a.monsters.join(', ') && row[5] === (a.boss ?? '-'), `doc "${row?.slice(1).join('/')}"`);
}
check('COMBAT.md names every Adventure tab (D20)', COMBAT_TABS.every((t) => combatDoc.includes(t.label)));
{
  const placed = EQUIPMENT_LAYOUT.flat().filter(Boolean);
  check('Equipment page layout places every slot exactly once (D20)', placed.length === EQUIPMENT_SLOTS.length && EQUIPMENT_SLOTS.every((sl) => placed.filter((x) => x === sl).length === 1));
  const slotRows = tableUnder(read('ITEMS.md'), 'Slots');
  check('ITEMS.md lists every equipment slot exactly once, with its name', slotRows.length === EQUIPMENT_SLOTS.length && EQUIPMENT_SLOTS.every((sl) => slotRows.some((r) => r[0] === sl && r[1] === SLOT_NAME[sl])));
  check('Equipment page: every slot is clickable and lists the wearable items for it; Bank equipment tiles equip on click (D21)', (read('src/ui/main.ts').match(/data-slot="\$\{slot\}"/g) ?? []).length >= 2 && /i\.equipment\.slot === slot|i\.equipment\.slot === equipSlot/.test(read('src/ui/main.ts')) && /<button data-equip="\$\{id\}"\$\{canWield\(ch, it\) \? '' : ' disabled'\}>Wear \(\$\{ch\.name\}\)<\/button>/.test(read('src/ui/main.ts')) && /class="tile\$\{i\.id === bankPick \? ' picked' : ''\}" data-pick=/.test(read('src/ui/main.ts')));
check('the loot window has a Collect all button and stopping a fight asks first (D21)', /data-collect/.test(read('src/ui/main.ts')) && (read('src/ui/main.ts').match(/stopFightingThen\(ch, /g) ?? []).length >= 2 && /askConfirm\('Stop fighting\?'/.test(read('src/ui/main.ts')));
check('every skill card asks the bank how much of its output there is (D21)', /data-bank="\$\{o\.item\}"/.test(read('src/ui/main.ts')) && /bankCount\(state, el\.dataset\.bank!\)/.test(read('src/ui/main.ts')));
check('the Adventure page lists tabs from COMBAT_TABS and hides the area list during a fight (D20)', /COMBAT_TABS\.map/.test(read('src/ui/main.ts')) && /pickerOpen = false; \/\/ the area list folds away/.test(read('src/ui/main.ts')));
}
for (const m of MONSTERS) check(`monster ${m.id} is in exactly one area`, AREAS.filter((a) => a.monsters.includes(m.id) || a.boss === m.id).length === 1);
for (const a of AREAS) for (const id of [...a.monsters, ...(a.boss ? [a.boss] : [])]) check(`area ${a.id}: ${id} is a real monster`, !!MONSTER_BY_ID[id]);

// The left-hand panel can reach every page (D15): combat skills through Adventure, everything else by name.
const pages = navPages();
check('nav: Adventure, Bank and Equipment pages exist', pages.includes(ADVENTURE_PAGE) && pages.includes(BANK_PAGE) && pages.includes(EQUIPMENT_PAGE));
for (const sk of SKILLS.filter((x) => x.kind !== 'combat')) check(`nav: skill ${sk.id} has a page in the panel`, pages.includes(sk.id));
check('nav: no page appears twice', new Set(pages).size === pages.length);
check('nav: the page folds the panel away and folds a group when its button is clicked', /t\.id === 'nav-toggle'\) navCollapsed = !navCollapsed/.test(read('src/ui/main.ts')) && /closedGroups\.(add|delete)\(t\.dataset\.group\)/.test(read('src/ui/main.ts')));
check('nav: at least one collapsible group', navTree().some(isGroup));

const dropRows = tableUnder(combatDoc, 'Loot tables');
check('COMBAT.md lists every drop exactly once', dropRows.length === MONSTERS.reduce((n, m) => n + m.loot.length, 0));
for (const m of MONSTERS) for (const d of m.loot) {
  const row = dropRows.find((r) => r[0] === m.id && r[1] === d.item);
  check(`drop ${m.id}/${d.item} is a real item`, ITEMS.some((i) => i.id === d.item));
  const qty = d.min === d.max ? String(d.min) : `${d.min} to ${d.max}`;
  check(`drop ${m.id}/${d.item} documented with chance ${d.chance} and quantity ${qty}`, !!row && row[2] === String(d.chance) && row[3] === qty);
}
const abilityRows = tableUnder(combatDoc, 'Active abilities');
check('COMBAT.md lists every ability exactly once', abilityRows.length === ABILITIES.length);
for (const a of ABILITIES) {
  const row = abilityRows.find((r) => r[0] === a.id);
  check(`ability ${a.id} documented`, !!row && row[1] === a.name && row[2] === a.effect && row[3] === String(a.cooldownSeconds) && row[4] === String(a.amount) && row[5] === unlockText(a.unlock));
}
const prayerRows = tableUnder(combatDoc, 'Prayers');
check('COMBAT.md lists every prayer exactly once', prayerRows.length === PRAYERS.length);
for (const p of PRAYERS) {
  const row = prayerRows.find((r) => r[0] === p.id);
  const eff = Object.entries(p.effects).map(([k, v]) => (v === true ? k : `${k} ${v}`)).join(', ');
  check(`prayer ${p.id} documented`, !!row && row[1] === p.name && row[2] === String(p.level) && row[3] === String(p.drain) && row[4] === (p.groups.join(', ') || '-') && row[5] === eff && row[6] === (prayerWorks(p) ? 'yes' : 'no'));
}
const gearRows = tableUnder(read('ITEMS.md'), 'Equipment');
const gear = ITEMS.filter((i) => i.equipment);
check('ITEMS.md lists every piece of equipment exactly once', gearRows.length === gear.length);
for (const g of gear) {
  const row = gearRows.find((r) => r[0] === g.id);
  const e = g.equipment!;
  const speed = e.slot === 'weapon' ? String(e.speedSeconds) : '-';
  check(`equipment ${g.id} documented (slot, damage, accuracy, defence, reduction, speed)`, !!row && row[1] === e.slot && row[2] === String(e.stats.damage) && row[3] === String(e.stats.accuracy) && row[4] === String(e.stats.defence) && row[5] === String(e.stats.reduction) && row[6] === speed, `doc "${row?.slice(1).join('/')}"`);
  check(`equipment ${g.id} uses a real slot`, EQUIPMENT_SLOTS.includes(e.slot));
  check(`equipment ${g.id} states damage, accuracy, defence and reduction as numbers >= 0 (D19, D26)`, [e.stats.damage, e.stats.accuracy, e.stats.defence, e.stats.reduction].every((v) => Number.isFinite(v) && v >= 0));
  if (e.slot === 'weapon') check(`weapon ${g.id} has an attack speed above 0`, e.speedSeconds > 0);
}
for (const m of MONSTERS) check(`monster ${m.id} has accuracy, defence and max hit above 0 (D19)`, m.accuracy > 0 && m.defence > 0 && m.maxHit > 0);
{}
check('every equipment slot exists on a new character', Object.keys(newGame(0).characters[0].equipment).join() === EQUIPMENT_SLOTS.join());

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
  check('offline: time away is banked up to BASE_OFFLINE_HOURS and credited at OFFLINE_SHARE of that (D103)', r.bankedMs === C.BASE_OFFLINE_HOURS * 3600 * 1000 && r.creditedMs === Math.round(r.bankedMs * C.OFFLINE_SHARE) && C.OFFLINE_SHARE < 1, `banked ${r.bankedMs / 3600000} h, credited ${r.creditedMs / 3600000} h`);
  check('offline: completions match the credited time', r.report.completions === Math.floor(r.creditedMs / (chop.seconds * 1000)));
  check('offline: lastSeenMs moves to now', s.lastSeenMs === T0 + 20 * 3600 * 1000);

  const live = newGame(T0);
  const away = newGame(T0);
  startAction(live, 'c1', chop.id);
  startAction(away, 'c1', chop.id);
  const sharedMs = Math.round(3600 * 1000 * C.OFFLINE_SHARE);
  for (let t = 0; t < sharedMs; t += 16) tick(live, 16, { active: true });
  catchUp(away, T0 + 3600 * 1000);
  check('offline (D103): an hour away equals OFFLINE_SHARE of an hour played, to the XP', live.characters[0].skillXp[chop.skill] === away.characters[0].skillXp[chop.skill] && away.characters[0].skillXp[chop.skill] > 0);
  check('offline: catch-up passes active false', /tick\(state, step, \{ active: false \}/.test(read('src/core/offline.ts')));
}

// 9d. Unlocks feed the offline cap and character slots (marked audit-only unlock).
{
  const s = newGame(T0);
  UNLOCK_BY_ID.__audit_unlock = { id: '__audit_unlock', name: 'audit', offlineHours: 6, characterSlots: 1, price: 0 };
  s.account.unlocks.push('__audit_unlock');
  check('rules: an unlock raises the offline cap', offlineCapHours(s) === C.BASE_OFFLINE_HOURS + 6);
  check('rules: an unlock raises the character slots', characterSlots(s) === C.BASE_CHARACTER_SLOTS + 1);
  delete UNLOCK_BY_ID.__audit_unlock;
}

// 9d2. Active session = open and visible, never recent input (D9).
check('saves: the released page uses SAVE_KEY', saveKeyFor('/Oathbound-Realm/') === C.SAVE_KEY);
check('saves: the playtest page uses its own key', saveKeyFor('/Oathbound-Realm/dev/') === C.DEV_SAVE_KEY && String(C.DEV_SAVE_KEY) !== String(C.SAVE_KEY));
check('saves: the browser game reads and writes the slot from saveKeyFor(location.pathname)', /saveKeyFor\(location\.pathname\)/.test(read('src/ui/main.ts')) && /localStorage\.getItem\(slotKey\(SAVE_BASE, n\)\)/.test(read('src/ui/main.ts')) && /localStorage\.setItem\(saveKey\(\), serialize\(state\)\)/.test(read('src/ui/main.ts')));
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
check('xp (D94): the curve is the OSRS table: level 2 at 83, 10 at 1,154, 50 at 101,333, 92 at 6,517,253, 99 at 13,034,431', totalXpForLevel(2) === 83 && totalXpForLevel(10) === 1154 && totalXpForLevel(50) === 101333 && totalXpForLevel(92) === 6517253 && totalXpForLevel(99) === 13034431 && totalXpForLevel(1) === 0);
check('xp (D94): the curve reads its constants', C.XP_CURVE_BASE === 300 && C.XP_CURVE_DOUBLING === 7 && C.XP_CURVE_DIVISOR === 4 && /XP_CURVE_BASE \* Math\.pow\(2, l \/ XP_CURVE_DOUBLING\)/.test(read('src/core/xp.ts')) && /pointsAt\(level\) \/ XP_CURVE_DIVISOR/.test(read('src/core/xp.ts')));
check('xp: totals match the sum of the steps and levels invert them, across both parts of the curve', [1, 2, 9, 10, 11, 50, 99, 150].every((l) => Math.abs(totalXpForLevel(l + 1) - totalXpForLevel(l) - xpToNext(l)) < 1e-6 * totalXpForLevel(l + 1) && levelForXp(totalXpForLevel(l)) === l && (l === 1 || levelForXp(totalXpForLevel(l) - 0.5) === l - 1)));
check('xp (D94): every level costs more than the one before, and the cost roughly doubles every seven levels', [10, 40, 80, 120].every((l) => xpToNext(l + 1) > xpToNext(l) && Math.abs(xpToNext(l + 7) / xpToNext(l) - 2) < 0.1));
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

// 9h. Combat (D14). Each check names the rule it protects.
{
  const armed = (seed = 1, bank = { bronze_sword: 1 } as Record<string, number>) => {
    const g = newGame(T0, seed);
    Object.assign(g.account.bank, bank);
    if (bank.bronze_sword) equip(g, 'c1', 'bronze_sword');
    return g;
  };
  const run = (g: GameState, ms: number, step = 1000, active = false) => {
    const rep = emptyReport();
    for (let t = 0; t < ms; t += step) tick(g, step, { active }, rep);
    return rep;
  };

  // the formulas in REFERENCE.md
  const fm = armed();
  fm.characters[0].skillXp.strength = totalXpForLevel(10);
  check('rules: largest hit = 1 + Strength / STRENGTH_PER_MAX_HIT + weapon damage', playerMaxHit(fm.characters[0]) === 1 + 5 + 2 && playerMaxHit(newGame(T0).characters[0]) === 1);
  check('rules: hit chance = accuracy rating / (accuracy rating + defence rating)', Math.abs(hitChance(10, 20) - 10 / 30) < 1e-12);
  check('rules: more accuracy raises, more defence lowers the hit chance, always between 0 and 1', hitChance(11, 20) > hitChance(10, 20) && hitChance(10, 21) < hitChance(10, 20) && hitChance(1, 1000) > 0 && hitChance(1000, 1) < 1);
  {
    // ratings include the equipment (D19); a made-up armor proves the armor path works for any future piece
    const base = newGame(T0).characters[0];
    check('rules: a new character has accuracy and defence rating 1 + ACCURACY_PAD', accuracyRating(base) === 1 + C.ACCURACY_PAD && defenceRating(base) === 1 + C.ACCURACY_PAD);
    const bw = ITEM_BY_ID.bronze_sword.equipment!;
    check('rules: a worn weapon adds its accuracy to the accuracy rating, not the defence rating', accuracyRating(fm.characters[0]) === 1 + C.ACCURACY_PAD + bw.stats.accuracy && defenceRating(fm.characters[0]) === 1 + C.ACCURACY_PAD);
    ITEM_BY_ID.test_armor = { id: 'test_armor', name: 'Test Armor', tag: 'Armor', description: 'x', value: 0, equipment: { slot: 'body', stats: { damage: 1, accuracy: 2, defence: 7, reduction: 10 }, armour: 'melee' } };
    const t = newGame(T0);
    t.account.bank.test_armor = 1;
    equip(t, 'c1', 'test_armor');
    const tc = t.characters[0];
    check('rules: worn armor adds its defence to the defence rating and lowers a monster\'s chance to hit', defenceRating(tc) === 1 + C.ACCURACY_PAD + 7 && hitChance(MONSTER_BY_ID.t_goblin.accuracy, defenceRating(tc)) < hitChance(MONSTER_BY_ID.t_goblin.accuracy, defenceRating(base)));
    check('rules: every worn piece adds its damage, accuracy and defence', playerMaxHit(tc) === 1 + 1 && accuracyRating(tc) === 1 + C.ACCURACY_PAD + 2 && equipmentTotals(tc).defence === 7);
    delete ITEM_BY_ID.test_armor;
    const gm = MONSTER_BY_ID.t_goblin;
    check('rules: expected damage per second uses hit chance, average hit and speed', Math.abs(playerDps(fm.characters[0], gm) - (hitChance(accuracyRating(fm.characters[0]), gm.defence) * averageHit(playerMaxHit(fm.characters[0]))) / 2.4) < 1e-12 && Math.abs(monsterDps(base, gm) - (hitChance(gm.accuracy, defenceRating(base)) * averageHit(gm.maxHit)) / gm.attackSeconds) < 1e-12);
  }
  {
    // the hit rate seen in play matches the formula (accuracy rating against defence rating)
    const trial = armed();
    const ch = trial.characters[0];
    // D114: regeneration is far too slow to keep a fixture standing for a hundred hours, so the measurement wears
    // armour no goblin can hit. Only the damage this character deals is being counted, so its own defence is free.
    ITEM_BY_ID.test_plate = { id: 'test_plate', name: 'Test Plate', tag: 'Armor', description: 'x', value: 0, equipment: { slot: 'body', stats: { damage: 0, accuracy: 0, defence: 1e9, reduction: 0 }, armour: 'melee' } };
    trial.account.bank.test_plate = 1;
    equip(trial, 'c1', 'test_plate');
    startFight(trial, 'c1', 't_goblin');
    ch.combat!.monsterHp = 1e12;
    const hours = 100;
    tick(trial, hours * 3_600_000, { active: false });
    const dealt = 1e12 - ch.combat!.monsterHp;
    const attacks = (hours * 3600) / 2.4;
    const seen = dealt / attacks;
    const expect = hitChance(accuracyRating(ch), MONSTER_BY_ID.t_goblin.defence) * averageHit(playerMaxHit(ch));
    {
      // a monster's hits are rolled against YOUR defence rating (gear included): huge armor stops them, none does not
      const run = (defence: number) => {
        ITEM_BY_ID.test_armor = { id: 'test_armor', name: 'Test Armor', tag: 'Armor', description: 'x', value: 0, equipment: { slot: 'body', stats: { damage: 0, accuracy: 0, defence, reduction: 0 }, armour: 'melee'  } };
        const g = newGame(T0);
        g.account.bank.test_armor = 1;
        if (defence > 0) equip(g, 'c1', 'test_armor');
        startFight(g, 'c1', 't_goblin');
        g.characters[0].combat!.monsterHp = 1e12;
        tick(g, 3_600_000, { active: false });
        delete ITEM_BY_ID.test_armor;
        return g.characters[0].log.some((l) => l.includes('hits you')) || g.characters[0].hp < maxHp(g.characters[0]);
      };
      check('combat: a monster hits you with no armor but not with enormous armor defence (rated against your defence rating)', run(0) && !run(1_000_000));
    }
    check('combat: damage seen in play matches hit chance × average hit (within 3%)', Math.abs(seen - expect) / expect < 0.03, `seen ${seen.toFixed(3)}, expected ${expect.toFixed(3)} per attack`);
  }
  check('rules: attacks come every weapon-speed seconds, or UNARMED_SPEED_SECONDS with no weapon', playerAttackMs(fm.characters[0]) === 2400 && playerAttackMs(newGame(T0).characters[0]) === C.UNARMED_SPEED_SECONDS * 1000);

  // equipping moves the item between bank and slot
  const e = newGame(T0);
  e.account.bank.bronze_sword = 1;
  e.account.bank.iron_sword = 1;
  e.characters[0].skillXp.attack = totalXpForLevel(10);
  equip(e, 'c1', 'bronze_sword');
  check('equip: the item leaves the bank and fills the slot', e.account.bank.bronze_sword === 0 && e.characters[0].equipment.weapon === 'bronze_sword');
  equip(e, 'c1', 'iron_sword');
  check('equip: swapping returns the old weapon to the bank', e.account.bank.bronze_sword === 1 && e.characters[0].equipment.weapon === 'iron_sword');
  check('equip: an item not in the bank cannot be worn', !equip(newGame(T0), 'c1', 'iron_sword').ok);
  check('equip: a non-equipment item cannot be worn', !equip(Object.assign(newGame(T0), {}), 'c1', 'normal_logs').ok);
  unequip(e, 'c1', 'weapon');
  check('unequip: the weapon goes back to the bank', e.characters[0].equipment.weapon === null && e.account.bank.iron_sword === 1);

  // boss framework (D36), tested with a made-up boss since none exists
  {
    const addBoss = (id: string, progress: boolean) => {
      (MONSTER_BY_ID as Record<string, (typeof MONSTERS)[number]>)[id] = { ...MONSTER_BY_ID.t_rat, id, name: id, boss: { progress } };
    };
    addBoss('t_boss', true);
    addBoss('t_boss_idle', false);
    const mk = (monster: string) => {
      const h = armed();
      h.characters[0].combat = { monsterId: monster, monsterHp: 5, playerMs: 500, monsterMs: 500, respawnMs: 0, powerStrike: false, stagger: 0, special: null, effects: [] };
      return h;
    };
    const off = mk('t_boss');
    run(off, 30_000, 1000, false);
    check('boss: a progress boss waits while nobody is playing (no kills, no damage taken)', (off.account.kills.t_boss ?? 0) === 0 && off.characters[0].combat?.monsterHp === 5 && off.characters[0].hp === maxHp(off.characters[0]));
    const on = mk('t_boss');
    run(on, 30_000, 1000, true);
    check('boss: a progress boss fights while the player is active', (on.account.kills.t_boss ?? 0) > 0);
    const after = mk('t_boss');
    after.account.kills.t_boss = C.BOSS_ACTIVE_KILLS;
    run(after, 30_000, 1000, false);
    check('boss: after enough kills a progress boss is fought idle', (after.account.kills.t_boss ?? 0) > C.BOSS_ACTIVE_KILLS);
    const almost = mk('t_boss');
    almost.account.kills.t_boss = C.BOSS_ACTIVE_KILLS - 1;
    check('boss: one kill short is still active only', needsActivePlay(almost, 't_boss') && !needsActivePlay(after, 't_boss'));
    const free = mk('t_boss_idle');
    run(free, 30_000, 1000, false);
    check('boss: a boss that is not a progress boss is always idle', (free.account.kills.t_boss_idle ?? 0) > 0 && !needsActivePlay(free, 't_boss_idle'));
    check('boss: an ordinary monster is never gated', !needsActivePlay(free, 't_rat') && !needsActivePlay(free, 'nothing'));
    const keptBoss = AREAS[0].boss;
    (AREAS[0] as { boss?: string }).boss = 't_boss';
    check('boss: an area finds its boss through the boss slot', areaOfMonster('t_boss')?.id === AREAS[0].id && !AREAS[0].monsters.includes('t_boss'));
    (AREAS[0] as { boss?: string }).boss = keptBoss;
    delete (MONSTER_BY_ID as Record<string, unknown>).t_boss;
    delete (MONSTER_BY_ID as Record<string, unknown>).t_boss_idle;
  }
  for (const m of MONSTERS.filter((x) => x.boss)) check(`boss ${m.id} sits in exactly one area's boss slot and not in a monster list`, AREAS.filter((a) => a.boss === m.id).length === 1 && AREAS.every((a) => !a.monsters.includes(m.id)));
  for (const a of AREAS.filter((x) => x.boss)) check(`area ${a.id}: its boss slot names a boss monster`, !!MONSTER_BY_ID[a.boss!]?.boss);
  check('boss UI: badges on the card and the area lists use the boss slot', /class="chip boss">Boss/.test(mainSrc) && /\.\.\.\(a\.boss \? \[a\.boss\] : \[\]\)/.test(mainSrc) && /\.chip\.boss/.test(read('index.html')));
  check('boss: the tick hands the active flag to the fight step', /advanceCharacter\(state, ch, dtMs, report, active\)/.test(read('src/core/tick.ts')) && /stepCharacter\(state, ch, dtMs, report, ctx\.active\)/.test(read('src/core/tick.ts')));
  // loot log (D37)
  {
    const g = armed();
    g.account.unlocks.push('auto_eat'); // D114: regeneration no longer keeps a character up for twenty minutes
    g.account.bank.cooked_shark = 1_000_000;
    g.characters[0].food = 'cooked_shark';
    startFight(g, 'c1', 't_goblin');
    run(g, 1_200_000);
    const lg = g.characters[0].lootLog;
    check('loot log: keeps only the newest LOOT_LOG_SIZE drops', lg.length === C.LOOT_LOG_SIZE);
    check('loot log: every entry names a real item and a positive quantity', lg.every((e) => !!ITEM_BY_ID[e.item] && e.qty > 0));
    check('loot log: a rare flag matches the drop table', lg.every((e) => e.rare === MONSTER_BY_ID.t_goblin.loot.some((d) => d.item === e.item && d.chance < C.RARE_DROP_CHANCE)));
    const sw = armed();
    sw.characters[0].loot = [];
    for (let i = 0; i < C.LOOT_SLOTS; i++) sw.characters[0].loot.push({ item: i === 0 ? 'coins' : `x${i}`, qty: 1 });
    const full = sw.characters[0].loot.length;
    startFight(sw, 'c1', 't_rat');
    sw.characters[0].loot = Array.from({ length: C.LOOT_SLOTS }, (_, i) => ({ item: ITEMS[i + 1].id, qty: 1 }));
    sw.characters[0].lootLog = [];
    const rr = run(sw, 120_000);
    check('loot log: a drop with no room is logged as lost and counted in the report', full === C.LOOT_SLOTS && sw.characters[0].lootLog.some((e) => e.lost) && Object.keys(rr.lost).length > 0);
    check('loot log: an entry that fits is not marked lost', g.characters[0].lootLog.every((e) => !e.lost));
  }
  // statistics (D40)
  {
    const g = armed();
    startFight(g, 'c1', 't_rat');
    const r = run(g, 600_000, 1000, true);
    const st = g.account.stats;
    const idle = armed();
    run(idle, 5000, 1000, false);
    check('stats: active time counts only active ticks', st.activeMs === 600_000 && idle.account.stats.activeMs === 0);
    check('stats: XP per skill adds up to the report', Object.entries(r.xp).every(([k, v]) => st.xp[k] === v) && (st.xp.attack ?? 0) > 0);
    const dead = armed();
    dead.characters[0].hp = 1;
    startFight(dead, 'c1', 't_rat');
    const rd = run(dead, 120_000, 1000, true);
    const full = armed();
    startFight(full, 'c1', 't_rat');
    full.characters[0].loot = Array.from({ length: C.LOOT_SLOTS }, (_, i) => ({ item: ITEMS[i + 1].id, qty: 1 }));
    const rl = run(full, 120_000, 1000, true);
    check('stats: deaths follow the report', rd.deaths > 0 && dead.account.stats.deaths === rd.deaths && st.deaths === r.deaths);
    check('stats: lost items follow the report', Object.keys(rl.lost).length > 0 && full.account.stats.itemsLost === Object.values(rl.lost).reduce((a, b) => a + b, 0));
    check('stats: coins from drops count', st.coinsEarned === (r.items.coins ?? 0) && st.coinsEarned > 0);
    const w = armed();
    w.account.bank.copper_ore = 1;
    startAction(w, 'c1', 'mine_copper');
    const rw = run(w, 60_000, 1000, false);
    check('stats: finished actions count, also with nobody playing', w.account.stats.actions === rw.completions && rw.completions > 0);
    const sold = armed();
    sold.account.bank.bones = 10;
    sellItem(sold, 'bones', 10);
    check('stats: selling counts as coins earned', sold.account.stats.coinsEarned === 10 * ITEM_BY_ID.bones.value);
    const shared = emptyReport();
    const s2 = armed();
    startAction(s2, 'c1', 'mine_copper');
    tick(s2, 10_000, { active: false }, shared);
    tick(s2, 10_000, { active: false }, shared);
    check('stats: a report reused across ticks is not counted twice', s2.account.stats.actions === shared.completions);
    const old = JSON.parse(serialize(newGame(T0)));
    old.version = 8;
    old.characters[0].skillXp.mining = 500;
    delete old.account.stats;
    const mig = deserialize(JSON.stringify(old));
    check('stats: a version-8 save starts its XP totals from the characters, hitpoints start excluded', mig.account.stats.xp.mining === 500 && !mig.account.stats.xp.hitpoints && mig.account.stats.deaths === 0);
  }
  check('stats UI: the page is in the panel, has a shortcut key and is drawn', navPages().includes(STATS_PAGE) && shortcutKey(STATS_PAGE) === 7 && /page === STATS_PAGE\) renderStatsPage\(\)/.test(mainSrc) && /\(1 Bank, 2 Equipment, 3 Goals, 4 Adventure, 5 Settings, 6 Shop, 7 Statistics\)/.test(read('README.md')));
  // sure hit above defence (D43, P33)
  {
    const h = armed();
    const ch = h.characters[0];
    const acc = accuracyRating(ch);
    check('hit: accuracy above the defence rating is a sure hit', playerHitChance(ch, acc - 1) === 1 && playerHitChance(ch, 0) === 1);
    check('hit: equal ratings are not a sure hit, and the ratio applies below', playerHitChance(ch, acc) === 0.5 && Math.abs(playerHitChance(ch, acc + 3) - acc / (2 * acc + 3)) < 1e-12);
    (MONSTER_BY_ID as Record<string, (typeof MONSTERS)[number]>).t_weak = { ...MONSTER_BY_ID.t_rat, id: 't_weak', name: 't_weak', defence: acc - 1, hitpoints: 1000, maxHit: 1, accuracy: 0 };
    h.characters[0].combat = { monsterId: 't_weak', monsterHp: 1000, playerMs: 100, monsterMs: 999999, respawnMs: 0, powerStrike: false, stagger: 0, special: null, effects: [] };
    run(h, 60_000, 1000, false);
    check('hit: a weak monster is never missed over a long fight', !h.characters[0].log.some((l) => l.startsWith('You miss')) && h.characters[0].combat!.monsterHp < 1000);
    check('hit: expected damage per second uses the sure hit', Math.abs(playerDps(ch, MONSTER_BY_ID.t_weak) - averageHit(playerMaxHit(ch)) / (playerAttackMs(ch) / 1000)) < 1e-9);
    delete (MONSTER_BY_ID as Record<string, unknown>).t_weak;
    check('hit: the monster is not given the sure hit', hitChance(MONSTER_BY_ID.t_rat.accuracy, 1) === MONSTER_BY_ID.t_rat.accuracy / (MONSTER_BY_ID.t_rat.accuracy + 1));
  }
  check('hit: the Adventure page shows the sure-hit chance', /Math\.round\(100 \* playerHitChance\(ch, mo\.defence\)\)/.test(mainSrc));
  check('fight cards: no damage per second rows, they do not help judge difficulty (D45)', !/Damage\/s/.test(mainSrc) && /\$\{matchupRows\(ch, mo\)\}<\/dl>/.test(mainSrc));
  // fight view (D42)
  {
    const lg = armed();
    startFight(lg, 'c1', 't_rat');
    lg.characters[0].log = [];
    lg.characters[0].combat!.monsterHp = 1;
    run(lg, 120_000, 1000, true);
    check('fight log: kill loot is not written to the log', lg.characters[0].log.every((l) => !l.startsWith('Loot:')) && lg.characters[0].lootLog.length > 0);
    check('fight view: gear in the hero box, picker shared with the Equipment page, collapsible drops', /class="slotgrid compact">\$\{gear\.grid\}/.test(mainSrc) && /gearHtml\(ch, true\)/.test(mainSrc) && /gearHtml\(ch, false\)/.test(mainSrc) && /<details id="dropdet"\$\{dropsOpen \? ' open' : ''\}><summary>Recent drops<\/summary>/.test(mainSrc) && /id === 'dropdet'\) dropsOpen/.test(mainSrc));
  }
  // food and auto-eat (D34)
  {
    const g = armed();
    const ch = g.characters[0];
    ch.hp = 5;
    check('food: eating with no food chosen is refused', !eat(g, 'c1').ok);
    check('food: only food can be chosen', !setFood(g, 'c1', 'bones').ok && setFood(g, 'c1', 'bread').ok && ch.food === 'bread');
    check('food: no food in the Bank is refused', !eat(g, 'c1').ok);
    g.account.bank.bread = 3;
    check('food: eating heals and takes one from the Bank', eat(g, 'c1').ok && ch.hp === 5 + ITEM_BY_ID.bread.food!.heal && g.account.bank.bread === 2);
    ch.hp = maxHp(ch);
    check('food: eating at full hit points is refused and costs nothing', !eat(g, 'c1').ok && g.account.bank.bread === 2);
    ch.hp = maxHp(ch) - 1;
    eat(g, 'c1');
    check('food: healing stops at the maximum', ch.hp === maxHp(ch));
    check('food: every food has a heal and a value, and it is dropped by a monster or cooked', ITEMS.filter((i) => i.food).length === 22 && ITEMS.filter((i) => i.food).every((i) => i.food!.heal > 0 && (MONSTERS.some((m) => m.loot.some((d) => d.item === i.id)) || ACTIONS.some((x) => x.skill === 'cooking' && x.outputs.some((o) => o.item === i.id)))));
    // auto-eat only once bought, only below the threshold
    const mk = (own: boolean) => {
      const h = armed();
      h.account.bank.bread = 50;
      h.characters[0].food = 'bread';
      if (own) h.account.unlocks.push('auto_eat');
      h.characters[0].combat = { monsterId: 't_rat', monsterHp: 99, playerMs: 99999, monsterMs: 1, respawnMs: 0, powerStrike: false, stagger: 0, special: null, effects: [] };
      h.characters[0].hp = maxHp(h.characters[0]);
      return h;
    };
    const lock = mk(false);
    lock.characters[0].hp = 3;
    run(lock, 60_000);
    check('auto-eat: not eating before it is bought', lock.account.bank.bread === 50);
    const own = mk(true);
    own.characters[0].hp = Math.ceil((maxHp(own.characters[0]) * C.AUTO_EAT_PERCENT) / 100);
    run(own, 60_000);
    check('auto-eat: eats once hit points fall below the threshold', own.account.bank.bread < 50);
    const full = mk(true);
    run(full, 5000);
    check('auto-eat: does not eat while above the threshold', full.account.bank.bread === 50);
    const dry = mk(true);
    dry.account.bank.bread = 0;
    dry.characters[0].hp = 3;
    run(dry, 3000);
    check('auto-eat: an empty Bank eats nothing and does not break the fight', (dry.account.bank.bread ?? 0) === 0);
    check('auto-eat: a Shop row sells it', UNLOCK_BY_ID.auto_eat?.autoEat === true && autoEatUnlocked(own) && !autoEatUnlocked(lock));
  }
  // character management (D35)
  {
    const g = newGame(0);
    check('characters: an empty or blank name is refused', !createCharacter(g, '   ').ok && !renameCharacter(g, 'c1', '').ok);
    check('characters: a name over the limit is refused', !renameCharacter(g, 'c1', 'x'.repeat(C.NAME_MAX_LENGTH + 1)).ok && renameCharacter(g, 'c1', 'x'.repeat(C.NAME_MAX_LENGTH)).ok);
    check('characters: names are trimmed', renameCharacter(g, 'c1', '  Ada   Lee ').ok && g.characters[0].name === 'Ada Lee');
    check('characters: the last character cannot be deleted', !deleteCharacter(g, 'c1', 'Ada Lee').ok && g.characters.length === 1);
    createCharacter(g, 'Bob');
    check('characters: delete needs the exact name', !deleteCharacter(g, 'c2', 'bob').ok && g.characters.length === 2);
    check('characters: delete removes only that character', deleteCharacter(g, 'c1', 'Ada Lee').ok && g.characters.length === 1 && g.characters[0].name === 'Bob');
    createCharacter(g, 'Cy');
    check('characters: a new id never repeats an id in use', new Set(g.characters.map((c) => c.id)).size === 2);
    check('characters: unknown id is refused', !renameCharacter(g, 'zz', 'A').ok && !deleteCharacter(g, 'zz', 'A').ok);
  }
  // a fight kills monsters, gives XP and drops, and the monster hits back
  const f = armed();
  startFight(f, 'c1', 't_rat');
  const rep = run(f, 600_000);
  const kills = rep.kills.t_rat ?? 0;
  check('combat: monsters die', kills > 20, `${kills} kills in 10 minutes`);
  check('combat: each kill gives the monster XP to Attack, Strength and Defence', f.characters[0].skillXp.attack === kills * killXp(MONSTER_BY_ID.t_rat) && f.characters[0].skillXp.strength === kills * killXp(MONSTER_BY_ID.t_rat) && f.characters[0].skillXp.defence === kills * killXp(MONSTER_BY_ID.t_rat));
  check('combat: each kill gives a third of the XP to Hitpoints', f.characters[0].skillXp.hitpoints === totalXpForLevel(C.START_HITPOINTS_LEVEL) + kills * Math.floor(killXp(MONSTER_BY_ID.t_rat) / 3));
  check('combat: a certain drop arrives in the loot window once per kill, not in the bank', f.characters[0].loot.find((l) => l.item === 'bones')?.qty === kills && !f.account.bank.bones);
  check('loot: one slot per item type however many there are', new Set(f.characters[0].loot.map((l) => l.item)).size === f.characters[0].loot.length && f.characters[0].loot.length <= 4 && (f.characters[0].loot.find((l) => l.item === 'bones')?.qty ?? 0) > 20);
  {
    // collecting moves everything to the bank and empties the window
    const c = armed(1);
    startFight(c, 'c1', 't_rat');
    run(c, 120_000);
    const before = c.characters[0].loot.map((l) => [l.item, l.qty] as const);
    check('loot: the window has something to collect', before.length > 0);
    check('loot: collecting with nothing in the window is refused', !collectLoot(newGame(T0), 'c1').ok);
    check('loot: collecting moves every stack to the bank and empties the window', collectLoot(c, 'c1').ok && c.characters[0].loot.length === 0 && before.every(([i, q]) => bankCount(c, i) === q), JSON.stringify(c.account.bank));
    check('loot: the fight goes on after collecting', c.characters[0].combat !== null);
    // stopping the fight loses what was not collected
    const st = armed(2);
    startFight(st, 'c1', 't_rat');
    run(st, 60_000);
    check('loot: there is loot to lose before stopping', st.characters[0].loot.length > 0);
    stopAction(st, 'c1');
    check('loot: stopping a fight loses the uncollected loot (nothing reaches the bank)', st.characters[0].loot.length === 0 && !st.account.bank.bones && !st.account.bank.coins);
    // starting a skill action ends the fight and loses it too
    const sa = armed(3);
    startFight(sa, 'c1', 't_rat');
    run(sa, 60_000);
    startAction(sa, 'c1', 'chop_normal_tree');
    check('loot: starting a skill action ends the fight and loses the loot', sa.characters[0].combat === null && sa.characters[0].loot.length === 0 && !sa.account.bank.bones);
    // switching enemy keeps the window
    const sw = armed(4);
    startFight(sw, 'c1', 't_rat');
    run(sw, 60_000);
    const held = JSON.stringify(sw.characters[0].loot);
    startFight(sw, 'c1', 't_goblin');
    check('loot: switching enemy keeps the loot window', JSON.stringify(sw.characters[0].loot) === held && held !== '[]');
    // defeat ends the fight and loses it
    const df = armed(5);
    startFight(df, 'c1', 't_rat');
    run(df, 30_000);
    df.characters[0].hp = 1;
    startFight(df, 'c1', 't_goblin');
    df.characters[0].combat!.monsterHp = 1e9;
    df.characters[0].loot = [{ item: 'bones', qty: 5 }];
    const dd = emptyReport();
    for (let t = 0; t < 600_000 && dd.deaths === 0; t += 1000) tick(df, 1000, { active: false }, dd);
    check('loot: a defeat loses the uncollected loot', dd.deaths === 1 && df.characters[0].loot.length === 0);
  }
  {
    // the window holds at most LOOT_SLOTS item types; more are lost and counted
    const ids = Array.from({ length: C.LOOT_SLOTS + 5 }, (_, i) => `test_item_${i}`);
    for (const id of ids) ITEM_BY_ID[id] = { id, name: id, tag: 'Test', description: 'x', value: 0 };
    MONSTER_BY_ID.test_many = { id: 'test_many', name: 'Many', hitpoints: 1, accuracy: 1, defence: 1, maxHit: 1, attackSeconds: 3, weakness: 'stab', attack: 'slash', xp: 0, loot: ids.map((item) => ({ item, chance: 1, min: 3, max: 3 })) };
    const big = armed(6);
    startFight(big, 'c1', 'test_many');
    const br = run(big, 20_000);
    const w = big.characters[0].loot;
    check('loot: the window never holds more than LOOT_SLOTS item types', w.length === C.LOOT_SLOTS);
    check('loot: stacks keep growing in a full window and extra item types are lost and counted', w.every((l) => l.qty >= 3) && Object.keys(br.lost).length === 5);
    // a monster with an empty loot table works and drops nothing
    MONSTER_BY_ID.test_empty = { id: 'test_empty', name: 'Empty', hitpoints: 1, accuracy: 1, defence: 1, maxHit: 1, attackSeconds: 3, weakness: 'stab', attack: 'slash', xp: 0, loot: [] };
    const em = armed(7);
    startFight(em, 'c1', 'test_empty');
    const er = run(em, 60_000);
    check('loot: a monster with an empty loot table can be killed and drops nothing', (er.kills.test_empty ?? 0) > 0 && em.characters[0].loot.length === 0);
    delete MONSTER_BY_ID.test_many;
    delete MONSTER_BY_ID.test_empty;
    for (const id of ids) delete ITEM_BY_ID[id];
  }
  for (const m of MONSTERS) check(`monster ${m.id} has a loot table (may be empty) (D21)`, Array.isArray(m.loot));
  {
    const bq = newGame(T0);
    bq.account.bank.iron_ore = 7;
    check('bank query: bankCount reads the shared bank', bankCount(bq, 'iron_ore') === 7 && bankCount(bq, 'coal') === 0);
  }
  const hurt = armed(3);
  startFight(hurt, 'c1', 't_goblin');
  run(hurt, 120_000);
  check('combat: the monster hits back', hurt.characters[0].log.some((l) => l.includes('hits you')) || hurt.characters[0].hp < maxHp(hurt.characters[0]) || hurt.characters[0].regenMs > 0);
  check('combat: the fight log keeps at most COMBAT_LOG_LINES lines', f.characters[0].log.length > 0 && f.characters[0].log.length <= C.COMBAT_LOG_LINES);

  // defeat ends the fight and restores hit points
  const d = armed();
  startFight(d, 'c1', 't_goblin');
  d.characters[0].hp = 1;
  d.characters[0].combat!.monsterHp = 1e9;
  const dr = emptyReport();
  for (let t = 0; t < 600_000 && dr.deaths === 0; t += 1000) tick(d, 1000, { active: false }, dr);
  check('combat: defeat ends the fight, restores hit points and is counted', dr.deaths === 1 && d.characters[0].combat === null && d.characters[0].hp === maxHp(d.characters[0]), `deaths ${dr.deaths}`);

  // regeneration
  const r = newGame(T0);
  r.characters[0].hp = 10;
  run(r, C.REGEN_INTERVAL_SECONDS * 1000, 1000);
  check('regeneration: REGEN_FRACTION of maximum hit points (rounded up) every REGEN_INTERVAL_SECONDS', r.characters[0].hp === 10 + Math.ceil(maxHp(r.characters[0]) * C.REGEN_FRACTION), `hp ${r.characters[0].hp}`);

  // idle invariant (D4): ordinary monsters are beatable idle from level 1 with a Bronze Sword
  // D4, D44: the idle promise per area. A character just able to enter an area (bronze sword, no armor) beats that area's weakest
  // monster idle; at level 70 every monster, the strongest of each area included, is beaten idle.
  // D114: regeneration is 1% every 10 s now, far too slow to carry a fight, so the idle promise is kept the way the
  // game means it to be kept — with food in the slot and auto-eat bought, the tools an idle player has.
  const withLevel = (seed: number, L: number) => {
    const g = armed(seed);
    const ch = g.characters[0];
    for (const k of ['attack', 'strength', 'defence']) ch.skillXp[k] = totalXpForLevel(L);
    ch.skillXp.hitpoints = totalXpForLevel(Math.max(10, L));
    ch.hp = maxHp(ch);
    g.account.unlocks.push('auto_eat');
    g.account.bank.cooked_shark = 1_000_000;
    ch.food = 'cooked_shark';
    return g;
  };
  const atGate = (seed: number, gate: number) => { for (let L = 1; ; L++) { const g = withLevel(seed, L); if (combatLevel(g.characters[0]) >= gate) return g; } };
  for (const a of AREAS) {
    let defeats = 0;
    let kills = 0;
    for (let seed = 1; seed <= 5; seed++) {
      const g = atGate(seed, a.requiredCombatLevel);
      startFight(g, 'c1', a.monsters[0]);
      const r = run(g, 3600_000);
      defeats += r.deaths;
      kills += r.kills[a.monsters[0]] ?? 0;
    }
    check(`idle: ${a.id}: its weakest monster never defeats a character at the area's level in an hour (D4)`, defeats === 0 && kills > 0, `${defeats} defeats, ${kills} kills`);
  }
  let idleDefeats = 0;
  let idleKills = 0;
  // D106: a monster that can put an effect on you is fought the way idle play has to answer one, with food and auto-eat.
  const fed = (g: GameState) => { g.account.unlocks.push('auto_eat'); g.account.bank.cooked_shark = 100_000; g.characters[0].food = 'cooked_shark'; return g; };
  for (const m of MONSTERS) for (let seed = 1; seed <= 3; seed++) {
    const g = withLevel(seed, 70);
    if (m.effect) fed(g);
    startFight(g, 'c1', m.id);
    const r = run(g, 3600_000);
    idleDefeats += r.deaths;
    idleKills += r.kills[m.id] ?? 0;
  }
  check('idle: every monster, the strongest of each area included, is beaten idle by a level 70 character with a Bronze Sword (D4)', idleDefeats === 0 && idleKills > MONSTERS.length * 3, `${idleDefeats} defeats, ${idleKills} kills`);

  // the result must not depend on the tick size: small ticks (browser) and 1 s ticks (offline) agree exactly
  const small = armed(9);
  const big = armed(9);
  startFight(small, 'c1', 't_goblin');
  startFight(big, 'c1', 't_goblin');
  run(small, 3600_000, 50);
  run(big, 3600_000, 1000);
  check('combat: 50 ms ticks and 1 s ticks give exactly the same hour of fighting', JSON.stringify([small.characters, small.account.bank, small.rng]) === JSON.stringify([big.characters, big.account.bank, big.rng]));

  // active abilities (D7, D9, D14)
  const a = armed();
  startFight(a, 'c1', 't_goblin');
  check('abilities: refused without an active session', !useAbility(a, 'c1', 'power_strike', false).ok && !a.characters[0].combat!.powerStrike);
  check('abilities: refused outside a fight', !useAbility(armed(), 'c1', 'power_strike', true).ok);
  check('abilities: Power Strike arms the next attack', useAbility(a, 'c1', 'power_strike', true).ok && a.characters[0].combat!.powerStrike);
  check('abilities: cooldown blocks a second use', !useAbility(a, 'c1', 'power_strike', true).ok);
  let staggered = false, overMax = false;
  for (let t = 0; t < 300_000 && !staggered; t += 100) {
    if (a.characters[0].combat && !a.characters[0].combat.powerStrike && (a.characters[0].abilityCdMs.power_strike ?? 0) <= 0) useAbility(a, 'c1', 'power_strike', true);
    tick(a, 100, { active: true });
    for (const l of a.characters[0].log.filter((x) => x.startsWith('Power Strike! The '))) {
      const dmg = Number(/for (\d+)\./.exec(l)![1]);
      staggered = true;
      if (dmg > playerMaxHit(a.characters[0])) overMax = true;
    }
  }
  check('abilities (D99): a Power Strike that lands says the monster staggers and does no more than a normal hit', staggered && !overMax);
  { // D99: a landed Power Strike pushes the monster's next two attacks back, one delay at a time
    const g = armed();
    g.characters[0].skillXp.hitpoints = totalXpForLevel(99);
    g.characters[0].hp = maxHp(g.characters[0]);
    startFight(g, 'c1', 't_rat');
    const c = g.characters[0].combat!;
    c.monsterHp = 1_000_000;
    const last = () => g.characters[0].log[g.characters[0].log.length - 1] ?? '';
    const base = Math.round(MONSTER_BY_ID.t_rat.attackSeconds * 1000);
    let landed = false, misses = 0, delayedAgain = false;
    for (let t = 0; t < 400_000 && !delayedAgain; t += 1) {
      if (!c.powerStrike && !landed && (g.characters[0].abilityCdMs.power_strike ?? 0) <= 0) useAbility(g, 'c1', 'power_strike', true);
      const armedBefore = c.powerStrike;
      tick(g, 1, { active: true });
      if (!landed && armedBefore && !c.powerStrike && last().startsWith('You miss')) misses += 1;
      if (!landed && last().startsWith('Power Strike! The ')) {
        landed = true;
        check('abilities (D99): the landed strike delays the monster at once and still owes one delay', c.stagger === 1 && c.monsterMs >= C.STAGGER_DELAY_MS - 1, `${c.stagger} ${c.monsterMs}`);
      } else if (landed && c.stagger === 0 && c.monsterMs > base) {
        delayedAgain = true;
        check('abilities (D99): the monster\'s attack after that one is delayed too, then the stagger is spent', c.monsterMs >= base + C.STAGGER_DELAY_MS - 1, String(c.monsterMs));
      }
    }
    check('abilities (D99): both delays were used and the stagger is spent', landed && delayedAgain && c.stagger === 0);
  }
  { // D99: a swing that misses wastes the ability, and nothing is staggered
    const g = armed();
    g.characters[0].skillXp.hitpoints = totalXpForLevel(99);
    g.characters[0].hp = maxHp(g.characters[0]);
    startFight(g, 'c1', 't_wall');
    const c = g.characters[0].combat!;
    useAbility(g, 'c1', 'power_strike', true);
    let missed = false;
    for (let t = 0; t < 60_000 && !missed; t += 1) {
      tick(g, 1, { active: true });
      missed = (g.characters[0].log[g.characters[0].log.length - 1] ?? '').startsWith('You miss');
    }
    check('abilities (D99): a Power Strike that misses is wasted and staggers nothing', missed && !c.powerStrike && c.stagger === 0 && c.monsterMs <= Math.round(MONSTER_BY_ID.t_wall.attackSeconds * 1000));
  }
  const w = armed();
  startFight(w, 'c1', 't_goblin');
  w.characters[0].combat!.monsterHp = 1e9;
  w.characters[0].hp = 10;
  w.characters[0].skillXp.attack = totalXpForLevel(5);
  useAbility(w, 'c1', 'second_wind', true);
  check('abilities (D99): Second Wind heals 15% of maximum hit points at once', w.characters[0].hp === 10 + Math.ceil(maxHp(w.characters[0]) * 0.15) && ABILITY_BY_ID.second_wind.amount === 0.15);
  const off = armed();
  startFight(off, 'c1', 't_goblin');
  catchUp(off, T0 + 3600_000);
  check('abilities: offline catch-up never arms an ability', !off.characters[0].combat?.powerStrike && Object.keys(off.characters[0].abilityCdMs).length === 0);

  // starting an action stops the fight and the other way round (one thing at a time)
  const o = armed();
  startFight(o, 'c1', 't_rat');
  startAction(o, 'c1', chop.id);
  check('one thing at a time: a skill action ends the fight', o.characters[0].combat === null && o.characters[0].action !== null);
  startFight(o, 'c1', 't_rat');
  check('one thing at a time: a fight ends the skill action', o.characters[0].action === null && o.characters[0].combat !== null);
  stopAction(o, 'c1');
  check('one thing at a time: stop ends a fight', o.characters[0].combat === null);
}

// 9i. A version-1 save (before combat) loads and plays (D14).
{
  const v1 = JSON.parse(serialize(newGame(T0)));
  v1.version = 1;
  for (const ch of v1.characters) {
    for (const k of ['equipment', 'combat', 'hp', 'regenMs', 'abilityCdMs', 'log']) delete ch[k];
    for (const k of ['attack', 'strength', 'defence', 'hitpoints']) delete ch.skillXp[k];
  }
  const up = deserialize(JSON.stringify(v1));
  check('save: a version-1 save migrates to the current version', up.version === C.SAVE_VERSION);
  const ch = up.characters[0];
  check('save: migrated characters have combat state', ch.hp === maxHp(ch) && ch.equipment.weapon === null && ch.combat === null && skillLevel(ch, 'hitpoints') === C.START_HITPOINTS_LEVEL);
  startFight(up, 'c1', 't_rat');
  tick(up, 60_000, { active: false });
  check('save: a migrated save can fight', up.characters[0].log.length > 0);
  {
    // a version-2 save (single armor slot) migrates to the full slot list and loses nothing (D20)
    const v2 = JSON.parse(serialize(newGame(T0)));
    v2.version = 2;
    v2.account.bank.iron_sword = 1;
    v2.characters[0].equipment = { weapon: 'bronze_sword', armor: 'iron_sword' };
    const m3 = deserialize(JSON.stringify(v2));
    check('save: a version-2 save gains every equipment slot', Object.keys(m3.characters[0].equipment).join() === EQUIPMENT_SLOTS.join() && m3.version === C.SAVE_VERSION);
    const v3 = JSON.parse(serialize(newGame(T0)));
    v3.version = 3;
    for (const ch of v3.characters) delete ch.loot;
    check('save: a version-3 save gains an empty loot window', deserialize(JSON.stringify(v3)).characters.every((ch) => Array.isArray(ch.loot) && ch.loot.length === 0));
    check('save: migrating keeps the worn weapon and returns anything from the old armor slot to the bank', m3.characters[0].equipment.weapon === 'bronze_sword' && m3.account.bank.iron_sword === 2);
  }
}


// 10. Notices, rates, milestones, settings, fonts and the smoke test (D22)
{
  const ui = read('src/ui/main.ts');
  const T = 1_700_000_000_000;
  // a level-up raises a level notice and an unlock notice
  const lv = newGame(T);
  lv.characters[0].skillXp.woodcutting = totalXpForLevel(10) - 5;
  startAction(lv, 'c1', 'chop_normal_tree');
  const lr = tick(lv, 3000, { active: false });
  check('notices: reaching a level raises a level notice', lr.events.some((e) => e.kind === 'level' && e.text.includes('Woodcutting level 10') && e.page === 'woodcutting'), JSON.stringify(lr.events));
  check('notices: a level that unlocks an action raises an unlock notice', lr.events.some((e) => e.kind === 'unlock' && e.text.includes('Oak Tree')), JSON.stringify(lr.events));
  check('notices: a tick with no level change raises none', tick(lv, 100, { active: false }).events.length === 0);
  // rare drops: every Bronze Sword drop (chance below RARE_DROP_CHANCE) raises exactly one notice
  const rg = newGame(T, 5);
  rg.account.bank.bronze_sword = 1;
  equip(rg, 'c1', 'bronze_sword');
  rg.account.unlocks.push('auto_eat'); // D114: forty hours of fighting needs food, not regeneration
  rg.account.bank.cooked_shark = 1_000_000;
  rg.characters[0].food = 'cooked_shark';
  startFight(rg, 'c1', 't_goblin');
  const rr = emptyReport();
  for (let t = 0; t < 40 * 3600_000; t += 1000) tick(rg, 1000, { active: false }, rr);
  const rareCount = rr.events.filter((e) => e.kind === 'rare').length;
  check('notices: each rare drop raises one notice', rareCount > 0 && rareCount === Math.min(C.EVENT_LIMIT - rr.events.filter((e) => e.kind !== 'rare').length, rr.items.bronze_sword ?? 0), `rare ${rareCount}, swords ${rr.items.bronze_sword}`);
  check('notices: a report never keeps more than EVENT_LIMIT', rr.events.length <= C.EVENT_LIMIT && rr.events.length === C.EVENT_LIMIT, `${rr.events.length}`);
  const small: GameEvent[] = [];
  for (let i = 0; i < C.EVENT_LIMIT + 5; i++) pushEvent(small, { kind: 'level', character: 'c1', text: 'x', page: 'mining' });
  check('notices: pushEvent stops at EVENT_LIMIT', small.length === C.EVENT_LIMIT);
  check('notices: common drops (chance at or above RARE_DROP_CHANCE) raise no notice', MONSTERS.flatMap((m) => m.loot).filter((d) => d.chance >= C.RARE_DROP_CHANCE).length > 0 && !rr.events.some((e) => e.kind === 'rare' && /Bones|Coins/.test(e.text)));

  // XP rate helpers
  check('rate: XP per hour from two samples a minute apart', xpPerHour([{ t: 0, xp: 0 }, { t: 60_000, xp: 100 }], 60_000, 300_000) === 6000);
  check('rate: samples older than the window are ignored', xpPerHour([{ t: 0, xp: 0 }, { t: 400_000, xp: 100 }, { t: 460_000, xp: 200 }], 460_000, 300_000) === 6000);
  check('rate: fewer than two samples give zero', xpPerHour([{ t: 0, xp: 5 }], 0, 300_000) === 0);
  check('rate: seconds to go is XP left over XP per second, null when not earning', secondsToGo(50, 3600) === 50 && secondsToGo(50, 0) === null);
  check('rate: durations read as seconds, minutes, hours', formatDuration(45) === '45 s' && formatDuration(38 * 60) === '38 min' && formatDuration(125 * 60) === '2 h 5 min');

  // milestones
  for (const sk of SKILLS.filter((x) => x.kind !== 'combat')) {
    const list = milestones(sk.id);
    check(`milestones: ${sk.id} lists every action in level order`, list.length === ACTIONS.filter((a) => a.skill === sk.id).length && list.every((m, i) => i === 0 || list[i - 1].level <= m.level));
  }
  check('milestones: the next one is the first above the level', nextMilestone('mining', 1)?.level === 15 && nextMilestone('mining', 15)?.level === 20 && nextMilestone('mining', 20)?.level === 28 && nextMilestone('mining', 28)?.level === 30 && nextMilestone('mining', 30)?.level === 35 && nextMilestone('mining', 35)?.level === 40 && nextMilestone('mining', 40)?.level === 50 && nextMilestone('mining', 50)?.level === 64 && nextMilestone('mining', 88) === null);
  check('milestones: each combat skill says what a level does, with the real numbers', SKILLS.filter((x) => x.kind === 'combat').every((x) => !!COMBAT_EFFECT[x.id]) && COMBAT_EFFECT.hitpoints.includes(String(C.HP_PER_LEVEL)) && COMBAT_EFFECT.strength.includes(String(C.STRENGTH_PER_MAX_HIT)) && COMBAT_EFFECT.attack.includes(String(C.ACCURACY_PAD)));
  check('milestones: SKILLS.md describes the Milestones panel and the combat effects', /^## Milestones/m.test(skillsDoc) && skillsDoc.includes('Hitpoints adds 5 maximum hit points per level'));

  // settings and wiring (the lines that apply each rule)
  check('settings: the browser settings sit beside the save, under their own key', settingsKeyFor(C.SAVE_KEY) === `${C.SAVE_KEY}-settings` && settingsKeyFor(C.DEV_SAVE_KEY) !== settingsKeyFor(C.SAVE_KEY));
  check('settings: the Settings page is in the panel and rendered', navPages().includes('settings') && /else if \(page === SETTINGS_PAGE\) renderSettingsPage\(\)/.test(ui));
  check('settings: reset needs RESET typed', /t\.id === 'reset' && \(document\.getElementById\('reset-word'\) as HTMLInputElement \| null\)\?\.value === 'RESET'/.test(ui) && /placeholder="RESET"/.test(ui));
  check('settings: export and import live on the Settings page, not the Bank', /id="export"/.test(ui.slice(ui.indexOf('function renderSettingsPage'), ui.indexOf('// ---------- Bank')))  && !/id="export"/.test(ui.slice(ui.indexOf('function renderBankPage'), ui.indexOf('// ---------- Adventure'))));
  check('settings: the loot-loss question can be turned off', /!settings\.confirms \|\| !ch\.combat/.test(ui) && /saveSettings\(settingsKey, settings\)/.test(ui));
  check('notices: pop-ups expire after TOAST_SECONDS and respect the setting', /nowMs - n\.at < TOAST_SECONDS \* 1000/.test(ui) && /if \(popup && settings\.toasts\) toasts\.push\(n\)/.test(ui));
  check('notices: the bell menu keeps NOTICE_HISTORY notices', /notes\.length > NOTICE_HISTORY\) notes\.pop\(\)/.test(ui) && /id="bell"/.test(read('index.html')) && /id="toasts"/.test(read('index.html')));
  check('autosave: the game saves every AUTOSAVE_SECONDS', /now - lastSaveMs > AUTOSAVE_SECONDS \* 1000/.test(ui));
  check('notices: the UI feeds both live ticks and catch-up into the notices', /addEvents\(tick\(state, dt/.test(ui) && /addEvents\(catchUp\(state, now\)\.report\.events\)/.test(ui));
  check('skill page: XP per hour is measured over XP_RATE_WINDOW_SECONDS', /xpPerHour\(samples\[`\$\{ch\.id\}:\$\{s\.id\}`\] \?\? \[\], nowMs, XP_RATE_WINDOW_SECONDS \* 1000\)/.test(ui));
  check('skill page: a locked card shows the name of the action where it used to say Locked, then its level and XP (D85)', /<div class="card locked">\$\{iconHtml\(ACTION_ICON\[a\.id\] \?\? ITEM_ICON\[a\.outputs\[0\]\?\.item \?\? ''\], a\.name, 84, true\)\}<span class="name">\$\{a\.name\}<\/span><span class="chip level">Level \$\{a\.level\}<\/span><span class="dim small">\$\{a\.xp\} XP<\/span>/.test(ui) && !/<span class="name">Locked<\/span>/.test(ui));
  check('Bank panel and item card (D85): "Comes from" is grouped under one expandable line per skill and one for monsters, plainly listed when there are three sources or fewer', /function sourcesHtml\(src: string\[\]\): string/.test(ui) && /if \(src\.length <= 3\) return src\.join\('<br>'\);/.test(ui) && /<details class="srcgroup"><summary>\$\{g\} /.test(ui) && /'Monsters'/.test(ui) && (ui.match(/row\('Comes from', sourcesHtml\(src\)\)/g) ?? []).length === 2);
  check('Equipment page (D85): a food cell above and right of the head and an arrows cell right of the amulet, each showing what is chosen and opening its tab, with their own empty icons', EQUIPMENT_EXTRAS['0,2'] === 'food' && EQUIPMENT_EXTRAS['1,2'] === 'ammo' && EQUIPMENT_LAYOUT[0][2] === null && EQUIPMENT_LAYOUT[1][2] === null && EQUIPMENT_LAYOUT[1][1] === 'amulet' && /data-etab="\$\{tab\}" data-extra="\$\{kind\}"/.test(ui) && /const tab = kind === 'food' \? 'food' : 'supplies';/.test(ui) && /const id = kind === 'food' \? ch\.food : ch\.ammo;/.test(ui) && ['food', 'ammo'].every((k) => SLOT_ICON[k] === `slot_${k}` && existsSync(join(ROOT, 'src/assets/icons', `slot_${k}.png`))));
  check('skill page: the empty line above pages is hidden', /#notice:empty \{ display: none; \}/.test(read('index.html')));
  check('developer panel: starts folded in a tab', /el\.className = 'closed'/.test(read('src/ui/dev.ts')) && /#dev\.closed #dev-body \{ display: none; \}/.test(read('index.html')));

  // fonts: every face in index.html is a file the build copies, and the file exists in the package
  const html = read('index.html');
  const build = read('tools/build.ts');
  const faces = [...html.matchAll(/url\(\.\/fonts\/([\w.-]+\.woff2)\)/g)].map((m) => m[1]);
  check('fonts: four faces are declared', faces.length === 4, faces.join());
  for (const f of faces) check(`fonts: ${f} is copied by the build and exists in node_modules`, build.includes(`'${f}'`) && existsSync(join(ROOT, 'node_modules/@fontsource', f.startsWith('cinzel') ? 'cinzel' : 'eb-garamond', 'files', f)));
  check('fonts: the licence files are copied beside them', /LICENSE-\$\{pkg\}\.txt/.test(build));

  // the smoke test is part of the gate
  check('smoke test: npm run smoke exists and the tool is present', /"smoke":/.test(read('package.json')) && existsSync(join(ROOT, 'tools/smoke.ts')));
  for (const wf of ['.github/workflows/dev.yml', '.github/workflows/release.yml']) check(`smoke test: ${wf} runs it after the build`, /npm run build\n\s+- run: npm run smoke/.test(read(wf)));
  check('smoke test: CLAUDE.md documents the command', read('CLAUDE.md').includes('`npm run smoke`'));
}

// 11. Away report, character chips, item card (D23)
{
  const ui = read('src/ui/main.ts');
  const T = 1_700_000_000_000;
  const itemsDoc = read('ITEMS.md');
  const itemRows = tableUnder(itemsDoc, 'Item list');
  for (const it of ITEMS) {
    check(`item ${it.id} has a description that matches ITEMS.md`, it.description.length > 10 && itemRows.find((r) => r[0] === it.id)?.[4] === it.description);
  }
  check('item card: sources are read from the tables (actions and monster drops)', itemSources('copper_ore').includes('Mining: Copper Ore') && itemSources('bones').includes('Rat drop (100%)') && itemSources('bronze_sword').includes('Farm Hand drop (4%)') && itemSources('bronze_sword').includes('Smithing: Bronze Sword'), JSON.stringify([itemSources('bones'), itemSources('bronze_sword')]));
  check('item card: uses are read from the tables (crafting inputs, the slot an item is worn in)', itemUses('copper_ore').includes('Smithing: Bronze Bar') && itemUses('bronze_sword').includes('Worn in the weapon slot') && itemUses('bones').join() === 'Prayer: Bury Bones');
  check('item card: Bank tiles open the fly-in (D80) and loot cells open the card; the card has a Wear button and closes on Escape', /data-pick="\$\{i\.id\}"/.test(ui) && /data-info="\$\{l\.item\}"/.test(ui) && /Wear \(\$\{ch\.name\}\)/.test(ui) && /ev\.key === 'Escape'/.test(ui));
  check('item card: a "Needs" line carries a tooltip for each input', /data-needs="\$\{a\.id\}" title="/.test(ui));
  check('item card: ITEMS.md describes it', /^## Item card/m.test(itemsDoc));

  // activity words and progress
  const act = newGame(T);
  check('activity: an idle character is Idle with no progress', describeActivity(activityOf(act.characters[0])) === 'Idle' && activityProgress(act.characters[0]) === 0);
  startAction(act, 'c1', 'chop_normal_tree');
  act.characters[0].action!.progressMs = 1500;
  check('activity: an action reads "Skill: Action" and progress is the fraction done', describeActivity(activityOf(act.characters[0])) === 'Woodcutting: Normal Tree' && activityProgress(act.characters[0]) === 0.5);
  startFight(act, 'c1', 't_goblin');
  act.characters[0].combat!.monsterHp = MONSTER_BY_ID.t_goblin.hitpoints / 4;
  check('activity: a fight reads "Fighting Name" and progress is the enemy health gone', describeActivity(activityOf(act.characters[0])) === 'Fighting Goblin' && activityProgress(act.characters[0]) === 0.75);
  check('chips: the header shows what each character is doing, with an idle marker', /describeActivity\(activityOf\(c\)\)/.test(ui) && /classList\.toggle\('idle', doing === 'Idle'\)/.test(ui) && /activityProgress\(c\)/.test(ui));

  // per-character counts and the away report
  const aw = newGame(T);
  createCharacter(aw, 'Second');
  aw.lastSeenMs = T;
  startAction(aw, 'c1', 'mine_copper');
  aw.account.bank.bronze_sword = 1;
  equip(aw, 'c2', 'bronze_sword');
  aw.account.unlocks.push('auto_eat'); // D114: three hours away on regeneration alone is no longer survivable
  aw.account.bank.cooked_shark = 1_000_000;
  aw.characters[1].food = 'cooked_shark';
  startFight(aw, 'c2', 't_goblin');
  const cr = catchUp(aw, T + 3 * 3600_000);
  const sum = awaySummary(aw, cr);
  const [one, two] = sum.characters;
  check('away: every character is reported, with what they were doing when they left', sum.characters.length === 2 && one.doing === 'Mining: Copper Ore' && two.doing === 'Fighting Goblin');
  { const done = Math.floor(sum.creditedMs / (ACTION_BY_ID.mine_copper.seconds * 1000)); // D103: the credited time, not the time away
    check('away: actions and XP are the character\'s own', done > 0 && one.completions === done && one.xp.find((x) => x.name === 'Mining')?.amount === done * ACTION_BY_ID.mine_copper.xp && two.completions === 0, JSON.stringify(one.xp)); }
  check('away: kills, items and levels are the fighter\'s own', two.kills.some((k) => k.name === 'Goblin' && k.count > 100) && two.items.some((i) => i.name === 'Bones') && two.levels.some((l) => l.name === 'Attack' && l.to > l.from) && one.levels.some((l) => l.name === 'Mining' && l.to > 1) && one.kills.length === 0);
  check('away: only skills that gained a level are listed', sum.characters.every((c) => c.levels.every((l) => l.to > l.from)) && !one.levels.some((l) => l.name === 'Attack'));
  const dth = newGame(T);
  startFight(dth, 'c1', 't_goblin');
  dth.characters[0].hp = 1;
  dth.characters[0].combat!.monsterHp = 1e9;
  const dr2 = emptyReport();
  for (let t = 0; t < 600_000 && dr2.deaths === 0; t += 1000) tick(dth, 1000, { active: false }, dr2);
  check('away: a defeat is counted for the character who fell', dr2.deaths === 1 && dr2.by.c1.deaths === 1);
  check('away: the per-character counts add up to the totals', cr.report.completions === Object.values(cr.report.by).reduce((n, c) => n + c.completions, 0) && cr.report.xp.mining === cr.report.by.c1.xp.mining && Object.values(cr.report.kills).reduce((a, b) => a + b, 0) === Object.values(cr.report.by.c2.kills).reduce((a, b) => a + b, 0));
  check('away: loot waiting in the window is counted', two.waiting === aw.characters[1].loot.length && two.waiting > 0);
  check('away (D103): within the cap nothing is marked capped, and the report says what the banked hours came to', !sum.capped && sum.bankedMs === 3 * 3600_000 && sum.creditedMs === Math.round(3 * 3600_000 * C.OFFLINE_SHARE) && sum.sharePercent === Math.round(C.OFFLINE_SHARE * 100) && sum.capHours === offlineCapHours(aw));
  const long = newGame(T);
  long.lastSeenMs = T;
  const lc = awaySummary(long, catchUp(long, T + 20 * 3600_000));
  check('away (D103): longer than the cap banks the cap, credits the share of it and is marked capped', lc.capped && lc.bankedMs === offlineCapHours(long) * 3600_000 && lc.creditedMs === Math.round(lc.bankedMs * C.OFFLINE_SHARE) && lc.awayMs === 20 * 3600_000);
  check('away page (D103): the report leads with the credited time, not the time away or the time banked', /\$\{formatDuration\(a\.creditedMs \/ 1000\)\} of progress\./.test(ui) && !/\$\{formatDuration\(a\.(awayMs|bankedMs) \/ 1000\)\} of progress\./.test(ui));
  check('away page (D103): below it the report says how long was banked and at what rate', /const shareNote = a\.bankedMs > a\.creditedMs \? ` That is \$\{formatDuration\(a\.bankedMs \/ 1000\)\} away at \$\{a\.sharePercent\}%, the rate while the game is closed\.` : '';/.test(ui) && /of progress\.\$\{capNote\}\$\{shareNote\}/.test(ui));
  check('away: the report opens after AWAY_REPORT_MIN_SECONDS and collect-and-close reaches every character', /r\.awayMs > AWAY_REPORT_MIN_SECONDS \* 1000/.test(ui) && /for \(const c of state\.characters\) collectLoot\(state, c\.id\);\n\s+away = null;/.test(ui) && /data-away-close/.test(ui));
  check('away: PROGRESSION.md describes the report', /^## Away report/m.test(read('PROGRESSION.md')));
}

// 12. Selling, the Bank slot limit, Bank tools, combat pages, ability bar (D24)
{
  const ui = read('src/ui/main.ts');
  const T = 1_700_000_000_000;
  const rowsV = tableUnder(read('ITEMS.md'), 'Item list');
  for (const it of ITEMS) check(`item ${it.id} value matches ITEMS.md`, it.value >= 0 && rowsV.find((r) => r[0] === it.id)?.[5] === String(it.value));
  check('selling: coins are not sellable, everything else is', !isSellable(ITEM_BY_ID.coins) && ITEMS.filter((i) => i.id !== 'coins').every(isSellable));
  const sl = newGame(T);
  sl.account.bank.copper_ore = 10;
  check('selling: pays quantity times value and removes the items', sellItem(sl, 'copper_ore', 4).ok && sl.account.bank.copper_ore === 6 && sl.account.bank.coins === 4 * ITEM_BY_ID.copper_ore.value);
  check('selling: refused for coins, for more than owned, for zero and for unknown items', !sellItem(sl, 'coins', 1).ok && !sellItem(sl, 'copper_ore', 7).ok && !sellItem(sl, 'copper_ore', 0).ok && !sellItem(sl, 'nope', 1).ok && sl.account.bank.copper_ore === 6);
  check('selling: selling all of a kind frees its Bank slot', sellItem(sl, 'copper_ore', 6).ok && bankUsed(sl) === 1);

  // the slot limit
  const bk = newGame(T);
  check('bank: a new account has BASE_BANK_SLOTS slots', bankSlots(bk) === C.BASE_BANK_SLOTS);
  UNLOCK_BY_ID.__audit_bank = { id: '__audit_bank', name: 'audit', bankSlots: 7, price: 0 };
  bk.account.unlocks.push('__audit_bank');
  check('bank: unlock rows add slots', bankSlots(bk) === C.BASE_BANK_SLOTS + 7);
  delete UNLOCK_BY_ID.__audit_bank;
  bk.account.unlocks.length = 0;
  const fill = (g: GameState, n: number) => { for (let i = 0; i < n; i++) g.account.bank[`filler${i}`] = 1; };
  fill(bk, C.BASE_BANK_SLOTS);
  check('bank: used slots count kinds, not quantities', bankUsed(bk) === C.BASE_BANK_SLOTS && !bankHasRoom(bk, [{ item: 'copper_ore', qty: 1 }]) && bankHasRoom(bk, [{ item: 'filler3', qty: 5 }]));
  startAction(bk, 'c1', 'mine_copper');
  tick(bk, 10_000, { active: false });
  check('bank: an action that needs a new kind waits when the Bank is full', (bk.account.bank.copper_ore ?? 0) === 0 && bk.characters[0].action!.progressMs >= 3000);
  delete bk.account.bank.filler0;
  tick(bk, 3000, { active: false });
  check('bank: the action goes on as soon as there is room', (bk.account.bank.copper_ore ?? 0) >= 1);
  fill(bk, C.BASE_BANK_SLOTS);
  delete bk.account.bank.filler49;
  const held = bk.account.bank.copper_ore;
  tick(bk, 9000, { active: false });
  check('bank: a kind the Bank already holds keeps being added when it is full', bk.account.bank.copper_ore > held);
  const cr2 = newGame(T);
  cr2.account.bank.copper_ore = 1;
  cr2.account.bank.tin_ore = 1;
  fill(cr2, C.BASE_BANK_SLOTS - 2);
  startAction(cr2, 'c1', 'smelt_bronze_bar');
  cr2.characters[0].skillXp.smithing = 0;
  tick(cr2, 3000, { active: false });
  check('bank: a crafting action that uses up its inputs frees their slots for the output', (cr2.account.bank.bronze_bar ?? 0) === 1 && !cr2.account.bank.copper_ore);
  const cl = newGame(T);
  fill(cl, C.BASE_BANK_SLOTS - 2);
  cl.account.bank.bones = 1;
  cl.characters[0].loot = [{ item: 'bones', qty: 5 }, { item: 'coins', qty: 3 }, { item: 'bronze_sword', qty: 1 }];
  const rc = collectLoot(cl, 'c1');
  check('bank: collecting moves what fits and leaves the rest in the window', rc.ok && cl.account.bank.bones === 6 && cl.account.bank.coins === 3 && !cl.account.bank.bronze_sword && cl.characters[0].loot.length === 1 && cl.characters[0].loot[0].item === 'bronze_sword');
  check('bank: collecting with no room for anything reports it', !collectLoot(cl, 'c1').ok && cl.characters[0].loot.length === 1);
  const eq = newGame(T);
  fill(eq, C.BASE_BANK_SLOTS - 2);
  eq.account.bank.bronze_sword = 1;
  eq.account.bank.iron_sword = 1;
  eq.characters[0].skillXp.attack = totalXpForLevel(10);
  equip(eq, 'c1', 'bronze_sword');
  check('bank: wearing a sword frees its slot, so swapping works when full', equip(eq, 'c1', 'iron_sword').ok && eq.characters[0].equipment.weapon === 'iron_sword' && eq.account.bank.bronze_sword === 1);
  const wf = newGame(T);
  wf.characters[0].skillXp.attack = totalXpForLevel(10);
  fill(wf, C.BASE_BANK_SLOTS - 2);
  wf.account.bank.iron_sword = 2;
  wf.account.bank.bronze_sword = 1;
  equip(wf, 'c1', 'bronze_sword');
  wf.account.bank.extra_filler = 1;
  check('bank: wearing is refused when the swapped-out item has no room', !equip(wf, 'c1', 'iron_sword').ok && wf.account.bank.iron_sword === 2 && wf.characters[0].equipment.weapon === 'bronze_sword');
  fill(eq, C.BASE_BANK_SLOTS);
  check('bank: taking off equipment is refused when the Bank has no room for it', !unequip(eq, 'c1', 'weapon').ok && eq.characters[0].equipment.weapon === 'iron_sword');

  // Bank tools
  const bv = newGame(T);
  bv.account.bank = { copper_ore: 5, bones: 50, bronze_sword: 1, coins: 7 };
  const names = (q: Parameters<typeof bankView>[1]) => bankView(bv, q).map((i) => i.id).join();
  check('bank view: sorts by name, quantity, value each and newest first', names({ search: '', tag: 'all', sort: 'name' }) === 'bones,bronze_sword,coins,copper_ore' && names({ search: '', tag: 'all', sort: 'quantity' }) === 'bones,coins,copper_ore,bronze_sword' && names({ search: '', tag: 'all', sort: 'value' }).startsWith('bronze_sword') && names({ search: '', tag: 'all', sort: 'newest' }) === 'coins,bronze_sword,bones,copper_ore');
  check('bank view: search and kind filters narrow the list', names({ search: 'COP', tag: 'all', sort: 'name' }) === 'copper_ore' && names({ search: '', tag: 'Weapon', sort: 'name' }) === 'bronze_sword' && names({ search: 'zzz', tag: 'all', sort: 'name' }) === '' && BANK_TAGS.includes('Ore'));
  check('bank view (D101): the skill sort stands items with the skill that uses them, in the skills\' order, and what nothing uses last', usingSkill('copper_ore') === 'Smithing' && usingSkill('normal_logs') === 'Crafting' && usingSkill('bones') === 'Prayer' && usingSkill('coins') === '' && BANK_SORTS.some((s) => s.id === 'skill') && names({ search: '', tag: 'all', sort: 'skill' }) === 'copper_ore,bones,bronze_sword,coins', names({ search: '', tag: 'all', sort: 'skill' }));
  check('bank view (D101): from: searches where an item comes from, by monster and by area, and the kind filter still applies', droppedFrom('bones').includes('rat') && droppedFrom('bones').includes('weeping barrows') && names({ search: 'from:chicken', tag: 'all', sort: 'name' }) === 'bones,coins' && names({ search: 'from:sunlit', tag: 'all', sort: 'name' }) === 'bones,bronze_sword,coins' && names({ search: 'from:chicken', tag: 'Currency', sort: 'name' }) === 'coins' && names({ search: 'from:zzz', tag: 'all', sort: 'name' }) === '' && names({ search: 'from:', tag: 'all', sort: 'name' }) === 'bones,bronze_sword,coins,copper_ore');
  check('bank view (D101): the search box says that from: works there', /placeholder="Search items, or from:rat"/.test(ui) && /from: a monster or an area/.test(ui));
  check('bank view: items that are not in the Bank are never listed', !names({ search: '', tag: 'all', sort: 'name' }).includes('iron_sword'));

  // screens
  check('bank page: search, kind and sort controls, and the slot count', /id="bank-search"/.test(ui) && /id="bank-tag"/.test(ui) && /id="bank-sort"/.test(ui) && /data-bankcount/.test(ui) && /bankView\(state, \{ search: bankSearch, tag: settings\.bankTag, sort: settings\.bankSort as BankSort \}\)/.test(ui));
  {
    // D78: the Equipment page is one menu with tabs, and a slot opens an icon menu of the pieces that fit
    check('equipment menu (D78): five tabs in order, the first one named after the chosen slot', /\{ id: 'gear', label: 'Gear' \},\s*\{ id: 'food', label: 'Food' \},\s*\{ id: 'training', label: 'Training' \},\s*\{ id: 'ability', label: 'Ability bar' \},\s*\{ id: 'supplies', label: 'Arrows and spells' \}/.test(ui) && /t\.id === 'gear' && equipSlot \? SLOT_NAME\[equipSlot\] : t\.label/.test(ui) && /data-etab="\$\{t\.id\}"/.test(ui) && /\$\{equipPanel\(ch\)\}/.test(ui));
    check('equipment menu (D78): each tab shows its own panel and the old always-open stack is gone', /case 'food':\s*return foodPanel\(ch\);\s*case 'training':\s*return focusPanel\(ch\);\s*case 'ability':\s*return abilityPanel\(ch\);\s*case 'supplies':\s*return suppliesPanel\(ch\);\s*default:\s*return gearMenu\(ch\);/.test(ui) && !/\$\{focusPanel\(ch\)\}\$\{suppliesPanel\(ch\)\}/.test(ui) && !/\$\{foodPanel\(ch\)\}<h3>Training/.test(ui));
    check('equipment menu (D78): a slot click on the Equipment page always opens its item menu and clears the filters when the slot changes; the fight view keeps its toggle', /if \(page === EQUIPMENT_PAGE\) \{[^}]*if \(equipSlot !== chosen\) \{\s*equipAttack = 'all';\s*equipMetal = 'all';\s*\}\s*equipSlot = chosen;\s*equipTab = 'gear';\s*\} else equipSlot = equipSlot === chosen \? null : chosen;/.test(ui) && /t\.dataset\.etab\) equipTab = t\.dataset\.etab as EquipTab/.test(ui));
    check('equipment menu (D78): the menu lists every piece that fits, the worn one included and marked, best first with a star, and offers Remove', /ITEMS\.filter\(\(i\) => i\.equipment\?\.slot === slot && \(bankCount\(state, i\.id\) > 0 \|\| i\.id === wornId\)\)/.test(ui) && /\.sort\(\(a, b\) => gearScore\(b\) - gearScore\(a\) \|\| a\.name\.localeCompare\(b\.name\)\)/.test(ui) && /\$\{isWorn \|\| low \? '' : `data-equip="\$\{i\.id\}" `\}/.test(ui) && /best = pool\.length > 1 \? \(ranked\.find\(\(i\) => canWield\(ch, i\)\)\?\.id \?\? ''\) : ''/.test(ui) && /\$\{w \? ` <button data-unequip="\$\{slot\}">Remove<\/button>` : ''\}/.test(ui) && /s\.damage \* 10 \+ s\.defence \* 3 \+ s\.accuracy \+ s\.reduction/.test(ui));
    check('equipment menu (D78): weapons filter by attack kind and every slot by metal, each only when there is a choice, and the kind is the attack type or the style', /kinds\.length > 1 \?/.test(ui) && /metals\.length > 1 \?/.test(ui) && /e\.attack \?\? e\.style \?\? ''/.test(ui) && /METALS\.find\(\(m\) => i\.id\.startsWith\(`\$\{m\}_`\)\)/.test(ui) && /data-efilter="\$\{key\}:\$\{val\}"/.test(ui));
    check('equipment menu (D78): hovering a tile compares it with the worn piece, green for better and red for worse, a shorter swing counting as better', /\(lowerIsBetter \? -v : v\) > 0 \? 'up' : 'down'/.test(ui) && /part\('speed', speed, ' s', true\)/.test(ui) && /part\('damage', e\.stats\.damage - \(b\?\.stats\.damage \?\? 0\)\)/.test(ui) && /part\('reduction', e\.stats\.reduction - \(b\?\.stats\.reduction \?\? 0\), '%'\)/.test(ui) && /if \(box && it\?\.equipment\) box\.innerHTML = compareText\(/.test(ui) && /'mouseover'/.test(ui) && /\.detail \.up \{ color: var\(--good\)/.test(read('index.html')));
  }
  {
    // D79: questions are asked in the game page, never with the browser's confirm box
    check('confirm (D79): the game never calls the browser confirm box (an antivirus blocks pages that show several)', !/(^|[^A-Za-z.])confirm\(/m.test(ui.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')) && !/window\.confirm/.test(ui));
    check('confirm (D79): buying, selling above the limit and stopping a fight with loot ask through askConfirm, with OK and Cancel', /askConfirm\(`Buy \$\{u\.name\}\?`/.test(ui) && /askConfirm\(`Sell \$\{qty\} \$\{it\.name\}\?`/.test(ui) && /askConfirm\('Stop fighting\?'/.test(ui) && /id="confirm-ok" data-confirm-ok>\$\{d\.ok\}<\/button> <button data-close>Cancel<\/button>/.test(ui) && /!settings\.confirms \|\| settings\.sellWarnPercent <= 0 \|\| qty \* 100 < settings\.sellWarnPercent \* have/.test(ui));
    check('confirm (D79): buying in the Shop asks first unless the setting is off', /if \(!settings\.confirms\) doBuy\(\);\s*else askConfirm\(`Buy/.test(ui));
    check('confirm (D79): OK runs the action and saves at once, Cancel and Escape close only the question, and the question comes first in the modal', /const c = confirmDialog;\s*confirmDialog = null;\s*c\?\.run\(\);\s*save\(\);/.test(ui) && /if \(confirmDialog\) confirmDialog = null;\s*else \{\s*itemOpen = null;/.test(ui) && /if \(confirmDialog\) confirmDialog = null;\s*else if \(charDialog\) charDialog = null;/.test(ui) && /const html = confirmDialog \? confirmDialogHtml\(confirmDialog\) : charDialog/.test(ui) && /notice = r\.ok \? `Bought \$\{u\.name\}\.` : `Could not buy: \$\{r\.reason\}\.`;\s*save\(\);/.test(ui) && /Sold \$\{qty\} \$\{it\.name\} for \$\{total\} coins\.` : `Could not sell: \$\{r\.reason\}\.`;[^}]*?sellQty = 1;\s*save\(\);/.test(ui));
    check('confirm (D79): ending a fight with uncollected loot still asks unless the setting is off, and the action waits for OK', /if \(!settings\.confirms \|\| !ch\.combat \|\| ch\.loot\.length === 0\) run\(\);/.test(ui) && /stopFightingThen\(ch, \(\) => stopAction\(state, id\)\)/.test(ui) && /stopFightingThen\(ch, \(\) => startAction\(state, id, action\)\)/.test(ui));
  }
  check('bank page (D77): the icon size is a Small, Medium or Large choice, Medium by default, on the Bank page and in Settings, and it sets the tile and icon size', BANK_SIZES.map((b) => `${b.id}:${b.cols}:${b.icon}`).join() === 'small:8:32,medium:6:44,large:4:56' && DEFAULT_SETTINGS.bankSize === 'medium' && /id="bank-size"/.test(ui) && /id="set-bank-size"/.test(ui) && /settings\.bankSize = bankSize\(el\.value\)\.id/.test(ui) && /iconHtml\(ITEM_ICON\[i\.id\], i\.name, bankSize\(settings\.bankSize\)\.icon\)/.test(ui) && /class="grid bank size-\$\{bankSize\(settings\.bankSize\)\.id\}"/.test(ui) && /\.grid\.bank\.size-small \{ grid-template-columns: repeat\(8/.test(read('index.html')) && bankSize('nonsense').id === 'medium');
  check('bank page: kind and sort are remembered in the settings', /settings\.bankTag = el\.value/.test(ui) && /settings\.bankSort = el\.value/.test(ui));
  check('item card: Sell 1, 10 and all, asking at the share of the stack (D98)', /data-sell="\$\{id\}" data-qty="all"/.test(ui) && /settings\.sellWarnPercent \* have/.test(ui) && /sellItem\(state, it\.id, qty\)/.test(ui));
  {
    // D80: the Bank's fly-in panel
    check('fly-in (D80): Bank tiles pick an item and open a panel outside #page, so typing and dragging are not interrupted by the page rebuilding', /<aside id="fly"/.test(read('index.html')) && /if \(t\.dataset\.pick\) \{/.test(ui) && /bankPick = t\.dataset\.pick;/.test(ui) && /function renderFly\(/.test(ui) && /renderNav\(ch\);\n  renderFly\(ch\);/.test(ui));
    check('fly-in (D80): the panel is shown on the Bank page only, and goes away when the item is gone', /const show = page === BANK_PAGE && bankPick !== null;/.test(ui) && /bankCount\(state, bankPick\) === 0\) bankPick = null/.test(ui));
    check('fly-in (D80): the markup is rebuilt only when the item or the fold changes; numbers are written in each frame and a focused box is never overwritten', /put\('#fly-range'/.test(ui) && /put\('#fly-num'/.test(ui) && (ui.match(/document\.activeElement !== r/g) ?? []).length === 2);
    check('fly-in (D80): the slider runs from 1 to the amount in the Bank, with an exact-amount box and a Max button, and no plus or minus buttons', /id="fly-range" type="range" min="1"/.test(ui) && /id="fly-num" type="number" min="1"/.test(ui) && /data-fly-max/.test(ui) && /sellQty = bankCount\(state, bankPick\)/.test(ui) && !/data-fly-(plus|minus)/.test(ui));
    check('fly-in (D80): an amount typed or dragged is held between 1 and the amount in the Bank', /sellQty = Math\.max\(1, Math\.min\(bankCount\(state, bankPick\), v\)\)/.test(ui) && /sellQty = Math\.max\(1, Math\.min\(n, sellQty\)\)/.test(ui));
    check('fly-in (D80): one Sell button sells the chosen amount through the same confirmation as the card; picking another item resets the amount to 1', /sellStack\(bankPick, Math\.max\(1, Math\.min\(bankCount\(state, bankPick\), sellQty\)\)\)/.test(ui) && /if \(bankPick !== t\.dataset\.pick\) sellQty = 1;/.test(ui) && /function sellStack\(id: string, qty: number\)/.test(ui) && /settings\.sellWarnPercent \* have/.test(ui));
    check('fly-in (D80): the page keeps room for the open and the folded panel', /body\.fly-open main \{ padding-right: 334px; \}/.test(read('index.html')) && /body\.fly-tab main \{ padding-right: 60px; \}/.test(read('index.html')));
    check('fly-in (D80): it folds to an edge tab showing the item name, and the tab opens it again', /data-fly-toggle/.test(ui) && /flyOpen = !flyOpen;/.test(ui) && /class="flytab"/.test(ui) && /body\.fly-open main/.test(read('index.html')) && /body\.fly-tab main/.test(read('index.html')));
    check('fly-in (D80): equipment gets a Wear button and what it gives in the panel; items that cannot be sold show no Sell part; tiles carry no stat text or buttons so all have one size', /it\.equipment \? `<button data-equip="\$\{id\}"\$\{canWield\(ch, it\) \? '' : ' disabled'\}>Wear/.test(ui) && /isSellable\(it\)\s*\?\s*`<div class="sellbox">/.test(ui) && !/<span class="dim small">\$\{gearText\(i\)\}<\/span><button class="small" data-equip="\$\{i\.id\}">Wear/.test(ui));
  }
  check('skill cards say when the Bank is full', /Waiting: the Bank is full/.test(ui) && /bankHasRoom\(state, a\.outputs, a\.inputs\)/.test(ui));
  check('combat skill pages: effect text, XP split and your stats', /COMBAT_EFFECT\[sk\.id\]/.test(ui) && /a third of it \(rounded down\) to Hitpoints/.test(ui) && /\$\{statsPanel\(ch\)\}<\/section>`;/.test(ui));
  check('ability bar: keys, cooldown bars, active-only note', /<span class="cdbar"><span data-cdbar=/.test(ui) && /\/\^\[1-9\]\$\/\.test\(ev\.key\)/.test(ui) && /they never fire offline/.test(ui) && /class="abilitybar"/.test(ui));
  check('docs: the Selling and the Bank section describes the full-Bank rules', /waits/.test(read('ITEMS.md')) && /Waiting: the Bank is full/.test(read('ITEMS.md')));
}

// 13. Armor and smithing tiers (D25)
{
  const T = 1_700_000_000_000;
  const SETS = ['bronze', 'iron', 'steel'];
  const PIECES: Record<string, number> = { helmet: 1, boots: 1, gloves: 1, shield: 2, legs: 2, body: 3 };
  for (const [ti, metal] of SETS.entries()) {
    for (const [slot, bars] of Object.entries(PIECES)) {
      const id = `${metal}_${slot}`;
      const it = ITEM_BY_ID[id];
      check(`armor ${id}: worn in the ${slot} slot, defence and reduction only`, it?.equipment?.slot === slot && it.equipment.stats.defence > 0 && it.equipment.stats.reduction > 0 && it.equipment.stats.damage === 0 && it.equipment.stats.accuracy === 0);
      const a = ACTION_BY_ID[`smith_${id}`];
      check(`armor ${id}: smithed from ${bars} ${metal} bar(s)`, !!a && a.inputs.length === 1 && a.inputs[0].item === `${metal}_bar` && a.inputs[0].qty === bars && a.outputs[0].item === id);
      check(`armor ${id}: defence grows with the metal`, ti === 0 || it.equipment!.stats.defence > ITEM_BY_ID[`${SETS[ti - 1]}_${slot}`].equipment!.stats.defence);
      check(`armor ${id}: levels rise with the metal`, ti === 0 || a.level > ACTION_BY_ID[`smith_${SETS[ti - 1]}_${slot}`].level);
    }
  }
  const dr = (set: string[]) => {
    const g = newGame(T);
    for (const id of set) { g.account.bank[id] = 1; equip(g, 'c1', id); }
    return defenceRating(g.characters[0]);
  };
  const bare = dr([]);
  const bronzeSet = dr(Object.keys(PIECES).map((s) => `bronze_${s}`));
  const steelSet = dr(Object.keys(PIECES).map((s) => `steel_${s}`));
  check('armor: a full set raises the defence rating, a better metal raises it more', bronzeSet > bare && steelSet > bronzeSet);
  check('armor: the whole set adds its defence up exactly', bronzeSet - bare === Object.keys(PIECES).reduce((a, s) => a + ITEM_BY_ID[`bronze_${s}`].equipment!.stats.defence, 0));
}

// 14. Damage reduction (D26)
{
  const T = 1_700_000_000_000;
  const g = newGame(T);
  const ch = g.characters[0];
  check('reduction: none when nothing is worn, a hit is unchanged', damageReduction(ch) === 0 && reducedDamage(ch, 7) === 7);
  ITEM_BY_ID.test_red = { id: 'test_red', name: 'Test Red', tag: 'Armor', description: 'x', value: 0, equipment: { slot: 'body', stats: { damage: 0, accuracy: 0, defence: 0, reduction: 20 }, armour: 'melee'  } };
  ITEM_BY_ID.test_red2 = { id: 'test_red2', name: 'Test Red 2', tag: 'Armor', description: 'x', value: 0, equipment: { slot: 'legs', stats: { damage: 0, accuracy: 0, defence: 0, reduction: 40 }, armour: 'melee'  } };
  g.account.bank.test_red = 1;
  equip(g, 'c1', 'test_red');
  check('reduction: worn percentages take that share off a hit, rounded', damageReduction(ch) === 20 && reducedDamage(ch, 10) === 8 && reducedDamage(ch, 3) === 2);
  g.account.bank.test_red2 = 1;
  equip(g, 'c1', 'test_red2');
  check('reduction: percentages add up and stop at the cap', equipmentTotals(ch).reduction === 60 && damageReduction(ch) === C.DAMAGE_REDUCTION_CAP && reducedDamage(ch, 10) === 5);
  check('reduction: a landed hit always does at least 1', reducedDamage(ch, 1) === 1);
  delete ITEM_BY_ID.test_red; delete ITEM_BY_ID.test_red2;
  const full = newGame(T);
  for (const s of ['helmet', 'boots', 'gloves', 'shield', 'legs', 'body']) { full.account.bank[`steel_${s}`] = 1; equip(full, 'c1', `steel_${s}`); }
  check('reduction: a full steel set gives its pieces added up', damageReduction(full.characters[0]) === ['helmet', 'boots', 'gloves', 'shield', 'legs', 'body'].reduce((a, s) => a + ITEM_BY_ID[`steel_${s}`].equipment!.stats.reduction, 0) && damageReduction(full.characters[0]) > 0);
  const src = read('src/core/combat.ts');
  check('combat: a monster hit goes through reducedDamage', /const dmg = reducedDamage\(ch, rollInt\(state, 1, m\.maxHit\)\);/.test(src));
  check('UI: the stats panel shows damage reduction', /\$\{row\('Damage reduction'/.test(read('src/ui/main.ts')));
}
// 15. Area ladder, kill counts and the save v5 migration (D27)
{
  const T = 1_700_000_000_000;
  const ui = read('src/ui/main.ts');
  const g = newGame(T);
  check('areas: every area states a required combat level, rising with difficulty', AREAS.every((a, i) => a.requiredCombatLevel >= 1 && (i === 0 || a.requiredCombatLevel > AREAS[i - 1].requiredCombatLevel)) && AREAS[0].requiredCombatLevel === 1);
  check('areas: the level gate refuses a fight in a locked area and leaves the character idle', !startFight(g, 'c1', 'rat').ok && g.characters[0].combat === null);
  check('areas: the first area is open to a new character', startFight(g, 'c1', 'chicken').ok);
  const hi = newGame(T);
  hi.characters[0].skillXp.defence = totalXpForLevel(30);
  hi.characters[0].skillXp.hitpoints = totalXpForLevel(30);
  check('areas: raising the combat level opens the next area', combatLevel(hi.characters[0]) >= 10 && startFight(hi, 'c1', 'rat').ok);
  check('areas: the locked fight is refused with the reason', (() => { const r = startFight(newGame(T), 'c1', 'mire_crab'); return !r.ok && r.reason === 'combat level 40 needed'; })());
  for (const a of AREAS.filter((x) => x.requiredCombatLevel > 1)) {
    const at = (lvl: number) => {
      const t = newGame(T);
      for (let d = 1; d < 200; d++) {
        t.characters[0].skillXp.defence = totalXpForLevel(d);
        t.characters[0].skillXp.hitpoints = totalXpForLevel(Math.max(10, d));
        if (combatLevel(t.characters[0]) >= lvl) break;
      }
      return t;
    };
    const exact = at(a.requiredCombatLevel);
    const lvl = combatLevel(exact.characters[0]);
    const below = at(a.requiredCombatLevel - 1);
    check(`areas: ${a.id} opens at exactly its level and not one below`, lvl >= a.requiredCombatLevel && startFight(exact, 'c1', a.monsters[0]).ok && combatLevel(below.characters[0]) < a.requiredCombatLevel && !startFight(below, 'c1', a.monsters[0]).ok, `exact ${lvl}, below ${combatLevel(below.characters[0])}`);
  }
  check('areas screen: unseen monsters of a locked area are silhouettes', /const seen = \(id: string\) => !locked \|\| \(state\.account\.kills\[id\] \?\? 0\) > 0;/.test(ui));
  const kg = newGame(T);
  check('kills: a new game has no kills', Object.keys(kg.account.kills).length === 0);
  startFight(kg, 'c1', 't_rat');
  tick(kg, 120_000, { active: false });
  const reported = kg.account.kills.t_rat ?? 0;
  check('kills: each kill is counted per monster', reported > 0 && !kg.account.kills.t_goblin);
  const kc = newGame(T);
  startFight(kc, 'c1', 't_rat');
  const rep = tick(kc, 120_000, { active: false });
  check('kills: the account count equals the kills in the tick report', kc.account.kills.t_rat === (rep.by.c1?.kills.t_rat ?? 0) && (rep.by.c1?.kills.t_rat ?? 0) > 0);
  const v4 = JSON.parse(serialize(newGame(T)));
  v4.version = 4;
  delete v4.account.kills;
  const m5 = deserialize(JSON.stringify(v4));
  check('save: a version-4 save gains an empty kill count', m5.version === C.SAVE_VERSION && Object.keys(m5.account.kills).length === 0);
  check('areas: the Slayer, Dungeons and Strongholds tabs are named slots', ['slayer_areas', 'dungeons', 'strongholds'].every((id) => COMBAT_TABS.some((t) => t.id === id)));
  check('areas screen: locked cards are disabled and show the level needed', /Needs combat level \$\{a\.requiredCombatLevel\}/.test(ui) && /locked \? ' disabled' : ''/.test(ui) && /\? `<li><b>\$\{mo\.name\}<\/b>/.test(ui) && /<b>\?\?\?<\/b>/.test(ui));
  check('areas screen: Area Info shows kills and loot, monster cards show kills', /kills \$\{state\.account\.kills\[id\] \?\? 0\}/.test(ui) && /Loot: \$\{lootText\(mo\)\}<\/span><\/li>/.test(ui) && /data-mkills="\$\{mo\.id\}"/.test(ui));
  check('areas screen: a refused fight is reported', /Cannot fight: \$\{res\.reason\}/.test(ui));
}

// 16. Goals (D28)
{
  const T = 1_700_000_000_000;
  const ui = read('src/ui/main.ts');
  const rows = tableUnder(read('PROGRESSION.md'), 'Goals');
  check('PROGRESSION.md lists every goal exactly once', rows.length === GOALS.length);
  for (const g of GOALS) {
    const c = g.condition;
    const target = c.type === 'skillLevel' ? c.skill : c.type === 'kills' ? c.monster : c.item;
    const amount = c.type === 'skillLevel' ? c.level : c.type === 'kills' ? c.count : c.qty;
    const row = rows.find((r) => r[0] === g.id);
    check(`goal ${g.id} documented (name, kind, target, amount)`, !!row && row[1] === g.name && row[2] === c.type && row[3] === target && row[4] === String(amount));
    const real = c.type === 'skillLevel' ? SKILLS.some((s) => s.id === c.skill) : c.type === 'kills' ? !!MONSTER_BY_ID[c.monster] : !!ITEM_BY_ID[c.item];
    check(`goal ${g.id} names a real skill, monster or item and asks for at least 1`, real && amount >= 1);
  }
  check('goals: ids are unique', new Set(GOALS.map((g) => g.id)).size === GOALS.length);
  const lg = GOALS.find((g) => g.id === 'first_logs')!;
  const kg = GOALS.find((g) => g.id === 'rats_25')!;
  const sg = GOALS.find((g) => g.id === 'attack_20')!;
  const g = newGame(T);
  check('goals: a new game has none done and zero progress', g.account.goals.length === 0 && goalProgress(g, lg).have === 0 && goalProgress(g, kg).have === 0);
  g.account.bank.normal_logs = 9;
  let rep = tick(g, 1, { active: false });
  check('goals: one short of the amount does not complete', !goalDone(g, lg) && goalProgress(g, lg).have === 9 && !rep.events.some((e) => e.kind === 'goal'));
  g.account.bank.normal_logs = 10;
  rep = tick(g, 1, { active: false });
  check('goals: reaching the amount completes it with exactly one notice', goalDone(g, lg) && rep.events.filter((e) => e.kind === 'goal' && e.text.includes(lg.name)).length === 1 && rep.events.find((e) => e.kind === 'goal')!.page === GOALS_PAGE);
  g.account.bank.normal_logs = 0;
  rep = tick(g, 1, { active: false });
  check('goals: a goal stays done and raises no second notice', goalDone(g, lg) && !rep.events.some((e) => e.kind === 'goal'));
  g.account.kills.rat = 25;
  check('goals: kills use the account total', goalProgress(g, kg).have === 25 && (checkGoals(g, emptyReport()), goalDone(g, kg)));
  const two = newGame(T);
  createCharacter(two, 'Second');
  two.characters[1].skillXp.attack = totalXpForLevel(20);
  check('goals: a skill level counts the best character', goalProgress(two, sg).have === 20 && (checkGoals(two, emptyReport()), goalDone(two, sg)));
  const worn = newGame(T);
  worn.account.bank.bronze_sword = 1;
  equip(worn, 'c1', 'bronze_sword');
  check('goals: a worn item still counts as owned', goalProgress(worn, GOALS.find((x) => x.id === 'sword_owned')!).have === 1);
  check('goals: text names the skill, monster and item', goalText(sg, (i) => i.toUpperCase(), (i) => i) === 'Reach ATTACK level 20' && goalText(kg, (i) => i, (i) => 'Rat') === 'Defeat 25 Rat' && goalText(lg, (i) => i, (i) => i) === 'Own 10 Normal Logs');
  const v5 = JSON.parse(serialize(newGame(T)));
  v5.version = 5;
  delete v5.account.goals;
  const m6 = deserialize(JSON.stringify(v5));
  check('save: a version-5 save gains an empty goals list', m6.version === C.SAVE_VERSION && m6.account.goals.length === 0);
  const v6 = JSON.parse(serialize(newGame(T)));
  v6.version = 6;
  for (const c of v6.characters) delete c.food;
  const m7 = deserialize(JSON.stringify(v6));
  check('save: a version-6 save gains an empty food slot on every character', m7.version === C.SAVE_VERSION && m7.characters.every((c) => c.food === null));
  const v7 = JSON.parse(serialize(newGame(T)));
  v7.version = 7;
  for (const c of v7.characters) delete c.lootLog;
  check('save: a version-7 save gains an empty loot log', deserialize(JSON.stringify(v7)).characters.every((c) => Array.isArray(c.lootLog) && c.lootLog.length === 0));
  check('goals: the Goals page is in the panel and is drawn', navPages().includes(GOALS_PAGE) && /page === GOALS_PAGE\) renderGoalsPage\(\)/.test(ui) && /data-goal="\$\{g\.id\}"/.test(ui));
  check('goals: a goal notice is styled like a rare one', /button\.note\.goal, button\.toast\.goal/.test(read('index.html')));
  check('goals: the tick checks goals', /checkGoals\(state, report\);/.test(read('src/core/tick.ts')));
}

// 17. Keyboard and accessibility (D29)
{
  const ui = read('src/ui/main.ts');
  const html = read('index.html');
  check('keys: every shortcut page exists in the panel, no page twice, at most nine', SHORTCUT_PAGES.every((p) => navPages().includes(p)) && new Set(SHORTCUT_PAGES).size === SHORTCUT_PAGES.length && SHORTCUT_PAGES.length <= 9);
  check('keys: shortcutKey matches the position in the list', SHORTCUT_PAGES.every((p, i) => shortcutKey(p) === i + 1) && shortcutKey('woodcutting') === undefined);
  check('keys: a digit opens a page, Alt+digit on the Adventure page, never while typing', /\(ev\.altKey \|\| page !== ADVENTURE_PAGE\) && SHORTCUT_PAGES\[Number\(ev\.key\) - 1\]/.test(ui) && /page = SHORTCUT_PAGES\[Number\(ev\.key\) - 1\]/.test(ui) && /const typing = ev\.target instanceof HTMLInputElement/.test(ui) && /if \(!typing && !ev\.ctrlKey/.test(ui));
  check('keys: Escape closes the item card, then the away report, then the notices menu', /if \(itemOpen\) itemOpen = null;\n    else if \(away\) away = null;\n    else bellOpen = false;/.test(ui));
  check('keys: the panel rows show their key', /\(key \$\{shortcutKey\(id\)\}\)/.test(ui));
  const label = (id: string) => navTree().flatMap((n) => (isGroup(n) ? n.items : [n])).find((i) => i.id === id)!.label.replace(' (Combat)', '');
  check('keys: README lists the keys in the order of the shortcut list', read('README.md').includes(`(${SHORTCUT_PAGES.map((p, i) => `${i + 1} ${label(p)}`).join(', ')})`), SHORTCUT_PAGES.map(label).join());
  check('keys: plain digits on the Adventure page still use abilities', /if \(!typing && !ev\.altKey && page === ADVENTURE_PAGE && \/\^\[1-9\]\$\/\.test\(ev\.key\)\)/.test(ui));
  check('keys: README names the keys', /\*\*Keys:\*\*/.test(read('README.md')) && /1 Bank, 2 Equipment, 3 Goals, 4 Adventure, 5 Settings/.test(read('README.md')));
  check('focus: a visible outline on keyboard focus for buttons, inputs and selects', /button:focus-visible,input:focus-visible,select:focus-visible/.test(html) && /outline:3px solid var\(--accent\)/.test(html));
  check('labels: buttons with no words carry an aria-label', /id="bell" aria-label=/.test(html) && /id="nav-toggle" class="nav-toggle"[^>]*aria-label=/.test(ui));
  const root = /:root \{([^}]*)\}/.exec(html)![1];
  const cols: Record<string, string> = {};
  for (const m of root.matchAll(/--([a-z0-9]+):\s*(#[0-9a-fA-F]{6})/g)) cols[m[1]] = m[2];
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const fg of ['ink', 'muted', 'accent', 'good', 'danger']) {
    for (const bg of ['bg', 'panel', 'panel2']) check(`contrast: ${fg} on ${bg} is at least 4.5`, !!cols[fg] && !!cols[bg] && ratio(cols[fg], cols[bg]) >= 4.5, `got ${cols[fg] && cols[bg] ? ratio(cols[fg], cols[bg]).toFixed(2) : 'missing'}`);
  }
}

// 18. Smithing by metal and the Shop (D31, D32)
{
  const T = 1_700_000_000_000;
  const ui = read('src/ui/main.ts');
  const smith = ACTIONS.filter((a) => a.skill === 'smithing');
  check('smithing: every smithing action belongs to exactly one known metal', smith.every((a) => METALS.includes(metalOf(a) ?? '')));
  check('smithing: non-smithing actions have no metal', ACTIONS.filter((a) => a.skill !== 'smithing').every((a) => metalOf(a) === undefined));
  for (const m of METALS) {
    const mine = smith.filter((a) => metalOf(a) === m);
    check(`smithing: ${m} shows its bar and only its own items`, mine.some((a) => a.id === `smelt_${m}_bar`) && mine.every((a) => a.id === `smelt_${m}_bar` || (a.inputs.length === 1 && a.inputs[0].item === `${m}_bar`)) && mine.length >= 1);
  }
  // placeholder tiers (D59)
  check('tiers: no placeholder tier is left; every tree of Tier 3 to 7 is a real wood and no Tier 4 to 8 placeholder logs, ores or gear remain (D70, D81, D82)', PLACEHOLDER_TIERS.length === 0 && [4, 5, 6, 7, 8].every((n) => !ITEM_BY_ID[`tier${n}_logs`] && !ITEM_BY_ID[`tier${n}_ore`] && !ACTION_BY_ID[`chop_tier${n}_tree`]));
  for (const t of PLACEHOLDER_TIERS) {
    const id = tierId(t);
    const tree = ACTION_BY_ID[`chop_${id}_tree`], ore = ACTION_BY_ID[`mine_${id}_ore`], bar = ACTION_BY_ID[`smelt_${id}_bar`];
    if (t.treeOnly) {
      check(`tiers: ${id} keeps its tree and logs only, its ore, bar and gear were replaced by real metals`, !!tree && tree.level === t.level && !!ITEM_BY_ID[`${id}_logs`] && !ore && !bar && !ITEM_BY_ID[`${id}_ore`] && !ITEM_BY_ID[`${id}_bar`] && !METALS.includes(id) && !ACTIONS.some((a) => a.id.startsWith(`smith_${id}_`)));
      continue;
    }
    check(`tiers: ${id} has a tree, an ore and a bar at level ${t.level}`, !!tree && !!ore && !!bar && tree.level === t.level && ore.level === t.level && bar.level === t.level);
    check(`tiers: ${id} bar uses its own ore and its logs and ore exist`, bar?.inputs[0]?.item === `${id}_ore` && !!ITEM_BY_ID[`${id}_logs`] && !!ITEM_BY_ID[`${id}_ore`] && bar.outputs[0]?.item === `${id}_bar`);
    const pieces = ACTIONS.filter((a) => a.id.startsWith(`smith_${id}_`));
    check(`tiers: ${id} has nine gear pieces (seven and a dagger and a mace), each unlocking after its bar`, pieces.length === 9 && pieces.every((a) => a.level > t.level && a.inputs[0]?.item === `${id}_bar`));
    check(`tiers: ${id} gear beats the tier below`, t.n <= 6 || (ITEM_BY_ID[`${id}_sword`].equipment?.stats.damage ?? 0) > (ITEM_BY_ID[`tier${t.n - 1}_sword`].equipment?.stats.damage ?? 0));
  }
  // titanite and cinderite (D81): pure metals that replaced the Tier 6 and Tier 7 ore, bar and gear; Tier 8 was removed
  {
    const cases = [['titanite', 64, 67, 150, 75, 7, 14, 'violet'], ['cinderite', 76, 78, 180, 90, 8, 16, 'ash']] as const;
    let prevSword = ITEM_BY_ID['oricalcum_sword'].equipment?.stats.damage ?? 0;
    for (const [m, lvl, xp, barValue, oreValue, defMult, dmg] of cases) {
      const mine = ACTION_BY_ID[`mine_${m}`]; const bar = ACTION_BY_ID[`smelt_${m}_bar`];
      check(`${m}: mined at level ${lvl} for one ore, 5 seconds, ${xp} XP`, mine?.level === lvl && mine.seconds === 5 && mine.xp === xp && mine.outputs.length === 1 && mine.outputs[0].item === `${m}_ore` && mine.outputs[0].qty === 1);
      check(`${m}: a pure metal, so the bar needs its ore alone, level ${lvl}, 5 seconds, half the ore XP (D97)`, bar?.level === lvl && bar.seconds === 5 && bar.xp === Math.max(1, Math.round(xp / 2)) && bar.inputs.length === 1 && bar.inputs[0].item === `${m}_ore` && bar.inputs[0].qty === 1 && bar.outputs[0]?.item === `${m}_bar`);
      check(`${m}: nine gear pieces with the steel bar counts, each unlocking after the bar, with Smithing XP above the metal before it`, ['sword', 'dagger', 'mace', 'helmet', 'boots', 'gloves', 'shield', 'legs', 'body'].every((k) => { const a = ACTION_BY_ID[`smith_${m}_${k}`]; const st = ACTION_BY_ID[`smith_steel_${k}`]; const pr = ACTION_BY_ID[`smith_${m === 'titanite' ? 'oricalcum' : 'titanite'}_${k}`]; return !!a && !!st && a.inputs.length === 1 && a.inputs[0].item === `${m}_bar` && a.inputs[0].qty === st.inputs[0].qty && a.level > lvl && a.xp > pr.xp; }));
      check(`${m}: ore ${oreValue}, bar ${barValue}, nineteen items (ore, bar, nine gear is eleven) with their own icon files`, ITEM_BY_ID[`${m}_ore`].value === oreValue && ITEM_BY_ID[`${m}_bar`].value === barValue && ITEMS.filter((i) => i.id.startsWith(`${m}_`)).length === 11 && ITEMS.filter((i) => i.id.startsWith(`${m}_`)).every((i) => ITEM_ICON[i.id] === i.id && existsSync(join(ROOT, 'src/assets/icons', `${i.id}.png`))));
      check(`${m}: gear beats the metal before it, sword damage ${dmg}, defence ${defMult} times the base`, (ITEM_BY_ID[`${m}_sword`].equipment?.stats.damage ?? 0) === dmg && dmg > prevSword && ITEM_BY_ID[`${m}_body`].equipment?.stats.defence === 5 * defMult && ITEM_BY_ID[`${m}_helmet`].equipment?.stats.defence === 2 * defMult);
      prevSword = dmg;
    }
    check('titanite and cinderite: Tier 8 is gone', !ITEM_BY_ID['tier8_logs'] && !ACTION_BY_ID['chop_tier8_tree'] && !ITEM_BY_ID['tier8_ore']);
  }
  // trees (D82): Amberwood, Duskwood, Elderwood, Prismwood and Aetherbark copy the level, speed and XP of their matching ore
  {
    const trees = [['amberwood', 'mithril', 13, 'logs_amberwood'], ['duskwood', 'adamantite', 17, 'logs_duskwood'], ['elderwood', 'oricalcum', 22, 'logs_elderwood'], ['prismwood', 'titanite', 28, 'logs_prismwood'], ['aetherbark', 'cinderite', 35, 'logs_aetherbark']] as const;
    let prevLevel = ACTION_BY_ID['chop_willow_tree'].level;
    for (const [w, ore, value, icon] of trees) {
      const tree = ACTION_BY_ID[`chop_${w}_tree`], o = ACTION_BY_ID[`mine_${ore}`];
      check(`${w}: the tree copies ${ore}'s level, seconds and XP, gives one ${w} log, and unlocks after the tree before it`, !!tree && tree.level === o.level && tree.seconds === o.seconds && tree.xp === o.xp && tree.level > prevLevel && tree.inputs.length === 0 && tree.outputs.length === 1 && tree.outputs[0].item === `${w}_logs` && tree.outputs[0].qty === 1 && tree.skill === 'woodcutting');
      check(`${w}: logs worth ${value}, tagged Logs, with their own icon file`, ITEM_BY_ID[`${w}_logs`]?.value === value && ITEM_BY_ID[`${w}_logs`].tag === 'Logs' && ITEM_ICON[`${w}_logs`] === icon && existsSync(join(ROOT, 'src/assets/icons', `${icon}.png`)));
      prevLevel = tree.level;
    }
    check('trees (D83): every one of the eight trees has its own tree icon and its own log icon, (the outline-free look of the Normal Tree was checked by eye, D83)', ['normal', 'oak', 'willow', 'amberwood', 'duskwood', 'elderwood', 'prismwood', 'aetherbark'].every((w) => { const act = ACTION_BY_ID[`chop_${w}_tree`]; const tree = ACTION_ICON[act.id]; const logs = ITEM_ICON[`${w}_logs`]; return tree === (w === 'normal' ? 'tree' : `tree_${w}`) && logs === (w === 'normal' ? 'logs' : `logs_${w}`) && existsSync(join(ROOT, 'src/assets/icons', `${tree}.png`)) && existsSync(join(ROOT, 'src/assets/icons', `${logs}.png`)); }));
    check('trees: Normal, Oak and Willow are unchanged (levels 1, 10, 25)', ACTION_BY_ID['chop_normal_tree'].level === 1 && ACTION_BY_ID['chop_oak_tree'].level === 10 && ACTION_BY_ID['chop_willow_tree'].level === 25);
  }
  // mithril (D66): a designed metal between steel and the placeholder tiers
  {
    const mBar = ACTION_BY_ID['smelt_mithril_bar'];
    const mPieces = ACTIONS.filter((a) => a.id.startsWith('smith_mithril_'));
    check('mithril: mined at level 35 for one ore, 4 seconds, 37 XP (D95)', ACTION_BY_ID['mine_mithril']?.level === 35 && ACTION_BY_ID['mine_mithril'].seconds === 4 && ACTION_BY_ID['mine_mithril'].xp === 37 && ACTION_BY_ID['mine_mithril'].outputs[0]?.item === 'mithril_ore' && ACTION_BY_ID['mine_mithril'].outputs[0]?.qty === 1);
    check('mithril: a pure metal, so the bar needs its ore alone and no coal, level 35, 5 seconds', mBar?.level === 35 && mBar.seconds === 5 && mBar.xp === 19 && mBar.inputs.length === 1 && mBar.inputs[0].item === 'mithril_ore' && mBar.inputs[0].qty === 1 && mBar.outputs[0]?.item === 'mithril_bar');
    check('mithril: the seven armor and sword pieces with the steel bar counts, each unlocking after the bar (and a dagger and a mace, D72)', mPieces.length === 9 && ['sword', 'helmet', 'boots', 'gloves', 'shield', 'legs', 'body'].every((k) => { const m = ACTION_BY_ID[`smith_mithril_${k}`]; const st = ACTION_BY_ID[`smith_steel_${k}`]; return !!m && !!st && m.inputs[0].item === 'mithril_bar' && m.inputs[0].qty === st.inputs[0].qty && m.level - 35 === st.level - 30 && m.level > mBar.level; }));
    check('mithril: the smithing tab sits right after steel, and its gear beats steel', METALS.indexOf('mithril') === METALS.indexOf('steel') + 1 && (ITEM_BY_ID['mithril_sword'].equipment?.stats.damage ?? 0) > (ITEM_BY_ID['steel_sword'].equipment?.stats.damage ?? 0) && ['helmet', 'boots', 'gloves', 'shield', 'legs', 'body'].every((k) => (ITEM_BY_ID[`mithril_${k}`].equipment?.stats.defence ?? 0) > (ITEM_BY_ID[`steel_${k}`].equipment?.stats.defence ?? 0)));
    check('mithril: ore 30, bar 60, and every item has its own icon file', ITEM_BY_ID['mithril_ore'].value === 30 && ITEM_BY_ID['mithril_bar'].value === 60 && ITEMS.filter((i) => i.id.startsWith('mithril_')).length === 11 && ITEMS.filter((i) => i.id.startsWith('mithril_')).every((i) => ITEM_ICON[i.id] === i.id && existsSync(join(ROOT, 'src/assets/icons', `${i.id}.png`))));
  }
  // adamantite and oricalcum (D70): pure metals that replaced the Tier 4 and Tier 5 ore, bar and gear
  {
    const cases = [['adamantite', 40, 44, 90, 45, 5, 10], ['oricalcum', 50, 52, 120, 60, 6, 12]] as const;
    let prevSword = ITEM_BY_ID['mithril_sword'].equipment?.stats.damage ?? 0;
    for (const [m, lvl, xp, barValue, oreValue, defMult, dmg] of cases) {
      const mine = ACTION_BY_ID[`mine_${m}`]; const bar = ACTION_BY_ID[`smelt_${m}_bar`];
      check(`${m}: mined at level ${lvl} for one ore, 4 seconds, ${xp} XP`, mine?.level === lvl && mine.seconds === 4 && mine.xp === xp && mine.outputs.length === 1 && mine.outputs[0].item === `${m}_ore` && mine.outputs[0].qty === 1);
      check(`${m}: a pure metal, so the bar needs its ore alone, level ${lvl}, 5 seconds, half the ore XP (D97)`, bar?.level === lvl && bar.seconds === 5 && bar.xp === Math.max(1, Math.round(xp / 2)) && bar.inputs.length === 1 && bar.inputs[0].item === `${m}_ore` && bar.inputs[0].qty === 1 && bar.outputs[0]?.item === `${m}_bar`);
      check(`${m}: seven pieces with the steel bar counts, each unlocking after the bar, with a Smithing XP above mithril`, ['sword', 'helmet', 'boots', 'gloves', 'shield', 'legs', 'body'].every((k) => { const a = ACTION_BY_ID[`smith_${m}_${k}`]; const st = ACTION_BY_ID[`smith_steel_${k}`]; const mi = ACTION_BY_ID[`smith_mithril_${k}`]; return !!a && !!st && a.inputs.length === 1 && a.inputs[0].item === `${m}_bar` && a.inputs[0].qty === st.inputs[0].qty && a.level > lvl && a.xp > mi.xp; }));
      check(`${m}: ore ${oreValue}, bar ${barValue}, eleven items with their own icon files`, ITEM_BY_ID[`${m}_ore`].value === oreValue && ITEM_BY_ID[`${m}_bar`].value === barValue && ITEMS.filter((i) => i.id.startsWith(`${m}_`)).length === 11 && ITEMS.filter((i) => i.id.startsWith(`${m}_`)).every((i) => ITEM_ICON[i.id] === i.id && existsSync(join(ROOT, 'src/assets/icons', `${i.id}.png`))));
      check(`${m}: gear beats the metal before it, defence ${defMult} times the base`, (ITEM_BY_ID[`${m}_sword`].equipment?.stats.damage ?? 0) === dmg && dmg > prevSword && ITEM_BY_ID[`${m}_body`].equipment?.stats.defence === 5 * defMult && ITEM_BY_ID[`${m}_helmet`].equipment?.stats.defence === 2 * defMult);
      prevSword = dmg;
    }
    check('adamantite, oricalcum, titanite and cinderite: the tabs follow mithril in level order', METALS.indexOf('adamantite') === METALS.indexOf('mithril') + 1 && METALS.indexOf('oricalcum') === METALS.indexOf('adamantite') + 1 && METALS.indexOf('titanite') === METALS.indexOf('oricalcum') + 1 && METALS.indexOf('cinderite') === METALS.indexOf('titanite') + 1 && METALS.length === 10);
  }
  // silver (D67): ore and bar only until Crafting exists
  {
    const sm = ACTION_BY_ID['mine_silver']; const sb = ACTION_BY_ID['smelt_silver_bar'];
    check('silver: mined at level 20 for one Silver Ore, 3 seconds, 15 XP', sm?.level === 20 && sm.seconds === 3 && sm.xp === 15 && sm.outputs.length === 1 && sm.outputs[0].item === 'silver_ore' && sm.outputs[0].qty === 1);
    check('silver: the bar needs one ore and no coal, level 20, 5 seconds, 8 XP (D97)', sb?.level === 20 && sb.seconds === 5 && sb.xp === 8 && sb.inputs.length === 1 && sb.inputs[0].item === 'silver_ore' && sb.inputs[0].qty === 1 && sb.outputs[0]?.item === 'silver_bar');
    check('silver: its tab sits after iron, with the bar and no gear yet', METALS.indexOf('silver') === METALS.indexOf('iron') + 1 && METALS.indexOf('gold') === METALS.indexOf('silver') + 1 && ACTIONS.filter((a) => metalOf(a) === 'silver').length === 1);
    check('silver: ore 12, bar 30, with their own icon files', ITEM_BY_ID['silver_ore'].value === 12 && ITEM_BY_ID['silver_bar'].value === 30 && ['silver_ore', 'silver_bar'].every((id) => ITEM_ICON[id] === id && existsSync(join(ROOT, 'src/assets/icons', `${id}.png`))));
  }
  // gold (D69): ore and bar only, like silver
  {
    const gm = ACTION_BY_ID['mine_gold']; const gb = ACTION_BY_ID['smelt_gold_bar'];
    check('gold: mined at level 28 for one Gold Ore, 4 seconds, 19 XP (D95)', gm?.level === 28 && gm.seconds === 4 && gm.xp === 19 && gm.outputs.length === 1 && gm.outputs[0].item === 'gold_ore' && gm.outputs[0].qty === 1);
    check('gold: the bar needs one ore and no coal, level 28, 5 seconds, 10 XP (D97)', gb?.level === 28 && gb.seconds === 5 && gb.xp === 10 && gb.inputs.length === 1 && gb.inputs[0].item === 'gold_ore' && gb.inputs[0].qty === 1 && gb.outputs[0]?.item === 'gold_bar');
    check('gold: its tab sits between silver and steel, with the bar and no gear', METALS.indexOf('gold') === METALS.indexOf('silver') + 1 && METALS.indexOf('steel') === METALS.indexOf('gold') + 1 && ACTIONS.filter((a) => metalOf(a) === 'gold').length === 1);
    check('gold: ore 15, bar 25, with their own icon files', ITEM_BY_ID['gold_ore'].value === 15 && ITEM_BY_ID['gold_bar'].value === 25 && ['gold_ore', 'gold_bar'].every((id) => ITEM_ICON[id] === id && existsSync(join(ROOT, 'src/assets/icons', `${id}.png`))));
  }
  check('tiers: the highest placeholder level is under 99', Math.max(...ACTIONS.filter((a) => a.id.includes('tier')).map((a) => a.level)) < 99);
  check('tiers: the smithing tab for a placeholder tier reads "Tier 4"', /`Tier \$\{m\.slice\(4\)\}`/.test(ui));
  check('icons: nothing is left on the backlog and every tier item has its own icon file', ICON_BACKLOG.length === 0 && ITEMS.filter((i) => i.id.startsWith('tier')).every((i) => ITEM_ICON[i.id] === i.id && existsSync(join(ROOT, 'src/assets/icons', `${i.id}.png`))));
  check('smithing: the tabs together cover every smithing action once', METALS.reduce((n, m) => n + smith.filter((a) => metalOf(a) === m).length, 0) === smith.length);
  check('smithing page: tabs, only the chosen metal is listed, the choice is remembered', /data-metal="\$\{m\}"/.test(ui) && /all\.filter\(\(a\) => metalOf\(a\) === settings\.smithMetal\)/.test(ui) && /settings\.smithMetal = t\.dataset\.metal;\n    saveSettings\(settingsKey, settings\);/.test(ui));
  check('SKILLS.md describes the metal tabs', /## Smithing by metal/.test(read('SKILLS.md')));

  // Shop rows
  const rowsU = tableUnder(read('PROGRESSION.md'), 'Unlocks');
  check('PROGRESSION.md lists every shop row once', rowsU.length === UNLOCKS.length);
  for (const u of UNLOCKS) {
    const row = rowsU.find((r) => r[0] === u.id);
    check(`shop row ${u.id} documented (name, effect, price, needs)`, !!row && row[1] === u.name && row[2] === effectText(u) && row[3] === String(u.price) && row[4] === (u.requires ?? '-'));
    check(`shop row ${u.id} gives something, costs something, needs a real row`, effectText(u) !== '' && u.price > 0 && (!u.requires || !!UNLOCK_BY_ID[u.requires]));
  }
  check('shop: ids are unique and no row needs itself', new Set(UNLOCKS.map((u) => u.id)).size === UNLOCKS.length && UNLOCKS.every((u) => u.requires !== u.id));
  // No shop row is a chain any more (D63), so the chain rules are tested with two rows made for the audit and removed again.
  UNLOCK_BY_ID.__chain_a = { id: '__chain_a', name: 'Chain A', offlineHours: 3, price: 100 };
  UNLOCK_BY_ID.__chain_b = { id: '__chain_b', name: 'Chain B', offlineHours: 5, price: 250, requires: '__chain_a' };
  const first = UNLOCK_BY_ID.__chain_a;
  const second = UNLOCK_BY_ID.__chain_b;
  const sh = newGame(T);
  check('shop: an unknown row is refused', !buyUnlock(sh, 'nope').ok);
  check('shop: not enough coins is refused and nothing changes', !buyUnlock(sh, first.id).ok && sh.account.unlocks.length === 0);
  sh.account.bank.coins = first.price + second.price + 5;
  check('shop: a row that needs another is refused with its name', (() => { const r = buyUnlock(sh, second.id); return !r.ok && r.reason.includes(UNLOCK_BY_ID[first.id].name); })() && sh.account.unlocks.length === 0);
  const before = offlineCapHours(sh);
  check('shop: buying takes exactly the price and applies the effect', buyUnlock(sh, first.id).ok && sh.account.bank.coins === second.price + 5 && offlineCapHours(sh) === before + first.offlineHours! && sh.account.unlocks.includes(first.id));
  check('shop: a row can only be bought once', !buyUnlock(sh, first.id).ok && sh.account.bank.coins === second.price + 5);
  check('shop: the next row opens once the first is owned', buyUnlock(sh, second.id).ok && sh.account.bank.coins === 5);
  const ex = newGame(T);
  ex.account.bank.coins = 100_000;
  const rest = UNLOCKS.find((u) => u.offlineHours && !u.requires)!;
  const slot = UNLOCKS.find((u) => u.characterSlots)!;
  buyUnlock(ex, rest.id); buyUnlock(ex, slot.id);
  check('shop: rest and character rows change the offline cap and the character slots', offlineCapHours(ex) === C.BASE_OFFLINE_HOURS + rest.offlineHours! && characterSlots(ex) === C.BASE_CHARACTER_SLOTS + slot.characterSlots!);
  check('shop: exactly the price in coins is spent when the Bank holds exactly that', (() => { const e = newGame(T); e.account.bank.coins = first.price; return buyUnlock(e, first.id).ok && (e.account.bank.coins ?? 0) === 0; })());
  delete UNLOCK_BY_ID.__chain_a; delete UNLOCK_BY_ID.__chain_b;
  check('shop page: rows, prices, Buy buttons that disable, owned and needs states', /shopCard\(u\.id, owned/.test(ui) && /data-shoprow="\$\{row\}"/.test(ui) && /data-buy="\$\{u\.id\}"\$\{can \? '' : ' disabled'\}/.test(ui) && /const can = !owned && !need && coins >= price;/.test(ui) && /Needs \$\{need\} first/.test(ui) && /Owned/.test(ui) && /buyUnlock\(state, u\.id\)/.test(ui) && /page === SHOP_PAGE\) renderShopPage\(\)/.test(ui));
  // the repeatable Bank Slot row (D41)
  const bs = UNLOCK_BY_ID.bank_slot;
  const rb = newGame(T);
  rb.account.bank.coins = 100_000;
  const prices: number[] = [];
  for (let i = 0; i < 30; i++) {
    const c0 = rb.account.bank.coins;
    const ok = buyUnlock(rb, 'bank_slot').ok;
    prices.push(c0 - rb.account.bank.coins);
    if (!ok) break;
  }
  check('shop: the Bank Slot row is the only Bank row and gives one slot', UNLOCKS.filter((u) => u.bankSlots).length === 1 && bs.bankSlots === 1 && bs.priceGrowth! > 1 && !bs.requires);
  check('shop: a new account has 25 Bank slots and each Bank Slot bought adds exactly one', C.BASE_BANK_SLOTS === 25 && bankSlots(rb) === C.BASE_BANK_SLOTS + 30);
  check('shop: the Bank Slot row can be bought again and again', ownedCount(rb, 'bank_slot') === 30);
  check('shop: each purchase costs the scaled price, rising and rounded', prices.every((p, i) => p === Math.round(bs.price * Math.pow(bs.priceGrowth!, i))) && prices.every((p, i) => i === 0 || p >= prices[i - 1]) && prices[0] === bs.price && prices[29] > prices[0]);
  check('shop: unlockPrice is the base price for a fresh row and grows with the count', unlockPrice(bs, 0) === bs.price && unlockPrice(bs, 10) === Math.round(bs.price * Math.pow(bs.priceGrowth!, 10)) && unlockPrice(UNLOCK_BY_ID.auto_eat, 5) === UNLOCK_BY_ID.auto_eat.price);
  const poor = newGame(T);
  poor.account.bank.coins = bs.price - 1;
  check('shop: one coin short buys nothing', !buyUnlock(poor, 'bank_slot').ok && poor.account.unlocks.length === 0 && poor.account.bank.coins === bs.price - 1);
  // D63: one repeatable Longer Rest row, +2 hours, at most 4 times
  const restRow = UNLOCK_BY_ID.rest;
  const rr = newGame(T); rr.account.bank.coins = 1_000_000;
  const baseHours = offlineCapHours(rr);
  const stepHours: number[] = [];
  for (let i = 0; i < 4; i++) { check(`shop: Longer Rest purchase ${i + 1} works and costs ${unlockPrice(restRow, i)}`, buyUnlock(rr, 'rest').ok); stepHours.push(offlineCapHours(rr) - baseHours); }
  check('shop: each Longer Rest adds 2 hours, so 8 in all', stepHours.join() === '2,4,6,8');
  check('shop: a fifth Longer Rest is refused and nothing is charged', (() => { const c = rr.account.bank.coins; const r = buyUnlock(rr, 'rest'); return !r.ok && r.reason === 'all bought' && rr.account.bank.coins === c && ownedCount(rr, 'rest') === 4 && offlineCapHours(rr) - baseHours === 8; })());
  check('shop: Longer Rest costs 3000 then 1.6 times more each time', unlockPrice(restRow, 0) === 3000 && unlockPrice(restRow, 1) === 4800 && unlockPrice(restRow, 3) === 12288 && restRow.maxCount === 4);
  check('shop page: a fully bought capped row reads All bought and says bought N of the limit', /u\.maxCount !== undefined \? 'All bought' : 'Owned'/.test(ui) && /bought \$\{count\} of \$\{u\.maxCount\}/.test(ui));
  // D104: Restful Sleep buys the offline share up, four times, never to parity
  const sleepRow = UNLOCK_BY_ID.restful;
  const sl = newGame(T); sl.account.bank.coins = 1_000_000;

// ---------- Status effects (D105) ----------
{
  const fxGame = (effects: { id: string; amount?: number }[] = [], hp?: number) => {
    const g = newGame(T0, 1);
    g.account.bank.bronze_sword = 1;
    equip(g, 'c1', 'bronze_sword');
    const ch = g.characters[0];
    for (const id of ['hitpoints', 'strength', 'ranged', 'magic']) ch.skillXp[id] = totalXpForLevel(50);
    ch.hp = hp ?? maxHp(ch);
    // A monster that never hits and never dies, so only the effects move the numbers.
    ch.combat = { monsterId: 't_dummy', monsterHp: 99999, playerMs: 99999, monsterMs: 99999, respawnMs: 0, powerStrike: false, stagger: 0, special: null, effects: [] };
    for (const e of effects) applyEffect(ch, e.id, e.amount ?? 0);
    return g;
  };
  const advance = (g: GameState, ms: number, step = 1000) => { const rep = emptyReport(); for (let t = 0; t < ms; t += step) tick(g, step, { active: false }, rep); return rep; };

  check('effects (D105): every effect in the table is documented with its interval, ticks, damage and drain', (() => {
    const rows = tableUnder(read('COMBAT.md'), 'Status effects');
    return rows.length === EFFECTS.length && EFFECTS.every((e) => {
      const r = rows.find((x) => x[0] === e.id);
      return !!r && r[1] === e.name && r[2] === String(e.intervalMs) && r[3] === String(e.ticks)
        && r[4] === (e.damage ? `${e.damage.min} to ${e.damage.max}` : '-') && r[5] === (e.drains ?? '-') && r[6] === e.description;
    });
  })());
  check('effects (D105): poison is 8 to 15 every 3 s for 10 ticks, and toxic the same damage every 2 s for 15', (() => {
    const p = EFFECT_BY_ID.poison, t = EFFECT_BY_ID.toxic;
    return p.intervalMs === 3000 && p.ticks === 10 && p.damage!.min === 8 && p.damage!.max === 15
      && t.intervalMs === 2000 && t.ticks === 15 && t.damage!.min === p.damage!.min && t.damage!.max === p.damage!.max;
  })());

  const hurts = (ch: { log: string[] }, name: string) => ch.log.filter((l) => l.startsWith(`${name} hurts you for `)).length;
  const pz = fxGame([{ id: 'poison' }]);
  const full = maxHp(pz.characters[0]);
  advance(pz, 2900, 100);
  check('effects (D105): nothing happens before the first tick is due', pz.characters[0].hp === full && hurts(pz.characters[0], 'Poison') === 0 && pz.characters[0].combat!.effects[0].ticksLeft === 10);
  advance(pz, 200, 100);
  const lost = full - pz.characters[0].hp;
  check('effects (D105): the first tick takes 8 to 15 off and spends one tick', lost >= 8 && lost <= 15 && hurts(pz.characters[0], 'Poison') === 1 && pz.characters[0].combat!.effects[0].ticksLeft === 9, String(lost));
  advance(pz, 25_900, 100); // 29.0 s in: nine ticks spent, one still to come
  check('effects (D105): the ticks come one every 3 seconds, no faster and no slower', pz.characters[0].combat!.effects[0]?.ticksLeft === 1, JSON.stringify(pz.characters[0].combat!.effects));
  advance(pz, 1200, 100); // 30.2 s in: the tenth has landed and it is over
  const gone = pz.characters[0];
  check('effects (D105): poison is gone after its tenth tick and hurts no more', gone.combat!.effects.length === 0 && hurts(gone, 'Poison') > 0);
  check('effects (D105): the log says it wore off', gone.log.includes('Poison wears off.'), gone.log.join(' | '));
  const after = gone.hp;
  advance(pz, 20_000, 100);
  check('effects (D105): once it is over the character only heals', pz.characters[0].hp > after);

  // over the same stretch Toxic must land more ticks than Poison: 15 of them to 10, in the same half minute
  const slow = fxGame([{ id: 'poison' }]), fast = fxGame([{ id: 'toxic' }]);
  advance(slow, 20_100, 100); advance(fast, 20_100, 100);
  const spent = (g: GameState, id: string) => EFFECT_BY_ID[id].ticks - (g.characters[0].combat!.effects[0]?.ticksLeft ?? 0);
  check('effects (D105): over the same stretch Toxic lands more ticks than Poison', spent(fast, 'toxic') === 10 && spent(slow, 'poison') === 6, `${spent(fast, 'toxic')} vs ${spent(slow, 'poison')}`);

  check('effects (D105): a tick lands at the same moment however big the step is', (() => {
    const big = fxGame([{ id: 'poison' }]), small = fxGame([{ id: 'poison' }]);
    advance(big, 12_000, 4000); advance(small, 12_000, 50);
    return big.characters[0].hp === small.characters[0].hp && big.rng === small.rng;
  })());

  check('effects (D105): a second application refreshes the ticks and keeps the larger drain, it does not stack', (() => {
    const g = fxGame([{ id: 'enfeeble', amount: 4 }]);
    advance(g, 7000, 100);
    const ch = g.characters[0];
    applyEffect(ch, 'enfeeble', 2);
    const one = ch.combat!.effects.length === 1 && ch.combat!.effects[0].ticksLeft === EFFECT_BY_ID.enfeeble.ticks && ch.combat!.effects[0].amount === 4;
    applyEffect(ch, 'enfeeble', 9);
    return one && ch.combat!.effects.length === 1 && ch.combat!.effects[0].amount === 9;
  })());

  check('effects (D105): a drain takes levels off the largest hit and nothing off accuracy or defence', (() => {
    const clean = fxGame(), weak = fxGame([{ id: 'enfeeble', amount: 10 }]);
    const a = clean.characters[0], b = weak.characters[0];
    return playerMaxHit(b) < playerMaxHit(a) && accuracyRating(b) === accuracyRating(a) && defenceRating(b) === defenceRating(a)
      && drainedLevels(b, 'strength') === 10 && damageLevel(b, 'strength') === boostedLevel(b, 'strength') - 10;
  })());
  check('effects (D105): each style has a drain of its own, and it only touches that style', (() => {
    const pairs: [string, 'strength' | 'ranged' | 'magic'][] = [['enfeeble', 'strength'], ['blind', 'ranged'], ['addled', 'magic']];
    return pairs.every(([id, skill]) => {
      const g = fxGame([{ id, amount: 5 }]);
      const ch = g.characters[0];
      return drainedLevels(ch, skill) === 5 && pairs.filter(([, s]) => s !== skill).every(([, other]) => drainedLevels(ch, other) === 0);
    });
  })());
  check('effects (D105): the level that sets the largest hit never falls below 1', (() => {
    const g = fxGame([{ id: 'enfeeble', amount: 999 }]);
    const ch = g.characters[0];
    return damageLevel(ch, 'strength') === 1 && playerMaxHit(ch) >= 1;
  })());

  check('effects (D105): a tick goes through the same damage path, so auto-eat answers it', (() => {
    const g = fxGame([{ id: 'poison' }], 30);
    g.account.unlocks.push('auto_eat');
    g.account.bank.bread = 50;
    g.characters[0].food = 'bread';
    advance(g, 4000, 100);
    return g.account.bank.bread < 50;
  })());
  check('effects (D105): poison can kill, and the defeat ends the fight and the poison with it', (() => {
    const g = fxGame([{ id: 'poison' }], 8);
    advance(g, 4000, 100);
    const ch = g.characters[0];
    return ch.combat === null && ch.hp === maxHp(ch) && ch.log.some((l) => l.startsWith('You are defeated'));
  })());
  check('effects (D105): stopping the fight leaves the character clean', (() => {
    const g = fxGame([{ id: 'poison' }, { id: 'blind', amount: 3 }]);
    const ch = g.characters[0];
    const was = ch.hp;
    ch.combat = null; // what endFight and a defeat both do
    advance(g, 30_000, 100);
    return ch.combat === null && ch.hp >= was && drainedLevels(ch, 'ranged') === 0 && ch.log.every((l) => !l.startsWith('Poison hurts'));
  })());
  check('effects (D105): Second Wind clears everything on you at once', (() => {
    const g = fxGame([{ id: 'poison' }, { id: 'enfeeble', amount: 5 }]);
    const ch = g.characters[0];
    ch.abilityBar = ['second_wind'];
    ch.skillXp.attack = totalXpForLevel(50);
    const r = useAbility(g, 'c1', 'second_wind', true);
    return r.ok && ch.combat!.effects.length === 0 && drainedLevels(ch, 'strength') === 0 && ch.log.some((l) => l.startsWith('Second Wind clears'));
  })());
  check('effects (D105): the ability still promises the cure it now performs', ABILITY_BY_ID.second_wind.description.includes('clears anything harmful on you'));
  check('effects (D105): the fight window shows a chip for each effect with the ticks it has left', /<div class="effects" data-effects><\/div>/.test(ui) && /put\('\[data-effects\]'/.test(ui) && /class="fx"[^`]*\$\{fx\.name\}\$\{fx\.drains \? ` -\$\{e\.amount\}` : ''\} · \$\{e\.ticksLeft\}/.test(ui));
  check('effects (D105): a save from before them is migrated with no effects on a running fight', (() => {
    const old = JSON.parse(serialize(newGame(T0)));
    old.version = 19;
    old.characters[0].combat = { monsterId: 't_rat', monsterHp: 5, playerMs: 0, monsterMs: 0, respawnMs: 0, powerStrike: false, stagger: 0 };
    const now = deserialize(JSON.stringify(old));
    return now.version === C.SAVE_VERSION && Array.isArray(now.characters[0].combat!.effects) && now.characters[0].combat!.effects.length === 0;
  })());
}


// ---------- A monster that applies an effect (D106) ----------
{
  const rows = tableUnder(read('COMBAT.md'), 'Monster effects');
  const withEffect = MONSTERS.filter((m) => m.effect);
  check('monster effects (D106): every monster that can apply one is documented, and no other', rows.length === withEffect.length
    && withEffect.every((m) => { const r = rows.find((x) => x[0] === m.id);
      return !!r && r[1] === m.effect!.name && r[2] === m.effect!.id && r[3] === String(m.effect!.chance) && r[4] === (m.effect!.levels === undefined ? '-' : String(m.effect!.levels)); }));
  check('monster effects (D106): every effect a monster names is one that exists', withEffect.every((m) => !!EFFECT_BY_ID[m.effect!.id] && m.effect!.chance > 0 && m.effect!.chance <= 1 && m.effect!.name.length > 0));
  check('monster effects (D106): a drain says how many levels it takes, and only a drain does', withEffect.every((m) => (EFFECT_BY_ID[m.effect!.id].drains ? (m.effect!.levels ?? 0) > 0 : m.effect!.levels === undefined)));
  check('monster effects (D106): the three swamp monsters that drop a Poison Sac are the three that can afflict you', withEffect.map((m) => m.id).join() === 'bog_toad,fen_hag,swamp_hydra'
    && withEffect.every((m) => m.loot.some((d) => d.item === 'poison_sac')));

  // A monster whose every attack is special, so the telegraph and what lands can be read without waiting on chance.
  fixtureMonster({ id: 't_spitter', name: 'Spitter', hitpoints: 100000, accuracy: 100000, defence: 100000, maxHit: 1, attackSeconds: 2, weakness: 'stab', attack: 'slash', xp: 0, loot: [], effect: { id: 'poison', chance: 1, name: 'Venom Spit' } });
  fixtureMonster({ id: 't_misser', name: 'Misser', hitpoints: 100000, accuracy: 0, defence: 100000, maxHit: 1, attackSeconds: 2, weakness: 'stab', attack: 'slash', xp: 0, loot: [], effect: { id: 'poison', chance: 1, name: 'Venom Spit' } });
  const spitFight = (monster: string) => { const g = newGame(T0, 1); g.account.bank.bronze_sword = 1; equip(g, 'c1', 'bronze_sword'); g.characters[0].skillXp.hitpoints = totalXpForLevel(70); g.characters[0].hp = maxHp(g.characters[0]); startFight(g, 'c1', monster); return g; };
  const advance = (g: GameState, ms: number, step = 100) => { const rep = emptyReport(); for (let t = 0; t < ms; t += step) tick(g, step, { active: false }, rep); return rep; };

  check('monster effects (D106): the special is chosen as the attack is armed, before it lands', (() => {
    const g = spitFight('t_spitter');
    return g.characters[0].combat!.special === 'poison' && g.characters[0].combat!.effects.length === 0;
  })());
  check('monster effects (D106): a monster with no effect never telegraphs one', (() => {
    const g = spitFight('t_rat');
    advance(g, 10_000);
    return g.characters[0].combat!.special === null;
  })());
  check('monster effects (D106): the hit that was telegraphed is the hit that applies it', (() => {
    const g = spitFight('t_spitter');
    advance(g, 2100);
    const c = g.characters[0].combat!;
    return c.effects.length === 1 && c.effects[0].id === 'poison' && g.characters[0].log.some((l) => l.includes('Venom Spits you for'));
  })());
  check('monster effects (D106): an attack that misses wastes the special', (() => {
    const g = spitFight('t_misser');
    advance(g, 20_000);
    const ch = g.characters[0];
    return ch.combat!.effects.length === 0 && ch.log.some((l) => l === 'The Misser misses you with Venom Spit.');
  })());
  check('monster effects (D106): what the bar announced is what that very attack applies', (() => {
    fixtureMonster({ id: 't_half', name: 'Half', hitpoints: 100000, accuracy: 100000, defence: 100000, maxHit: 1, attackSeconds: 2, weakness: 'stab', attack: 'slash', xp: 0, loot: [], effect: { id: 'poison', chance: 0.5, name: 'Venom Spit' } });
    const g = spitFight('t_half');
    const ch = g.characters[0];
    let told = 0;
    for (let n = 0; n < 30; n++) {
      ch.combat!.effects = []; // start each attack clean, so what lands is only ever this attack's doing
      const announced = ch.combat!.special === 'poison';
      advance(g, 2000);
      if (!ch.combat) return false;
      if (announced !== ch.combat.effects.length > 0) return false;
      if (announced) told += 1;
    }
    return told > 5 && told < 25; // and the bar did announce it some of the time, or the check proves nothing
  })());
  check('monster effects (D106): a drain arrives as deep as the monster says', (() => {
    fixtureMonster({ id: 't_hag', name: 'Hag', hitpoints: 100000, accuracy: 100000, defence: 100000, maxHit: 1, attackSeconds: 2, weakness: 'stab', attack: 'slash', xp: 0, loot: [], effect: { id: 'enfeeble', chance: 1, name: 'Withering Touch', levels: 6 } });
    const g = spitFight('t_hag');
    advance(g, 2100);
    return drainedLevels(g.characters[0], 'strength') === 6;
  })());
  check('monster effects (D106): the chance is read every time an attack is armed, not once a fight', (() => {
    fixtureMonster({ id: 't_coin', name: 'Coin', hitpoints: 100000, accuracy: 0, defence: 100000, maxHit: 1, attackSeconds: 2, weakness: 'stab', attack: 'slash', xp: 0, loot: [], effect: { id: 'poison', chance: 0.5, name: 'Venom Spit' } });
    const g = spitFight('t_coin');
    let armed = 0;
    for (let n = 0; n < 40; n++) { advance(g, 2100); if (g.characters[0].combat!.special === 'poison') armed += 1; }
    // Every attack misses, so nothing ever lands: what varies is only the roll made as each attack is armed.
    return armed > 5 && armed < 35;
  })());
  check('monster effects (D106): nothing is announced while the next monster is still on its way', /const coming = c && m && !waiting && c\.special \? m\.effect : null;/.test(ui));
  check('monster effects (D106): the fight window colours the attack bar and names what is coming', /data-matkbar/.test(ui) && /el\.classList\.toggle\('special', !!coming\)/.test(ui) && /\$\{coming\.name\} incoming/.test(ui));
  check('monster effects (D106): a fight and a respawn both arm the monster the same way', /armMonster\(state, ch\.combat, m\);/.test(read('src/core/combat.ts')) && /armMonster\(state, ch\.combat, m\);/.test(read('src/core/commands.ts'))
    && !/monsterMs = Math\.round\(m\.attackSeconds \* 1000\)/.test(read('src/core/commands.ts')));
}


// ---------- The fight view's labelled bars (D108) ----------
{
  const bars = [
    ['hp', 'data-pbar', 'data-php'],
    ['prayer', 'data-prayerbar', 'data-prayerval'],
    ['atk', 'data-patk', 'data-patkval'],
  ] as const;
  for (const [kind, fill, val] of bars) {
    check(`fight view (D108): your ${kind} bar holds its fill and its value`, new RegExp(`<div class="statbar ${kind}"><span class="fill" ${fill}></span><b class="val" ${val}></b></div>`).test(ui));
  }
  check('fight view (D108): the monster has the same two bars', /<div class="statbar hp"><span class="fill" data-mbar><\/span><b class="val" data-mhp><\/b><\/div>/.test(ui)
    && /<div class="statbar atk" data-matkbar><span class="fill" data-matk><\/span><b class="val" data-matkval><\/b><\/div>/.test(ui));
  check('fight view (D108): the hit points read "HP now / most" inside the bar, and no line of text is left over', /textContent = `HP \$\{Math\.ceil\(ch\.hp\)\} \/ \$\{maxHp\(ch\)\}`/.test(ui)
    && /textContent = c && m \? `HP \$\{Math\.max\(0, c\.monsterHp\)\} \/ \$\{m\.hitpoints\}`/.test(ui)
    && !/\$\{Math\.ceil\(ch\.hp\)\} \/ \$\{maxHp\(ch\)\} HP/.test(ui));
  check('fight view (D108): the prayer bar is always there and says its points, whether or not a prayer is on', /textContent = `Prayer \$\{ch\.prayerPoints\} \/ \$\{maxPrayerPoints\(ch\)\}`/.test(ui)
    && !/ch\.prayers\.length \? ` · Prayer/.test(ui));
  check('fight view (D108): an attack bar counts the seconds down to the swing', /`Attack \$\{\(Math\.max\(0, c\.playerMs\) \/ 1000\)\.toFixed\(1\)\} s`/.test(ui)
    && /\$\{c\.special \? m\.effect!\.name : 'Attack'\} \$\{\(Math\.max\(0, c\.monsterMs\) \/ 1000\)\.toFixed\(1\)\} s/.test(ui));
  check('fight view (D108): the Prayer box no longer carries a second prayer bar, and keeps its points and its button', !/<span class="bar slim"><span data-prayerbar><\/span><\/span>/.test(ui)
    && /<span data-prayerpts><\/span> points/.test(ui) && /data-offer="10"/.test(ui));
  check('fight view (D108): the bars run the width of the hero box, not the equipment column', /<div class="herobars">/.test(ui)
    && /\.herobars \{ flex: 1 1 100%; order: 1; \}/.test(read('index.html')));
  check('fight view (D108): a bar is tall enough for its value, which sits over the fill in white', /\.statbar\{position:relative;align-self:stretch;height:26px/.test(read('index.html'))
    && /\.statbar > \.val\{position:absolute;inset:0;[^}]*color:#fff;text-shadow:/.test(read('index.html')));
  check('fight view (D108): the document says the bars carry their values', /\*\*The bars \(D108\)\.\*\*/.test(read('COMBAT.md')) && /one bar to a line/.test(read('COMBAT.md')));
}


// ---------- The cooking fire's fuel (D110) ----------
{
  const LADDER = ['normal_logs', 'oak_logs', 'willow_logs', 'amberwood_logs', 'duskwood_logs', 'elderwood_logs', 'prismwood_logs', 'aetherbark_logs'];
  check('fuel (D110): every log is a fuel, in the woodcutting order, a tenth more each tier from 1.1 to 1.8', FUELS.map((f) => f.id).join() === LADDER.join()
    && FUELS.every((f, i) => Math.abs(f.fuel!.xp - (1.1 + i / 10)) < 1e-9) && ITEMS.filter((i) => i.fuel).length === LADDER.length);
  check('fuel (D110): nothing but a log can be burned', ITEMS.every((i) => !i.fuel || i.tag === 'Logs'));

  const cook = (fuel: string | null, logs = 10) => {
    const g = newGame(T0, 1);
    g.characters[0].skillXp.cooking = totalXpForLevel(20);
    g.account.bank.raw_carp = 100;
    for (const id of LADDER) g.account.bank[id] = logs;
    if (fuel !== null) check(`fuel (D110): ${fuel} can be chosen`, setFuel(g, 'c1', fuel).ok);
    startAction(g, 'c1', 'cook_carp');
    return g;
  };
  const ran = (g: GameState, ms: number) => { const rep = emptyReport(); for (let t = 0; t < ms; t += 1000) tick(g, 1000, { active: false }, rep); return rep; };
  const CARP = ACTION_BY_ID.cook_carp;

  const bare = cook(null);
  ran(bare, 30_000);
  const cooks = bare.characters[0].skillXp.cooking;
  check('fuel (D110): with no fuel chosen a cook gives its plain XP and burns nothing', bare.account.bank.normal_logs === 10 && bare.account.bank.oak_logs === 10
    && cooks === totalXpForLevel(20) + 10 * CARP.xp, String(cooks - totalXpForLevel(20)));
  // D111: a cook can come out twice, so what the Bank holds is the raw fish spent, not the helpings made.
  check('fuel (D110): ten cooks happened', bare.account.bank.raw_carp === 90 && bare.account.bank.cooked_carp >= 10 && bare.account.bank.cooked_carp <= 20);

  const oak = cook('oak_logs');
  ran(oak, 30_000);
  check('fuel (D110): a chosen log is burned one per cook and multiplies that cook XP', oak.account.bank.oak_logs === 0 && oak.account.bank.raw_carp === 90
    && Math.abs(oak.characters[0].skillXp.cooking - (totalXpForLevel(20) + 10 * CARP.xp * 1.2)) < 1e-6
    && oak.account.bank.normal_logs === 10, `${oak.account.bank.oak_logs} logs left, ${oak.characters[0].skillXp.cooking - totalXpForLevel(20)} xp`);
  check('fuel (D110): the better wood gives more than the worse', (() => {
    const a = cook('normal_logs'), b = cook('aetherbark_logs');
    ran(a, 30_000); ran(b, 30_000);
    return b.characters[0].skillXp.cooking > a.characters[0].skillXp.cooking && a.characters[0].skillXp.cooking > bare.characters[0].skillXp.cooking;
  })());
  check('fuel (D110): when the fuel runs out the cooking does not, it just goes back to plain XP', (() => {
    const g = cook('oak_logs', 3);
    ran(g, 30_000);
    return g.account.bank.oak_logs === 0 && g.account.bank.raw_carp === 90
      && Math.abs(g.characters[0].skillXp.cooking - (totalXpForLevel(20) + 3 * CARP.xp * 1.2 + 7 * CARP.xp)) < 1e-6;
  })());
  check('fuel (D110): only cooking burns fuel', (() => {
    const g = newGame(T0, 1);
    g.characters[0].skillXp.crafting = totalXpForLevel(20);
    g.account.bank.cowhide = 20; g.account.bank.oak_logs = 10;
    setFuel(g, 'c1', 'oak_logs');
    startAction(g, 'c1', 'craft_leather');
    ran(g, 30_000);
    return g.account.bank.oak_logs === 10 && g.account.bank.leather > 0;
  })());
  check('fuel (D110): a thing that is not a log cannot be the fire, and the choice stands', (() => {
    const g = cook('willow_logs');
    const bad = setFuel(g, 'c1', 'raw_carp');
    return !bad.ok && bad.reason === 'not a fuel' && g.characters[0].fuel === 'willow_logs' && setFuel(g, 'c1', null).ok && g.characters[0].fuel === null;
  })());
  check('fuel (D110): the choice is the character\'s own and survives a save', (() => {
    const g = cook('duskwood_logs');
    createCharacter(g, 'Pat');
    const back = deserialize(serialize(g));
    return back.characters[0].fuel === 'duskwood_logs' && back.characters[1].fuel === null;
  })());
  check('fuel (D110): a save from before the fire gives every character no fuel', (() => {
    const old = JSON.parse(serialize(newGame(T0)));
    old.version = 21;
    for (const c of old.characters) delete c.fuel;
    const now = deserialize(JSON.stringify(old));
    return now.version === C.SAVE_VERSION && now.characters.every((c) => c.fuel === null);
  })());
  check('fuel (D110): the Cooking page offers no fuel and every log, and says the fire is never needed', /sk\.id === 'cooking' \? fuelPanel\(ch\) : ''/.test(ui)
    && /\[null, \.\.\.FUELS\.map\(\(f\) => f\.id\)\]\.map\(tile\)/.test(ui) && /Never needed: with none, a cook still gives its plain XP\./.test(ui));
}


// ---------- A perfect cook (D111) ----------
{
  const CARP = ACTION_BY_ID.cook_carp, SHARK = ACTION_BY_ID.cook_shark;
  check('perfect cook (D111): the chance at the recipe\'s own level is the base one', perfectCookChance(CARP, CARP.level) === C.PERFECT_COOK_BASE && perfectCookChance(SHARK, SHARK.level) === C.PERFECT_COOK_BASE);
  check('perfect cook (D111): it grows with every level above the recipe', perfectCookChance(CARP, CARP.level + 10) === C.PERFECT_COOK_BASE + 10 * C.PERFECT_COOK_PER_LEVEL
    && perfectCookChance(SHARK, SHARK.level + 5) > perfectCookChance(SHARK, SHARK.level));
  check('perfect cook (D111): it never passes the cap, and Carp reaches it at level 51', perfectCookChance(CARP, 99) === C.PERFECT_COOK_MAX && perfectCookChance(CARP, 51) === C.PERFECT_COOK_MAX
    && perfectCookChance(CARP, 50) < C.PERFECT_COOK_MAX);
  check('perfect cook (D111): a level below the recipe is not punished below the base', perfectCookChance(SHARK, 1) === C.PERFECT_COOK_BASE);
  check('perfect cook (D111): nothing but a cook has one', ACTIONS.filter((a) => a.skill !== 'cooking').every((a) => perfectCookChance(a, 99) === 0)
    && ACTIONS.filter((a) => a.skill === 'cooking').every((a) => perfectCookChance(a, 99) > 0));

  const cookRun = (level: number, raw: number, seed: number) => {
    const g = newGame(T0, seed);
    g.characters[0].skillXp.cooking = totalXpForLevel(level);
    g.account.bank.raw_carp = raw;
    startAction(g, 'c1', 'cook_carp');
    for (let t = 0; t < raw * 3000 + 3000; t += 1000) tick(g, 1000, { active: false }, emptyReport());
    return g;
  };
  check('perfect cook (D111): one raw fish can give two cooked, and never more', (() => {
    let doubles = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const g = cookRun(99, 200, seed);
      const made = g.account.bank.cooked_carp ?? 0;
      if (g.account.bank.raw_carp !== 0 || made < 200 || made > 400) return false;
      doubles += made - 200;
    }
    return doubles > 0;
  })());
  check('perfect cook (D111): the cap is roughly what comes out at level 99, and far more than at level 1', (() => {
    let high = 0, low = 0;
    for (let seed = 1; seed <= 6; seed++) {
      high += (cookRun(99, 300, seed).account.bank.cooked_carp ?? 0) - 300;
      low += (cookRun(1, 300, seed).account.bank.cooked_carp ?? 0) - 300;
    }
    const rate = high / 1800;
    return Math.abs(rate - C.PERFECT_COOK_MAX) < 0.05 && high > low * 2;
  })());
  check('perfect cook (D111): a perfect cook spends only the one raw fish and the one log', (() => {
    const g = newGame(T0, 3);
    g.characters[0].skillXp.cooking = totalXpForLevel(99);
    g.account.bank.raw_carp = 100; g.account.bank.oak_logs = 100;
    setFuel(g, 'c1', 'oak_logs');
    startAction(g, 'c1', 'cook_carp');
    for (let t = 0; t < 303_000; t += 1000) tick(g, 1000, { active: false }, emptyReport());
    const made = g.account.bank.cooked_carp ?? 0;
    return g.account.bank.raw_carp === 0 && g.account.bank.oak_logs === 0 && made > 100 && made <= 200;
  })());
  check('perfect cook (D111): the recipe card shows the chance', /\$\{a\.skill === 'cooking' \? `\$\{Math\.round\(perfectCookChance\(a, lvl\) \* 100\)\}% perfect · ` : ''\}/.test(ui));
  check('perfect cook (D111): the fire panel says what perfect means and names the cap', /<p class="dim small">A perfect cook gives two helpings from one go\./.test(ui) && /\$\{Math\.round\(PERFECT_COOK_MAX \* 100\)\}%/.test(ui));
  check('perfect cook (D111): a skill with no risk and no rare find draws no random number, so no other skill\'s numbers move', (() => {
    const plain = ACTIONS.filter((a) => a.skill !== 'cooking' && a.risk === undefined && !a.rare?.length && a.level === 1 && a.inputs.length === 0);
    return plain.length > 0 && plain.slice(0, 3).every((a) => {
      const g = newGame(T0, 7);
      const before = g.rng;
      startAction(g, 'c1', a.id);
      for (let t = 0; t < 60_000; t += 1000) tick(g, 1000, { active: false }, emptyReport());
      return g.rng === before && Object.values(g.account.bank).some((n) => n > 0);
    });
  })());
  check('perfect cook (D111): a cook draws exactly one random number per completion, and nothing else does', (() => {
    const g = newGame(T0, 7);
    g.account.bank.raw_carp = 5;
    const before = g.rng;
    startAction(g, 'c1', 'cook_carp');
    for (let t = 0; t < 16_000; t += 1000) tick(g, 1000, { active: false }, emptyReport());
    let r = before;
    for (let i = 0; i < 5; i++) r = nextRandom(r)[1];
    return g.rng === r && g.account.bank.raw_carp === 0;
  })());
  check('perfect cook (D111): no cook can fail, since nothing burns', ACTIONS.filter((a) => a.skill === 'cooking').every((a) => a.risk === undefined && failChance(a, 1) === 0)
    && /nothing ever burns/i.test(read('SKILLS.md')));
}


// ---------- Armour classes and the triangle (D112) ----------
{
  const BLOWS: AttackType[] = ['slash', 'crush', 'stab', 'ranged', 'magic'];
  check('armour (D112): the triangle is the designer\'s — ranged beats magic armour, magic beats melee, melee beats ranged', ARMOUR_WEAKNESS.magic === 'ranged'
    && ARMOUR_WEAKNESS.melee === 'magic' && ARMOUR_WEAKNESS.ranged === 'melee');
  check('armour (D112): each class is weak to exactly one style and answers the other two in full', (['melee', 'ranged', 'magic'] as ArmourClass[]).every((cls) => {
    const weak = BLOWS.filter((b) => defenceShare(cls, b) < 1);
    const full = BLOWS.filter((b) => defenceShare(cls, b) === 1);
    return weak.every((b) => defenceShare(cls, b) === C.DEFENCE_WEAK_SHARE) && weak.every((b) => STYLE_OF_ATTACK[b] === ARMOUR_WEAKNESS[cls])
      && full.every((b) => STYLE_OF_ATTACK[b] !== ARMOUR_WEAKNESS[cls]) && weak.length + full.length === BLOWS.length;
  }));
  check('armour (D112): the three melee blows are one style, so melee armour is weak to all of magic and none of them', defenceShare('melee', 'slash') === 1
    && defenceShare('melee', 'crush') === 1 && defenceShare('melee', 'stab') === 1 && defenceShare('melee', 'magic') === C.DEFENCE_WEAK_SHARE
    && defenceShare('ranged', 'slash') === C.DEFENCE_WEAK_SHARE && defenceShare('ranged', 'crush') === C.DEFENCE_WEAK_SHARE && defenceShare('ranged', 'stab') === C.DEFENCE_WEAK_SHARE);
  check('armour (D112): the share is a quarter, well under a half, so the triangle is sharp', C.DEFENCE_WEAK_SHARE === 0.25 && C.DEFENCE_WEAK_SHARE < 0.5);
  check('armour (D112): the placeholder tier generator builds melee armour too, for the day it is switched on', (() => {
    const src = read('src/data/tiers.ts');
    return /\{ slot: piece as Exclude<Equipment\['slot'\], 'weapon'>, stats, armour: 'melee' \}/.test(src)
      && tierItems().every((i) => !i.equipment || i.equipment.slot === 'weapon' || i.equipment.armour === 'melee');
  })());
  check('armour (D112): every piece of armour in the game declares a class, and all of them are melee for now', (() => {
    const worn = ITEMS.filter((i) => i.equipment && i.equipment.slot !== 'weapon');
    return worn.length > 40 && worn.every((i) => i.equipment!.slot !== 'weapon' && i.equipment!.armour === 'melee');
  })());

  const dressed = (defence: number) => {
    const g = newGame(T0, 1);
    g.account.bank.steel_body = 1;
    equip(g, 'c1', 'steel_body');
    void defence;
    return g.characters[0];
  };
  const wearer = dressed(0);
  const bare = newGame(T0, 1).characters[0];
  const plate = ITEM_BY_ID.steel_body.equipment!.stats.defence;
  check('armour (D112): a plate holds all of its defence against a sword and a quarter of it against a spell', defenceAgainst(wearer, 'slash') === defenceAgainst(bare, 'slash') + plate
    && defenceAgainst(wearer, 'magic') === defenceAgainst(bare, 'magic') + plate * C.DEFENCE_WEAK_SHARE
    && defenceAgainst(wearer, 'ranged') === defenceAgainst(wearer, 'slash'));
  check('armour (D112): bare skin is the same against every blow, since only armour has a class', BLOWS.every((b) => defenceAgainst(bare, b) === defenceAgainst(bare, 'slash')));
  check('armour (D112): the plain defence rating is the one against an ordinary melee blow', defenceRating(wearer) === defenceAgainst(wearer, 'slash'));

  check('armour (D112): a monster rolls against the rating for the blow it deals', /hitChance\(m\.accuracy, defenceAgainst\(ch, m\.attack\)\)/.test(read('src/core/combat.ts')));
  check('armour (D112): no fight changes today, because every monster attacks with slash and every piece is melee armour', MONSTERS.every((m) => m.attack === 'slash')
    && ITEMS.every((i) => !i.equipment || i.equipment.slot === 'weapon' || defenceShare(i.equipment.armour, 'slash') === 1));
  check('armour (D112): the Equipment page shows the rating against each of the five blows and names the weak one', /\(\['slash', 'crush', 'stab', 'ranged', 'magic'\] as AttackType\[\]\)\.map\(\(t\) => row\(`Defence vs \$\{t\}`/.test(ui)
    && /your armour is weak to \$\{t\}: it keeps \$\{Math\.round\(DEFENCE_WEAK_SHARE \* 100\)\}% of its defence/.test(ui));
  check('armour (D112): the document carries the triangle as a table', (() => {
    const rows = tableUnder(read('COMBAT.md'), 'Armour classes');
    return rows.length === 3 && rows.every(([cls, weak]) => ARMOUR_WEAKNESS[cls as ArmourClass] === weak);
  })());
}


// ---------- The combat pace and the shared pool (D113) ----------
{
  const styles: [string, string, string[]][] = [
    ['bronze_sword', 'attack', ['attack', 'strength', 'defence']],
    ['shortbow', 'ranged', ['ranged', 'defence']],
    ['apprentice_staff', 'magic', ['magic', 'defence']],
  ];
  check('pace (D113): a kill is worth the same pool of shares to every style', styles.every(([weapon, focus]) => {
    const g = newGame(T0, 1);
    g.account.bank[weapon] = 1;
    g.characters[0].skillXp.ranged = totalXpForLevel(30);
    equip(g, 'c1', weapon);
    g.characters[0].focus = focus;
    const s1 = trainingSplit(g.characters[0]);
    g.characters[0].focus = 'all';
    const s2 = trainingSplit(g.characters[0]);
    return s1.skills.length === 1 && s1.share === C.TRAINING_POOL && Math.abs(s2.skills.length * s2.share - C.TRAINING_POOL) < 1e-9;
  }));
  check('pace (D113): focusing never costs XP and never gains any, in any style', styles.every(([weapon, focus]) => {
    const g = newGame(T0, 1);
    g.account.bank[weapon] = 1;
    g.characters[0].skillXp.ranged = totalXpForLevel(30);
    equip(g, 'c1', weapon);
    g.characters[0].focus = focus;
    const a = trainingSplit(g.characters[0]);
    g.characters[0].focus = 'all';
    const b = trainingSplit(g.characters[0]);
    return Math.abs(a.skills.length * a.share - b.skills.length * b.share) < 1e-9;
  }));
  check('pace (D113): the pool is three shares, so melee splits one each and the other two one and a half', C.TRAINING_POOL === 3);
  check('pace (D113): the hours to 99 are written down for the four skills that are in the band', (() => {
    const rows = tableUnder(read('PROGRESSION.md'), 'Combat pace (D113)');
    const hours = Object.fromEntries(rows.map(([k, v]) => [k, Number(v)]));
    return rows.length === 4 && ['attack', 'strength', 'defence', 'ranged'].every((k) => hours[k] >= 190 && hours[k] <= 250)
      && hours.attack >= 220 && hours.attack <= 250 && hours.strength >= 220 && hours.strength <= 250 && hours.defence >= 220 && hours.defence <= 250;
  })());
  check('pace (D113): the document says magic is not in the band and why', /roughly 865 hours/.test(read('PROGRESSION.md')) && /staff adds 5 damage where the strongest sword adds 16/.test(read('PROGRESSION.md')));
  check('pace (D113): the simulator has the mode that measures it', /--combat-pace/.test(read('tools/sim.ts')) && /function combatPace\(\)/.test(read('tools/sim.ts'))
    && /--combat-pace/.test(read('CLAUDE.md')));
  check('pace (D113): the simulator keeps the style\'s other skills level with the focused one', /for \(const k of STYLE_TRAINING\[combatStyle\(ch\)\]\) if \(k !== focus\) ch\.skillXp\[k\] = totalXpForLevel\(lvl\);/.test(read('tools/sim.ts')));
  check('pace (D113): no monster XP multiplier came back, the table carries the numbers', !/COMBAT_XP_MULTIPLIER/.test(read('src/data/constants.ts')) && !/COMBAT_XP_MULTIPLIER/.test(read('src/core/combat.ts')));
  check('pace (D113): the retuned monster XP rises with the monster, from a Chicken to a Necromancer', MONSTER_BY_ID.chicken.xp < MONSTER_BY_ID.cow.xp
    && MONSTER_BY_ID.cow.xp < MONSTER_BY_ID.necromancer.xp && MONSTER_BY_ID.chicken.xp >= 1 && MONSTER_BY_ID.necromancer.xp < 200);
}


// ---------- How fast hit points come back (D114) ----------
{
  check('regeneration (D114): one per cent of the maximum every ten seconds', C.REGEN_FRACTION === 0.01 && C.REGEN_INTERVAL_SECONDS === 10);
  check('regeneration (D114): far slower than it was, at every size of health bar', [50, 100, 250, 495].every((top) => {
    const now = Math.ceil(top * C.REGEN_FRACTION) / C.REGEN_INTERVAL_SECONDS;
    const before = Math.ceil(top * 0.05) / 6;
    return now < before / 4;
  }));
  check('regeneration (D114): the rounding up leaves a floor of one hit point a tick for a small health bar', Math.ceil(30 * C.REGEN_FRACTION) === 1 && Math.ceil(100 * C.REGEN_FRACTION) === 1);
  check('regeneration (D114): it cannot out-heal the poison a monster applies', (() => {
    const perSecond = Math.ceil(495 * C.REGEN_FRACTION) / C.REGEN_INTERVAL_SECONDS;
    const poison = (EFFECT_BY_ID.poison.damage!.min + EFFECT_BY_ID.poison.damage!.max) / 2 / (EFFECT_BY_ID.poison.intervalMs / 1000);
    return perSecond < poison;
  })());
  check('regeneration (D114): Rapid Heal still halves the wait, it is just worth half of less', PRAYER_BY_ID.rapid_heal.effects.regen === 0.5 && (() => {
    const g = newGame(T0, 1);
    const ch = g.characters[0];
    ch.skillXp.prayer = totalXpForLevel(50);
    ch.prayerPoints = 100;
    ch.prayers = ['rapid_heal'];
    return regenIntervalMs(ch) === C.REGEN_INTERVAL_SECONDS * 1000 / 2;
  })());
  check('regeneration (D114): a character who does not eat is no longer carried by healing', (() => {
    // The old numbers kept a level 30 character alive against a Goblin for an hour with no food at all.
    const g = newGame(T0, 1);
    g.account.bank.bronze_sword = 1;
    equip(g, 'c1', 'bronze_sword');
    const ch = g.characters[0];
    for (const k of ['attack', 'strength', 'defence', 'hitpoints']) ch.skillXp[k] = totalXpForLevel(30);
    ch.hp = maxHp(ch);
    startFight(g, 'c1', 'deep_troll');
    const rep = emptyReport();
    for (let t = 0; t < 3600_000; t += 1000) tick(g, 1000, { active: false }, rep);
    return rep.deaths > 0;
  })());
  check('regeneration (D114): the same character with food in the slot is fine', (() => {
    const g = newGame(T0, 1);
    g.account.bank.bronze_sword = 1;
    equip(g, 'c1', 'bronze_sword');
    const ch = g.characters[0];
    for (const k of ['attack', 'strength', 'defence', 'hitpoints']) ch.skillXp[k] = totalXpForLevel(30);
    ch.hp = maxHp(ch);
    g.account.unlocks.push('auto_eat');
    g.account.bank.cooked_shark = 1_000_000;
    ch.food = 'cooked_shark';
    startFight(g, 'c1', 'deep_troll');
    const rep = emptyReport();
    for (let t = 0; t < 3600_000; t += 1000) tick(g, 1000, { active: false }, rep);
    return rep.deaths === 0 && (rep.kills.deep_troll ?? 0) > 0;
  })());
  check('regeneration (D114): the document says the rate and that it will not carry a fight', /1% every 10 seconds and never less than one hit point \(D114\)/.test(read('COMBAT.md'))
    && /will not carry a fight on its own/.test(read('COMBAT.md')));
  check('regeneration (D114): the measuring harness eats, and says so', /ch\.food = 'cooked_shark';/.test(read('tools/sim.ts')) && /since D114 made regeneration too slow/.test(read('tools/sim.ts'))
    && /since D114 regeneration is far too slow to keep a fighter standing/.test(read('PROGRESSION.md')));
}

  check('shop (D104): Restful Sleep needs Longer Rest first', (() => { const r = buyUnlock(sl, 'restful'); return !r.ok && r.reason === 'needs Longer Rest first' && offlineShare(sl) === C.OFFLINE_SHARE; })());
  check('shop (D104): a new account is on the baseline share', offlineShare(newGame(T)) === C.OFFLINE_SHARE && sleepRow.requires === 'rest' && sleepRow.maxCount === 4);
  buyUnlock(sl, 'rest');
  const shares: number[] = [];
  for (let i = 0; i < 4; i++) { check(`shop (D104): Restful Sleep purchase ${i + 1} works and costs ${unlockPrice(sleepRow, i)}`, buyUnlock(sl, 'restful').ok); shares.push(Math.round(offlineShare(sl) * 100)); }
  check('shop (D104): each Restful Sleep adds 5 points, 70% up to 90%', shares.join() === '75,80,85,90' && Math.round(C.OFFLINE_SHARE_CAP * 100) === 90, shares.join());
  check('shop (D104): a fifth Restful Sleep is refused and the share stays at the cap', (() => { const c = sl.account.bank.coins; const r = buyUnlock(sl, 'restful'); return !r.ok && r.reason === 'all bought' && sl.account.bank.coins === c && offlineShare(sl) === C.OFFLINE_SHARE_CAP; })());
  check('shop (D104): the cap holds even if more rows were somehow owned', (() => { const x = newGame(T); x.account.unlocks = ['rest', 'restful', 'restful', 'restful', 'restful', 'restful', 'restful']; return offlineShare(x) === C.OFFLINE_SHARE_CAP; })());
  check('shop (D104): the share is always below an hour played, so active time is never matched', C.OFFLINE_SHARE_CAP < 1 && C.OFFLINE_SHARE < C.OFFLINE_SHARE_CAP);
  check('shop (D104): the row says what it gives', effectText(sleepRow) === '+5% of the offline rate' && sleepRow.offlineShare === 0.05);
  check('shop (D104): catch-up and the away report both follow the bought share', (() => {
    const g = newGame(T); g.account.unlocks = ['rest', 'restful', 'restful']; startAction(g, 'c1', 'mine_copper');
    const r = catchUp(g, T + 3600_000); const a = awaySummary(g, r);
    return a.sharePercent === 80 && r.creditedMs === Math.round(r.bankedMs * 0.8); })());
  check('shop: the old Longer Rest I and II rows are gone', !UNLOCK_BY_ID.rest_1 && !UNLOCK_BY_ID.rest_2);
  const m16 = JSON.parse(serialize(newGame(T))); m16.version = 16; m16.account.unlocks = ['rest_1', 'bank_slot'];
  const m16b = JSON.parse(serialize(newGame(T))); m16b.version = 16; m16b.account.unlocks = ['rest_1', 'rest_2', 'auto_eat'];
  const d1 = deserialize(JSON.stringify(m16)), d2 = deserialize(JSON.stringify(m16b));
  check('save: a version-16 save with Longer Rest I now owns 2 Longer Rests (+4 hours) and keeps its other rows', ownedCount(d1, 'rest') === 2 && ownedCount(d1, 'bank_slot') === 1 && !d1.account.unlocks.includes('rest_1'));
  check('save: a version-16 save with I and II is capped at the 4 Longer Rests the row allows', ownedCount(d2, 'rest') === 4 && d2.account.unlocks.includes('auto_eat') && !d2.account.unlocks.some((id) => id === 'rest_2'));
  const m17 = JSON.parse(serialize(newGame(T))); m17.version = 17; for (const c of m17.characters) delete c.skillXp.crafting;
  const d17 = deserialize(JSON.stringify(m17));
  check('save: a version-17 save gets Crafting at level 1 for every character', d17.version === C.SAVE_VERSION && d17.characters.every((c) => c.skillXp.crafting === 0 && skillLevel(c, 'crafting') === 1));
  const m9 = JSON.parse(serialize(newGame(T)));
  m9.version = 9;
  m9.account.unlocks = ['bank_1', 'bank_3', 'rest_1'];
  const mm = deserialize(JSON.stringify(m9));
  check('save: a version-9 save turns its Bank upgrades into the same number of Bank Slots', ownedCount(mm, 'bank_slot') === 30 && ownedCount(mm, 'rest') === 2 && !mm.account.unlocks.some((id) => id.startsWith('bank_') && id !== 'bank_slot') && bankSlots(mm) === C.BASE_BANK_SLOTS + 30);
  // D44: a version-10 save is carried over to the named areas
  const m10 = JSON.parse(serialize(newGame(T)));
  m10.version = 10;
  m10.account.bank = { wolf_meat: 3, bread: 2 };
  m10.account.kills = { rat: 7, goblin: 9, wolf: 4 };
  m10.characters[0].combat = { monsterId: 'goblin', monsterHp: 5, playerMs: 0, monsterMs: 0, respawnMs: 0, powerStrike: false, stagger: 0 };
  m10.characters[0].food = 'wolf_meat';
  m10.characters[0].loot = [{ item: 'wolf_meat', qty: 2 }];
  m10.characters[0].lootLog = [{ item: 'wolf_meat', qty: 1, rare: false, lost: false }];
  m10.characters.push({ ...JSON.parse(JSON.stringify(m10.characters[0])), id: 'c9', name: 'Sam', combat: { monsterId: 'rat', monsterHp: 5, playerMs: 0, monsterMs: 0, respawnMs: 0, powerStrike: false, stagger: 0 } });
  const mm10 = deserialize(JSON.stringify(m10));
  check('save: a version-10 save renames Wolf Meat to Beef everywhere and keeps the amounts (D109: and on to Raw Beef)', mm10.account.bank.raw_beef === 3 && mm10.account.bank.bread === 2 && !('wolf_meat' in mm10.account.bank) && !('beef' in mm10.account.bank) && mm10.characters[0].food === null && mm10.characters[0].loot[0].item === 'raw_beef' && mm10.characters[0].lootLog[0].item === 'raw_beef');
  check('save: a version-10 save ends a fight against a removed monster, keeps one against a monster that still exists, and drops kills of removed monsters', mm10.characters[0].combat === null && mm10.characters[1].combat?.monsterId === 'rat' && mm10.account.kills.rat === 7 && !('goblin' in mm10.account.kills) && !('wolf' in mm10.account.kills));
  check('save: a loaded version-10 save is at the current version and still plays', mm10.version === C.SAVE_VERSION && (tick(mm10, 5000, { active: false }), true));
  // D49: the ability framework, and the version-11 save
  const armed = () => {
    const g = newGame(T0, 1);
    g.account.bank.bronze_sword = 1;
    equip(g, 'c1', 'bronze_sword');
    return g;
  };
  const m11 = JSON.parse(serialize(newGame(T)));
  m11.version = 11;
  for (const c of m11.characters) delete c.abilityBar;
  const mm11 = deserialize(JSON.stringify(m11));
  check('save: a version-11 save gets an automatic ability bar', mm11.version === C.SAVE_VERSION && mm11.characters.every((c) => c.abilityBar === null));
  { // D99: a version-18 save with a running fight gets the stagger it owes, which is none
    const old = JSON.parse(serialize(newGame(T)));
    old.version = 18;
    old.characters[0].combat = { monsterId: 't_rat', monsterHp: 5, playerMs: 100, monsterMs: 200, respawnMs: 0, powerStrike: true };
    delete old.characters[0].combat.stagger;
    const got = deserialize(JSON.stringify(old));
    check('save (D99): a version-18 fight is given a stagger of none, keeping the rest of the fight', got.version === C.SAVE_VERSION && got.characters[0].combat!.stagger === 0 && got.characters[0].combat!.powerStrike === true && got.characters[0].combat!.monsterHp === 5);
  }
  const ab0 = armed();
  const abc = ab0.characters[0];
  check('abilities: Power Strike (Attack 1) is unlocked and Second Wind (Attack 5) is not for a new character', abilityUnlocked(ab0, abc, ABILITY_BY_ID.power_strike) && !abilityUnlocked(ab0, abc, ABILITY_BY_ID.second_wind));
  check('abilities: the automatic bar holds exactly the unlocked abilities', barAbilities(ab0, abc).map((x) => x.id).join() === 'power_strike');
  abc.skillXp.attack = totalXpForLevel(5);
  check('abilities: reaching the Attack level adds the ability to the automatic bar, in table order', barAbilities(ab0, abc).map((x) => x.id).join() === 'power_strike,second_wind');
  check('abilities: an ability that is not unlocked cannot be put on the bar', !setAbilitySlot(armed(), 'c1', 0, 'second_wind').ok);
  check('abilities: a bad slot or a bad ability is refused', !setAbilitySlot(ab0, 'c1', ABILITY_BAR_SLOTS, 'power_strike').ok && !setAbilitySlot(ab0, 'c1', -1, 'power_strike').ok && !setAbilitySlot(ab0, 'c1', 0, 'nope').ok);
  check('abilities: choosing a slot makes the bar explicit, and an ability sits in one slot only, swapping with the one it replaces', setAbilitySlot(ab0, 'c1', 0, 'second_wind').ok && barAbilities(ab0, abc).map((x) => x.id).join() === 'second_wind,power_strike' && setAbilitySlot(ab0, 'c1', 1, 'second_wind').ok && barAbilities(ab0, abc).map((x) => x.id).join() === 'power_strike,second_wind');
  check('abilities: Clear empties a slot', setAbilitySlot(ab0, 'c1', 0, null).ok && barAbilities(ab0, abc).map((x) => x.id).join() === 'second_wind');
  startFight(ab0, 'c1', 't_goblin');
  check('abilities: an unlocked ability that is not on the bar is refused', !useAbility(ab0, 'c1', 'power_strike', true).ok && useAbility(ab0, 'c1', 'second_wind', true).ok);
  const abLow = armed();
  setAbilitySlot(abLow, 'c1', 0, 'power_strike');
  abLow.characters[0].abilityBar = ['power_strike', 'second_wind'];
  check('abilities: a locked ability left on a saved bar does not count', barAbilities(abLow, abLow.characters[0]).map((x) => x.id).join() === 'power_strike');
  const shopAb: Ability = { id: 't_shop', name: 'T', effect: 'second_wind', kind: 'defensive' as const, cooldownSeconds: 5, amount: 0.1, description: 't', unlock: { kind: 'shop', price: 50 } };
  const dropAb: Ability = { id: 't_drop', name: 'D', effect: 'second_wind', kind: 'defensive' as const, cooldownSeconds: 5, amount: 0.1, description: 'd', unlock: { kind: 'drop' } };
  const shopAb2: Ability = { ...shopAb, id: 't_shop2' };
  (ABILITIES as Ability[]).push(shopAb, dropAb, shopAb2);
  ABILITY_BY_ID.t_shop2 = shopAb2;
  ABILITY_BY_ID.t_shop = shopAb;
  ABILITY_BY_ID.t_drop = dropAb;
  const sa = armed();
  sa.account.bank.coins = 49;
  check('abilities: a Shop ability is locked until bought, and one coin short buys nothing', !abilityUnlocked(sa, sa.characters[0], shopAb) && !buyAbility(sa, 't_shop').ok && sa.account.bank.coins === 49);
  sa.account.bank.coins = 50;
  check('abilities: buying a Shop ability takes its price once and unlocks it for every character', buyAbility(sa, 't_shop').ok && sa.account.bank.coins === 0 && abilityUnlocked(sa, sa.characters[0], shopAb) && !buyAbility(sa, 't_shop').ok);
  const sb = armed();
  sb.account.bank.coins = 120;
  buyAbility(sb, 't_shop');
  check('abilities: buying a Shop ability twice charges it once', !buyAbility(sb, 't_shop').ok && sb.account.bank.coins === 70 && sb.account.unlocks.filter((u) => u === 'ability:t_shop').length === 1);
  check('abilities: only abilities with a Shop price can be bought, and a drop-only ability stays locked', !buyAbility(sa, 'power_strike').ok && !buyAbility(sa, 'nope').ok && !abilityUnlocked(sa, sa.characters[0], dropAb));
  check('abilities: the bar holds at most ABILITY_BAR_SLOTS', (() => { const b = armed(); b.characters[0].skillXp.attack = totalXpForLevel(5); b.account.unlocks.push('ability:t_shop', 'ability:t_shop2'); return barAbilities(b, b.characters[0]).length === ABILITY_BAR_SLOTS && ABILITIES.filter((a) => abilityUnlocked(b, b.characters[0], a)).length > ABILITY_BAR_SLOTS; })());
  (ABILITIES as Ability[]).splice(ABILITIES.indexOf(shopAb), 1);
  (ABILITIES as Ability[]).splice(ABILITIES.indexOf(dropAb), 1);
  (ABILITIES as Ability[]).splice(ABILITIES.indexOf(shopAb2), 1);
  delete ABILITY_BY_ID.t_shop;
  delete ABILITY_BY_ID.t_shop2;
  delete ABILITY_BY_ID.t_drop;
  check('abilities: the real table has no Shop or drop ability yet', ABILITIES.every((x) => x.unlock.kind === 'attack'));
  check('shop page: it has Upgrades, Abilities and Unlocks sections, and an ability row buys through buyAbility', /<h3>Upgrades<\/h3>/.test(ui) && /<h3>Abilities<\/h3>/.test(ui) && /<h3>Unlocks<\/h3>/.test(ui) && /data-buy-ability/.test(ui) && /buyAbility\(state, t\.dataset\.buyAbility\)/.test(ui));
  check('abilities: the bar editor is on the Equipment page and the number keys follow the bar', /abilityPanel\(ch\)/.test(ui) && /barAbilities\(state, state\.characters\.find\(\(c\) => c\.id === selected\)!\)\[Number\(ev\.key\) - 1\]/.test(ui) && /setAbilitySlot\(state, selected/.test(ui));
  // D47: save slots and the title screen
  const slotSave = serialize(newGame(T0, 1));
  const sum = slotSummary(slotSave);
  check('slots: there are three slots and slot 1 keeps the old single-save key', SAVE_SLOT_COUNT === 3 && slotKey('base', 1) === 'base');
  check('slots: every slot has its own key', new Set([1, 2, 3].map((n) => slotKey('base', n))).size === 3 && slotKey('base', 2) === 'base-2' && slotKey('base', 3) === 'base-3');
  check('slots: a card summarises the characters, play time and coins of a save', !!sum && sum.characters.length === 1 && sum.characters[0].combatLevel === combatLevel(newGame(T0, 1).characters[0]) && sum.coins === 0 && sum.activeMs === 0 && sum.savedMs === T0);
  const richSave = newGame(T0, 1);
  richSave.account.bank.coins = 1234;
  check('slots: the card shows the coins of the save', slotSummary(serialize(richSave))?.coins === 1234);
  check('xp (D90): a kill gives exactly the monster XP from the table, with no multiplier', MONSTERS.every((m) => killXp(m) === m.xp) && !('COMBAT_XP_MULTIPLIER' in C));
  check('slots: an unreadable save gives no summary instead of an error', slotSummary('not a save') === null && slotSummary('{"version":999}') === null);
  check('title: the game opens on the title screen, the frame loop does not tick there, and saving only happens in a game', /let screen: 'title' \| 'game' = 'title'/.test(ui) && /if \(screen === 'title'\) \{\s*render\(\);\s*requestAnimationFrame\(frame\);\s*return;/.test(ui) && /if \(screen === 'game'\) localStorage\.setItem\(saveKey\(\)/.test(ui));
  check('title: the Menu button saves and goes back to the slots; erasing asks for the word ERASE', /id="menu"/.test(read('index.html')) && /leaveToTitle\(\)/.test(ui) && /=== 'ERASE'/.test(ui));
  // D50: Prayer
  const lvlXp = (n: number) => totalXpForLevel(n);
  const prayerChar = (prayer: number, points = prayer) => {
    const g = armed();
    g.characters[0].skillXp.prayer = lvlXp(prayer);
    g.characters[0].prayerPoints = points;
    return g;
  };
  const m12 = JSON.parse(serialize(newGame(T)));
  m12.version = 12;
  for (const c of m12.characters) { delete c.skillXp.prayer; delete c.prayers; delete c.prayerPoints; delete c.prayerMs; }
  const mm12 = deserialize(JSON.stringify(m12));
  check('save: a version-12 save gets Prayer level 1 with one point and no prayers on', mm12.version === C.SAVE_VERSION && mm12.characters.every((c) => c.skillXp.prayer === 0 && c.prayers.length === 0 && c.prayerPoints === 1 && c.prayerMs === 0));
  check('prayer: a new character has Prayer level 1, one point and no prayer on', newGame(T0, 1).characters[0].prayerPoints === 1 && newGame(T0, 1).characters[0].prayers.length === 0 && maxPrayerPoints(newGame(T0, 1).characters[0]) === 1);
  check('prayer: there are 32 prayers with unique ids, and the list has Thick Skin at level 1 and Zeal at level 84', PRAYERS.length === 32 && new Set(PRAYERS.map((x) => x.id)).size === 32 && PRAYER_BY_ID.thick_skin.level === 1 && PRAYER_BY_ID.zeal.level === 84);
  check('prayer: only prayers with a mechanic can be switched on', PRAYERS.filter((x) => prayerWorks(x)).map((x) => x.id).every((id) => ['thick_skin', 'burst_of_strength', 'clarity_of_thought', 'rock_skin', 'superhuman_strength', 'improved_reflexes', 'rapid_heal', 'steel_skin', 'ultimate_strength', 'incredible_reflexes', 'redemption', 'chivalry', 'piety', 'zeal', 'sharp_eye', 'mystic_will', 'hawk_eye', 'mystic_lore', 'eagle_eye', 'mystic_might', 'deadeye', 'mystic_vigour', 'rigour', 'augury'].includes(id)) && PRAYERS.filter((x) => prayerWorks(x)).length === 24 && PRAYERS.filter((x) => !prayerWorks(x)).every((x) => x.effects.later));
  const pg = prayerChar(1);
  check('prayer: a prayer above the Prayer level is refused', !setPrayer(pg, 'c1', 'rock_skin', true).ok && pg.characters[0].prayers.length === 0);
  check('prayer: a prayer with no mechanic, a bad id and no points are refused', !setPrayer(prayerChar(99), 'c1', 'protect_from_melee', true).ok && !setPrayer(prayerChar(99), 'c1', 'nope', true).ok && !setPrayer(prayerChar(99, 0), 'c1', 'thick_skin', true).ok);
  check('prayer: Thick Skin can be switched on at level 1 and off again', setPrayer(pg, 'c1', 'thick_skin', true).ok && pg.characters[0].prayers.join() === 'thick_skin' && setPrayer(pg, 'c1', 'thick_skin', false).ok && pg.characters[0].prayers.length === 0);
  const bg = prayerChar(99);
  const bc = bg.characters[0];
  bc.skillXp.attack = lvlXp(40);
  bc.skillXp.strength = lvlXp(40);
  bc.skillXp.defence = lvlXp(40);
  const base = { acc: accuracyRating(bc), def: defenceRating(bc), max: playerMaxHit(bc), cl: combatLevel(bc) };
  setPrayer(bg, 'c1', 'steel_skin', true);
  check('prayer: Steel Skin raises the defence level used by 15%, rounded down, and nothing else', defenceRating(bc) === base.def + 6 && accuracyRating(bc) === base.acc && playerMaxHit(bc) === base.max && boostedLevel(bc, 'defence') === 46);
  setPrayer(bg, 'c1', 'incredible_reflexes', true);
  setPrayer(bg, 'c1', 'ultimate_strength', true);
  check('prayer: the Attack and Strength prayers raise the hit chance rating and the largest hit', accuracyRating(bc) === base.acc + 6 && playerMaxHit(bc) === base.max + 3 && bc.prayers.length === 3);
  check('prayer: boosts do not change the combat level', combatLevel(bc) === base.cl);
  setPrayer(bg, 'c1', 'rock_skin', true);
  check('prayer: a prayer of the same group replaces the one that was on', bc.prayers.includes('rock_skin') && !bc.prayers.includes('steel_skin') && bc.prayers.length === 3 && defenceRating(bc) === base.def + 4);
  setPrayer(bg, 'c1', 'piety', true);
  check('prayer: Piety replaces the Attack, Strength and Defence prayers', bc.prayers.join() === 'piety' && boostedLevel(bc, 'attack') === 48 && boostedLevel(bc, 'strength') === 49 && boostedLevel(bc, 'defence') === 50);
  setPrayer(bg, 'c1', 'rapid_heal', true);
  check('prayer: Rapid Heal does not replace Piety and halves the regeneration interval', bc.prayers.join() === 'piety,rapid_heal' && regenIntervalMs(bc) === Math.round(C.REGEN_INTERVAL_SECONDS * 1000 * 0.5) && regenIntervalMs(prayerChar(99).characters[0]) === C.REGEN_INTERVAL_SECONDS * 1000);
  const dr = prayerChar(10, 5);
  setPrayer(dr, 'c1', 'thick_skin', true);
  check('prayer: the drain interval is 36 s divided by the drain value, and values add', prayerIntervalMs(dr.characters[0]) === 36_000 && prayerDrainPerSecond(dr.characters[0]) === 1 / 36 && (setPrayer(dr, 'c1', 'burst_of_strength', true), prayerIntervalMs(dr.characters[0]) === 18_000));
  check('prayer: a higher drain value drains faster', (() => { const q = prayerChar(30, 5); setPrayer(q, 'c1', 'rock_skin', true); const a = prayerIntervalMs(q.characters[0]); setPrayer(q, 'c1', 'rock_skin', false); setPrayer(q, 'c1', 'steel_skin', true); return a === 6000 && prayerIntervalMs(q.characters[0]) === 3000; })());
  setPrayer(dr, 'c1', 'burst_of_strength', false);
  tick(dr, 100_000, { active: false });
  check('prayer: points do not drain while the character is not in a fight', dr.characters[0].prayerPoints === 5);
  startFight(dr, 'c1', 't_rat');
  dr.characters[0].skillXp.hitpoints = lvlXp(99);
  dr.characters[0].hp = maxHp(dr.characters[0]);
  const drOff = JSON.parse(JSON.stringify(dr));
  tick(dr, 100_000, { active: false });
  check('prayer: a fight drains one point per 36 s, with no active session needed', dr.characters[0].prayerPoints === 3 && dr.characters[0].prayers.join() === 'thick_skin');
  catchUp(drOff, drOff.lastSeenMs + awayFor(100_000));
  check('prayer: offline catch-up drains the same as playing', drOff.characters[0].prayerPoints === 3);
  tick(dr, 80_000, { active: false });
  check('prayer: at 0 points every prayer switches off and the log says so', dr.characters[0].prayerPoints === 0 && dr.characters[0].prayers.length === 0 && dr.characters[0].log.some((l) => l.includes('prayers fade')) && (tick(dr, 100_000, { active: false }), dr.characters[0].prayerPoints === 0));
  const rd = prayerChar(49, 49);
  rd.characters[0].skillXp.hitpoints = lvlXp(10);
  setPrayer(rd, 'c1', 'redemption', true);
  startFight(rd, 'c1', 't_rat');
  rd.characters[0].hp = 5;
  let redeemed = false;
  for (let t = 0; t < 120_000 && !redeemed; t += 100) {
    tick(rd, 100, { active: false });
    redeemed = rd.characters[0].log.some((l) => l === 'Redemption heals you.');
  }
  check('prayer: Redemption heals 25% of maximum hit points when a hit leaves you under 10%, and empties the points', redeemed && rd.characters[0].prayerPoints === 0 && rd.characters[0].prayers.length === 0 && rd.characters[0].hp > 5);
  const of = prayerChar(10, 0);
  of.account.bank.bones = 5;
  check('prayer: offering one bones refills 2 points and takes the bones from the Bank', offerBones(of, 'c1', 1).ok && of.characters[0].prayerPoints === BONES.bones.points && of.account.bank.bones === 4);
  check('prayer: offering stops at the Prayer level and keeps the rest of the bones', offerBones(of, 'c1', 10).ok && of.characters[0].prayerPoints === 10 && of.account.bank.bones === 0 && !offerBones(of, 'c1', 1).ok);
  const ofl = prayerChar(10, 9);
  ofl.account.bank.bones = 5;
  check('prayer: offering never takes more bones than the missing points need', offerBones(ofl, 'c1', 5).ok && ofl.characters[0].prayerPoints === 10 && ofl.account.bank.bones === 4);
  check('prayer: offering with no bones or a bad amount is refused', !offerBones(prayerChar(10, 0), 'c1', 1).ok && !offerBones(of, 'c1', 0).ok && !offerBones(of, 'c1', 1.5).ok);
  const bu = armed();
  bu.account.bank.bones = 3;
  startAction(bu, 'c1', 'bury_bones');
  tick(bu, 6000, { active: false });
  check('prayer: burying bones gives Prayer XP, takes the bones and works idle', bu.characters[0].skillXp.prayer === 3 * ACTION_BY_ID.bury_bones.xp && bu.account.bank.bones === 0 && bu.characters[0].prayerPoints === 1);
  check('prayer: the Prayer page has the altar and one button per prayer, offering and switching go through the commands', /prayerAltar\(ch\)/.test(ui) && /data-offer=/.test(ui) && /data-prayer="\$\{p\.id\}"/.test(ui) && /offerBones\(state, selected/.test(ui) && /setPrayer\(state, selected/.test(ui));
  check('prayer: Prayer sits under COMBAT in the panel and is no longer planned', navTree().some((n) => isGroup(n) && n.id === 'combat' && n.items.some((i) => i.id === 'prayer')) && !PLANNED_SKILLS.some((x) => x.id === 'prayer'));
  // D51 to D54: the six remaining skills
  const m13 = JSON.parse(serialize(newGame(T)));
  m13.version = 13;
  delete m13.account.farm;
  for (const c of m13.characters) delete c.skillXp.farming;
  const mm13 = deserialize(JSON.stringify(m13));
  check('save: a version-13 save gets three empty farm plots and Farming level 1', mm13.version === C.SAVE_VERSION && mm13.account.farm.length === 3 && mm13.account.farm.every((q) => q.seed === null && q.growMs === 0 && !q.watered) && mm13.characters.every((c) => c.skillXp.farming === 0));
  check('skills: Fishing, Cooking, Thieving, Archaeology, Farming and Runecrafting are real skills and nothing is planned any more', ['fishing', 'cooking', 'thieving', 'archaeology', 'farming', 'runecrafting'].every((id) => SKILLS.some((x) => x.id === id)) && PLANNED_SKILLS.length === 0 && newGame(T0, 1).account.farm.length === FARM_PLOTS);
  const fishAreas: Record<string, string[]> = { pond: ['carp', 'tench', 'eel'], river: ['trout', 'salmon', 'pike'], coast: ['shrimp', 'sardine', 'herring', 'crab', 'lobster'], ocean: ['tuna', 'swordfish', 'king_crab', 'shark'] };
  check('fishing: four areas, and every fish is caught where it could really be found', ACTION_GROUPS.fishing.map((x) => x.id).join() === 'pond,river,coast,ocean' && Object.entries(fishAreas).every(([area, fish]) => ACTIONS.filter((a) => a.skill === 'fishing' && a.group === area).map((a) => a.id.replace('fish_', '')).join() === fish.join()));
  check('fishing: every fishing action is in a listed area, and every area has fish', ACTIONS.filter((a) => a.skill === 'fishing').every((a) => ACTION_GROUPS.fishing.some((x) => x.id === a.group)) && ACTION_GROUPS.fishing.every((x) => ACTIONS.some((a) => a.skill === 'fishing' && a.group === x.id)));
  check('fishing: freshwater fish are never found in the sea and the crustaceans only on the coast or in the ocean', ['pond', 'river'].every((area) => ACTIONS.filter((a) => a.group === area).every((a) => !/crab|lobster|shrimp/.test(a.id))) && ['crab', 'lobster', 'king_crab'].every((c) => ['coast', 'ocean'].includes(ACTION_BY_ID[`fish_${c}`].group!)));
  check('cooking: every catch has exactly one cooking action, at its fishing level, from its raw item to its cooked food', ACTIONS.filter((a) => a.skill === 'fishing').every((a) => { const f = a.id.replace('fish_', ''); const c = ACTIONS.filter((x) => x.skill === 'cooking' && x.inputs[0]?.item === `raw_${f}`); return c.length === 1 && c[0].level === a.level && c[0].outputs[0].item === `cooked_${f}` && !!ITEM_BY_ID[`cooked_${f}`].food && !ITEM_BY_ID[`raw_${f}`].food; }));
  check('cooking: a cooked food heals more the higher its level, along each fishing area', ACTION_GROUPS.fishing.every((x) => { const heals = ACTIONS.filter((a) => a.group === x.id).sort((a, b) => a.level - b.level).map((a) => ITEM_BY_ID[`cooked_${a.id.replace('fish_', '')}`].food!.heal); return heals.every((h, i) => i === 0 || heals[i - 1] < h); }));
  const fi = armed();
  startAction(fi, 'c1', 'fish_carp');
  tick(fi, 9000, { active: false });
  check('fishing: a carp takes 3 s, gives a raw carp and the XP', fi.account.bank.raw_carp === 3 && fi.characters[0].skillXp.fishing === 3 * ACTION_BY_ID.fish_carp.xp);
  const co = armed();
  co.account.bank.raw_carp = 4;
  startAction(co, 'c1', 'cook_carp');
  tick(co, 9000, { active: false });
  check('cooking: cooking takes the raw fish and gives the cooked food and the XP, and runs out of raw fish', co.account.bank.cooked_carp >= 3 && co.account.bank.cooked_carp <= 6 && co.account.bank.raw_carp === 1 && co.characters[0].skillXp.cooking === 3 * ACTION_BY_ID.cook_carp.xp);
  check('thieving: the failure chance starts at the risk, falls 1 point per level and never goes below the minimum', failChance(ACTION_BY_ID.pickpocket_villager, 1) === 0.3 && Math.abs(failChance(ACTION_BY_ID.pickpocket_villager, 11) - 0.2) < 1e-9 && failChance(ACTION_BY_ID.pickpocket_villager, 99) === C.FAIL_MIN && failChance(ACTION_BY_ID.chop_oak_tree, 50) === 0);
  check('thieving: a harder target fails more often at its own level', ACTIONS.filter((a) => a.skill === 'thieving').sort((a, b) => a.level - b.level).every((a, i, l) => i === 0 || l[i - 1].risk! <= a.risk!));
  const th = armed();
  startAction(th, 'c1', 'pickpocket_villager');
  const thOff = JSON.parse(JSON.stringify(th));
  tick(th, 1000_000, { active: false });
  const stolen = th.account.bank.coins ?? 0;
  const attempts = 500;
  check('thieving: some tries fail and give nothing, the rest give coins and XP together', stolen > 0 && stolen % 6 === 0 && stolen / 6 < attempts && th.characters[0].skillXp.thieving === (stolen / 6) * ACTION_BY_ID.pickpocket_villager.xp);
  catchUp(thOff, thOff.lastSeenMs + awayFor(1000_000));
  check('thieving: offline catch-up steals exactly what playing would', thOff.account.bank.coins === th.account.bank.coins && thOff.rng === th.rng);
  const sure: SkillAction = { id: 't_sure_fail', skill: 'thieving', name: 'T', level: 1, seconds: 2, xp: 50, risk: 1, inputs: [], outputs: [{ item: 'coins', qty: 9 }] };
  (ACTIONS as SkillAction[]).push(sure);
  ACTION_BY_ID.t_sure_fail = sure;
  const sf = armed();
  startAction(sf, 'c1', 't_sure_fail');
  tick(sf, 20_000, { active: false });
  check('thieving: a try that fails costs its time and gives no coins and no XP', (sf.account.bank.coins ?? 0) === 0 && (sf.characters[0].skillXp.thieving ?? 0) === 0 && sf.characters[0].action?.actionId === 't_sure_fail');
  (ACTIONS as SkillAction[]).splice(ACTIONS.indexOf(sure), 1);
  delete ACTION_BY_ID.t_sure_fail;
  const ru = armed();
  startAction(ru, 'c1', 'mine_rune_essence');
  tick(ru, 9000, { active: false });
  startAction(ru, 'c1', 'craft_air_rune');
  tick(ru, 4000, { active: false });
  check('runecrafting: Mining makes Rune Essence and one essence makes two runes of the element', ru.account.bank.rune_essence === 1 && ru.account.bank.air_rune === 4 && ru.characters[0].skillXp.runecrafting === 2 * ACTION_BY_ID.craft_air_rune.xp);
  check('runecrafting: the four base runes are at levels 1, 5, 9 and 14', ['air', 'water', 'earth', 'fire'].map((e) => ACTION_BY_ID[`craft_${e}_rune`].level).join() === '1,5,9,14' && ACTIONS.filter((a) => a.skill === 'runecrafting').length === 4);
  check('archaeology: four placeholder dig sites with three relics each, and digging gives the relic', ACTION_GROUPS.archaeology.length === 4 && ACTION_GROUPS.archaeology.every((x) => ACTIONS.filter((a) => a.skill === 'archaeology' && a.group === x.id).length === 3) && ACTIONS.filter((a) => a.skill === 'archaeology').every((a) => ITEM_BY_ID[a.outputs[0].item].tag === 'Relic'));
  const ar = armed();
  startAction(ar, 'c1', 'dig_1_1');
  tick(ar, 5000, { active: false });
  check('archaeology: digging at the first site gives its first relic', ar.account.bank.relic_1_1 === 1);
  // Batch 9: Ranged and Magic (D55, D56)
  const combatDoc = read('COMBAT.md');
  const styleRows = tableUnder(combatDoc, 'Combat styles');
  check('COMBAT.md lists every spell with its level, largest hit and cost', SPELLS.every((sp) => styleRows.some((r) => r[0] === sp.id && r[1] === sp.name && r[2] === String(sp.level) && r[3] === String(sp.maxHit) && r[4] === sp.cost.map((c) => `${c.qty} ${c.item}`).join(', '))));
  check('COMBAT.md lists every arrow with its damage', ITEMS.filter((i) => i.ammo).every((i) => styleRows.some((r) => r[0] === i.id && r[1] === String(i.ammo!.damage))) && ITEMS.filter((i) => i.ammo).length === 3);
  const styled = ITEMS.filter((i) => i.equipment?.slot === 'weapon' && (i.equipment as { style?: string }).style);
  check('COMBAT.md lists the style of every bow and staff', styled.length === 6 && styled.every((i) => styleRows.some((r) => r[0] === i.id && r[1] === (i.equipment as { style?: string }).style)));
  check('COMBAT.md lists every Shop gear row with its quantity and price', SHOP_GEAR.every((g) => styleRows.some((r) => r[0] === g.item && r[1] === String(g.qty) && r[2] === String(g.price))));
  check('styles: bows are ranged, staves are magic, and every spell cost is made of real runes', ITEMS.filter((i) => /bow$/.test(i.id)).every((i) => (i.equipment as { style?: string }).style === 'ranged') && ITEMS.filter((i) => /staff$/.test(i.id)).every((i) => (i.equipment as { style?: string }).style === 'magic') && SPELLS.every((sp) => sp.cost.every((c) => ITEM_BY_ID[c.item]?.tag === 'Rune' && c.qty > 0)));
  check('shop gear: every row sells a real item for a positive price, and the first bow and staff are sold', SHOP_GEAR.every((g) => !!ITEM_BY_ID[g.item] && g.price > 0 && g.qty > 0) && SHOP_GEAR.some((g) => g.item === 'shortbow') && SHOP_GEAR.some((g) => g.item === 'apprentice_staff'));
  check('spells: a stronger spell needs a higher level and hits harder', SPELLS.every((sp, i) => i === 0 || (SPELLS[i - 1].level < sp.level && SPELLS[i - 1].maxHit < sp.maxHit)));
  const gear = (weapon: string, bank: Record<string, number> = {}, lv: Record<string, number> = {}) => {
    const g = newGame(T0, 1);
    Object.assign(g.account.bank, { [weapon]: 1 }, bank);
    for (const [k, v] of Object.entries(lv)) g.characters[0].skillXp[k] = lvlXp(v);
    const it = ITEM_BY_ID[weapon]; // D91: give the weapon's own level when the test does not set that skill
    if (it && !(weaponSkill(it) in lv)) g.characters[0].skillXp[weaponSkill(it)] = lvlXp(weaponLevel(it));
    equip(g, 'c1', weapon);
    return g;
  };
  const rg = gear('shortbow', { bronze_arrow: 100, iron_arrow: 5 }, { ranged: 20, attack: 1, strength: 1 });
  const mg = gear('apprentice_staff', { air_rune: 10, fire_rune: 3, water_rune: 4 }, { magic: 13 });
  const sg = gear('bronze_sword');
  check('style: the worn weapon decides it: sword and no weapon are melee, bow ranged, staff magic', combatStyle(sg.characters[0]) === 'melee' && combatStyle(newGame(T0).characters[0]) === 'melee' && combatStyle(rg.characters[0]) === 'ranged' && combatStyle(mg.characters[0]) === 'magic');
  check('style: ranged accuracy is Ranged level + base + equipment, whatever the Attack level', accuracyRating(rg.characters[0]) === 20 + C.ACCURACY_PAD + ITEM_BY_ID.shortbow.equipment!.stats.accuracy);
  check('style: magic accuracy is Magic level + base + equipment', accuracyRating(mg.characters[0]) === 13 + C.ACCURACY_PAD + ITEM_BY_ID.apprentice_staff.equipment!.stats.accuracy);
  check('style: melee accuracy ignores the Ranged and Magic levels', (() => { const g = gear('bronze_sword', {}, { ranged: 50, magic: 50 }); return accuracyRating(g.characters[0]) === 1 + C.ACCURACY_PAD + ITEM_BY_ID.bronze_sword.equipment!.stats.accuracy; })());
  check('style: the largest ranged hit is 1 + Ranged / STRENGTH_PER_MAX_HIT + the bow + the chosen arrow', playerMaxHit(rg.characters[0]) === 1 + 10 + 2 + 2 && rg.characters[0].ammo === 'iron_arrow');
  check('style: changing the arrows changes the largest hit, and with no arrows it is only the bow', (() => { setAmmo(rg, 'c1', 'bronze_arrow'); const a = playerMaxHit(rg.characters[0]); setAmmo(rg, 'c1', null); const b = playerMaxHit(rg.characters[0]); setAmmo(rg, 'c1', 'iron_arrow'); return a === 1 + 10 + 2 + 1 && b === 1 + 10 + 2; })());
  check('style: the largest magic hit is the spell plus the staff, and 0 with no spell', playerMaxHit(mg.characters[0]) === SPELL_BY_ID.fire_strike.maxHit + ITEM_BY_ID.apprentice_staff.equipment!.stats.damage && (() => { const g = gear('apprentice_staff', { air_rune: 1 }, { magic: 1 }); setSpell(g, 'c1', null); return playerMaxHit(g.characters[0]) === 0; })());
  check('style: a prayer boost raises Ranged accuracy and damage by its percent', (() => { const g = gear('shortbow', { bronze_arrow: 5 }, { ranged: 40, prayer: 8 }); g.characters[0].prayerPoints = 5; const before = accuracyRating(g.characters[0]); setPrayer(g, 'c1', 'sharp_eye', true); return accuracyRating(g.characters[0]) === before + 2 && boostedLevel(g.characters[0], 'ranged') === 42; })());
  check('supplies: melee needs none, arrows count the chosen arrow, runes count the cheapest rune', suppliesLeft(sg, sg.characters[0]) === null && suppliesLeft(rg, rg.characters[0]) === 5 && suppliesLeft(mg, mg.characters[0]) === 3);
  check('supplies: no arrows chosen, no spell, or a spell above the Magic level means none', (() => { const a = gear('shortbow', { bronze_arrow: 9 }); setAmmo(a, 'c1', null); const b = gear('apprentice_staff', { air_rune: 9, fire_rune: 9 }, { magic: 1 }); b.characters[0].spell = 'fire_strike'; return suppliesLeft(a, a.characters[0]) === 0 && suppliesLeft(b, b.characters[0]) === 0 && !chosenSpell(b.characters[0]) && !chosenAmmo(a.characters[0]); })());
  check('supplies: an item that is not an arrow, set by hand or by an old save, gives no supplies', (() => { const g = gear('shortbow', { bronze_arrow: 9, bread: 9 }); g.characters[0].ammo = 'bread'; return !chosenAmmo(g.characters[0]) && suppliesLeft(g, g.characters[0]) === 0 && playerMaxHit(g.characters[0]) === 1 + 0 + ITEM_BY_ID.shortbow.equipment!.stats.damage; })());
  check('supplies: a spell that costs several runes divides the Bank by the quantity of each rune', (() => { const tmp = { id: 't_big', name: 'Big', level: 1, maxHit: 5, cost: [{ item: 'air_rune', qty: 3 }, { item: 'fire_rune', qty: 2 }] };
    (SPELLS as unknown as { id: string }[]).push(tmp); SPELL_BY_ID.t_big = tmp;
    const g = gear('apprentice_staff', { air_rune: 10, fire_rune: 9 }, { magic: 1 }); g.characters[0].spell = 't_big';
    const n = suppliesLeft(g, g.characters[0]);
    (SPELLS as unknown as { id: string }[]).splice(SPELLS.indexOf(tmp), 1); delete SPELL_BY_ID.t_big;
    return n === 3; })());
  check('equip: wearing a bow picks the best arrows in the Bank and a staff picks the best spell the level allows', rg.characters[0].ammo === 'iron_arrow' && mg.characters[0].spell === 'fire_strike' && gear('apprentice_staff', {}, { magic: 6 }).characters[0].spell === 'water_strike' && gear('apprentice_staff').characters[0].spell === 'wind_strike' && gear('shortbow').characters[0].ammo === null);
  check('equip: wearing a weapon again never overrides arrows or a spell already chosen', (() => { const g = gear('shortbow', { bronze_arrow: 5, iron_arrow: 5, longbow: 1 }, { ranged: 10 }); setAmmo(g, 'c1', 'bronze_arrow'); const worn = equip(g, 'c1', 'longbow').ok && g.characters[0].equipment.weapon === 'longbow'; return worn && g.characters[0].ammo === 'bronze_arrow'; })());
  check('commands: only arrows can be chosen as ammo, only known spells at their level can be chosen', !setAmmo(rg, 'c1', 'bread').ok && !setAmmo(rg, 'c1', 'nope').ok && setAmmo(rg, 'c1', 'bronze_arrow').ok && !setSpell(mg, 'c1', 'nope').ok && !setSpell(gear('apprentice_staff', {}, { magic: 4 }), 'c1', 'water_strike').ok && setSpell(mg, 'c1', 'water_strike').ok && mg.characters[0].spell === 'water_strike' && !setAmmo(rg, 'nobody', null).ok && !setSpell(mg, 'nobody', null).ok);
  const rig = (g: GameState) => { startFight(g, 'c1', 'chicken'); g.characters[0].combat!.monsterHp = 1_000_000; return g; };
  const shot = rig(gear('shortbow', { bronze_arrow: 100 }, { ranged: 30 }));
  tick(shot, 8100, { active: false });
  check('fight: a bow spends exactly one arrow per attack, hit or miss', shot.account.bank.bronze_arrow === 100 - 3 && shot.characters[0].combat!.monsterHp < 1_000_000 + 1);
  const cast = rig(gear('apprentice_staff', { air_rune: 50, water_rune: 50 }, { magic: 5 }));
  tick(cast, 9100, { active: false });
  check('fight: a staff spends the spell runes per cast: Water Strike costs 1 air and 1 water, three casts in 9 s', cast.account.bank.air_rune === 47 && cast.account.bank.water_rune === 47);
  check('fight: a melee fight spends nothing from the Bank', (() => { const g = rig(gear('bronze_sword', { air_rune: 5, bronze_arrow: 5 })); tick(g, 10_000, { active: false }); return g.account.bank.air_rune === 5 && g.account.bank.bronze_arrow === 5; })());
  // D72: attack types, weaknesses and the damage bonus
  {
    const foe = (weapon: string, monster: string) => { const g = gear(weapon, {}, { hitpoints: 90, defence: 60 }); startFight(g, 'c1', monster); g.characters[0].combat!.monsterHp = 1_000_000; return g; };
    const biggest = (g: GameState) => { let top = 0; for (let t = 0; t < 120; t++) { tick(g, 1000, { active: false }); for (const l of g.characters[0].log) { const m = /for (\d+)\./.exec(l); if (m) top = Math.max(top, Number(m[1])); } } return top; };
    const ch = (w: string) => gear(w).characters[0];
    check('types: a sword slashes, a mace crushes, a dagger stabs, a bow is ranged, a staff is magic, and bare hands crush', attackType(ch('bronze_sword')) === 'slash' && attackType(ch('bronze_mace')) === 'crush' && attackType(ch('bronze_dagger')) === 'stab' && attackType(ch('shortbow')) === 'ranged' && attackType(ch('apprentice_staff')) === 'magic' && attackType(newGame(T0).characters[0]) === 'crush');
    check('types: the dagger is faster and lighter than the sword and the mace slower and heavier, and all three are melee', ['bronze', 'iron', 'steel', 'mithril', 'adamantite', 'oricalcum', 'titanite', 'cinderite'].every((m) => { const s = ITEM_BY_ID[`${m}_sword`].equipment as { speedSeconds: number; stats: { damage: number } }; const d = ITEM_BY_ID[`${m}_dagger`].equipment as { speedSeconds: number; stats: { damage: number } }; const k = ITEM_BY_ID[`${m}_mace`].equipment as { speedSeconds: number; stats: { damage: number } }; return d.speedSeconds === 2 && s.speedSeconds === 2.4 && k.speedSeconds === 2.8 && d.stats.damage <= s.stats.damage && k.stats.damage >= s.stats.damage && combatStyle(ch(`${m}_sword`) ) === 'melee'; }));
    check('types: every metal that makes a sword also makes a dagger (1 bar) and a mace (3 bars); Silver and Gold make none', ACTIONS.filter((a) => /^smith_[a-z0-9]+_sword$/.test(a.id)).every((a) => { const m = a.id.split('_')[1]; const d = ACTION_BY_ID[`smith_${m}_dagger`]; const k = ACTION_BY_ID[`smith_${m}_mace`]; return !!d && !!k && d.inputs[0].qty === 1 && k.inputs[0].qty === 3 && d.inputs[0].item === `${m}_bar` && k.inputs[0].item === `${m}_bar` && d.level < a.level && k.level > a.level; }) && !ITEMS.some((i) => /^(silver|gold)_(sword|dagger|mace)$/.test(i.id)));
    check('weakness: every monster has one of the five attack types, and all five are used', MONSTERS.every((m) => ['slash', 'crush', 'stab', 'ranged', 'magic'].includes(m.weakness)) && new Set(MONSTERS.map((m) => m.weakness)).size === 5);
    check('weakness: skeletons are weak to crushing, ghosts to magic, rats to stabbing, chickens to slashing', MONSTER_BY_ID.skeleton.weakness === 'crush' && MONSTER_BY_ID.ghost.weakness === 'magic' && MONSTER_BY_ID.rat.weakness === 'stab' && MONSTER_BY_ID.chicken.weakness === 'slash');
    check('weakness: the multiplier is 1.25 for the weak kind and 1 for any other', WEAKNESS_MULTIPLIER === 1.25 && weaknessMultiplier(ch('bronze_mace'), MONSTER_BY_ID.skeleton) === 1.25 && weaknessMultiplier(ch('bronze_sword'), MONSTER_BY_ID.skeleton) === 1 && weaknessMultiplier(ch('bronze_dagger'), MONSTER_BY_ID.rat) === 1.25 && weaknessMultiplier(ch('shortbow'), MONSTER_BY_ID.necromancer) === 1.25 && weaknessMultiplier(ch('apprentice_staff'), MONSTER_BY_ID.necromancer) === 1);
    check('weakness: expected damage per second is 1.25 times higher against a weak monster', (() => { const c = ch('bronze_sword'); const a = playerDps(c, { ...MONSTER_BY_ID.chicken, weakness: 'stab' } as never); const b = playerDps(c, { ...MONSTER_BY_ID.chicken, weakness: 'slash' } as never); return Math.abs(b / a - 1.25) < 1e-9; })());
    check('weakness: the item text names the kind of attack of every weapon, and the pages show the weakness and the worn kind (D72)', gearText(ITEM_BY_ID.bronze_mace).endsWith('2.8 s · crushing') && gearText(ITEM_BY_ID.iron_dagger).endsWith('2 s · stabbing') && gearText(ITEM_BY_ID.bronze_sword).endsWith('2.4 s · slashing') && gearText(ITEM_BY_ID.shortbow).endsWith('· ranged') && ATTACK_NAME.crush === 'Crushing' && /statRow\('Weak to'/.test(read('src/ui/main.ts')) && /statRow\('Your attack'/.test(read('src/ui/main.ts')));
    check('weakness: the largest hit shown against a monster includes the 1.25 bonus only for the weak kind, and the fight view uses it', (() => { const sw = ch('iron_sword'), dg = ch('iron_dagger'); return playerMaxHitAgainst(dg, MONSTER_BY_ID.rat) === Math.round(playerMaxHit(dg) * 1.25) && playerMaxHitAgainst(dg, MONSTER_BY_ID.rat) > playerMaxHit(dg) && playerMaxHitAgainst(sw, MONSTER_BY_ID.rat) === playerMaxHit(sw); })() && /statRow\('Damage roll', weaknessMultiplier\(ch, m\) > 1 \? `1 – \$\{playerMaxHitAgainst\(ch, m\)\}/.test(read('src/ui/main.ts')));
    const weakHit = biggest(foe('bronze_sword', 'chicken')), plainHit = biggest(foe('bronze_mace', 'chicken'));
    check('weakness: in a fight a hit of the weak kind can exceed the largest hit and any other kind cannot', weakHit > playerMaxHit(gear('bronze_sword').characters[0]) && plainHit <= playerMaxHit(gear('bronze_mace').characters[0]), `${weakHit} ${plainHit}`);
    check('weakness: the largest hit with the weak kind is the largest hit times 1.25, rounded', weakHit === Math.round(playerMaxHit(gear('bronze_sword').characters[0]) * 1.25), String(weakHit));
  }
  const dry = rig(gear('shortbow', { bronze_arrow: 2 }, { ranged: 30 }));
    tick(dry, 60_000, { active: false });
  check('fight: with no arrows left no attack happens, the monster keeps its hit points and keeps hitting', dry.account.bank.bronze_arrow === 0 && 1_000_000 - dry.characters[0].combat!.monsterHp <= 2 * playerMaxHit(dry.characters[0]) && (dry.characters[0].log.some((l) => /Chicken (hits|misses) you/.test(l)) || dry.characters[0].combat === null));
  check('fight: the empty-supplies line says what is missing', (() => { const g = rig(gear('shortbow', { bronze_arrow: 0 }, {})); setAmmo(g, 'c1', 'bronze_arrow'); g.characters[0].hp = 100000; tick(g, 12_000, { active: false }); return g.characters[0].log.some((l) => l.includes('no arrows')); })());
  check('fight: no runes means no cast either', (() => { const g = rig(gear('apprentice_staff', { air_rune: 1 }, {})); tick(g, 30_000, { active: false }); const mhp = g.characters[0].combat?.monsterHp ?? 0; return g.account.bank.air_rune === 0 && 1_000_000 - mhp <= playerMaxHit(g.characters[0]); })());
  const kill = (weapon: string, bank: Record<string, number>, lv: Record<string, number>) => { const g = gear(weapon, bank, lv); startFight(g, 'c1', 'chicken'); for (let i = 0; i < 300 && (g.account.kills.chicken ?? 0) < 1; i++) tick(g, 1000, { active: false }); return g; };
  const kr = kill('shortbow', { bronze_arrow: 500 }, { ranged: 30 });
  const km = kill('apprentice_staff', { air_rune: 500 }, { magic: 1 });
  const kmelee = kill('bronze_sword', {}, {});
  const xpOf = (g: GameState, id: string) => (g.characters[0].skillXp[id] ?? 0) - (id === 'hitpoints' ? lvlXp(C.START_HITPOINTS_LEVEL) : g === kr && id === 'ranged' ? lvlXp(30) : 0);
  check('xp: a ranged kill trains Ranged and Defence and Hitpoints, not Attack or Strength', xpOf(kr, 'ranged') > 0 && xpOf(kr, 'defence') === xpOf(kr, 'ranged') && xpOf(kr, 'attack') === 0 && xpOf(kr, 'strength') === 0 && xpOf(kr, 'magic') === 0 && xpOf(kr, 'hitpoints') === Math.floor(killXp(MONSTER_BY_ID.chicken) / 3));
  check('xp: a magic kill trains Magic and Defence and Hitpoints, not Attack, Strength or Ranged', xpOf(km, 'magic') > 0 && xpOf(km, 'defence') === xpOf(km, 'magic') && xpOf(km, 'attack') === 0 && xpOf(km, 'strength') === 0 && xpOf(km, 'ranged') === 0);
  check('xp: a melee kill still trains Attack, Strength and Defence and nothing else of the styles', xpOf(kmelee, 'attack') > 0 && xpOf(kmelee, 'strength') === xpOf(kmelee, 'attack') && xpOf(kmelee, 'ranged') === 0 && xpOf(kmelee, 'magic') === 0);
  // D113: a kill is worth TRAINING_POOL shares to every style, so a ranged or magic kill pays 1.5 into each of its two skills
  check('xp (D113): the style gets its share of the same pool, whatever the style', xpOf(kr, 'ranged') === killXp(MONSTER_BY_ID.chicken) * C.TRAINING_POOL / 2
    && xpOf(km, 'magic') === killXp(MONSTER_BY_ID.chicken) * C.TRAINING_POOL / 2 && xpOf(kmelee, 'attack') === killXp(MONSTER_BY_ID.chicken) * C.TRAINING_POOL / 3);
  check('xp (D113): a kill is worth the same total to every style', (() => {
    const tot = (g: GameState, ks: string[]) => ks.reduce((a, k) => a + xpOf(g, k), 0);
    return tot(kr, ['ranged', 'defence']) === tot(kmelee, ['attack', 'strength', 'defence']) && tot(km, ['magic', 'defence']) === tot(kr, ['ranged', 'defence']);
  })());
  // Training focus (D57)
  const foc = (weapon: string, focus: string, bank: Record<string, number> = {}) => { const g = gear(weapon, bank, weapon === 'shortbow' ? { ranged: 30 } : {}); g.characters[0].focus = focus; return g; };
  const split = (g: GameState) => { const r = trainingSplit(g.characters[0]); return `${r.skills.join('+')}x${r.share}`; };
  check('focus: a new character trains everything of its style, the pool split evenly (D113)', newGame(T0).characters[0].focus === 'all' && split(foc('bronze_sword', 'all')) === 'attack+strength+defencex1' && split(foc('shortbow', 'all')) === 'ranged+defencex1.5' && split(foc('apprentice_staff', 'all')) === 'magic+defencex1.5');
  check('focus (D113): one skill gets the whole pool, the same pool for every style', split(foc('bronze_sword', 'attack')) === 'attackx3' && split(foc('bronze_sword', 'strength')) === 'strengthx3' && split(foc('bronze_sword', 'defence')) === 'defencex3' && split(foc('shortbow', 'ranged')) === 'rangedx3' && split(foc('shortbow', 'defence')) === 'defencex3' && split(foc('apprentice_staff', 'magic')) === 'magicx3' && split(foc('apprentice_staff', 'defence')) === 'defencex3');
  check('focus: a choice that does not fit the style worn counts as all', split(foc('shortbow', 'attack')) === 'ranged+defencex1.5' && split(foc('bronze_sword', 'ranged')) === 'attack+strength+defencex1' && split(foc('apprentice_staff', 'strength')) === 'magic+defencex1.5' && split(foc('bronze_sword', 'nonsense')) === 'attack+strength+defencex1');
  check('focus: the command takes any combat skill or all and refuses the rest', ['all', 'attack', 'strength', 'defence', 'ranged', 'magic'].every((f) => setFocus(sg, 'c1', f).ok && sg.characters[0].focus === f) && !setFocus(sg, 'c1', 'woodcutting').ok && !setFocus(sg, 'c1', 'hitpoints').ok && !setFocus(sg, 'nobody', 'all').ok && sg.characters[0].focus === 'magic');
  const killF = (weapon: string, focus: string, lv: Record<string, number> = {}) => { const g = gear(weapon, { bronze_arrow: 500, air_rune: 500 }, lv); g.characters[0].focus = focus; startFight(g, 'c1', 'chicken'); for (let i = 0; i < 300 && (g.account.kills.chicken ?? 0) < 1; i++) tick(g, 1000, { active: false }); return g; };
  const fx = (g: GameState, id: string, base = 0) => (g.characters[0].skillXp[id] ?? 0) - base;
  const kxp = killXp(MONSTER_BY_ID.chicken);
  const mAtk = killF('bronze_sword', 'attack');
  const mStr = killF('bronze_sword', 'strength');
  const mDef = killF('bronze_sword', 'defence');
  const mAll = killF('bronze_sword', 'all');
  check('focus: a melee kill with Attack only gives Attack three shares and nothing to Strength or Defence', fx(mAtk, 'attack') === 3 * kxp && fx(mAtk, 'strength') === 0 && fx(mAtk, 'defence') === 0);
  check('focus: Strength only and Defence only give the whole pool to that skill', fx(mStr, 'strength') === 3 * kxp && fx(mStr, 'attack') === 0 && fx(mStr, 'defence') === 0 && fx(mDef, 'defence') === 3 * kxp && fx(mDef, 'attack') === 0 && fx(mDef, 'strength') === 0);
  check('focus: Hitpoints trains the same whatever the focus', [mAtk, mStr, mDef, mAll].every((g) => fx(g, 'hitpoints', lvlXp(C.START_HITPOINTS_LEVEL)) === Math.floor(kxp / 3) && Math.floor(kxp / 3) > 0));
  check('focus: the XP of the style is the same with or without a focus', [mAtk, mStr, mDef].every((g) => fx(g, 'attack') + fx(g, 'strength') + fx(g, 'defence') === fx(mAll, 'attack') + fx(mAll, 'strength') + fx(mAll, 'defence')));
  const rOnly = killF('shortbow', 'ranged', { ranged: 30 });
  const rDef = killF('shortbow', 'defence', { ranged: 30 });
  const aOnly = killF('apprentice_staff', 'magic');
  const aDef = killF('apprentice_staff', 'defence');
  check('focus (D113): Ranged only gives the whole pool to Ranged and none to Defence, and Defence only the reverse', fx(rOnly, 'ranged', lvlXp(30)) === C.TRAINING_POOL * kxp && fx(rOnly, 'defence') === 0 && fx(rDef, 'defence') === C.TRAINING_POOL * kxp && fx(rDef, 'ranged', lvlXp(30)) === 0);
  check('focus (D113): Magic only and Defence only with a staff work the same way, and match melee', fx(aOnly, 'magic') === C.TRAINING_POOL * kxp && fx(aOnly, 'defence') === 0 && fx(aDef, 'defence') === C.TRAINING_POOL * kxp && fx(aDef, 'magic') === 0 && fx(aOnly, 'magic') === fx(mAtk, 'attack'));
  check('focus: the away report credits the focused XP the same as the character received', (() => { const g = gear('bronze_sword'); g.characters[0].focus = 'strength'; startFight(g, 'c1', 'chicken'); const r = catchUp(g, g.lastSeenMs + 60_000).report; const k = r.kills.chicken ?? 0; return k > 0 && r.xp.strength === g.characters[0].skillXp.strength && r.xp.strength === 3 * k * kxp && !r.xp.attack && !r.xp.defence; })());
  check('focus: a focus that does not fit the style does not stop the XP', (() => { const g = killF('shortbow', 'attack', { ranged: 30 }); return fx(g, 'ranged', lvlXp(30)) === kxp * C.TRAINING_POOL / 2 && fx(g, 'defence') === kxp * C.TRAINING_POOL / 2 && fx(g, 'attack') === 0; })());
  check('save: a version-15 save trains everything', (() => { const o = JSON.parse(serialize(newGame(T0))); o.version = 15; for (const c of o.characters) delete c.focus; const m = deserialize(JSON.stringify(o)); return m.version === C.SAVE_VERSION && m.characters.every((c) => c.focus === 'all'); })());
  // fight view (D68): Training and Prayer sit in the hero window
  check('fight view: Training and Prayer are inside the hero window, not above it', /<div class="heroextra">\$\{trainingHtml\(ch\)\}\$\{fightPrayers\(ch\)\}<\/div>/.test(ui) && !/\$\{focusPanel\(ch\)\}\s*\$\{pickerOpen/.test(ui));
  check('fight view: a prayer pill uses the same data-prayer command, and offering bones works from the fight window', /class="pill\$\{on \? ' on' : ''\}" data-prayer="\$\{p\.id\}" aria-pressed/.test(ui) && /data-offer="10"\$\{noBones/.test(ui) && /data-prayerpts/.test(ui) && /data-prayerbar/.test(ui));
  check('fight view: only prayers with an effect are pills, two locked ones are shown', /usable = PRAYERS\.filter\(\(p\) => prayerWorks\(p\)\)/.test(ui) && /usable\.filter\(\(p\) => lvl < p\.level\)\.slice\(0, 2\)/.test(ui));
  check('pages: the fight view and the Equipment page offer the training choice', (ui.match(/focusPanel\(ch\)/g) ?? []).length === 1 && (ui.match(/trainingHtml\(ch\)/g) ?? []).length === 1 && /data-set-focus=/.test(ui) && /setFocus\(state, selected, t\.dataset\.setFocus\)/.test(ui));
  check('order: every skill page lists its actions in level order, Cooking included', SKILLS.every((x) => actionsOf(x.id).every((a, i, l) => i === 0 || l[i - 1].level <= a.level)) && actionsOf('cooking')[0].level === 1 && actionsOf('cooking').length === ACTIONS.filter((a) => a.skill === 'cooking').length && /const all = actionsOf\(sk\.id\);/.test(ui));
  check('order: the table order of Cooking is by fish, so the page must sort it', ACTIONS.filter((a) => a.skill === 'cooking').some((a, i, l) => i > 0 && l[i - 1].level > a.level));
  check('notices: the bell menu rows set their own text and background colours, not the header buttons colours', /header #bellmenu button\.note \{[^}]*background: var\(--panel\); color: var\(--ink\)/.test(read('index.html')));
  check('fight: offline catch-up spends the same arrows and runes and kills the same monsters as playing', (() => { const a = gear('shortbow', { bronze_arrow: 300 }, { ranged: 30 }); startFight(a, 'c1', 'cow'); const b = JSON.parse(JSON.stringify(a)); tick(a, 120_000, { active: false }); catchUp(b, b.lastSeenMs + awayFor(120_000)); return a.account.bank.bronze_arrow === b.account.bank.bronze_arrow && (a.account.kills.cow ?? 0) === (b.account.kills.cow ?? 0) && a.rng === b.rng && a.account.bank.bronze_arrow < 300; })());
  check('combat level: the best style counts, Ranged and Magic twice', combatLevel(gear('bronze_sword', {}, { ranged: 40 }).characters[0]) === Math.floor(C.COMBAT_LEVEL_BASE_WEIGHT * (1 + C.START_HITPOINTS_LEVEL) + C.COMBAT_LEVEL_MELEE_WEIGHT * 80) && combatLevel(gear('bronze_sword', {}, { magic: 40 }).characters[0]) === combatLevel(gear('bronze_sword', {}, { ranged: 40 }).characters[0]) && combatLevel(gear('bronze_sword', {}, { attack: 30, strength: 30, ranged: 20 }).characters[0]) === Math.floor(C.COMBAT_LEVEL_BASE_WEIGHT * (1 + C.START_HITPOINTS_LEVEL) + C.COMBAT_LEVEL_MELEE_WEIGHT * 60));
  const shopG = newGame(T0, 1);
  shopG.account.bank.coins = 100;
  check('shop gear: buying takes the coins and gives the whole bundle', buyGear(shopG, 'bronze_arrow').ok && shopG.account.bank.coins === 100 - 30 && shopG.account.bank.bronze_arrow === 25 && buyGear(shopG, 'bronze_arrow').ok && Number(shopG.account.bank.bronze_arrow) === 50);
  check('shop gear: not enough coins, something not for sale, and a full Bank are refused and change nothing', (() => { const g = newGame(T0, 1); g.account.bank.coins = 59; const a = !buyGear(g, 'shortbow').ok && g.account.bank.coins === 59 && !g.account.bank.shortbow; g.account.bank.coins = 1000; const b = !buyGear(g, 'steel_sword').ok && !buyGear(g, 'nope').ok; const f = newGame(T0, 1); f.account.bank.coins = 1000; for (let i = 0; bankUsed(f) < bankSlots(f); i++) f.account.bank[`__fill${i}`] = 1; const c = !buyGear(f, 'shortbow').ok && f.account.bank.coins === 1000; return a && b && c; })());
  check('save: a version-14 save gets Ranged and Magic at level 1 and no arrows or spell chosen', (() => { const o = JSON.parse(serialize(newGame(T0))); o.version = 14; for (const c of o.characters) { delete c.skillXp.ranged; delete c.skillXp.magic; delete c.ammo; delete c.spell; } const m = deserialize(JSON.stringify(o)); return m.version === C.SAVE_VERSION && m.characters.every((c) => c.skillXp.ranged === 0 && c.skillXp.magic === 0 && c.ammo === null && c.spell === null); })());
  check('pages: the fight view and the stats show the supplies, the Equipment page picks arrows and spells, the Shop sells gear', /combatStyle\(ch\) === 'melee' \? '' : statRow\('Supplies'/.test(ui) && /data-set-ammo=/.test(ui) && /data-set-spell=/.test(ui) && /data-buy-gear=/.test(ui) && /suppliesPanel\(ch\)/.test(ui) && /setAmmo\(state, selected/.test(ui) && /setSpell\(state, selected/.test(ui) && /buyGear\(state, t\.dataset\.buyGear\)/.test(ui));
  // Farming
  const seedT: Seed = { item: 't_seed', level: 3, growSeconds: 10, xp: 40, yield: [{ item: 'coins', qty: 7 }] };
  check('farming: there are no real seeds yet', SEEDS.length === 0);
  const fm0 = armed();
  fm0.account.bank.t_seed = 2;
  check('farming: with no seed in the game nothing can be planted, watered or harvested', !plantSeed(fm0, 'c1', 0, 't_seed').ok && !waterPlot(fm0, 0).ok && !harvestPlot(fm0, 'c1', 0).ok);
  SEEDS.push(seedT);
  const fm = armed();
  fm.account.bank.t_seed = 2;
  check('farming: a seed needs its level, a plot that exists and a seed in the Bank', !plantSeed(fm, 'c1', 0, 't_seed').ok && (() => { fm.characters[0].skillXp.farming = lvlXp(3); return !plantSeed(fm, 'c1', 9, 't_seed').ok && !plantSeed(fm, 'c1', 0, 'nope').ok && !plantSeed(armed(), 'c1', 0, 't_seed').ok; })());
  check('farming: planting takes one seed and fills the plot, which then cannot take another', plantSeed(fm, 'c1', 0, 't_seed').ok && fm.account.bank.t_seed === 1 && fm.account.farm[0].seed === 't_seed' && !plantSeed(fm, 'c1', 0, 't_seed').ok && fm.account.bank.t_seed === 1);
  check('farming: an empty plot cannot be watered or harvested and a young plant cannot be harvested', !waterPlot(fm, 1).ok && !harvestPlot(fm, 'c1', 1).ok && !harvestPlot(fm, 'c1', 0).ok);
  plantSeed(fm, 'c1', 1, 't_seed');
  waterPlot(fm, 1);
  const fmOff = JSON.parse(JSON.stringify(fm));
  tick(fm, 10_000, { active: false });
  check('farming: a watered plant grows at full speed and an unwatered one at half speed', fm.account.farm[1].growMs === 10_000 && fm.account.farm[0].growMs === 10_000 * UNWATERED_SPEED && !waterPlot(fm, 1).ok);
  catchUp(fmOff, fmOff.lastSeenMs + awayFor(10_000));
  check('farming: plants grow offline exactly as they do while playing', fmOff.account.farm[1].growMs === 10_000 && fmOff.account.farm[0].growMs === 5_000);
  tick(fm, 100_000, { active: false });
  check('farming: growth stops at ready', fm.account.farm[0].growMs === 10_000 && fm.account.farm[1].growMs === 10_000);
  check('farming: harvesting gives the yield and the XP to the harvesting character and empties the plot', harvestPlot(fm, 'c1', 1).ok && fm.account.bank.coins === 7 && fm.characters[0].skillXp.farming === lvlXp(3) + 40 && fm.account.farm[1].seed === null && fm.account.farm[1].growMs === 0 && !fm.account.farm[1].watered && !harvestPlot(fm, 'c1', 1).ok);
  check('farming: a full Bank refuses the harvest and keeps the plant', (() => {
    const g = armed();
    g.characters[0].skillXp.farming = lvlXp(3);
    g.account.bank.t_seed = 1;
    plantSeed(g, 'c1', 0, 't_seed');
    g.account.farm[0].growMs = 10_000;
    for (let i = 0; bankUsed(g) < bankSlots(g); i++) g.account.bank[`__fill${i}`] = 1;
    const r = harvestPlot(g, 'c1', 0);
    return !r.ok && g.account.farm[0].seed === 't_seed' && (g.account.bank.coins ?? 0) === 0 && (g.characters[0].skillXp.farming ?? 0) === lvlXp(3);
  })());
  check('farming: a character with the level but no seed in the Bank cannot plant', (() => { const g = armed(); g.characters[0].skillXp.farming = lvlXp(3); const r = plantSeed(g, 'c1', 0, 't_seed'); return !r.ok && g.account.farm[0].seed === null; })());
  check('nav: the panel never shows an empty group, so PLANNED disappears once every named skill is real', navTree().every((n) => !isGroup(n) || n.items.length > 0) && (PLANNED_SKILLS.length > 0 || !navTree().some((n) => isGroup(n) && n.id === 'planned')));
  SEEDS.splice(SEEDS.indexOf(seedT), 1);
  check('farming: a planted seed that left the game cannot be harvested and does not grow', (() => { const g = armed(); g.account.farm[0] = { seed: 'gone', growMs: 0, watered: true }; tick(g, 5000, { active: false }); return g.account.farm[0].growMs === 0 && !harvestPlot(g, 'c1', 0).ok; })());
  check('pages: the skill pages have area and dig-site tabs, a fail chance on risky cards and a plot panel for Farming', /data-spot="\$\{g\.id\}"/.test(ui) && /settings\.groupTab\[page\] = t\.dataset\.spot/.test(ui) && /ACTION_GROUPS\[sk\.id\]/.test(ui) && /% to fail/.test(ui) && /farmPanel\(ch\)/.test(ui) && /data-plant=/.test(ui) && /data-water=/.test(ui) && /data-harvest=/.test(ui) && /plantSeed\(state, selected/.test(ui) && /harvestPlot\(state, selected/.test(ui) && /waterPlot\(state, Number/.test(ui));
  const thiefRows = tableUnder(read('SKILLS.md'), 'Thieving and Runecrafting');
  check('SKILLS.md lists the risk of every thieving target', ACTIONS.filter((a) => a.skill === 'thieving').every((a) => thiefRows.some((r) => r[0] === a.id && r[1] === String(a.risk))) && thiefRows.length === ACTIONS.filter((a) => a.skill === 'thieving').length);
  check('shop page: the price shown and the price asked in the confirm are the scaled price', /const price = unlockPrice\(u, count\);/.test(ui) && /owned \? null : price, `data-buy=/.test(ui) && /priceChip\(price\)/.test(ui) && /unlockPrice\(u, ownedCount\(state, u\.id\)\)/.test(ui));
  check('shop: in the panel, with the coin icon, and key 6', navPages().includes(SHOP_PAGE) && PAGE_ICON[SHOP_PAGE] === 'coin' && shortcutKey(SHOP_PAGE) === 6);
  check('panel: the counts beside the rows are the right ones', /\[SHOP_PAGE\]: fmtNum\(bankCount\(state, 'coins'\)\)/.test(ui) && /\[GOALS_PAGE\]: `\$\{state\.account\.goals\.length\}\/\$\{GOALS\.length\}`/.test(ui));
}

// 19. The mutation test's partial mode keeps main safe (D33)
{
  const pkg = JSON.parse(read('package.json')).scripts;
  const rel = read('tools/release.ts');
  check('mutate: the partial run is a script and documented', /--changed/.test(pkg['mutate:changed'] ?? '') && /`npm run mutate:changed`/.test(read('CLAUDE.md')));
  check('mutate: promoting to main and CI still run the full mutation test', /npm run -s mutate'\]/.test(rel) && /- run: npm run mutate\n/.test(read('.github/workflows/release.yml')));
  { const mut = read('tools/audit-mutate.ts');
  check('mutate (D100): the run asks the audit to stop at the first failure, and only the run does', /spawnSync\(process\.execPath, \['--import', 'tsx', 'tools\/doc-audit\.ts', '--fail-fast'\]/.test(mut) && /const failFast = process\.argv\.includes\('--fail-fast'\)/.test(read('tools/doc-audit.ts')) && !/--fail-fast/.test(read('package.json')));
  check('mutate (D100): the audit really leaves at the first failure when asked, and a mutation of the run itself hits the code, not its own list entry', /if \(failFast\) \{[^]*?process\.exit\(1\);\s+\}/.test(read('tools/doc-audit.ts')) && /const at = text\.lastIndexOf\(m\.from\);/.test(mut) && /writeFileSync\(path, applyMutation\(original, m\)\);/.test(mut) && mut.split("file: 'tools/audit-mutate.ts'").length === mut.split('last: true').length);
  check('mutate (D100): a run records what it missed and the commit it ran on, and mutate:retry runs those again', /MISSES_FILE = '\.mutate-misses\.json'/.test(mut) && /writeFileSync\(join\(ROOT, MISSES_FILE\), `\$\{JSON\.stringify\(\{ commit: git\('rev-parse HEAD'\)\.trim\(\), missed: missedNames \}/.test(mut) && /"mutate:retry": "node --import tsx tools\/audit-mutate\.ts --retry"/.test(read('package.json')) && read('.gitignore').includes('.mutate-misses.json'));
  check('mutate (D100): the retry falls back to everything when a check line changed or the game changed', /const edited = removedOrChangedChecks\(since\);\s+if \(edited > 0\) console\.log/.test(mut) && /touchedGame = \[\.\.\.changed\]\.filter\(\(f\) => f\.startsWith\('src\/'\)\)/.test(mut) && /so running everything\.`\);\s+else if \(touchedGame\.length\)/.test(mut)); }
  check('mutate: the partial run falls back to everything when a check was removed, and moves the tag only on success', /were removed or changed since/.test(read('tools/audit-mutate.ts')) && /if \(!problems\.length && !process\.argv\.includes\('--allow-dirty'\)\)/.test(read('tools/audit-mutate.ts')));
}
void emptyReport;

// ---------- Report ----------
if (failures.length) {
  console.log(`AUDIT FAILED: ${failures.length} failed, ${passed} passed`);
  for (const f of failures) console.log(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`audit: ${passed} checks passed`);
