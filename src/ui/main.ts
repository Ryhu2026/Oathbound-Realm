// Browser front end: the skeleton of the final layout (D16), after Melvor Idle's: a left sidebar with sections and a right pane
// with one page at a time, skill pages as a grid of action cards. Art: Parchment & Ink and flat icons.
// It renders state and calls core commands; it never changes state itself (D2).
import { SEEDS, SEED_BY_ITEM } from '../data/farming';
import { EFFECT_BY_ID } from '../data/effects';
import type { AttackType } from '../data/items';
import { BONES, PRAYERS, prayerWorks } from '../data/prayers';
import { ABILITIES, ABILITY_BAR_SLOTS, kindText, unlockText } from '../data/abilities';
import { actionsOf, ACTIONS, ACTION_BY_ID, ACTION_GROUPS, failChance, perfectCookChance, METALS, metalOf } from '../data/actions';
import { AREAS, AREA_BY_ID, COMBAT_TABS } from '../data/areas';
import { DEFENCE_WEAK_SHARE, PERFECT_COOK_MAX, ACCURACY_PAD, AUTO_EAT_PERCENT, NAME_MAX_LENGTH, AUTOSAVE_SECONDS, DAMAGE_REDUCTION_CAP, AWAY_REPORT_MIN_SECONDS, GAME_NAME, HP_PER_LEVEL, LOOT_SLOTS, NOTICE_HISTORY, SELL_WARN_PERCENT, STRENGTH_PER_MAX_HIT, TOAST_SECONDS, XP_RATE_WINDOW_SECONDS } from '../data/constants';
import { COMBAT_EFFECT } from '../data/milestones';
import { EQUIPMENT_SLOTS, ITEMS, ITEM_BY_ID, isSellable, weaponLevel, weaponSkill, type EquipmentSlot } from '../data/items';
import { MONSTER_BY_ID } from '../data/monsters';
import { PLANNED_SKILLS } from '../data/planned-skills';
import { SKILLS, SKILL_BY_ID } from '../data/skills';
import { SPELLS, costText } from '../data/spells';
import { SHOP_GEAR } from '../data/gear-shop';
import { GOALS } from '../data/goals';
import { UNLOCKS, UNLOCK_BY_ID, effectText, unlockPrice } from '../data/unlocks';
import { goalDone, goalProgress, goalText } from '../core/goals';
import { bankView, BANK_SORTS, BANK_TAGS, type BankSort } from '../core/bankview';
import { setFuel, setFocus, setAmmo, setSpell, buyGear, harvestPlot, plantSeed, waterPlot, offerBones, setPrayer, buyAbility, setAbilitySlot, buyUnlock, collectLoot, createCharacter, deleteCharacter, eat, renameCharacter, setFood, equip, sellItem, startAction, startFight, stopAction, unequip, useAbility } from '../core/commands';
import { activityProgress, describeActivity, activityOf } from '../core/activity';
import { awaySummary, type AwaySummary } from '../core/away';
import type { GameEvent } from '../core/events';
import { itemSources, itemUses } from '../core/itemfacts';
import { bankCount, bankHasRoom, bankUsed } from '../core/loot';
import { milestones, nextMilestone } from '../core/milestones';
import { formatDuration, secondsToGo, xpPerHour, type XpSample } from '../core/rate';
import { catchUp } from '../core/offline';
import { defenceAgainst, FUELS, STYLE_TRAINING, trainingSplit, combatStyle, attackType, WEAKNESS_MULTIPLIER, weaknessMultiplier, playerMaxHitAgainst, chosenAmmo, chosenSpell, suppliesLeft, STYLE_SKILLS, boostedLevel, maxPrayerPoints, abilityUnlocked, barAbilities, killXp, playerHitChance, ownedCount, autoEatUnlocked, needsActivePlay, accuracyRating, averageHit, bankSlots, characterSlots, combatLevel, damageReduction, defenceRating, equipmentTotals, hitChance, maxHp, playerMaxHit, offlineCapHours, playerAttackMs, saveKeyFor, sessionActive, skillLevel } from '../core/rules';
import { deserialize, exportString, importString, serialize } from '../core/save';
import { SAVE_SLOT_COUNT, slotKey, slotSummary, type SlotSummary } from '../core/slots';
import { newGame, type GameState } from '../core/state';
import { tick } from '../core/tick';
import { ADVENTURE_PAGE, BANK_PAGE, EQUIPMENT_PAGE, GOALS_PAGE, SETTINGS_PAGE, SHOP_PAGE, STATS_PAGE, SHORTCUT_PAGES, shortcutKey, isGroup, navTree } from './nav';
import { exactNum, fmtNum } from './format';
import { loadSettings, saveSettings, settingsKeyFor, BANK_SIZES, bankSize } from './settings';
import { ACTION_ICON, EQUIPMENT_EXTRAS, EQUIPMENT_LAYOUT, ITEM_ICON, MONSTER_ICON, PAGE_ICON, SLOT_ICON, SKILL_ICON, SHOP_ICON, AREA_ICON, SHOP_PLUS, SLOT_NAME, VERB, ATTACK_NAME, gearText, iconHtml } from './look';
import { totalXpForLevel, xpToNext } from '../core/xp';

const SAVE_BASE = saveKeyFor(location.pathname);
/** The title screen (D47) comes first; a game screen starts when a slot is chosen. */
let screen: 'title' | 'game' = 'title';
let slot = 1;
const saveKey = (): string => slotKey(SAVE_BASE, slot);
const devMode = new URLSearchParams(location.search).has('dev');

/** The while-you-were-away report shown on return, and the notices that came with it (D23). */
let away: AwaySummary | null = null;
let awayEvents: GameEvent[] = [];
/** The item whose card is open (D23). */
let itemOpen: string | null = null;
/** The Bank's fly-in panel (D80): the item picked in the Bank, whether the panel is open or folded to its edge tab, and the amount the slider is set to sell. */
let bankPick: string | null = null;
let flyOpen = true;
let sellQty = 1;
/** Whether the Recent drops list in the fight view is expanded (D42). */
let dropsOpen = false;
/** The character dialog that is open: create, rename or delete (D35). */
let charDialog: { kind: 'create' | 'rename' | 'delete'; id?: string } | null = null;
/** An in-game question (D79) in place of the browser's confirm box, which an antivirus can block after a few in a row. `run` is what OK does. */
let confirmDialog: { title: string; text: string; ok: string; run: () => void } | null = null;
let state: GameState = newGame(Date.now(), Date.now() & 0x7fffffff);
let selected = state.characters[0].id;
/** What the three title-screen cards show: a summary, 'empty' or 'bad'; refreshed when the title screen opens or a slot changes. */
let slotInfo: (SlotSummary | 'empty' | 'bad')[] = [];
let lastSaveMs = Date.now();
let notice = '';
/** Preferences kept apart from the save (D22). */
const settingsKey = settingsKeyFor(SAVE_BASE);
let settings = loadSettings(settingsKey);
/** Notices from the engine (D22): toasts for a few seconds, and the last NOTICE_HISTORY in the bell menu. */
interface Note { id: number; kind: string; text: string; page: string; at: number }
const notes: Note[] = [];
let toasts: Note[] = [];
let unread = 0;
let bellOpen = false;
let noteId = 0;
/** XP samples per character and skill, for XP per hour and time to the next level (D22). */
const samples: Record<string, XpSample[]> = {};
let sampledAt = 0;
let milestonesOpen = false;
/** Whether the Goals list is unfolded (D65); it starts open and a click on its heading folds it. */
let goalsOpen = true;
/** The Bank's search box (D24); sort and tag live in the settings. */
let bankSearch = '';
/** The page shown in the right-hand pane, and the state of the left-hand panel (D15). */
let page = ADVENTURE_PAGE;
let navCollapsed = false;
const closedGroups = new Set<string>();
/** Adventure page (D20): the tab, the area whose enemies are listed, whether that list is open during a fight, and which area cards show their info. */
let combatTab = COMBAT_TABS[0].id;
let selectedArea: string | null = null;
let pickerOpen = false;
const openInfo = new Set<string>();
/** Equipment page (D21): the slot whose wearable items are listed. */
let equipSlot: EquipmentSlot | null = null;
/** The Equipment page's menu tabs and the filters of the item menu (D78). */
type EquipTab = 'gear' | 'food' | 'training' | 'ability' | 'supplies';
let equipTab: EquipTab = 'gear';
let equipAttack = 'all';
let equipMetal = 'all';

/** Read one slot: a loaded save (caught up to now) or a new game when the slot is empty. */
/** A metal tab's name: bronze becomes Bronze, a placeholder tier4 becomes Tier 4 (D59). */
const metalName = (m: string): string => (/^tier\d+$/.test(m) ? `Tier ${m.slice(4)}` : m[0].toUpperCase() + m.slice(1));

function load(n: number): GameState {
  const now = Date.now();
  try {
    const text = localStorage.getItem(slotKey(SAVE_BASE, n));
    if (text) {
      const s = deserialize(text);
      const r = catchUp(s, now);
      if (r.awayMs > AWAY_REPORT_MIN_SECONDS * 1000) {
        away = awaySummary(s, r);
        awayEvents = r.report.events;
        addEvents(awayEvents, false); // what happened while away goes to the bell menu, not to pop-ups
      }
      return s;
    }
  } catch (e) {
    notice = `Could not load save: ${(e as Error).message}`;
  }
  return newGame(now, now & 0x7fffffff);
}

/** Open slot `n` and start the game screen (D47). */
function enterSlot(n: number): void {
  slot = n;
  away = null;
  notes.length = 0;
  toasts = [];
  unread = 0;
  state = load(n);
  selected = state.characters[0].id;
  page = ADVENTURE_PAGE;
  try {
    localStorage.setItem(`${SAVE_BASE}-last`, String(n));
  } catch {
    /* storage unavailable */
  }
  screen = 'game';
  lastSaveMs = Date.now();
  save();
}

/** Save and return to the title screen (D47). */
function leaveToTitle(): void {
  save();
  screen = 'title';
  away = null;
  itemOpen = null;
  charDialog = null;
  refreshSlots();
}

function refreshSlots(): void {
  slotInfo = [];
  for (let n = 1; n <= SAVE_SLOT_COUNT; n++) {
    let text: string | null = null;
    try {
      text = localStorage.getItem(slotKey(SAVE_BASE, n));
    } catch {
      /* storage unavailable */
    }
    slotInfo.push(text ? (slotSummary(text) ?? 'bad') : 'empty');
  }
}

function save(): void {
  try {
    if (screen === 'game') localStorage.setItem(saveKey(), serialize(state));
    lastSaveMs = Date.now();
  } catch {
    /* storage unavailable: progress lives in memory only */
  }
}

function addEvents(events: readonly GameEvent[], popup = true): void {
  for (const e of events) {
    const n: Note = { id: ++noteId, kind: e.kind, text: e.text, page: e.page, at: performance.now() };
    notes.unshift(n);
    if (notes.length > NOTICE_HISTORY) notes.pop();
    unread++;
    if (popup && settings.toasts) toasts.push(n);
  }
  toasts = toasts.slice(-4);
}

/** Once a second, remember each skill's XP for the selected character (D22). */
function sampleXp(ch: Char): void {
  const now = performance.now();
  if (now - sampledAt < 1000) return;
  sampledAt = now;
  for (const sk of SKILLS) {
    const list = (samples[`${ch.id}:${sk.id}`] ??= []);
    list.push({ t: now, xp: ch.skillXp[sk.id] ?? 0 });
    while (list.length && now - list[0].t > XP_RATE_WINDOW_SECONDS * 1000) list.shift();
  }
}

function isActive(): boolean {
  return sessionActive(document.visibilityState);
}

const $ = (sel: string) => document.querySelector(sel) as HTMLElement;

/** Replace an element's markup only when it changed, so buttons are not swapped out under the pointer. */
function setHtml(el: HTMLElement, html: string): void {
  if (el.dataset.html !== html) {
    el.innerHTML = html;
    el.dataset.html = html;
  }
}

const pct = (n: number, d: number) => `${Math.max(0, Math.min(100, (100 * n) / d))}%`;
type Char = GameState['characters'][number];

/** Set the text or width of an element that is already on the page (called every frame; never rebuilds markup). */
function put(sel: string, fn: (el: HTMLElement) => void): void {
  document.querySelectorAll<HTMLElement>(sel).forEach((el) => fn(el));
}

const itemTip = (id: string) => `${ITEM_BY_ID[id].name}: ${ITEM_BY_ID[id].description}`;

function stacksText(stacks: readonly { item: string; qty: number }[]): string {
  return stacks.map((s) => `${s.qty} ${ITEM_BY_ID[s.item].name}`).join(', ');
}

// ---------- Left-hand sidebar ----------

function renderNav(ch: Char): void {
  const levelOf = (id: string) => (SKILLS.some((s) => s.id === id) ? String(skillLevel(ch, id)) : '');
  const row = (id: string, label: string, right: string, sub: boolean) =>
    `<button class="nav ${sub ? 'sub' : ''} ${id === page ? 'sel' : ''}" data-page="${id}" title="${label}${shortcutKey(id) ? ` (key ${shortcutKey(id)})` : ''}">${iconHtml(SKILL_ICON[id] ?? PAGE_ICON[id] ?? ITEM_ICON[id], label, 22)}<span class="label">${label}</span><span class="lvl">${right}</span></button>`;
  const kinds = ITEMS.filter((i) => (state.account.bank[i.id] ?? 0) > 0).length;
  const body = navTree()
    .map((n) => {
      if (!isGroup(n)) {
        const right: Record<string, string> = {
          [BANK_PAGE]: `${kinds}`,
          [SHOP_PAGE]: fmtNum(bankCount(state, 'coins')),
          [EQUIPMENT_PAGE]: `${Object.values(ch.equipment).filter(Boolean).length}/${EQUIPMENT_SLOTS.length}`,
          [GOALS_PAGE]: `${state.account.goals.length}/${GOALS.length}`,
        };
        return row(n.id, n.label, right[n.id] ?? '', false);
      }
      const open = !closedGroups.has(n.id);
      return `<button class="navhead" data-group="${n.id}">${n.label} <span>${open ? '▾' : '▸'}</span></button>${
        open ? n.items.map((i) => row(i.id, i.label, i.id === ADVENTURE_PAGE ? `CL ${combatLevel(ch)}` : n.id === 'planned' ? 'soon' : levelOf(i.id), true)).join('') : ''
      }`;
    })
    .join('');
  setHtml($('#nav'), `<button id="nav-toggle" class="nav-toggle" title="Fold or unfold the panel" aria-label="Fold or unfold the panel">${navCollapsed ? '»' : '« Fold'}</button>${body}`);
  document.body.classList.toggle('nav-collapsed', navCollapsed);
}

// ---------- Skill pages: a grid of action cards ----------

function renderSkillPage(ch: Char, skillId: string): void {
  const sk = SKILLS.find((x) => x.id === skillId)!;
  const lvl = skillLevel(ch, sk.id);
  const all = actionsOf(sk.id);
  // Smithing shows one metal at a time (D31): the bar and the items made from it.
  const metals = sk.id === 'smithing' ? METALS : [];
  if (metals.length && !metals.includes(settings.smithMetal)) settings.smithMetal = metals[0];
  const groups = ACTION_GROUPS[sk.id] ?? [];
  if (groups.length && !groups.some((g) => g.id === settings.groupTab[sk.id])) settings.groupTab[sk.id] = groups[0].id;
  const actions = metals.length ? all.filter((a) => metalOf(a) === settings.smithMetal) : groups.length ? all.filter((a) => a.group === settings.groupTab[sk.id]) : all;
  const groupTabs = groups.length
    ? `<div class="metaltabs" role="tablist">${groups.map((g) => `<button role="tab" class="${g.id === settings.groupTab[sk.id] ? 'sel' : ''}" aria-selected="${g.id === settings.groupTab[sk.id]}" data-spot="${g.id}">${g.name}</button>`).join('')}</div>`
    : '';
  const metalTabs = metals.length
    ? `<div class="metaltabs" role="tablist">${metals.map((m) => `<button role="tab" class="${m === settings.smithMetal ? 'sel' : ''}" aria-selected="${m === settings.smithMetal}" data-metal="${m}">${iconHtml(ITEM_ICON[`${m}_bar`], metalName(m), 22)} ${metalName(m)} <span class="dim small barcount"><b data-bank="${m}_bar"></b> bars</span></button>`).join('')}</div>`
    : '';
  const cards = actions
    .map((a) => {
      if (lvl < a.level) {
        return `<div class="card locked">${iconHtml(ACTION_ICON[a.id] ?? ITEM_ICON[a.outputs[0]?.item ?? ''], a.name, 84, true)}<span class="name">${a.name}</span><span class="chip level">Level ${a.level}</span><span class="dim small">${a.xp} XP</span></div>`;
      }
      const tag = ITEM_BY_ID[(a.outputs[0] ?? a.inputs[0]).item].tag;
      const needs = a.inputs.length
        ? `<span class="needs" data-needs="${a.id}" title="${a.inputs.map((i) => itemTip(i.item)).join(' | ')}">Needs ${a.inputs.map((i) => `${i.qty} ${ITEM_BY_ID[i.item].name} (have <b data-bank="${i.item}"></b>)`).join(', ')}</span>`
        : '';
      return `<button class="card" data-action="${a.id}" data-card="${a.id}">
        <span class="verb">${VERB[sk.id] ?? ''}</span><span class="name">${a.name}</span>
        <span class="chips"><span class="chip">${tag}</span><span class="chip">${a.xp} XP</span><span class="chip">${a.seconds} s</span></span>
        ${iconHtml(ACTION_ICON[a.id] ?? ITEM_ICON[(a.outputs[0] ?? a.inputs[0]).item], a.name, 84)}
        ${needs}
        <span class="bar"><span data-prog="${a.id}"></span></span>
        ${a.rare?.length ? `<span class="rare small" data-rare="${a.id}">Rare: ${a.rare.map((r) => `${ITEM_BY_ID[r.item]?.name ?? r.item} (${+(r.chance * 100).toFixed(2)}%)`).join(', ')}</span>` : ''}
        <span class="owned">${a.outputs.map((o) => `${iconHtml(ITEM_ICON[o.item], ITEM_BY_ID[o.item].name, 18)} <b data-bank="${o.item}"></b> ${ITEM_BY_ID[o.item].name} in bank`).join(' · ')}</span>
        <span class="foot"><span>${a.risk !== undefined ? `${Math.round(failChance(a, lvl) * 100)}% to fail · ` : ''}${a.skill === 'cooking' ? `${Math.round(perfectCookChance(a, lvl) * 100)}% perfect · ` : ''}${a.outputs.length ? `+${stacksText(a.outputs)}` : 'Prayer XP'}</span><span data-state="${a.id}"></span></span>
      </button>`;
    })
    .join('');
  // Only the combat skills are trained by fighting; a gathering skill with no action cards (Farming) has its own panel and no combat note (D62).
  const note = actions.length || sk.kind !== 'combat'
    ? ''
    : `<p class="dim">${sk.name} is trained by fighting. <button data-page="${ADVENTURE_PAGE}">Open Adventure</button></p>
      <section class="panel"><h3>What ${sk.name} does</h3><p>${COMBAT_EFFECT[sk.id]}</p>
      <p class="dim">Each kill gives the monster's XP to Attack, Strength and Defence, and a third of it (rounded down) to Hitpoints.</p>${statsPanel(ch)}</section>`;
  setHtml(
    $('#page'),
    `<section class="skillhead"><h2>${sk.name}</h2>
      <span class="stat">Skill level <b data-lvl="${sk.id}"></b></span><span class="stat">Skill XP <b data-xptext="${sk.id}"></b></span>
      <span class="stat">XP per hour <b data-rate="${sk.id}"></b></span><span class="stat">Next level in <b data-eta="${sk.id}"></b></span><span class="stat">Next unlock <b data-nextunlock="${sk.id}"></b></span>
      <span class="bar xp wide"><span data-xp="${sk.id}"></span></span></section>
    <p><button data-milestones>Milestones ${milestonesOpen ? '▴' : '▾'}</button></p>${milestonesOpen ? milestonePanel(sk.id, lvl) : ''}${note}
    ${sk.id === 'prayer' ? prayerAltar(ch) : ''}${sk.id === 'farming' ? farmPanel(ch) : ''}${sk.id === 'cooking' ? fuelPanel(ch) : ''}${metalTabs}${groupTabs}<div class="grid">${cards || (groups.length ? '<p class="dim">Nothing here yet. Recipes for this group will come later.</p>' : '')}${sk.id === 'prayer' ? offerCard(ch) : ''}</div>${sk.id === 'prayer' ? prayerList(ch) : ''}`,
  );
}

/**
 * The cooking fire's fuel (D110): one log to burn per cook, or none. Fuel is never required, so a log that runs out
 * only costs the bonus, never the cook. A log you do not hold is still offered, greyed, so the ladder is visible.
 */
function fuelPanel(ch: Char): string {
  const chosen = ch.fuel;
  const tile = (id: string | null) => {
    const have = id ? bankCount(state, id) : 0;
    const item = id ? ITEM_BY_ID[id] : null;
    const on = chosen === id;
    return `<button class="fueltile${on ? ' on' : ''}${id && have < 1 ? ' out' : ''}" data-fuel="${id ?? ''}" aria-pressed="${on}">
      ${item ? iconHtml(ITEM_ICON[id!], item.name, 34) : '<span class="nofire">—</span>'}
      <span class="name">${item ? item.name.replace(' Logs', '') : 'No fuel'}</span>
      <span class="chip">${item ? `×${item.fuel!.xp} XP` : 'plain XP'}</span>
      ${item ? `<span class="dim small">have <b data-bank="${id}"></b></span>` : '<span class="dim small">burns nothing</span>'}
    </button>`;
  };
  const now = chosen && bankCount(state, chosen) < 1 ? `<span class="bad">out of ${ITEM_BY_ID[chosen].name}, cooking plainly until you have some</span>` : '';
  return `<section class="panel fuelbox"><h3>The fire <span class="dim small">one log per cook, for more XP. Never needed: with none, a cook still gives its plain XP.</span> ${now}</h3>
    <p class="dim small">A perfect cook gives two helpings from one go. Every recipe has the chance, and it grows the further you are above the level it asks for, up to ${Math.round(PERFECT_COOK_MAX * 100)}%.</p>
    <div class="fuels">${[null, ...FUELS.map((f) => f.id)].map(tile).join('')}</div></section>`;
}

/** The farm plots (D54): plant, water and harvest. There are no seeds yet, so every plot waits empty. */
function farmPanel(ch: Char): string {
  const lvl = skillLevel(ch, 'farming');
  const plots = state.account.farm.map((plot, i) => {
    const seed = plot.seed ? SEED_BY_ITEM(plot.seed) : undefined;
    if (!seed) {
      const options = SEEDS.filter((s) => (state.account.bank[s.item] ?? 0) > 0 && lvl >= s.level);
      const buttons = options.map((s) => `<button data-plant="${i}:${s.item}">Plant ${ITEM_BY_ID[s.item]?.name ?? s.item}</button>`).join(' ');
      return `<div class="card plot" data-plot="${i}"><span class="name">Plot ${i + 1}</span><span class="dim small">Empty</span>${buttons || '<span class="dim small">No seeds in the Bank</span>'}<span class="dim small plotbtns"><button disabled>Water</button> <button disabled>Harvest</button></span></div>`;
    }
    const pct = Math.floor((plot.growMs / (seed.growSeconds * 1000)) * 100);
    const ready = pct >= 100;
    return `<div class="card plot" data-plot="${i}"><span class="name">Plot ${i + 1}</span><span class="dim small">${ITEM_BY_ID[seed.item]?.name ?? seed.item}: ${ready ? 'ready' : `${pct}% grown`}${plot.watered ? '' : ' (not watered)'}</span><span><button data-water="${i}"${plot.watered ? ' disabled' : ''}>Water</button> <button data-harvest="${i}"${ready ? '' : ' disabled'}>Harvest</button></span></div>`;
  }).join('');
  return `<section class="panel"><h3>Plots</h3><p class="dim">Plant a seed from the Bank, water it, and harvest it when it has grown. A plant that is not watered still grows, at half speed, also while you are away. No seeds exist yet.</p><div class="grid">${plots}</div></section>`;
}

/** The altar (D50): the prayer points. It comes first on the Prayer page, then the cards (Bury Bones and Offer Bones), then the prayers (D87, D88). */
function prayerAltar(ch: Char): string {
  return `<section class="panel"><h3>Prayer points <span data-prayerpts>${ch.prayerPoints}/${maxPrayerPoints(ch)}</span></h3>
    <p class="dim">Prayers drain points only while ${ch.name} is in a fight, also while you are away. At 0 they switch off. Offering bones at the altar refills ${BONES.bones.points} points each; burying them trains Prayer.</p></section>`;
}

/** The Offer Bones card (D88): the altar's offer buttons as a card of its own beside the Bury Bones card; the commands are unchanged. */
function offerCard(ch: Char): string {
  const bones = bankCount(state, 'bones');
  const off = bones < 1 || ch.prayerPoints >= maxPrayerPoints(ch) ? ' disabled' : '';
  return `<div class="card offercard" data-card="offer_bones">${iconHtml(ITEM_ICON.bones, 'Offer Bones', 84)}<span class="name">Offer Bones</span><span class="dim small">Refills ${BONES.bones.points} prayer points per bones. You have ${fmtNum(bones)} in the Bank.</span><div class="offerbtns"><button data-offer="1"${off}>Offer 1 bones</button> <button data-offer="10"${off}>Offer up to 10</button></div></div>`;
}

/** One prayer pill, the same in the fight window and on the Prayer page (D87). */
function prayerPill(ch: Char, p: (typeof PRAYERS)[number]): string {
  const on = ch.prayers.includes(p.id);
  return `<button class="pill${on ? ' on' : ''}" data-prayer="${p.id}" aria-pressed="${on}" title="${p.text} · drain ${p.drain}"${ch.prayerPoints <= 0 && !on ? ' disabled' : ''}>${p.name}</button>`;
}

/** The prayers (D50), as one row each or, by the view button (D87), as pills like the fight window. The choice is kept in the settings. */
function prayerList(ch: Char): string {
  const lvl = skillLevel(ch, 'prayer');
  const pills = settings.prayerView === 'pills';
  const view = `<button data-prayerview="${pills ? 'list' : 'pills'}" title="Switch the view">View: ${pills ? 'Pills' : 'List'}</button>`;
  if (pills) {
    const usable = PRAYERS.filter((p) => prayerWorks(p));
    const pill = (p: (typeof PRAYERS)[number]) => prayerPill(ch, p);
    const open = usable.filter((p) => lvl >= p.level).map(pill).join('');
    const locked = usable.filter((p) => lvl < p.level).map((p) => `<button class="pill lock" disabled title="${p.text}">${p.name} · level ${p.level}</button>`).join('');
    const active = PRAYERS.filter((p) => ch.prayers.includes(p.id)).map((p) => `<b>${p.name}</b>: ${p.text}, drain ${p.drain}`).join(' · ');
    return `<section class="panel"><h3>Prayers ${view}</h3><div class="pills">${open}${locked}</div><div class="prayernote">${active || 'No prayer is on.'}</div></section>`;
  }
  const rows = PRAYERS.map((p) => {
    const on = ch.prayers.includes(p.id);
    const works = prayerWorks(p);
    const locked = lvl < p.level;
    const note = !works ? '<span class="dim">no effect in the game yet</span>' : locked ? `<span class="chip level">Level ${p.level}</span>` : `<button data-prayer="${p.id}"${ch.prayerPoints <= 0 && !on ? ' disabled' : ''}>${on ? 'Switch off' : 'Switch on'}</button>`;
    return `<div class="goalrow${on ? ' done' : ''}${locked || !works ? ' dim' : ''}" data-prayerrow="${p.id}"><span><b>${p.name}</b> <span class="dim">level ${p.level} · drain ${p.drain}<br>${p.text}</span></span>${note}</div>`;
  }).join('');
  return `<section class="panel"><h3>Prayers ${view}</h3>${rows}</section>`;
}

function milestonePanel(skillId: string, lvl: number): string {
  const rows = milestones(skillId);
  if (!rows.length) return `<p class="milestones dim">${COMBAT_EFFECT[skillId] ?? 'No milestones yet.'}</p>`;
  return `<ul class="milestones">${rows.map((m) => `<li class="${m.level <= lvl ? 'done' : ''}"><b>Level ${m.level}</b> ${m.text}</li>`).join('')}</ul>`;
}

function updateSkillPage(ch: Char): void {
  put('[data-bank]', (el) => (el.textContent = fmtNum(bankCount(state, el.dataset.bank!))));
  for (const a of ACTIONS) {
    const running = ch.action?.actionId === a.id;
    const short = !a.inputs.every((i) => bankCount(state, i.item) >= i.qty);
    const full = !bankHasRoom(state, a.outputs, a.inputs);
    put(`[data-card="${a.id}"]`, (el) => {
      el.classList.toggle('running', running);
      el.classList.toggle('short', short);
    });
    put(`[data-prog="${a.id}"]`, (el) => (el.style.width = running ? pct(ch.action!.progressMs, a.seconds * 1000) : '0%'));
    put(`[data-state="${a.id}"]`, (el) => (el.textContent = running ? (short ? 'Waiting for materials' : full ? 'Waiting: the Bank is full' : 'Click to stop') : 'Click to start'));
  }
}

// ---------- Planned skills: a placeholder page (D18) ----------

function renderPlannedPage(id: string): void {
  const sk = PLANNED_SKILLS.find((x) => x.id === id)!;
  setHtml(
    $('#page'),
    `<section class="skillhead"><h2>${sk.name}</h2><span class="chip">Planned</span></section>
    <div class="soon"><p><b>${sk.summary}</b></p><p class="dim">This skill is not in the game yet. The page is a placeholder so it already has its place in the sidebar.</p></div>`,
  );
}

// ---------- Away report and item card (D23) ----------

const list = (xs: string[]) => xs.join(', ');

function awayHtml(a: AwaySummary): string {
  const capNote = a.capped ? ` You were away ${formatDuration(a.awayMs / 1000)}; the offline cap is ${a.capHours} h.` : '';
  // D103: the time away is worth less than the same time played, so the report says what the hours banked came to.
  const shareNote = a.bankedMs > a.creditedMs ? ` That is ${formatDuration(a.bankedMs / 1000)} away at ${a.sharePercent}%, the rate while the game is closed.` : '';
  const blocks = a.characters
    .map((c) => {
      const lines: string[] = [];
      if (c.completions) lines.push(`${c.completions} actions completed`);
      if (c.kills.length) lines.push(`Killed ${list(c.kills.map((k) => `${k.count} ${k.name}`))}`);
      if (c.deaths) lines.push(`<b class="bad">${c.deaths} defeats</b>`);
      if (c.xp.length) lines.push(`XP: ${list(c.xp.map((x) => `${x.name} +${x.amount}`))}`);
      if (c.levels.length) lines.push(`Levels: ${list(c.levels.map((l) => `${l.name} ${l.from} → ${l.to}`))}`);
      if (c.items.length) lines.push(`Gained: ${list(c.items.map((i) => `${i.qty} ${i.name}`))}`);
      if (c.lost.length) lines.push(`<b class="bad">Lost, no room in the loot window: ${list(c.lost.map((i) => `${i.qty} ${i.name}`))}</b>`);
      if (c.waiting) lines.push(`${c.waiting} of ${LOOT_SLOTS} loot slots waiting to be collected`);
      return `<article><h3>${c.name} <span class="dim">was: ${c.doing}</span></h3>${lines.length ? `<ul>${lines.map((l) => `<li>${l}</li>`).join('')}</ul>` : '<p class="dim">Nothing happened.</p>'}</article>`;
    })
    .join('');
  return `<section class="dialog"><h2>While you were away</h2><p class="dim">${formatDuration(a.creditedMs / 1000)} of progress.${capNote}${shareNote}</p>${blocks}
    <p><button data-away-collect>Collect loot and close</button> <button data-away-close>Close</button></p></section>`;
}

/** "Comes from" for the item card and the Bank panel (D85): sources are grouped under one expandable line per skill, and one for monsters, so an item with many sources stays short. Up to three sources are listed plainly. */
function sourcesHtml(src: string[]): string {
  if (!src.length) return 'nowhere yet';
  if (src.length <= 3) return src.join('<br>');
  const groups = new Map<string, string[]>();
  for (const s of src) {
    const colon = s.indexOf(': ');
    const drop = /^(.*) drop \((.*)\)$/.exec(s);
    const [g, line] = colon > 0 ? [s.slice(0, colon), s.slice(colon + 2)] : drop ? ['Monsters', `${drop[1]} (${drop[2]})`] : ['Other', s];
    groups.set(g, [...(groups.get(g) ?? []), line]);
  }
  return [...groups].map(([g, lines]) => `<details class="srcgroup"><summary>${g} <span class="dim">(${lines.length})</span></summary>${lines.join('<br>')}</details>`).join('');
}

/** A weapon's level need as text, "Attack 10" (D91), and whether the character meets it. */
const weaponNeed = (it: (typeof ITEMS)[number]): string => `${SKILL_BY_ID[weaponSkill(it)].name} ${weaponLevel(it)}`;
const canWield = (ch: Char, it: (typeof ITEMS)[number]): boolean => skillLevel(ch, weaponSkill(it)) >= weaponLevel(it);

function itemCardHtml(ch: Char, id: string): string {
  const it = ITEM_BY_ID[id];
  const src = itemSources(id);
  const use = itemUses(id);
  const row = (k: string, v: string) => `<dt>${k}</dt><dd>${v}</dd>`;
  const wear = it.equipment && bankCount(state, id) > 0 ? `<button data-equip="${id}"${canWield(ch, it) ? '' : ' disabled'}>Wear (${ch.name})</button> ` : '';
  return `<section class="dialog small"><h2>${iconHtml(ITEM_ICON[id], it.name, 40)} ${it.name} <span class="chip">${it.tag}</span></h2><p>${it.description}</p>
    <dl class="stats wide">${row('In the bank', String(bankCount(state, id)))}${row('Comes from', sourcesHtml(src))}${row('Used for', use.length ? use.join('<br>') : 'nothing yet')}${it.equipment ? row('Gives', gearText(it)) : ''}${weaponLevel(it) ? row('Needs', `<span class="${canWield(ch, it) ? '' : 'bad'}">${weaponNeed(it)}</span>`) : ''}</dl>
    ${isSellable(it) && bankCount(state, id) > 0 ? `<p>Worth <b>${fmtNum(it.value)}</b> coins each. <button data-sell="${id}" data-qty="1">Sell 1</button> <button data-sell="${id}" data-qty="10"${bankCount(state, id) < 10 ? ' disabled' : ''}>Sell 10</button> <button data-sell="${id}" data-qty="all">Sell all (${bankCount(state, id)})</button></p>` : isSellable(it) ? `<p class="dim">Worth ${it.value} coins each.</p>` : '<p class="dim">Money cannot be sold.</p>'}
    <p>${wear}<button data-close>Close</button></p></section>`;
}

/** Create, rename and delete dialogs (D35): a real form, no browser prompt box. */
function charDialogHtml(d: NonNullable<typeof charDialog>): string {
  const ch = state.characters.find((c) => c.id === d.id);
  if (d.kind === 'delete') {
    if (!ch) return '';
    return `<section class="dialog small"><h2>Delete ${ch.name}?</h2><p>This removes ${ch.name} for good: their skills, gear and progress. The shared Bank is not touched. Worn gear is lost with them, so take it off first if you want to keep it.</p>
      <p class="dim small">Type the name <b>${ch.name}</b> to unlock the button.</p>
      <p><input id="char-confirm" autocomplete="off" placeholder="${ch.name}"> <button id="char-delete" data-id="${ch.id}" disabled>Delete for good</button> <button data-close>Cancel</button></p></section>`;
  }
  const title = d.kind === 'create' ? 'New character' : `Rename ${ch?.name ?? ''}`;
  const value = d.kind === 'create' ? `Adventurer ${state.characters.length + 1}` : (ch?.name ?? '');
  return `<section class="dialog small"><h2>${title}</h2><p class="dim small">A name of 1 to ${NAME_MAX_LENGTH} letters.</p>
    <p><input id="char-name" autocomplete="off" maxlength="${NAME_MAX_LENGTH}" value="${value}"> <button id="char-save" data-id="${d.id ?? ''}">${d.kind === 'create' ? 'Create' : 'Rename'}</button> <button data-close>Cancel</button></p></section>`;
}

/** Sells `qty` of an item from the Bank, asking first when the total reaches the confirm limit (D79). Used by the item card and the Bank's fly-in panel. */
function sellStack(id: string, qty: number): void {
  const it = ITEM_BY_ID[id];
  const total = qty * it.value;
  const have = bankCount(state, id);
  const doSell = (): void => {
    const r = sellItem(state, it.id, qty);
    notice = r.ok ? `Sold ${qty} ${it.name} for ${total} coins.` : `Could not sell: ${r.reason}.`;
    sellQty = 1;
    save();
  };
  // D98: a sale asks when it takes this share of the stack or more, so a stack is never emptied by accident; the coin value no longer decides (D24).
  if (!settings.confirms || settings.sellWarnPercent <= 0 || qty * 100 < settings.sellWarnPercent * have) doSell();
  else askConfirm(`Sell ${qty} ${it.name}?`, `That is ${Math.round((qty / have) * 100)}% of the ${have} you have. You get ${total} coins.`, 'Sell', doSell);
}

/** The fly-in panel of the Bank (D80). The markup depends only on the picked item; every number is written into it each frame by syncFly, so typing and dragging are never interrupted. */
function flyHtml(ch: Char, id: string): string {
  const it = ITEM_BY_ID[id];
  const src = itemSources(id);
  const use = itemUses(id);
  const row = (k: string, v: string) => `<dt>${k}</dt><dd>${v}</dd>`;
  const sell = isSellable(it)
    ? `<div class="sellbox"><h4>Sell</h4>
        <div class="readout"><span class="dim">Amount</span><span class="amount"><input id="fly-num" type="number" min="1" step="1" inputmode="numeric" aria-label="Amount to sell"> <button data-fly-max>Max</button></span></div>
        <input id="fly-range" type="range" min="1" step="1" aria-label="Amount to sell">
        <div class="ticks"><span>1</span><span data-fly-maxlabel></span></div>
        <div class="dim small" data-fly-worth></div>
        <button class="sell" data-fly-sell></button></div>`
    : '<p class="dim small">This item cannot be sold.</p>';
  return `<div class="top"><button class="collapse" data-fly-toggle title="Fold this panel away">›</button>${iconHtml(ITEM_ICON[id], it.name, 44)}<h3>${it.name}</h3></div>
    <div><span class="chip">${it.tag}</span></div><p class="dim small">${it.description}</p>
    <dl>${row('In the Bank', '<span data-fly-count></span>')}${row('Comes from', sourcesHtml(src))}${row('Used for', use.length ? use.join('<br>') : 'nothing yet')}${it.equipment ? row('Gives', gearText(it)) : ''}</dl>
    ${weaponLevel(it) ? `<p class="small">Needs <span class="${canWield(ch, it) ? '' : 'bad'}">${weaponNeed(it)}</span></p>` : ''}${it.equipment ? `<button data-equip="${id}"${canWield(ch, it) ? '' : ' disabled'}>Wear (${ch.name})</button>` : ''}${sell}`;
}

/** Shows, folds or hides the Bank's fly-in panel, and keeps its numbers current without rebuilding it (D80). */
function renderFly(ch: Char): void {
  const fly = $('#fly');
  if (bankPick && bankCount(state, bankPick) === 0) bankPick = null;
  const show = page === BANK_PAGE && bankPick !== null;
  document.body.classList.toggle('fly-open', show && flyOpen);
  document.body.classList.toggle('fly-tab', show && !flyOpen);
  fly.hidden = !show;
  if (!show) {
    setHtml(fly, '');
    return;
  }
  fly.style.top = `${document.querySelector('header')!.getBoundingClientRect().bottom}px`;
  const id = bankPick!;
  const it = ITEM_BY_ID[id];
  fly.classList.toggle('folded', !flyOpen);
  setHtml(fly, flyOpen ? flyHtml(ch, id) : `<button class="flytab" data-fly-toggle title="Open the item panel"><b>‹</b><span>${it.name}</span></button>`);
  if (!flyOpen) return;
  const n = bankCount(state, id);
  sellQty = Math.max(1, Math.min(n, sellQty));
  put('[data-fly-count]', (el) => (el.textContent = exactNum(n)));
  put('[data-fly-maxlabel]', (el) => (el.textContent = `${exactNum(n)} (all)`));
  put('[data-fly-worth]', (el) => (el.innerHTML = `Worth ${exactNum(it.value)} coins each. You get <b>${exactNum(sellQty * it.value)} coins</b>.`));
  put('[data-fly-sell]', (el) => (el.textContent = `Sell ${exactNum(sellQty)} for ${exactNum(sellQty * it.value)} coins`));
  put('#fly-range', (el) => {
    const r = el as HTMLInputElement;
    r.max = String(n);
    if (document.activeElement !== r && r.value !== String(sellQty)) r.value = String(sellQty);
  });
  put('#fly-num', (el) => {
    const r = el as HTMLInputElement;
    r.max = String(n);
    if (document.activeElement !== r && r.value !== String(sellQty)) r.value = String(sellQty);
  });
}

function confirmDialogHtml(d: NonNullable<typeof confirmDialog>): string {
  return `<section class="dialog small"><h2>${d.title}</h2><p>${d.text}</p><p><button id="confirm-ok" data-confirm-ok>${d.ok}</button> <button data-close>Cancel</button></p></section>`;
}

function renderModal(): void {
  const ch = state.characters.find((c) => c.id === selected)!;
  const html = confirmDialog ? confirmDialogHtml(confirmDialog) : charDialog ? charDialogHtml(charDialog) : away ? awayHtml(away) : itemOpen ? itemCardHtml(ch, itemOpen) : '';
  $('#modal').hidden = !html;
  setHtml($('#modal'), html);
}

// ---------- Settings (D22) ----------

/** Shop page (P12, P28, D32): every upgrade row with its price; the player chooses what to buy (Q2). */
function renderShopPage(): void {
  const coins = bankCount(state, 'coins');
  const priceChip = (price: number) => `<span class="chip price">${iconHtml(ITEM_ICON.coins, 'Coins', 16)} ${fmtNum(price)}</span>`;
  /** A Shop card (D88): the icon is the Buy button; `plus` adds the plus badge, `attrs` is the buy command's attribute. */
  const shopCard = (row: string, done: boolean, icon: string, plus: boolean, name: string, text: string, price: number | null, buy: string, status: string) =>
    `<div class="card shopcard${done ? ' done' : ''}" data-shoprow="${row}"><button class="shopbuy" ${buy} title="Buy ${name}"><span class="shopicon">${icon}${plus ? '<span class="plusbadge">+</span>' : ''}</span><span class="small">Buy</span></button><b class="name">${name}</b><span class="dim small">${text}</span>${price === null ? '' : priceChip(price)}${status}</div>`;
  const rows = UNLOCKS.map((u) => {
    const count = ownedCount(state, u.id);
    const owned = (count > 0 && u.priceGrowth === undefined) || (u.maxCount !== undefined && count >= u.maxCount);
    const price = unlockPrice(u, count);
    const need = u.requires && !state.account.unlocks.includes(u.requires) ? UNLOCK_BY_ID[u.requires].name : '';
    const can = !owned && !need && coins >= price;
    const status = owned ? `<span class="chip">${u.maxCount !== undefined ? 'All bought' : 'Owned'}</span>` : need ? `<span class="dim small">Needs ${need} first</span>` : '';
    const text = `${effectText(u)}${u.priceGrowth === undefined ? '' : u.maxCount !== undefined ? ` · bought ${count} of ${u.maxCount}` : ` · bought ${count} so far`}`;
    return shopCard(u.id, owned, iconHtml(SHOP_ICON[u.id], u.name, 64, owned), SHOP_PLUS.includes(u.id), u.name, text, owned ? null : price, `data-buy="${u.id}"${can ? '' : ' disabled'}`, status);
  }).join('');
  const abilityRows = ABILITIES.filter((a) => a.unlock.kind === 'shop')
    .map((a) => {
      const owned = state.account.unlocks.includes(`ability:${a.id}`);
      const price = a.unlock.kind === 'shop' ? a.unlock.price : 0;
      return shopCard(`ability:${a.id}`, owned, iconHtml(undefined, a.name, 64, owned), false, a.name, a.description, owned ? null : price, `data-buy-ability="${a.id}"${coins >= price && !owned ? '' : ' disabled'}`, owned ? '<span class="chip">Owned</span>' : '');
    })
    .join('');
  const gearRows = SHOP_GEAR.map((g) => {
    const it = ITEM_BY_ID[g.item];
    return shopCard(`gear:${g.item}`, false, iconHtml(ITEM_ICON[g.item], it.name, 64), false, `${it.name}${g.qty > 1 ? ` ×${g.qty}` : ''}`, it.description, g.price, `data-buy-gear="${g.item}"${coins >= g.price ? '' : ' disabled'}`, '');
  }).join('');
  setHtml($('#page'), `<section class="skillhead"><h2>Shop</h2><span class="stat">Coins <b>${fmtNum(coins)}</b></span><span class="stat">Bank slots <b>${bankSlots(state)}</b></span><span class="stat">Offline cap <b>${offlineCapHours(state)} h</b></span><span class="stat">Character slots <b>${characterSlots(state)}</b></span></section>
    <p class="dim">Coins come from selling items and from fights. You choose what to buy. Most upgrades are bought once; a Bank slot can be bought again and again, each one a little dearer.</p>
    <section class="panel"><h3>Upgrades</h3><div class="shopgrid">${rows}</div></section>
    <section class="panel"><h3>Gear</h3><p class="dim">A first bow and staff, and bronze arrows by the bundle. Better ones are dropped by monsters.</p><div class="shopgrid">${gearRows}</div></section>
    <section class="panel"><h3>Abilities</h3>${abilityRows ? `<div class="shopgrid">${abilityRows}</div>` : '<p class="dim">Nothing for sale here yet. Abilities are mostly earned with Attack levels.</p>'}</section>
    <section class="panel"><h3>Unlocks</h3><p class="dim">Nothing for sale here yet.</p></section>`);
}

/** Goals page (P24, D28): one row per goal with its progress; done goals stay listed, dimmed. */
/** Statistics page (P25, D40): lifetime totals for the account. */
function renderStatsPage(): void {
  const st = state.account.stats;
  const row = (k: string, v: string) => `<dt>${k}</dt><dd>${v}</dd>`;
  const n = fmtNum;
  const kills = Object.entries(state.account.kills).filter(([, v]) => v > 0);
  setHtml(
    $('#page'),
    `<section class="skillhead"><h2>Statistics</h2><span class="dim">Totals for the whole account since the save began; deleted characters still count.</span></section>
    <section class="panel"><h3>Time</h3><dl class="stats wide">${row('Game time', formatDuration(state.simMs / 1000))}${row('Playing with the game open', formatDuration(st.activeMs / 1000))}</dl></section>
    <section class="panel"><h3>Totals</h3><dl class="stats wide">${row('Actions finished', n(st.actions))}${row('Monsters defeated', n(kills.reduce((a, [, v]) => a + v, 0)))}${row('Times defeated', n(st.deaths))}${row('Coins earned', n(st.coinsEarned))}${row('Items lost to a full loot window', n(st.itemsLost))}</dl></section>
    <section class="panel"><h3>XP earned</h3><dl class="stats wide">${SKILLS.map((sk) => row(sk.name, n(st.xp[sk.id] ?? 0))).join('')}</dl></section>
    <section class="panel"><h3>Kills</h3><dl class="stats wide">${kills.map(([id, v]) => row(MONSTER_BY_ID[id]?.name ?? id, n(v))).join('') || '<dt class="dim">None yet</dt><dd></dd>'}</dl></section>`,
  );
}

function renderGoalsPage(): void {
  const skillName = (id: string) => SKILLS.find((x) => x.id === id)?.name ?? id;
  const done = GOALS.filter((g) => goalDone(state, g)).length;
  const rows = GOALS.map((g) => {
    const p = goalProgress(state, g);
    const ok = goalDone(state, g);
    return `<div class="goalrow${ok ? ' done' : ''}" data-goal="${g.id}"><span>${ok ? '✔' : '○'}</span><span><b>${g.name}</b><br><span class="dim">${goalText(g, skillName, (id) => MONSTER_BY_ID[id]?.name ?? id)}</span></span>
      <div class="bar"><span style="width:${pct(Math.min(p.have, p.need), p.need)}"></span></div><span class="dim">${Math.min(p.have, p.need)} / ${p.need}</span>${g.reward ? `<span class="chip">${g.reward}</span>` : ''}</div>`;
  }).join('');
  setHtml($('#page'), `<section class="skillhead"><h2>Goals</h2><span class="stat">Reached <b>${done}</b> of ${GOALS.length}</span></section><section class="panel"><h3><button data-goals-toggle aria-expanded="${goalsOpen}">Goal list ${goalsOpen ? '▴' : '▾'}</button> <span class="dim small">${goalsOpen ? '' : `${GOALS.length} goals, folded`}</span></h3>${goalsOpen ? rows : ''}</section>`);
}

function renderSettingsPage(): void {
  setHtml(
    $('#page'),
    `<section class="skillhead"><h2>Settings</h2><span class="dim">Preferences stay in this browser; the save is the game.</span></section>
    <section class="panel"><h3>Save</h3><p class="dim" data-savedago></p>
      <p><button id="save-now">Save now</button> <button id="export">Export save</button> <button id="import">Import save</button></p>
      <p class="dim small">Export copies the whole save as text. Import replaces the current save with pasted text.</p>
      <h3>Start over</h3><p class="dim small">This erases every character, the bank and all progress on this page. Type RESET to unlock the button.</p>
      <p><input id="reset-word" autocomplete="off" placeholder="RESET"> <button id="reset" disabled>Reset save</button></p></section>
    <section class="panel"><h3>Characters</h3>
      ${state.characters.map((c) => `<p><b>${c.name}</b> <span class="dim">Combat level ${combatLevel(c)}</span> <button data-rename-char="${c.id}">Rename</button> <button data-delete-char="${c.id}"${state.characters.length <= 1 ? ' disabled title="The last character cannot be deleted"' : ''}>Delete</button></p>`).join('')}
      <p class="dim small">${state.characters.length} of ${characterSlots(state)} character slots used. More slots are sold in the Shop.</p></section>
    <section class="panel" id="prefs"><h3>Preferences</h3>
      <label><input type="checkbox" id="set-toasts" ${settings.toasts ? 'checked' : ''}> Show pop-up notices for levels, unlocks and rare drops (the bell menu always keeps them)</label>
      <label><input type="checkbox" id="set-confirms" ${settings.confirms ? 'checked' : ''}> Ask before an action that loses uncollected loot</label>
      <label>Bank icon size <select id="set-bank-size">${bankSizeOptions()}</select></label>
      <label>Ask before selling this share of a stack <input type="number" id="set-sell-pct" min="0" max="100" step="5" value="${settings.sellWarnPercent}"> % <span class="dim small">(0 never asks)</span></label>
      <label>Prayer page <select id="set-prayer-view"><option value="list"${settings.prayerView !== 'pills' ? ' selected' : ''}>List</option><option value="pills"${settings.prayerView === 'pills' ? ' selected' : ''}>Pills</option></select></label></section>`,
  );
}

// ---------- Bank ----------

/** The options of the Bank icon-size choice, which sits on the Bank page and on the Settings page (D77). */
function bankSizeOptions(): string {
  return BANK_SIZES.map((o) => `<option value="${o.id}"${o.id === bankSize(settings.bankSize).id ? ' selected' : ''}>${o.label}</option>`).join('');
}

function renderBankPage(): void {
  setHtml(
    $('#page'),
    `<section class="skillhead"><h2>Bank</h2><span class="stat">Slots <b data-bankcount></b></span><span class="dim">Shared by all characters. One slot per kind of item.</span></section>
    <div class="toolbar"><input id="bank-search" type="search" placeholder="Search items, or from:rat" title="A name, or from: a monster or an area, such as from:rat or from:barrows" autocomplete="off">
      <select id="bank-tag"><option value="all">All kinds</option>${BANK_TAGS.map((t) => `<option value="${t}"${t === settings.bankTag ? ' selected' : ''}>${t}</option>`).join('')}</select>
      <select id="bank-sort">${BANK_SORTS.map((o) => `<option value="${o.id}"${o.id === settings.bankSort ? ' selected' : ''}>${o.label}</option>`).join('')}</select>
      <label class="dim small">Icon size <select id="bank-size">${bankSizeOptions()}</select></label></div>
    <div id="bank-grid" class="grid bank size-${bankSize(settings.bankSize).id}"></div>
    <p class="dim small">Click an item for details and to sell it. Export, import and reset are in Settings.</p>`,
  );
  const box = $('#bank-search') as HTMLInputElement;
  if (box.value !== bankSearch) box.value = bankSearch;
  const tiles = bankView(state, { search: bankSearch, tag: settings.bankTag, sort: settings.bankSort as BankSort })
    .map((i) => {
      const inner = `${iconHtml(ITEM_ICON[i.id], i.name, bankSize(settings.bankSize).icon)}<span class="name">${i.name}</span><span class="chip">${i.tag}</span><b title="${state.account.bank[i.id].toLocaleString('en')}">${fmtNum(state.account.bank[i.id])}</b>`;
      return `<div class="tile${i.id === bankPick ? ' picked' : ''}" data-pick="${i.id}" title="Click for details and to sell">${inner}</div>`;
    })
    .join('');
  setHtml($('#bank-grid'), tiles || '<p class="dim">Nothing matches.</p>');
}

// ---------- Adventure ----------

/** The player's own combat numbers with where each comes from (D19). */
function statsPanel(ch: Char): string {
  const g = equipmentTotals(ch);
  const style = combatStyle(ch);
  const accSkill = STYLE_SKILLS[style].accuracy;
  const acc = boostedLevel(ch, accSkill);
  const def = boostedLevel(ch, 'defence');
  const str = boostedLevel(ch, STYLE_SKILLS[style].damage);
  const max = playerMaxHit(ch);
  const sp = chosenSpell(ch);
  const dmgWhy = style === 'magic' ? `${sp ? `${sp.name} ${sp.maxHit}` : 'no spell chosen'} + ${g.damage} equipment` : `1 + ${Math.floor(str / STRENGTH_PER_MAX_HIT)} from ${SKILL_BY_ID[STYLE_SKILLS[style].damage].name} ${str} + ${g.damage} equipment${style === 'ranged' ? ` + ${chosenAmmo(ch)?.ammo?.damage ?? 0} arrow` : ''}`;
  const row = (k: string, v: string, why: string) => `<dt>${k}</dt><dd><b>${v}</b> <span class="dim">${why}</span></dd>`;
  return `<h3>Your combat stats</h3><dl class="stats wide">
    ${row('Accuracy rating', String(accuracyRating(ch)), `${SKILL_BY_ID[accSkill].name} ${acc} + ${ACCURACY_PAD} base + ${g.accuracy} equipment`)}
    ${row('Defence rating', String(defenceRating(ch)), `Defence ${def} + ${ACCURACY_PAD} base + ${g.defence} equipment, against an ordinary melee blow`)}
    ${(['slash', 'crush', 'stab', 'ranged', 'magic'] as AttackType[]).map((t) => row(`Defence vs ${t}`, String(Math.round(defenceAgainst(ch, t))),
      defenceAgainst(ch, t) < defenceRating(ch) ? `your armour is weak to ${t}: it keeps ${Math.round(DEFENCE_WEAK_SHARE * 100)}% of its defence` : 'your armour holds its full defence')).join('')}
    ${row('Damage reduction', `${damageReduction(ch)}%`, `${g.reduction}% from equipment, at most ${DAMAGE_REDUCTION_CAP}%`)}
    ${row('Damage roll', `1 – ${max}`, dmgWhy)}
    ${row('Average hit', averageHit(max).toFixed(1), 'when a hit lands')}
    ${row('Attack speed', `${playerAttackMs(ch) / 1000} s`, ch.equipment.weapon ? 'weapon' : 'no weapon')}
    ${style === 'melee' ? '' : row('Supplies', suppliesText(ch), style === 'ranged' ? 'arrows in the Bank' : 'casts the Bank can pay for')}
    ${row('Hit points', `${maxHp(ch)}`, `Hitpoints level ${skillLevel(ch, 'hitpoints')} × ${HP_PER_LEVEL}`)}
  </dl>`;
}

/** A monster's loot table as text: "Bones 100% · Coins ×1–2 100% · Bronze Sword 5%" (D21). */
function lootText(mo: (typeof MONSTER_BY_ID)[string]): string {
  if (!mo.loot.length) return 'none yet';
  return mo.loot
    .map((d) => `${ITEM_BY_ID[d.item].name}${d.max > 1 ? ` ×${d.min === d.max ? d.max : `${d.min}–${d.max}`}` : ''} ${+(d.chance * 100).toFixed(2)}%`)
    .join(' · ');
}

/** Ask first (D79): the dialog is part of the game page, so the browser never sees a pop-up. OK runs the action and saves at once. */
function askConfirm(title: string, text: string, ok: string, run: () => void): void {
  confirmDialog = { title, text, ok, run };
}

/** Runs `run` when it is fine to end the fight: nothing to lose, or the player confirms losing the uncollected loot (D21, D79). */
function stopFightingThen(ch: Char, run: () => void): void {
  if (!settings.confirms || !ch.combat || ch.loot.length === 0) run();
  else askConfirm('Stop fighting?', `The loot you have not collected (${ch.loot.length} of ${LOOT_SLOTS} slots) will be lost.`, 'Stop fighting', run);
}

const areaOf = (monsterId: string) => AREAS.find((a) => a.monsters.includes(monsterId) || a.boss === monsterId);
/** An area's monsters with its boss slot last (D36). */
const foesOf = (a: (typeof AREAS)[number]): string[] => [...a.monsters, ...(a.boss ? [a.boss] : [])];
const statRow = (k: string, v: string, cls = '') => `<dt>${k}</dt><dd class="${cls}">${v}</dd>`;

/** What you and the monster would do to each other, as rows (D19). */
function matchupRows(ch: Char, mo: (typeof MONSTER_BY_ID)[string]): string {
  const youHit = Math.round(100 * playerHitChance(ch, mo.defence));
  const itHits = Math.round(100 * hitChance(mo.accuracy, defenceRating(ch)));
  const weak = attackType(ch) === mo.weakness;
  return `${statRow('Weak to', `${ATTACK_NAME[mo.weakness]}${weak ? ` (your hits do ${WEAKNESS_MULTIPLIER} times the damage)` : ''}`, weak ? 'good' : '')}${statRow('It attacks with', ATTACK_NAME[mo.attack])}${statRow('Your attack', ATTACK_NAME[attackType(ch)])}${statRow('You hit it', `${youHit}%`, youHit >= 50 ? 'good' : 'bad')}${statRow('It hits you', `${itHits}%`, itHits <= 50 ? 'good' : 'bad')}`;
}

function monsterCard(ch: Char, mo: (typeof MONSTER_BY_ID)[string]): string {
  return `<button class="card" data-fight="${mo.id}"><span class="verb">Fight</span><span class="name">${mo.name}</span>
    <span class="chips"><span class="chip">${mo.hitpoints} HP</span><span class="chip">${killXp(mo)} XP</span>${mo.boss ? `<span class="chip boss">Boss</span>${needsActivePlay(state, mo.id) ? '<span class="chip boss" title="Fights only while the game is open and visible, until you have beaten it enough times">Active play</span>' : ''}` : ''}</span>
    ${iconHtml(MONSTER_ICON[mo.id], mo.name, 72)}
    <dl class="stats">${statRow('Defence rating', String(mo.defence))}${statRow('Accuracy rating', String(mo.accuracy))}${statRow('Max hit', String(mo.maxHit))}${statRow('Attack speed', `${mo.attackSeconds} s`)}
    ${matchupRows(ch, mo)}</dl>
    <span class="lootlist"><b>Loot:</b> ${lootText(mo)}</span>
    <span class="foot"><span>Kills: <b data-mkills="${mo.id}"></b></span> <span data-fightstate="${mo.id}"></span></span></button>`;
}

const diffBadges = (a: (typeof AREAS)[number]) => a.difficulty.map((d) => `<span class="chip diff ${d.toLowerCase()}">${d}</span>`).join(' – ');

/** The Combat Areas tab: area cards (like Melvor); an "Area Info" fold on each shows its enemies (D20). */
function renderAreaCards(ch: Char): string {
  return `<div class="grid areas">${AREAS.map((a) => {
    const open = openInfo.has(a.id);
    const locked = combatLevel(ch) < a.requiredCombatLevel;
    // Monsters of a locked area you have never beaten show as silhouettes (D27).
    const seen = (id: string) => !locked || (state.account.kills[id] ?? 0) > 0;
    const info = open
      ? `<ul class="areainfo">${a.monsters
          .map((id) => {
            const mo = MONSTER_BY_ID[id];
            return seen(id)
              ? `<li><b>${mo.name}</b> <span class="dim">${mo.hitpoints} HP, max hit ${mo.maxHit}, kills ${state.account.kills[id] ?? 0}</span><br><span class="lootlist">Loot: ${lootText(mo)}</span></li>`
              : `<li><b>???</b> <span class="dim">unknown until you reach combat level ${a.requiredCombatLevel}</span></li>`;
          })
          .join('')}</ul>`
      : '';
    return `<div class="card area${locked ? ' locked' : ''}" data-areacard="${a.id}"><button class="info" data-areainfo="${a.id}">Area Info ${open ? '▴' : '▾'}</button>
      <button class="areabtn" data-area="${a.id}"${locked ? ' disabled' : ''}>${iconHtml(AREA_ICON[a.id], a.name, 56, locked)}<span class="name">${a.name}</span>${diffBadges(a)}<span class="chip lock" data-arealock="${a.id}">Needs combat level ${a.requiredCombatLevel}</span></button>${info}</div>`;
  }).join('')}</div>`;
}

/** One tab of the Adventure page when no fight is on. Add a case here for a new tab in COMBAT_TABS. */
function renderCombatTab(ch: Char, tab: string): string {
  if (tab === 'combat_areas') {
    const area = selectedArea ? AREA_BY_ID[selectedArea] : null;
    if (!area) return renderAreaCards(ch);
    return `<div class="areabar"><button data-back>‹ Areas</button><span><b>${area.name}</b> ${diffBadges(area)}</span></div>
      <div class="grid">${foesOf(area).map((id) => monsterCard(ch, MONSTER_BY_ID[id])).join('')}</div>`;
  }
  return `<div class="soon"><p class="dim">This tab is not in the game yet.</p></div>`;
}

/** The Adventure page. Before a fight: tabs and areas. In a fight: the area list folds into one bar, you on the left, the enemy on the right. */
function renderAdventure(ch: Char): void {
  const c = ch.combat;
  const m = c ? MONSTER_BY_ID[c.monsterId] : null;
  const head = `<section class="skillhead"><h2>Adventure (Combat)</h2><span class="stat">Combat level <b data-combatlevel></b></span></section>`;
  let body: string;
  if (c && m) {
    const area = areaOf(m.id)!;
    const barNow = barAbilities(state, ch);
    const abilities = barNow.map(
      (a, n) => `<button data-ability="${a.id}" title="${a.description}"><span class="key">${n + 1}</span><span class="aname">${a.name}</span><span class="cd" data-cd="${a.id}"></span><span class="cdbar"><span data-cdbar="${a.id}"></span></span></button>`,
    ).join('');
    const g = equipmentTotals(ch);
    const gear = gearHtml(ch, true);
    body = `<div class="areabar"><span>${area.name} · fighting <b>${m.name}</b></span>
        <button data-picker>${pickerOpen ? 'Hide enemies ▴' : 'Change enemy ▾'}</button><button data-fight="${m.id}">Stop fighting</button></div>
      ${pickerOpen ? `<div class="grid">${foesOf(area).map((id) => monsterCard(ch, MONSTER_BY_ID[id])).join('')}</div>` : ''}
      <div class="versus">
        <section class="fighter hero"><h3>${ch.name}</h3>
          <div class="herosplit"><div class="heroleft"><div class="slotgrid compact">${gear.grid}</div>
            </div>
          <div class="herobars">
            <div class="statbar hp"><span class="fill" data-pbar></span><b class="val" data-php></b></div>
            <div class="statbar prayer"><span class="fill" data-prayerbar></span><b class="val" data-prayerval></b></div>
            <div class="statbar atk"><span class="fill" data-patk></span><b class="val" data-patkval></b></div></div>
          <dl class="stats heroright">${statRow('Accuracy rating', String(accuracyRating(ch)))}${statRow('Defence rating', String(defenceRating(ch)))}${statRow('Damage roll', weaknessMultiplier(ch, m) > 1 ? `1 – ${playerMaxHitAgainst(ch, m)} <span class="dim small">(×${WEAKNESS_MULTIPLIER} weak)</span>` : `1 – ${playerMaxHit(ch)}`, weaknessMultiplier(ch, m) > 1 ? 'good' : '')}${statRow('Damage reduction', `${damageReduction(ch)}%`)}${statRow('Attack speed', `${playerAttackMs(ch) / 1000} s`)}${combatStyle(ch) === 'melee' ? '' : statRow('Supplies', suppliesText(ch))}${statRow('Equipment adds', `${g.damage} dmg, ${g.accuracy} acc, ${g.defence} def`)}</dl>
            <div class="effects" data-effects></div>
            <div class="heroextra">${trainingHtml(ch)}${fightPrayers(ch)}</div></div>
          ${equipSlot ? `<div class="pickerbox">${gear.picker}</div>` : ''}
          </section>
        <section class="fighter foe"><h3>${m.name}</h3>${iconHtml(MONSTER_ICON[m.id], m.name, 72)}
          <div class="statbar hp"><span class="fill" data-mbar></span><b class="val" data-mhp></b></div>
          <div class="statbar atk" data-matkbar><span class="fill" data-matk></span><b class="val" data-matkval></b></div>
          <div class="telegraph" data-telegraph></div>
          <dl class="stats">${statRow('Defence rating', String(m.defence))}${statRow('Accuracy rating', String(m.accuracy))}${statRow('Max hit', String(m.maxHit))}${statRow('Attack speed', `${m.attackSeconds} s`)}${matchupRows(ch, m)}</dl><span class="lootlist"><b>Loot:</b> ${lootText(m)}</span></section>
      </div>
      ${needsActivePlay(state, m.id) ? '<p class="dim">Progress boss: this fight only advances while the game is open and visible.</p>' : ''}<div class="abilitybar"><span class="dim small">Active abilities: the game must be open and visible; they never fire offline. ${barNow.length ? `Keys 1 to ${barNow.length}.` : 'No ability on the bar: set it on the Equipment page.'}</span>${abilities}<button data-eat title="Eat your chosen food (set on the Equipment page)">Eat${ch.food ? ` ${ITEM_BY_ID[ch.food].name}` : ''}</button></div>
      <div class="lootlog"><ul class="log" id="log"></ul>
        <section class="loot"><h3>Loot <span data-lootcount></span></h3><div class="lootgrid" id="lootgrid"></div>
          <div class="lootfoot"><button data-collect>Collect all</button><span class="dim small">Uncollected loot is lost when the fight ends.</span></div>
          <details id="dropdet"${dropsOpen ? ' open' : ''}><summary>Recent drops</summary><ul class="droplog" id="droplog"></ul></details></section></div>`;
  } else {
    const tabs = `<div class="tabs">${COMBAT_TABS.map((t) => `<button class="${t.id === combatTab ? 'sel' : ''}" data-tab="${t.id}">${t.label}</button>`).join('')}</div>`;
    body = tabs + renderCombatTab(ch, combatTab) + (ch.log.length ? `<h3>Last fight</h3><ul class="log" id="log"></ul>` : '');
  }
  setHtml($('#page'), head + body);
  const logEl = document.getElementById('log');
  if (logEl) setHtml(logEl, ch.log.map((l) => `<li>${l}</li>`).join('') || '<li>No fight yet.</li>');
  const dropEl = document.getElementById('droplog');
  if (dropEl) setHtml(dropEl, [...ch.lootLog].reverse().map((e) => `<li class="${e.rare ? 'rare' : ''}${e.lost ? ' lost' : ''}">${e.qty} ${ITEM_BY_ID[e.item].name}${e.rare ? ' (rare)' : ''}${e.lost ? ' (lost, window full)' : ''}</li>`).join('') || '<li class="dim">No drops yet.</li>');
  const gridEl = document.getElementById('lootgrid');
  if (gridEl) {
    const cells: string[] = ch.loot.map((l) => `<div class="lootcell" data-info="${l.item}" title="${itemTip(l.item)}">${iconHtml(ITEM_ICON[l.item], ITEM_BY_ID[l.item].name, 32)}<b class="qty">${fmtNum(l.qty)}</b></div>`);
    while (cells.length < LOOT_SLOTS) cells.push('<div class="lootcell empty"></div>');
    setHtml(gridEl, cells.join(''));
  }
  put('[data-lootcount]', (el) => (el.textContent = `${ch.loot.length}/${LOOT_SLOTS}`));
  put('[data-collect]', (el) => ((el as HTMLButtonElement).disabled = ch.loot.length === 0));
  put('[data-combatlevel]', (el) => (el.textContent = String(combatLevel(ch))));
  const waiting = !!c && c.respawnMs > 0;
  // D108: every bar in the fight window carries its own value, so nothing has to be read off a separate line.
  put('[data-php]', (el) => (el.textContent = `HP ${Math.ceil(ch.hp)} / ${maxHp(ch)}`));
  put('[data-prayerval]', (el) => (el.textContent = `Prayer ${ch.prayerPoints} / ${maxPrayerPoints(ch)}`));
  put('[data-patkval]', (el) => (el.textContent = c && !waiting ? `Attack ${(Math.max(0, c.playerMs) / 1000).toFixed(1)} s` : 'Attack'));
  put('[data-prayerpts]', (el) => (el.textContent = `${ch.prayerPoints} / ${maxPrayerPoints(ch)}`));
  put('[data-prayerbar]', (el) => (el.style.width = pct(ch.prayerPoints, maxPrayerPoints(ch))));
  put('[data-pbar]', (el) => (el.style.width = pct(ch.hp, maxHp(ch))));
  // D105: what is on you right now, with the ticks it has left; nothing shown when you are clean.
  put('[data-effects]', (el) => setHtml(el, (c?.effects ?? []).map((e) => {
    const fx = EFFECT_BY_ID[e.id];
    return `<span class="fx" title="${fx.description}">${fx.name}${fx.drains ? ` -${e.amount}` : ''} · ${e.ticksLeft}</span>`;
  }).join('')));
  put('[data-mhp]', (el) => (el.textContent = c && m ? `HP ${Math.max(0, c.monsterHp)} / ${m.hitpoints}` : 'HP'));
  put('[data-matkval]', (el) => (el.textContent = c && m && !waiting ? `${c.special ? m.effect!.name : 'Attack'} ${(Math.max(0, c.monsterMs) / 1000).toFixed(1)} s` : 'Attack'));
  put('[data-mbar]', (el) => (el.style.width = c && m ? pct(c.monsterHp, m.hitpoints) : '0%'));
  put('[data-patk]', (el) => (el.style.width = c && !waiting ? pct(playerAttackMs(ch) - c.playerMs, playerAttackMs(ch)) : '0%'));
  put('[data-matk]', (el) => (el.style.width = c && m && !waiting ? pct(m.attackSeconds * 1000 - c.monsterMs, m.attackSeconds * 1000) : '0%'));
  // D106: a special attack colours the bar and names itself while it fills, so the player can answer it.
  const coming = c && m && !waiting && c.special ? m.effect : null;
  put('[data-matkbar]', (el) => el.classList.toggle('special', !!coming));
  put('[data-telegraph]', (el) => (el.textContent = coming ? `${coming.name} incoming` : ''));
  for (const a of AREAS) {
    const locked = combatLevel(ch) < a.requiredCombatLevel;
    put(`[data-area="${a.id}"]`, (el) => ((el as HTMLButtonElement).disabled = locked));
    put(`[data-arealock="${a.id}"]`, (el) => (el.hidden = !locked));
  }
  for (const mo of Object.values(MONSTER_BY_ID)) {
    put(`[data-mkills="${mo.id}"]`, (el) => (el.textContent = String(state.account.kills[mo.id] ?? 0)));
    put(`[data-fightstate="${mo.id}"]`, (el) => (el.textContent = c?.monsterId === mo.id ? 'Click to stop' : 'Click to fight'));
    put(`[data-fight="${mo.id}"]`, (el) => el.classList.toggle('running', c?.monsterId === mo.id));
  }
  for (const a of ABILITIES) {
    const left = ch.abilityCdMs[a.id] ?? 0;
    put(`[data-cd="${a.id}"]`, (el) => (el.textContent = left > 0 ? ` ${Math.ceil(left / 1000)}s` : c?.powerStrike && a.id === 'power_strike' ? ' ready' : ''));
    put(`[data-cdbar="${a.id}"]`, (el) => (el.style.width = pct(left, a.cooldownSeconds * 1000)));
    put(`[data-ability="${a.id}"]`, (el) => ((el as HTMLButtonElement).disabled = !c || left > 0 || !isActive()));
  }
}

// ---------- Equipment page (D20) ----------

/** The training choice as one joined row of buttons (D68). The Equipment page keeps its own wording (focusPanel); both call the same command. */
function trainingHtml(ch: Char): string {
  const ids = STYLE_TRAINING[combatStyle(ch)];
  const names = ids.map((id) => SKILL_BY_ID[id].name);
  const cur = trainingSplit(ch);
  const now = cur.skills.length === 1 ? cur.skills[0] : 'all';
  const btn = (id: string, label: string) => `<button class="seg${id === now ? ' sel' : ''}" data-set-focus="${id}"${id === now ? ' disabled' : ''}>${label}</button>`;
  const options = [btn('all', names.length === 3 ? 'All three' : names.join(' and ')), ...ids.map((id) => btn(id, `${SKILL_BY_ID[id].name} only`))].join('');
  return `<div class="trainbox"><div class="boxhead"><b>Training</b><span class="dim small">The whole XP of a kill goes to what you choose. Hitpoints always trains.</span></div><div class="segrow">${options}</div></div>`;
}

/** Prayers inside the fight window (D68): one pill per prayer the character can use, the next locked ones greyed, and the bones offer. The points are filled in place (data-prayerpts), so they do not rebuild the page; the prayer bar itself is up with the hit points (D108). */
function fightPrayers(ch: Char): string {
  const lvl = skillLevel(ch, 'prayer');
  const usable = PRAYERS.filter((p) => prayerWorks(p));
  const pill = (p: (typeof PRAYERS)[number]) => prayerPill(ch, p);
  const open = usable.filter((p) => lvl >= p.level).map(pill).join('');
  const locked = usable.filter((p) => lvl < p.level).slice(0, 2).map((p) => `<button class="pill lock" disabled>${p.name} · level ${p.level}</button>`).join('');
  const active = PRAYERS.filter((p) => ch.prayers.includes(p.id)).map((p) => `<b>${p.name}</b>: ${p.text}, drain ${p.drain}`).join(' · ');
  const noBones = bankCount(state, 'bones') < 1 || ch.prayerPoints >= maxPrayerPoints(ch);
  return `<div class="prayerbox"><div class="boxhead"><b>Prayer</b><span class="dim"><span data-prayerpts></span> points</span><button data-offer="10"${noBones ? ' disabled' : ''}>Offer bones</button></div>
    <div class="pills">${open}${locked}</div>
    <div class="prayernote">${active || 'No prayer is on.'} <span class="dim">Prayers drain points only while fighting.</span></div></div>`;
}

/** Which combat skill a kill trains (D57): every skill of the style, or just one. Hitpoints always trains. */
function focusPanel(ch: Char): string {
  const names = STYLE_TRAINING[combatStyle(ch)].map((id) => SKILL_BY_ID[id].name);
  const cur = trainingSplit(ch);
  const now = cur.skills.length === 1 ? cur.skills[0] : 'all';
  const btn = (id: string, label: string) => `<button class="seg${id === now ? ' sel' : ''}" data-set-focus="${id}"${id === now ? ' disabled' : ''}>${label}</button>`;
  const options = [btn('all', names.length === 3 ? 'All three' : names.join(' and ')), ...STYLE_TRAINING[combatStyle(ch)].map((id) => btn(id, `${SKILL_BY_ID[id].name} only`))].join('');
  return `<div class="gear focus"><b>Training:</b> <div class="segrow">${options}</div> <span class="dim small">The whole XP of a kill goes to what you choose. Hitpoints always trains.</span></div>`;
}

/** What the chosen arrows or spell can still pay for, in words (D55). */
function suppliesText(ch: Char): string {
  const n = suppliesLeft(state, ch);
  if (n === null) return 'not needed';
  const style = combatStyle(ch);
  if (style === 'ranged' && !chosenAmmo(ch)) return 'no arrows chosen: no attacks';
  if (style === 'magic' && !chosenSpell(ch)) return 'no spell chosen: no attacks';
  return n === 0 ? `out of ${style === 'ranged' ? 'arrows' : 'runes'}: no attacks` : `${style === 'ranged' ? 'arrows' : 'runes'} for ${n} attack${n === 1 ? '' : 's'}`;
}

/** Arrows and spells (D55): what a bow shoots and what a staff casts, taken from the shared Bank. Nothing happens in a fight without them. */
function suppliesPanel(ch: Char): string {
  const arrows = ITEMS.filter((i) => i.ammo && bankCount(state, i.id) > 0 || i.id === ch.ammo);
  const lvl = skillLevel(ch, 'magic');
  const name = (id: string) => ITEM_BY_ID[id]?.name ?? id;
  return `<h3>Arrows and spells</h3><p class="dim small">A bow spends one arrow per shot and a staff spends runes per cast. With none left, nothing attacks and the monster keeps hitting, so stock up before you leave. Now: <b data-supplies>${suppliesText(ch)}</b>.</p>
    ${arrows.map((a) => `<div class="gear"><button data-set-ammo="${a.id}"${a.id === ch.ammo ? ' disabled' : ''}>${a.id === ch.ammo ? 'Shooting' : 'Shoot'} ${a.name}</button> <span class="dim">+${a.ammo!.damage} damage · you have ${bankCount(state, a.id)}</span></div>`).join('') || '<div class="dim small">No arrows in the Bank.</div>'}
    ${SPELLS.map((s) => `<div class="gear"><button data-set-spell="${s.id}"${s.id === ch.spell || lvl < s.level ? ' disabled' : ''}>${s.id === ch.spell ? 'Casting' : 'Cast'} ${s.name}</button> <span class="dim">${lvl < s.level ? `Magic ${s.level} · ` : ''}hits up to ${s.maxHit} · ${costText(s, name)}</span></div>`).join('')}`;
}

/** The food slot (D34, D88): the chosen food and the foods in the Bank as small icon cards; a click on a card chooses it. */
function foodPanel(ch: Char): string {
  const cur = ch.food ? ITEM_BY_ID[ch.food] : null;
  const foods = ITEMS.filter((i) => i.food && (bankCount(state, i.id) > 0 || i.id === ch.food));
  const auto = autoEatUnlocked(state) ? `Auto-eat is on: eats below ${AUTO_EAT_PERCENT}% hit points.` : 'Auto-eat is sold in the Shop.';
  const tile = (f: (typeof ITEMS)[number]) => {
    const on = f.id === ch.food;
    return `<button class="slotcell filled foodtile${on ? ' sel' : ''}" data-set-food="${f.id}"${on ? ' disabled' : ''} title="${f.name}: heals ${f.food!.heal}, ${fmtNum(bankCount(state, f.id))} in the Bank${on ? ' (chosen)' : '. Click to eat this'}">${iconHtml(ITEM_ICON[f.id], f.name, 48)}<span>${f.name}</span><small>heals ${f.food!.heal} · ${fmtNum(bankCount(state, f.id))}</small></button>`;
  };
  return `<h3>Food</h3><div class="gear">${cur ? `Eats <b>${cur.name}</b> <button data-eat>Eat now</button> <button data-set-food="">Clear</button>` : '<span class="dim">No food chosen. Click a card to choose.</span>'}</div>
    <div class="foodgrid">${foods.map(tile).join('') || '<p class="dim small">No food in the Bank.</p>'}</div>
    <p class="dim small">${auto}</p>`;
}

/** What an ability does, under its row in the bar editor (D99): the kind, the effect and the cooldown. */
function abilityText(a: (typeof ABILITIES)[number]): string {
  return `<p class="abilitytext dim small">${a.description}. ${kindText(a.kind)}. Cooldown ${a.cooldownSeconds} seconds.</p>`;
}

/** The ability bar editor (D49): each slot offers the unlocked abilities; the rest show how they are earned. */
function abilityPanel(ch: Char): string {
  const bar = barAbilities(state, ch);
  const unlocked = ABILITIES.filter((a) => abilityUnlocked(state, ch, a));
  const slots = Array.from({ length: ABILITY_BAR_SLOTS }, (_, i) => {
    const cur = bar[i];
    const options = unlocked.filter((a) => a.id !== cur?.id).map((a) => `<button data-bar-set="${i}:${a.id}">${a.name}</button>`).join(' ');
    return `<div class="gear">Key ${i + 1}: ${cur ? `<b>${cur.name}</b> <button data-bar-set="${i}:">Clear</button>` : '<span class="dim">empty</span>'} ${options}</div>${cur ? abilityText(cur) : ''}`;
  }).join('');
  const locked = ABILITIES.filter((a) => !abilityUnlocked(state, ch, a)).map((a) => `<div class="gear dim">${a.name}: ${unlockText(a.unlock)}</div>${abilityText(a)}`).join('');
  return `<h3>Ability bar</h3>${slots}${locked}<p class="dim small">Abilities need the game open and visible and never fire offline.</p>`;
}

/** The paper-doll slot grid and the picker for the chosen slot, shared by the Equipment page and the fight view (D42). `compact` shows icons only. */
function gearHtml(ch: Char, compact: boolean): { grid: string; picker: string } {
  const extra = (kind: 'food' | 'ammo'): string => {
    const id = kind === 'food' ? ch.food : ch.ammo;
    const label = kind === 'food' ? 'Food' : 'Arrows';
    const tab = kind === 'food' ? 'food' : 'supplies';
    const icon = compact ? 36 : 48;
    if (!id) return `<button class="slotcell" data-etab="${tab}" data-extra="${kind}" title="${label}: none chosen. Click to choose">${iconHtml(SLOT_ICON[kind], label, icon, true)}${compact ? '' : `<span>${label}</span><small class="dim">empty</small>`}</button>`;
    const it = ITEM_BY_ID[id];
    return `<button class="slotcell filled" data-etab="${tab}" data-extra="${kind}" title="${label}: ${it.name}, ${fmtNum(bankCount(state, id))} in the Bank. Click to change">${iconHtml(ITEM_ICON[id], it.name, icon)}${compact ? '' : `<span>${label}</span><small>${it.name} (${bankCount(state, id)})</small>`}</button>`;
  };
  const cell = (slot: EquipmentSlot | null, r = 0, c = 0): string => {
    if (!slot) return EQUIPMENT_EXTRAS[`${r},${c}`] ? extra(EQUIPMENT_EXTRAS[`${r},${c}`]) : '<div></div>';
    const worn = ch.equipment[slot];
    const sel = slot === equipSlot ? ' sel' : '';
    if (!worn) return `<button class="slotcell${sel}" data-slot="${slot}" title="${SLOT_NAME[slot]}: empty. Click to choose an item">${iconHtml(SLOT_ICON[slot], SLOT_NAME[slot], compact ? 36 : 48, true)}${compact ? '' : `<span>${SLOT_NAME[slot]}</span><small class="dim">empty</small>`}</button>`;
    const it = ITEM_BY_ID[worn];
    return `<button class="slotcell filled${sel}" data-slot="${slot}" title="${SLOT_NAME[slot]}: ${it.name}. Click to change or remove">${iconHtml(ITEM_ICON[worn], it.name, compact ? 36 : 48)}${compact ? '' : `<span>${SLOT_NAME[slot]}</span><small>${it.name}</small>`}</button>`;
  };
  const grid = EQUIPMENT_LAYOUT.map((row, r) => row.map((slot, c) => cell(slot, r, c)).join('')).join('');
  const wearRow = (i: (typeof ITEMS)[number]) => `<div class="gear"><button data-equip="${i.id}"${canWield(ch, i) ? '' : ' disabled'}>Wear ${i.name}</button> <span class="dim">${gearText(i)}${weaponLevel(i) ? ` · needs ${weaponNeed(i)}` : ''} · you have ${fmtNum(bankCount(state, i.id))}</span></div>`;
  const owned = (slot?: EquipmentSlot) => ITEMS.filter((i) => i.equipment && (!slot || i.equipment.slot === slot) && bankCount(state, i.id) > 0).map(wearRow).join('');
  let picker = '<p class="dim">Click a slot to choose what to wear there.</p>';
  if (equipSlot) {
    const worn = ch.equipment[equipSlot];
    picker = `<h3>${SLOT_NAME[equipSlot]}</h3>
      <div class="gear">${worn ? `Wearing <b>${ITEM_BY_ID[worn].name}</b> <span class="dim">${gearText(ITEM_BY_ID[worn])}</span> <button data-unequip="${equipSlot}">Remove</button>` : '<span class="dim">Nothing worn here.</span>'}</div>
      ${owned(equipSlot) || `<p class="dim">You have nothing in your Bank that fits the ${SLOT_NAME[equipSlot].toLowerCase()} slot.</p>`}`;
  }
  return { grid, picker };
}

/** The tabs on the Equipment page (D78). The first one is the item menu of the chosen slot and then carries the slot's name. */
const EQUIP_TABS: readonly { id: EquipTab; label: string }[] = [
  { id: 'gear', label: 'Gear' },
  { id: 'food', label: 'Food' },
  { id: 'training', label: 'Training' },
  { id: 'ability', label: 'Ability bar' },
  { id: 'supplies', label: 'Arrows and spells' },
];

type EquipItem = (typeof ITEMS)[number];
/** The kind of blow a weapon makes, for the filter: a melee weapon by its attack type, a bow or staff by its style. */
const weaponKind = (i: EquipItem): string => {
  const e = i.equipment;
  return e && 'speedSeconds' in e ? (e.attack ?? e.style ?? '') : '';
};
/** The metal an item is made of, taken from its id ("iron_sword" is iron); '' for anything else. */
const itemMetal = (i: EquipItem): string => METALS.find((m) => i.id.startsWith(`${m}_`)) ?? '';
const metalLabel = (m: string): string => ITEM_BY_ID[`${m}_bar`]?.name.replace(/ Bar$/, '') ?? m;
/** A rough ranking for the menu, best first: damage counts most, then defence, accuracy and reduction. */
const gearScore = (i: EquipItem): number => {
  const s = i.equipment!.stats;
  return s.damage * 10 + s.defence * 3 + s.accuracy + s.reduction;
};
const shortStat = (i: EquipItem): string => {
  const s = i.equipment!.stats;
  return i.equipment!.slot === 'weapon' || s.damage || s.accuracy ? `+${s.damage} / +${s.accuracy}` : s.defence ? `def +${s.defence}` : '-';
};

/** How an item compares with what the character wears in its slot, in words with green and red numbers (D78). */
function compareText(ch: Char, it: EquipItem): string {
  const e = it.equipment!;
  const wornId = ch.equipment[e.slot];
  if (wornId === it.id) return `<b>${it.name}</b> <span class="dim">${gearText(it)}</span><br>You are wearing this.`;
  const cur = wornId ? ITEM_BY_ID[wornId] : null;
  const b = cur?.equipment;
  const part = (label: string, v: number, unit = '', lowerIsBetter = false): string => (v === 0 ? '' : `<span class="${(lowerIsBetter ? -v : v) > 0 ? 'up' : 'down'}">${label} ${v > 0 ? '+' : ''}${v}${unit}</span>`);
  const speedOf = (x?: typeof e) => (x && 'speedSeconds' in x ? x.speedSeconds : undefined);
  const speed = speedOf(e) !== undefined ? Math.round((speedOf(e)! - (speedOf(b) ?? speedOf(e)!)) * 10) / 10 : 0;
  const parts = [
    part('damage', e.stats.damage - (b?.stats.damage ?? 0)),
    part('accuracy', e.stats.accuracy - (b?.stats.accuracy ?? 0)),
    part('defence', e.stats.defence - (b?.stats.defence ?? 0)),
    part('reduction', e.stats.reduction - (b?.stats.reduction ?? 0), '%'),
    part('speed', speed, ' s', true),
  ].filter(Boolean);
  return `<b>${it.name}</b> <span class="dim">${gearText(it)}</span><br>Compared with ${cur ? cur.name : 'nothing worn'}: ${parts.join(', ') || 'no difference'}.`;
}

/** The item menu of the chosen slot (D78): the worn piece, filters, and one icon tile for every piece that fits, best first. */
function gearMenu(ch: Char): string {
  if (!equipSlot) return '<p class="dim">Click a slot on the left to see what you can wear there.</p>';
  const slot = equipSlot;
  const wornId = ch.equipment[slot];
  const w = wornId ? ITEM_BY_ID[wornId] : null;
  const pool = ITEMS.filter((i) => i.equipment?.slot === slot && (bankCount(state, i.id) > 0 || i.id === wornId));
  const kinds = slot === 'weapon' ? [...new Set(pool.map(weaponKind))].filter(Boolean) : [];
  const metals = [...new Set(pool.map(itemMetal))].filter(Boolean);
  const attack = kinds.includes(equipAttack) ? equipAttack : 'all';
  const metal = metals.includes(equipMetal) ? equipMetal : 'all';
  const pill = (cur: string, val: string, label: string, key: string) => `<button class="${cur === val ? 'sel' : ''}" data-efilter="${key}:${val}">${label}</button>`;
  const filters =
    (kinds.length > 1 ? `<div class="pills"><span class="lab">Attack</span>${[pill(attack, 'all', 'All', 'attack'), ...kinds.map((k) => pill(attack, k, ATTACK_NAME[k as keyof typeof ATTACK_NAME] ?? k, 'attack'))].join('')}</div>` : '') +
    (metals.length > 1 ? `<div class="pills"><span class="lab">Metal</span>${[pill(metal, 'all', 'All', 'metal'), ...metals.map((k) => pill(metal, k, metalLabel(k), 'metal'))].join('')}</div>` : '');
  const ranked = [...pool].sort((a, b) => gearScore(b) - gearScore(a) || a.name.localeCompare(b.name));
  const shown = ranked.filter((i) => (attack === 'all' || weaponKind(i) === attack) && (metal === 'all' || itemMetal(i) === metal));
  const best = pool.length > 1 ? (ranked.find((i) => canWield(ch, i))?.id ?? '') : ''; // D91: the star goes to the best piece that can be worn now
  const tiles = shown
    .map((i) => {
      const isWorn = i.id === wornId;
      const low = !canWield(ch, i);
      return `<button class="itile${isWorn ? ' worn' : ''}${i.id === best ? ' best' : ''}${low ? ' low' : ''}" ${isWorn || low ? '' : `data-equip="${i.id}" `}${low && !isWorn ? `title="Needs ${weaponNeed(i)}" ` : ''}data-hover-item="${i.id}">${iconHtml(ITEM_ICON[i.id], i.name, 40, low)}<span class="nm">${i.name}</span><span class="st">${shortStat(i)}</span>${weaponLevel(i) > 1 ? `<span class="req${low ? ' bad' : ''}">${weaponNeed(i)}</span>` : ''}${isWorn ? '' : `<span class="qty">x${bankCount(state, i.id)}</span>`}</button>`;
    })
    .join('');
  return `<div class="menuhead"><h3>${SLOT_NAME[slot]}</h3><span class="dim">${w ? `Wearing <b>${w.name}</b>` : 'Nothing worn here'}</span>${w ? ` <button data-unequip="${slot}">Remove</button>` : ''}<span class="dim small right">${pool.length} that fit${pool.length > 1 ? ' · ★ best by stats' : ''}</span></div>
    ${pool.length ? `${filters}<div class="iconsgrid">${tiles || '<span class="dim">Nothing matches these filters.</span>'}</div><div class="detail" data-equip-detail><span class="dim">Hover an item to compare it with what you wear. Click it to wear it.</span></div>` : `<p class="dim">You have nothing in your Bank that fits the ${SLOT_NAME[slot].toLowerCase()} slot.</p>`}`;
}

/** The panel of the chosen tab on the Equipment page (D78). */
function equipPanel(ch: Char): string {
  switch (equipTab) {
    case 'food':
      return foodPanel(ch);
    case 'training':
      return focusPanel(ch);
    case 'ability':
      return abilityPanel(ch);
    case 'supplies':
      return suppliesPanel(ch);
    default:
      return gearMenu(ch);
  }
}

function renderEquipmentPage(ch: Char): void {
  const { grid } = gearHtml(ch, false);
  const tabs = EQUIP_TABS.map((t) => `<button class="${t.id === equipTab ? 'sel' : ''}" data-etab="${t.id}">${t.id === 'gear' && equipSlot ? SLOT_NAME[equipSlot] : t.label}</button>`).join('');
  setHtml(
    $('#page'),
    `<section class="skillhead"><h2>Equipment</h2><span class="dim">${ch.name}. Click a slot to see what you can wear there.</span></section>
    <div class="equipwrap"><div class="slotgrid">${grid}</div>
    <div><div class="tabs">${tabs}</div><section class="menupanel">${equipPanel(ch)}</section>${statsPanel(ch)}</div></div>`,
  );
}

/** The title screen (D47): the three save slots. */
function titleHtml(): string {
  let last = 0;
  try {
    last = Number(localStorage.getItem(`${SAVE_BASE}-last`)) || 0;
  } catch {
    /* storage unavailable */
  }
  const cards = slotInfo
    .map((info, i) => {
      const n = i + 1;
      if (info === 'empty')
        return `<article class="slotcard empty"><h3>Slot ${n}</h3><p class="dim">Empty.</p><p><button data-slot-play="${n}">New game</button> <button data-slot-import="${n}">Import a save</button></p></article>`;
      if (info === 'bad')
        return `<article class="slotcard"><h3>Slot ${n}</h3><p class="dim">This save could not be read. It is left untouched until you erase it.</p><p><button data-slot-delete="${n}">Erase</button></p></article>`;
      const chars = info.characters.map((c) => `<li><b>${c.name}</b> <small>combat level ${c.combatLevel}</small></li>`).join('');
      return `<article class="slotcard${n === last ? ' last' : ''}"><h3>Slot ${n}${n === last ? ' <span class="chip">Last played</span>' : ''}</h3>
        <ul class="slotchars">${chars}</ul>
        <p class="dim small">Played ${formatDuration(info.activeMs / 1000)} · ${info.coins} coins · saved ${new Date(info.savedMs).toLocaleString()}</p>
        <p><button data-slot-play="${n}">Continue</button> <button data-slot-export="${n}">Copy save</button> <button data-slot-delete="${n}">Erase</button></p></article>`;
    })
    .join('');
  return `<section class="titlescreen"><h2>${GAME_NAME}</h2><p class="dim">An idle adventure. Choose a save to play.</p><div class="slots">${cards}</div>
    <p class="dim small">Saves are kept in this browser. Copy a save to keep a backup or to move it to another browser.</p></section>`;
}

function render(): void {
  document.body.classList.toggle('title', screen === 'title');
  if (screen === 'title') {
    $('#notice').textContent = notice;
    setHtml($('#page'), titleHtml());
    return;
  }
  const ch = state.characters.find((c) => c.id === selected)!;
  document.title = GAME_NAME;
  $('#title').textContent = GAME_NAME;
  $('#notice').textContent = notice;

  setHtml(
    $('#characters'),
    state.characters
      .map((c) => `<button data-char="${c.id}" class="charchip ${c.id === selected ? 'sel' : ''}"><i class="dot" data-cdot="${c.id}"></i><b>${c.name}</b> <small>CL ${combatLevel(c)}</small><span class="doing" data-cdoing="${c.id}"></span><span class="bar thin"><span data-cprog="${c.id}"></span></span></button>`)
      .join('') +
      (state.characters.length < characterSlots(state) ? `<button data-new-char>+ New character</button>` : ''),
  );

  for (const c of state.characters) {
    const doing = describeActivity(activityOf(c));
    put(`[data-cdoing="${c.id}"]`, (el) => (el.textContent = doing));
    put(`[data-cdot="${c.id}"]`, (el) => el.classList.toggle('idle', doing === 'Idle'));
    put(`[data-cprog="${c.id}"]`, (el) => (el.style.width = `${Math.round(100 * activityProgress(c))}%`));
  }
  renderModal();
  renderNav(ch);
  renderFly(ch);
  if (page === ADVENTURE_PAGE) renderAdventure(ch);
  else if (page === BANK_PAGE) renderBankPage();
  else if (page === EQUIPMENT_PAGE) renderEquipmentPage(ch);
  else if (page === SETTINGS_PAGE) renderSettingsPage();
  else if (page === GOALS_PAGE) renderGoalsPage();
  else if (page === SHOP_PAGE) renderShopPage();
  else if (page === STATS_PAGE) renderStatsPage();
  else if (PLANNED_SKILLS.some((x) => x.id === page)) renderPlannedPage(page);
  else renderSkillPage(ch, page);
  if (SKILLS.some((x) => x.id === page)) updateSkillPage(ch);

  // Levels and XP bars, filled in place every frame.
  for (const s of SKILLS) {
    const lvl = skillLevel(ch, s.id);
    const into = (ch.skillXp[s.id] ?? 0) - totalXpForLevel(lvl);
    put(`[data-xp="${s.id}"]`, (el) => (el.style.width = pct(into, xpToNext(lvl))));
    put(`[data-lvl="${s.id}"]`, (el) => (el.textContent = String(lvl)));
    put(`[data-xptext="${s.id}"]`, (el) => (el.textContent = `${Math.floor(into)} / ${Math.ceil(xpToNext(lvl))}`));
  }

  const nowMs = performance.now();
  for (const s of SKILLS) {
    const lvl = skillLevel(ch, s.id);
    const into = (ch.skillXp[s.id] ?? 0) - totalXpForLevel(lvl);
    const perHour = xpPerHour(samples[`${ch.id}:${s.id}`] ?? [], nowMs, XP_RATE_WINDOW_SECONDS * 1000);
    const eta = secondsToGo(xpToNext(lvl) - into, perHour);
    const next = nextMilestone(s.id, lvl);
    put(`[data-rate="${s.id}"]`, (el) => (el.textContent = perHour > 0 ? String(Math.round(perHour)) : 'none yet'));
    put(`[data-eta="${s.id}"]`, (el) => (el.textContent = eta === null ? 'not training' : formatDuration(eta)));
    put(`[data-nextunlock="${s.id}"]`, (el) => (el.textContent = next ? `Level ${next.level}` : 'none'));
  }
  put('[data-bankcount]', (el) => (el.textContent = `${bankUsed(state)} / ${bankSlots(state)}`));
  put('[data-savedago]', (el) => (el.textContent = `Saved ${Math.max(0, Math.round((Date.now() - lastSaveMs) / 1000))} s ago; the game saves every ${AUTOSAVE_SECONDS} s.`));
  toasts = toasts.filter((n) => nowMs - n.at < TOAST_SECONDS * 1000);
  setHtml($('#toasts'), toasts.map((n) => `<button class="toast ${n.kind}" data-page="${n.page}">${n.text}</button>`).join(''));
  setHtml($('#bell'), `Notices${unread ? ` <b>${unread}</b>` : ''}`);
  $('#bellmenu').hidden = !bellOpen;
  setHtml($('#bellmenu'), notes.length ? notes.map((n) => `<button class="note ${n.kind}" data-page="${n.page}">${n.text}</button>`).join('') : '<p class="dim">Nothing yet.</p>');
  $('#status').textContent = `${isActive() ? 'Active' : 'Idle'} · offline cap ${offlineCapHours(state)} h · saved ${Math.max(0, Math.round((Date.now() - lastSaveMs) / 1000))} s ago`;
}

addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') {
    if (confirmDialog) confirmDialog = null;
    else if (charDialog) charDialog = null;
    else if (itemOpen) itemOpen = null;
    else if (away) away = null;
    else bellOpen = false;
  }
  const typing = ev.target instanceof HTMLInputElement || ev.target instanceof HTMLSelectElement || ev.target instanceof HTMLTextAreaElement;
  // Number keys open pages (D29); on the Adventure page plain digits are abilities, so Alt+digit is the page key there.
  if (!typing && !ev.ctrlKey && !ev.metaKey && /^[1-9]$/.test(ev.key) && (ev.altKey || page !== ADVENTURE_PAGE) && SHORTCUT_PAGES[Number(ev.key) - 1]) {
    page = SHORTCUT_PAGES[Number(ev.key) - 1];
    ev.preventDefault();
    return;
  }
  if (!typing && !ev.altKey && page === ADVENTURE_PAGE && /^[1-9]$/.test(ev.key)) {
    const a = barAbilities(state, state.characters.find((c) => c.id === selected)!)[Number(ev.key) - 1];
    if (a) useAbility(state, selected, a.id, isActive());
  }
});

/** Hovering an item in the Equipment menu compares it with what the character wears (D78). The text is written straight into the page, so nothing is rebuilt under the pointer. */
document.addEventListener('mouseover', (ev) => {
  const tile = (ev.target as HTMLElement).closest<HTMLElement>('[data-hover-item]');
  const box = document.querySelector<HTMLElement>('[data-equip-detail]');
  const it = tile && ITEM_BY_ID[tile.dataset.hoverItem!];
  if (box && it?.equipment) box.innerHTML = compareText(state.characters.find((c) => c.id === selected)!, it);
});

document.addEventListener('change', (ev) => {
  const el = ev.target as HTMLSelectElement;
  if (el.id === 'set-prayer-view') {
    settings.prayerView = el.value === 'pills' ? 'pills' : 'list';
    saveSettings(settingsKey, settings);
    render();
  }
  if (el.id === 'set-sell-pct') {
    settings.sellWarnPercent = Math.max(0, Math.min(100, Math.round(Number(el.value) || 0)));
    saveSettings(settingsKey, settings);
    render();
  }
  if (el.id === 'bank-tag') settings.bankTag = el.value;
  if (el.id === 'bank-sort') settings.bankSort = el.value;
  if (el.id === 'bank-size' || el.id === 'set-bank-size') {
    settings.bankSize = bankSize(el.value).id;
    saveSettings(settingsKey, settings);
    render();
  }
  if (el.id === 'bank-tag' || el.id === 'bank-sort') saveSettings(settingsKey, settings);
});

document.addEventListener(
  'toggle',
  (ev) => {
    const el = ev.target as HTMLElement;
    if (el.id === 'dropdet') dropsOpen = (el as HTMLDetailsElement).open;
  },
  true,
);

document.addEventListener('input', (ev) => {
  const el = ev.target as HTMLInputElement;
  if (el.id === 'bank-search') bankSearch = el.value;
  if ((el.id === 'fly-range' || el.id === 'fly-num') && bankPick) {
    const v = Math.floor(Number(el.value));
    if (Number.isFinite(v) && el.value !== '') sellQty = Math.max(1, Math.min(bankCount(state, bankPick), v));
  }
  if (el.id === 'char-confirm') {
    const target_ = state.characters.find((c) => c.id === charDialog?.id);
    (document.getElementById('char-delete') as HTMLButtonElement).disabled = !target_ || el.value !== target_.name;
  }
  if (el.id === 'reset-word') (document.getElementById('reset') as HTMLButtonElement).disabled = el.value !== 'RESET';
});

document.addEventListener('click', (ev) => {
  const target = ev.target as HTMLElement;
  const t = target.closest<HTMLElement>('button') ?? target.closest<HTMLElement>('[data-info]') ?? target.closest<HTMLElement>('[data-pick]') ?? target; // a card is one button; clicks land on its children
  if (t.dataset.pick) {
    if (bankPick !== t.dataset.pick) sellQty = 1;
    bankPick = t.dataset.pick;
    flyOpen = true;
  }
  if (t.hasAttribute('data-fly-toggle')) flyOpen = !flyOpen;
  if (t.hasAttribute('data-fly-max') && bankPick) sellQty = bankCount(state, bankPick);
  if (t.hasAttribute('data-fly-sell') && bankPick) sellStack(bankPick, Math.max(1, Math.min(bankCount(state, bankPick), sellQty)));
  if (t.dataset.char) selected = t.dataset.char;
  if (t.hasAttribute('data-new-char')) {
    charDialog = { kind: 'create' };
  }
  if (t.dataset.renameChar) charDialog = { kind: 'rename', id: t.dataset.renameChar };
  if (t.dataset.deleteChar) charDialog = { kind: 'delete', id: t.dataset.deleteChar };
  if (t.id === 'char-save') {
    const name = (document.getElementById('char-name') as HTMLInputElement).value;
    const r = charDialog?.kind === 'create' ? createCharacter(state, name) : renameCharacter(state, t.dataset.id ?? '', name);
    notice = r.ok ? '' : `Could not save the name: ${r.reason}.`;
    if (r.ok) {
      if (charDialog?.kind === 'create') selected = state.characters[state.characters.length - 1].id;
      charDialog = null;
    }
  }
  if (t.id === 'char-delete') {
    const r = deleteCharacter(state, t.dataset.id ?? '', (document.getElementById('char-confirm') as HTMLInputElement).value);
    notice = r.ok ? 'Character deleted.' : `Could not delete: ${r.reason}.`;
    if (r.ok) {
      charDialog = null;
      if (!state.characters.some((c) => c.id === selected)) selected = state.characters[0].id;
    }
  }
  if (t.dataset.eat !== undefined) {
    const r = eat(state, selected);
    notice = r.ok ? '' : `Could not eat: ${r.reason}.`;
  }
  if (t.dataset.setFood !== undefined) setFood(state, selected, t.dataset.setFood || null);
  if (t.dataset.setFocus) setFocus(state, selected, t.dataset.setFocus);
  if (t.dataset.setAmmo) setAmmo(state, selected, t.dataset.setAmmo);
  if (t.dataset.setSpell) setSpell(state, selected, t.dataset.setSpell);
  if (t.dataset.buyGear) {
    const r = buyGear(state, t.dataset.buyGear);
    notice = r.ok ? `Bought ${ITEM_BY_ID[t.dataset.buyGear].name}.` : `Could not buy: ${r.reason}.`;
  }
  if (t.dataset.buy) {
    const u = UNLOCK_BY_ID[t.dataset.buy];
    const doBuy = (): void => {
      const r = buyUnlock(state, u.id);
      notice = r.ok ? `Bought ${u.name}.` : `Could not buy: ${r.reason}.`;
      save(); // a purchase is kept at once, not at the next autosave
    };
    if (!settings.confirms) doBuy();
    else askConfirm(`Buy ${u.name}?`, `${effectText(u)}. It costs ${unlockPrice(u, ownedCount(state, u.id))} coins.`, 'Buy', doBuy);
  }
  if (t.dataset.spot) {
    settings.groupTab[page] = t.dataset.spot;
    saveSettings(settingsKey, settings);
  }
  if (t.dataset.fuel !== undefined) setFuel(state, selected, t.dataset.fuel || null);
  if (t.dataset.metal) {
    settings.smithMetal = t.dataset.metal;
    saveSettings(settingsKey, settings);
  }
  if (t.dataset.info) itemOpen = t.dataset.info;
  if (t.dataset.sell) {
    sellStack(t.dataset.sell, t.dataset.qty === 'all' ? bankCount(state, t.dataset.sell) : Number(t.dataset.qty));
  }
  if (t.hasAttribute('data-confirm-ok')) {
    const c = confirmDialog;
    confirmDialog = null;
    c?.run();
    save();
  } else if (t.hasAttribute('data-close') || target.id === 'modal') {
    // a confirmation closes alone; the item card or dialog under it stays
    if (confirmDialog) confirmDialog = null;
    else {
      itemOpen = null;
      charDialog = null;
    }
  }
  if (t.hasAttribute('data-away-close')) away = null;
  if (t.hasAttribute('data-away-collect')) {
    for (const c of state.characters) collectLoot(state, c.id);
    away = null;
  }
  if (t.id === 'nav-toggle') navCollapsed = !navCollapsed;
  if (t.id === 'bell') {
    bellOpen = !bellOpen;
    if (bellOpen) unread = 0;
  } else if (!t.closest('#bellmenu') || t.dataset.page) bellOpen = false;
  if (t.dataset.prayerview) {
    settings.prayerView = t.dataset.prayerview === 'pills' ? 'pills' : 'list';
    saveSettings(settingsKey, settings);
  }
  if (t.hasAttribute('data-milestones')) milestonesOpen = !milestonesOpen;
  if (t.hasAttribute('data-goals-toggle')) goalsOpen = !goalsOpen;
  if (t.id === 'menu') leaveToTitle();
  if (t.dataset.slotPlay) enterSlot(Number(t.dataset.slotPlay));
  if (t.dataset.slotExport) {
    const text = localStorage.getItem(slotKey(SAVE_BASE, Number(t.dataset.slotExport)));
    if (text) navigator.clipboard?.writeText(text).then(() => (notice = 'Save copied.'));
  }
  if (t.dataset.slotImport) {
    const text = prompt('Paste a save string');
    if (text) {
      try {
        const imported = importString(text);
        localStorage.setItem(slotKey(SAVE_BASE, Number(t.dataset.slotImport)), serialize(imported));
        notice = `Imported into slot ${t.dataset.slotImport}.`;
      } catch (err) {
        notice = `Import failed: ${(err as Error).message}`;
      }
      refreshSlots();
    }
  }
  if (t.dataset.slotDelete) {
    const n = Number(t.dataset.slotDelete);
    if (prompt(`Erase slot ${n} for good? Type ERASE to confirm.`) === 'ERASE') {
      localStorage.removeItem(slotKey(SAVE_BASE, n));
      notice = `Slot ${n} erased.`;
      refreshSlots();
    }
  }
  if (t.id === 'save-now') save();
  if (t.id === 'set-toasts') settings.toasts = (t as HTMLInputElement).checked;
  if (t.id === 'set-confirms') settings.confirms = (t as HTMLInputElement).checked;
  if (t.id === 'set-toasts' || t.id === 'set-confirms') saveSettings(settingsKey, settings);
  if (t.id === 'reset' && (document.getElementById('reset-word') as HTMLInputElement | null)?.value === 'RESET') {
    const now = Date.now();
    state = newGame(now, now & 0x7fffffff);
    selected = state.characters[0].id;
    notes.length = 0;
    toasts = [];
    save();
    notice = 'Save reset.';
  }
  if (t.dataset.page) page = t.dataset.page;
  if (t.dataset.group) {
    if (closedGroups.has(t.dataset.group)) closedGroups.delete(t.dataset.group);
    else closedGroups.add(t.dataset.group);
  }
  if (t.dataset.slot) {
    const chosen = t.dataset.slot as EquipmentSlot;
    if (page === EQUIPMENT_PAGE) {
      // on the Equipment page a slot always opens its item menu (D78); the fight view keeps its toggle
      if (equipSlot !== chosen) {
        equipAttack = 'all';
        equipMetal = 'all';
      }
      equipSlot = chosen;
      equipTab = 'gear';
    } else equipSlot = equipSlot === chosen ? null : chosen;
  }
  if (t.dataset.etab) equipTab = t.dataset.etab as EquipTab;
  if (t.dataset.efilter) {
    const [key, val] = t.dataset.efilter.split(':');
    if (key === 'attack') equipAttack = val;
    else equipMetal = val;
  }
  if (t.dataset.tab) combatTab = t.dataset.tab;
  if (t.dataset.area && combatLevel(state.characters.find((c) => c.id === selected)!) >= (AREA_BY_ID[t.dataset.area]?.requiredCombatLevel ?? 1)) selectedArea = t.dataset.area;
  if (t.hasAttribute('data-back')) selectedArea = null;
  if (t.hasAttribute('data-picker')) pickerOpen = !pickerOpen;
  if (t.dataset.areainfo) {
    if (openInfo.has(t.dataset.areainfo)) openInfo.delete(t.dataset.areainfo);
    else openInfo.add(t.dataset.areainfo);
  }
  if (t.hasAttribute('data-collect')) collectLoot(state, selected);
  if (t.dataset.fight) {
    pickerOpen = false; // the area list folds away once an enemy is chosen (D20)
    selectedArea = areaOf(t.dataset.fight)?.id ?? selectedArea;
    const ch = state.characters.find((c) => c.id === selected)!;
    if (ch.combat?.monsterId === t.dataset.fight) {
      const id = selected;
      stopFightingThen(ch, () => stopAction(state, id));
    } else {
      const res = startFight(state, selected, t.dataset.fight); // switching enemy keeps the loot window
      if (!res.ok) notice = `Cannot fight: ${res.reason}.`;
    }
  }
  if (t.dataset.equip) {
    const r = equip(state, selected, t.dataset.equip);
    if (!r.ok) notice = `Cannot wear that: ${r.reason}.`;
  }
  if (t.dataset.unequip) unequip(state, selected, t.dataset.unequip);
  if (t.dataset.barSet !== undefined) {
    const [slotText, abId] = t.dataset.barSet.split(':');
    setAbilitySlot(state, selected, Number(slotText), abId || null);
  }
  if (t.dataset.plant) {
    const [i, item] = t.dataset.plant.split(':');
    const res = plantSeed(state, selected, Number(i), item);
    if (!res.ok) notice = `Cannot plant: ${res.reason}.`;
  }
  if (t.dataset.water !== undefined) waterPlot(state, Number(t.dataset.water));
  if (t.dataset.harvest !== undefined) {
    const res = harvestPlot(state, selected, Number(t.dataset.harvest));
    if (!res.ok) notice = `Cannot harvest: ${res.reason}.`;
  }
  if (t.dataset.prayer) {
    const ch = state.characters.find((c) => c.id === selected)!;
    const res = setPrayer(state, selected, t.dataset.prayer, !ch.prayers.includes(t.dataset.prayer));
    if (!res.ok) notice = `Cannot use that prayer: ${res.reason}.`;
  }
  if (t.dataset.offer) offerBones(state, selected, Number(t.dataset.offer));
  if (t.dataset.buyAbility) buyAbility(state, t.dataset.buyAbility);
  if (t.dataset.ability) useAbility(state, selected, t.dataset.ability, isActive());
  if (t.dataset.action && ACTION_BY_ID[t.dataset.action]) {
    const ch = state.characters.find((c) => c.id === selected)!;
    if (ch.action?.actionId === t.dataset.action) stopAction(state, selected);
    else {
      const id = selected;
      const action = t.dataset.action;
      stopFightingThen(ch, () => startAction(state, id, action)); // starting a skill ends a fight
    }
  }
  if (t.id === 'export') navigator.clipboard?.writeText(exportString(state)).then(() => (notice = 'Save copied.'));
  if (t.id === 'import') {
    const text = prompt('Paste a save string');
    if (text) {
      try {
        state = importString(text);
        selected = state.characters[0].id;
      } catch (err) {
        notice = `Import failed: ${(err as Error).message}`;
      }
    }
  }
  render();
});

let lastFrame = performance.now();
function frame(t: number): void {
  const dt = Math.min(t - lastFrame, 1000); // long gaps (hidden tab) are handled by catch-up below
  lastFrame = t;
  if (screen === 'title') {
    render();
    requestAnimationFrame(frame);
    return;
  }
  const now = Date.now();
  if (now - state.lastSeenMs > 5000) addEvents(catchUp(state, now).report.events); // tab was asleep
  addEvents(tick(state, dt, { active: isActive() }).events);
  sampleXp(state.characters.find((c) => c.id === selected)!);
  state.lastSeenMs = now;
  if (now - lastSaveMs > AUTOSAVE_SECONDS * 1000) {
    save();
    lastSaveMs = now;
  }
  render();
  requestAnimationFrame(frame);
}

if (devMode) import('./dev').then((m) => m.mountDevPanel(() => state, (s) => (state = s), () => selected));
addEventListener('beforeunload', save);
refreshSlots();
render();
requestAnimationFrame(frame);
