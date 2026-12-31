// Browser smoke test (D22): serves dist/ and drives the game in headless Chrome the way a player would.
// Fails on any page error, a missing font, horizontal scroll, or a flow that does not work. Run: npm run smoke (after npm run build)
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright-core';

const DIST = join(import.meta.dirname, '..', 'dist');
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2', '.map': 'application/json', '.txt': 'text/plain' };
const server = createServer(async (req, res) => {
  const asked = new URL(req.url ?? '/', 'http://x').pathname;
  const path = asked === '/' ? '/index.html' : asked;
  try {
    const body = await readFile(join(DIST, path));
    res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end('not found');
  }
});
await new Promise<void>((r) => server.listen(0, r));
const port = (server.address() as { port: number }).port;
const base = `http://localhost:${port}/`;

const failures: string[] = [];
let passed = 0;
const check = (name: string, ok: boolean, detail = ''): void => {
  if (ok) passed++;
  else failures.push(`${name}${detail ? `: ${detail}` : ''}`);
};

const chrome = process.env.CHROME_PATH ?? ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => existsSync(p));
const browser = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !page.url().endsWith('/nothing') && errors.push(m.text()));
  await page.goto(`${base}?dev`);
  await page.evaluate(() => localStorage.clear());
  const click = async (sel: string) => { await page.locator(sel).first().click(); await page.waitForTimeout(150); };
  const text = async (sel: string) => (await page.locator(sel).first().innerText()).trim();
  await page.reload();
  // the game opens on the title screen with three empty slots (D47)
  await page.waitForSelector('[data-slot-play="1"]');
  check('title: the game opens on three save slots and no game page', (await page.locator('.slotcard').count()) === 3 && (await page.locator('#nav .nav').count()) === 0);
  await click('[data-slot-play="1"]');
  await page.waitForSelector('#nav .nav');
  check('title: a new game in slot 1 opens the game with a Menu button', await page.locator('#menu').isVisible());


  // fonts are bundled and load
  await page.evaluate(() => document.fonts.ready);
  check('fonts: Cinzel and EB Garamond load from the bundle', await page.evaluate(() => document.fonts.check('700 20px Cinzel') && document.fonts.check('17px "EB Garamond"') && [...(document.fonts as unknown as Iterable<FontFace>)].some((f) => f.status === 'loaded')));

  // a skill: start, progress, the bank count goes up
  await click('button.nav[data-page="woodcutting"]');
  { const t = await page.locator('[data-card], .card.locked').allInnerTexts(); const j = t.join(' '); check('woodcutting: the page lists the five new trees after Willow, in level order', ['Willow Tree', 'Amberwood Tree', 'Duskwood Tree', 'Elderwood Tree', 'Prismwood Tree', 'Aetherbark Tree'].every((w, k, all) => j.includes(w) && (k === 0 || j.indexOf(w) > j.indexOf(all[k - 1]))) && !/Tier \d Tree/.test(j), j.slice(0, 200)); }
  await click('[data-card="chop_normal_tree"]');
  await page.waitForTimeout(3600);
  check('skill: a started action fills the bank', Number(await text('[data-bank="normal_logs"]')) >= 1);
  check('skill page: shows XP per hour, time to next level and the next unlock', (await text('.skillhead')).includes('XP per hour') && (await text('.skillhead')).includes('Next unlock'));
  await click('[data-milestones]');
  check('skill page: the milestone list opens', (await page.locator('.milestones li').count()) >= 2);

  // toasts: level up the skill with the developer panel
  await click('#dev-tab');
  await page.selectOption('#dev-skill', 'woodcutting');
  await page.fill('#dev-level', '1');
  await click('#dev-set-level');
  await page.fill('#dev-xp', '75');
  await click('#dev-add-xp');
  await page.waitForTimeout(3600);
  check('notices: a level-up appears in the bell menu', (await page.locator('#bell b').count()) === 1);
  await click('#bell');
  check('notices: the bell menu lists it', (await text('#bellmenu')).includes('Woodcutting level'));
  check('notices: a row of the bell menu is readable, its text colour differs from its background', await page.evaluate(() => { const e = document.querySelector('#bellmenu .note') as HTMLElement; const c = getComputedStyle(e); return c.color !== c.backgroundColor && c.color !== 'rgba(0, 0, 0, 0)'; }));

  // equipment and combat
  await page.fill('#dev-qty', '5');
  await page.selectOption('#dev-item', 'bronze_sword');
  await click('#dev-give');
  await click('#dev-tab');
  await click('button.nav[data-page="equipment"]');
  await click('[data-slot="weapon"]');
  await click('button[data-equip="bronze_sword"]');
  check('equipment: the sword is worn', (await text('.slotcell.filled')).includes('Bronze Sword'));
  {
    // D78: the Equipment page is one menu with tabs; a slot opens its item menu as icon tiles
    check('equipment menu: tabs for the slot, Food, Training, Ability bar and Arrows and spells, the slot tab named after the slot', (await page.locator('.tabs [data-etab]').count()) === 5 && /Weapon/.test(await text('.tabs [data-etab="gear"]')));
    check('equipment menu: the worn sword is a Worn tile, with Remove', (await page.locator('.itile.worn').count()) === 1 && (await page.locator('button[data-unequip="weapon"]').count()) === 1);
    await page.locator('.itile.worn').first().hover();
    check('equipment menu: hovering a tile writes the comparison into the detail box', /You are wearing this/.test(await text('[data-equip-detail]')));
    await click('[data-etab="food"]');
    check('equipment menu: the Food tab shows the food panel and hides the item tiles', (await page.locator('.itile').count()) === 0 && (await page.locator('text=Auto-eat is sold in the Shop.').count()) === 1);
    await click('[data-etab="training"]');
    check('equipment menu: the Training tab shows the training choice', (await page.locator('.menupanel [data-set-focus]').count()) >= 1 && (await page.locator('.menupanel .itile').count()) === 0);
    await click('[data-etab="ability"]');
    check('equipment menu: the Ability bar tab shows the bar editor', (await page.locator('.menupanel [data-bar-set]').count()) >= 1);
    await click('[data-slot="weapon"]');
    check('equipment menu: a slot click returns to its item menu', (await page.locator('.menupanel .itile').count()) >= 1 && /Weapon/.test(await text('.tabs .sel')));
  }
  await click('button.nav[data-page="adventure"]');
  await click('[data-area="sunlit_commons"]');
  await click('[data-fight="chicken"]');
  await page.waitForTimeout(4500);
  check('combat: the fight log has lines', (await page.locator('#log li').count()) >= 2);
  // D108: every bar carries its own value, inside the bar, one bar to a line
  check('fight view: your three bars read HP, Prayer and Attack, each with its value inside it', /^HP \d+ \/ \d+$/.test(await text('.herobars .statbar.hp .val'))
    && /^Prayer \d+ \/ \d+$/.test(await text('.herobars .statbar.prayer .val')) && /^Attack \d+\.\d s$/.test(await text('.herobars .statbar.atk .val')),
    `${await text('.herobars .statbar.hp .val')} | ${await text('.herobars .statbar.prayer .val')} | ${await text('.herobars .statbar.atk .val')}`);
  check('fight view: the monster has the same two bars with their values inside', /^HP \d+ \/ \d+$/.test(await text('.fighter.foe .statbar.hp .val')) && /^Attack \d+\.\d s$/.test(await text('.fighter.foe .statbar.atk .val')));
  check('fight view: the prayer bar is on screen with no prayer switched on', await page.locator('.herobars .statbar.prayer').isVisible() && (await page.locator('.prayerbox .boxhead .bar').count()) === 0);
  check('fight view: a bar is wide enough to read and the hero bars span the box', (await page.evaluate(() => {
    const hp = document.querySelector('.herobars .statbar.hp') as HTMLElement | null;
    const box = document.querySelector('.fighter.hero') as HTMLElement | null;
    return hp && box ? hp.getBoundingClientRect().width / box.getBoundingClientRect().width : 0;
  })) > 0.8);
  check('weakness: the fight view names the chicken\'s weakness and the kind of the worn sword (D72)', /Weak to\s*Slashing/.test(await text('.fighter.foe')) && /Your attack/.test(await text('.fighter.foe')), (await text('.fighter.foe')).slice(0, 300));
  check('ability bar: a new character has only Power Strike (Second Wind needs Attack 5), on key 1', (await page.locator('.abilitybar button[data-ability]').count()) === 1);
  await page.keyboard.press('1');
  await page.waitForTimeout(300);
  check('ability bar: the key 1 uses Power Strike', (await text('#log')).includes('You use Power Strike'));
  await page.waitForSelector('[data-collect]:not([disabled])', { timeout: 40_000 }); // a kill needs a hit, which is random
  page.once('dialog', (d) => d.dismiss());
  await click('[data-collect]');

  // ranged: a bow needs arrows, and the page says how many attacks they pay for
  await click('#dev-tab');
  await page.fill('#dev-qty', '1');
  await page.selectOption('#dev-item', 'shortbow');
  await click('#dev-give');
  await page.fill('#dev-qty', '30');
  await page.selectOption('#dev-item', 'bronze_arrow');
  await click('#dev-give');
  await click('#dev-tab');
  await page.locator('button.nav[data-page="equipment"]').first().dispatchEvent('click');
  await page.waitForTimeout(150);
  if (!(await page.locator('button[data-equip="shortbow"]').count())) await click('[data-slot="weapon"]');
  await click('button[data-equip="shortbow"]');
  await click('[data-etab="supplies"]');
  check('ranged: the Equipment page offers arrows and spells and shows the attacks the arrows pay for', (await text('#page')).includes('Arrows and spells') && /arrows for \d+ attacks?/.test(await text('#page')) && (await page.locator('[data-set-spell]').count()) === 4);
  await page.locator('button.nav[data-page="adventure"]').first().dispatchEvent('click');
  await page.waitForTimeout(300);
  check('ranged: the fight view shows the supplies row', /Supplies\s*arrows for \d+ attacks?/.test(await text('.heroright')));
  await page.locator('button.nav[data-page="shop"]').first().dispatchEvent('click');
  await page.waitForTimeout(150);
  check('shop: the Gear section sells a bow, a staff and arrows', (await page.locator('[data-buy-gear]').count()) === 3);
  await page.locator('button.nav[data-page="adventure"]').first().dispatchEvent('click');
  await page.waitForTimeout(300);
  check('training: the fight view offers Ranged and Defence or one of them, with the current choice disabled', (await page.locator('[data-set-focus]').count()) === 3 && (await page.locator('[data-set-focus="all"][disabled]').count()) === 1);
  await click('[data-set-focus="defence"]');
  check('training: choosing Defence only disables that button', (await page.locator('[data-set-focus="defence"][disabled]').count()) === 1 && (await page.locator('[data-set-focus="all"][disabled]').count()) === 0);

  // Prayer in the fight window (D68)
  check('fight view: Training and Prayer are inside the hero window', (await page.locator('.fighter.hero .heroextra [data-set-focus]').count()) === 3 && (await page.locator('.fighter.hero .heroextra .pill').count()) >= 1);
  const pill = page.locator('.heroextra .pill:not(.lock)').first();
  await pill.dispatchEvent('click');
  await page.waitForTimeout(200);
  check('fight view: a prayer pill switches the prayer on', (await page.locator('.heroextra .pill.on').count()) === 1 && /Prayer is on|:/.test(await text('.prayernote')));
  await page.locator('.heroextra .pill.on').first().dispatchEvent('click');
  await page.waitForTimeout(200);
  check('fight view: the same pill switches it off again', (await page.locator('.heroextra .pill.on').count()) === 0 && /No prayer is on/.test(await text('.prayernote')));

  // settings
  await click('button.nav[data-page="settings"]');
  check('settings: reset stays locked until RESET is typed', await page.locator('#reset').isDisabled());
  await page.fill('#reset-word', 'RESET');
  check('settings: typing RESET unlocks the reset button', await page.locator('#reset').isEnabled());

  // Smithing by metal
  await click('button.nav[data-page="crafting"]');
  { const tabs = await page.locator('.metaltabs button').allInnerTexts(); check('crafting: tabs Planks, Materials and Cloth, opening on Planks', tabs.join().replace(/\s+/g, '') === 'Planks,Materials,Cloth' && /Plank/.test(await text('.grid')) && !/Leather/.test(await text('.grid')), tabs.join()); }
  { const j = (await page.locator('[data-card], .card.locked').allInnerTexts()).join(' '); check('crafting: the Planks tab has a Plank for each of the eight woods, the later ones locked', /Oak Plank/.test(j) && /Willow Plank/.test(j) && /Aetherbark Plank/.test(j) && (await page.locator('.card.locked').count()) >= 5, j.slice(0, 160)); }
  await click('[data-spot="materials"]');
  check('crafting: the Materials tab has Leather and the silver items and no plank', /Leather/.test(await text('.grid')) && /Silver Ring/.test(await text('.grid')) && !/Plank/.test(await text('.grid')));
  await click('[data-spot="cloth"]');
  check('crafting: the Cloth tab says nothing is there yet', /Nothing here yet/.test(await text('.grid')));
  await click('[data-spot="planks"]');
  check('locked cards: a locked Crafting card names the item instead of saying Locked, with its level and XP', (await page.locator('.card.locked').first().innerText()).includes('Plank') && !/Locked/.test(await page.locator('.card.locked').first().innerText()) && /Level \d+/.test(await page.locator('.card.locked').first().innerText()) && /XP/.test(await page.locator('.card.locked').first().innerText()));
  await click('button.nav[data-page="smithing"]');
  const cardsOf = async () => (await page.locator('[data-card], .card.locked').allInnerTexts()).join(' ');
  check('smithing: the bronze tab shows no iron or steel items', !/Iron |Steel /.test(await cardsOf()) && (await page.locator('[data-metal]').count()) === 10);
  await click('[data-metal="steel"]');
  check('smithing: the steel tab shows steel only', /Steel/.test(await text('.grid')) && !/Bronze|Iron/.test(await text('.grid')), await text('.grid'));
  await click('[data-metal="mithril"]');
  check('smithing: the mithril tab shows its bar and gear only', /Mithril Bar/.test(await text('.grid')) && /Mithril Body/.test(await text('.grid')) && !/Steel|Adamantite/.test(await text('.grid')), await text('.grid'));
  await click('[data-metal="adamantite"]');
  check('smithing: the adamantite tab shows its bar and gear only', /Adamantite Bar/.test(await text('.grid')) && /Adamantite Body/.test(await text('.grid')) && !/Mithril|Oricalcum/.test(await text('.grid')), await text('.grid'));
  await click('[data-metal="titanite"]');
  check('smithing: the Titanite tab shows its bar and gear only', /Titanite Bar/.test(await text('.grid')) && /Titanite Sword/.test(await text('.grid')) && !/Steel|Cinderite|Oricalcum/.test(await text('.grid')), await text('.grid'));
  await click('[data-metal="bronze"]');

  // Characters (D35): a dialog, not a prompt box
  await page.keyboard.press('5');
  await page.waitForTimeout(200);
  check('characters: Settings lists characters, delete is disabled for the only one', (await page.locator('[data-rename-char]').count()) === 1 && (await page.locator('[data-delete-char][disabled]').count()) === 1);
  await click('[data-rename-char]');
  await page.fill('#char-name', 'Smoke Hero');
  await click('#char-save');
  check('characters: renaming through the dialog works', (await page.locator('.charchip b').first().textContent()) === 'Smoke Hero');
  // Food (D34)
  await page.keyboard.press('2');
  await page.waitForTimeout(200);
  await click('[data-etab="food"]');
  check('food: the Equipment page has the food panel', (await page.locator('text=Auto-eat is sold in the Shop.').count()) === 1);
  // Statistics (D40)
  await page.keyboard.press('7');
  await page.waitForTimeout(200);
  check('stats: key 7 opens the Statistics page with the totals', (await page.locator('h2:text("Statistics")').count()) === 1 && (await page.locator('text=Actions finished').count()) === 1);
  // Shop
  await page.keyboard.press('6');
  await page.waitForTimeout(200);
  check('shop: key 6 opens the Shop with every row and a disabled Buy', (await page.locator('[data-shoprow]:not([data-shoprow^="gear:"])').count()) === 5 && (await page.locator('[data-buy][disabled]').count()) >= 1);
  check('shop: the upgrades are cards and the Bank slot icon is the Buy button with a plus badge', (await page.locator('.shopcard').count()) >= 7 && (await page.locator('button.shopbuy[data-buy="bank_slot"] .plusbadge').count()) === 1);
  check('shop (D104): a Restful Sleep row that needs Longer Rest first', /Restful Sleep/.test(await text('[data-shoprow="restful"]')) && /\+5% of the offline rate/.test(await text('[data-shoprow="restful"]')) && /Longer Rest/.test(await text('[data-shoprow="restful"]')));
  check('shop: one Longer Rest row, +2 offline hours, bought 0 of 4, and no Longer Rest I or II', /Longer Rest/.test(await text('[data-shoprow="rest"]')) && /\+2 offline hours · bought 0 of 4/.test(await text('[data-shoprow="rest"]')) && !/Rest I\b|Rest II/.test(await text('#page')), await text('[data-shoprow="rest"]'));

  // Goals page
  await click('button.nav[data-page="goals"]');
  check('goals: the page lists the goals', (await page.locator('[data-goal]').count()) >= 10 && (await text('#page')).includes('Reached'));

  await click('[data-goals-toggle]');
  check('goals: the list folds away and shows the count, and the Reached total stays', (await page.locator('[data-goal]').count()) === 0 && /goals, folded/.test(await text('#page')) && /Reached/.test(await text('#page')));
  await click('[data-goals-toggle]');
  check('goals: unfolding brings the list back', (await page.locator('[data-goal]').count()) >= 10);

  // Keys
  await click('button.nav[data-page="goals"]');
  await page.keyboard.press('1');
  await page.waitForTimeout(200);
  check('keys: 1 opens the Bank', (await page.locator('#bank-search').count()) === 1);
  await page.keyboard.press('4');
  await page.waitForTimeout(200);
  check('keys: 4 opens Adventure, where plain digits are abilities', (await page.locator('.abilitybar, .areas').count()) >= 1);
  await page.keyboard.press('Alt+1');
  await page.waitForTimeout(200);
  check('keys: Alt+1 opens the Bank from Adventure', (await page.locator('#bank-search').count()) === 1);
  await page.keyboard.press('Tab');
  check('keys: Tab moves focus to a control', await page.evaluate(() => document.activeElement !== document.body));

  // Bank tools and selling
  await click('button.nav[data-page="bank"]');
  await page.fill('#bank-search', 'logs');
  await page.waitForTimeout(200);
  const shown = await page.locator('#bank-grid .tile .name').allInnerTexts();
  check('bank: the search box narrows the list', shown.length >= 1 && shown.every((n) => n.toLowerCase().includes('logs')), shown.join());
  await page.fill('#bank-search', '');
  {
    // D77: small tiles by default (8 per row, 32 px icons), the old size on request, and the choice is on the Settings page too
    const cols = () => page.locator('#bank-grid').evaluate((g) => getComputedStyle(g).gridTemplateColumns.split(' ').length);
    const iconW = () => page.locator('#bank-grid .tile img.icon').first().evaluate((i) => (i as HTMLImageElement).width);
    await page.waitForSelector('#bank-grid .tile img.icon'); await page.waitForTimeout(250);
    check('bank: icons start medium, six tiles to a row with 44 px icons', (await cols()) === 6 && (await iconW()) === 44 && (await page.locator('#bank-size').inputValue()) === 'medium');
    await page.selectOption('#bank-size', 'large'); await page.waitForTimeout(150);
    check('bank: the Large icon size is the old look, four tiles to a row with 56 px icons', (await cols()) === 4 && (await iconW()) === 56);
    await click('button.nav[data-page="settings"]');
    check('settings: the Bank icon size is here too and shows the same choice', (await page.locator('#set-bank-size').inputValue()) === 'large');
    await page.selectOption('#set-bank-size', 'small'); await page.waitForTimeout(100);
    await click('button.nav[data-page="bank"]');
    check('bank: the size chosen in Settings is applied', (await cols()) === 8 && (await page.locator('#bank-size').inputValue()) === 'small');
  }
  await click('#dev-tab'); await page.fill('#dev-qty', '100'); await page.selectOption('#dev-item', 'normal_logs'); await click('#dev-give'); await click('#dev-tab');
  { // D101: the skill sort and the from: search
    await page.selectOption('#bank-sort', 'skill');
    await page.waitForTimeout(150);
    check('bank (D101): the sort dropdown offers the skill that uses an item', (await page.locator('#bank-sort option[value="skill"]').count()) === 1 && (await page.locator('#bank-grid .tile').count()) > 1);
    await page.fill('#bank-search', 'from:chicken');
    await page.waitForTimeout(200);
    const some = await page.locator('#bank-grid .tile').count();
    await page.fill('#bank-search', 'from:zzzznothing');
    await page.waitForTimeout(200);
    check('bank (D101): from: narrows the Bank to what that monster drops, and an unknown name shows nothing', some > 0 && (await page.locator('#bank-grid .tile').count()) === 0, String(some));
    await page.fill('#bank-search', '');
    await page.waitForTimeout(200);
  }
  await page.selectOption('#bank-sort', 'name');
  await click('.tile[data-pick="normal_logs"]');
  await page.fill('#fly-num', '1');
  await page.waitForTimeout(150);
  await click('[data-fly-sell]');
  check('bank: selling a small share of a stack sells at once and pays coins (D98)', (await text('#notice')).includes('Sold 1 Normal Logs for 2 coins'), await text('#notice'));
  {
    // D80: the Bank's fly-in panel with a slider, an exact amount box and Max
    await click('#dev-tab'); await page.fill('#dev-qty', '684'); await page.selectOption('#dev-item', 'raw_rat_meat'); await click('#dev-give');
    await page.fill('#dev-qty', '1'); await page.selectOption('#dev-item', 'iron_dagger'); await click('#dev-give'); await click('#dev-tab');
    await click('button.nav[data-page="bank"]');
    check('bank tiles: no stat text and no Wear button inside a tile, so every tile has the standard size', (await page.locator('#bank-grid .tile button').count()) === 0 && !/damage \+/.test(await text('#bank-grid')));
    await click('.tile[data-pick="raw_rat_meat"]');
    check('fly-in: picking a tile opens the panel with the facts, the tile marked, and no pop-up', (await page.locator('#fly').isVisible()) && /Raw Rat Meat/.test(await text('#fly')) && /Comes from/.test(await text('#fly')) && /Used for/.test(await text('#fly')) && (await page.locator('.tile.picked').count()) === 1 && (await page.locator('#modal').isHidden()));
    check('fly-in: the slider runs from 1 to everything in the Bank and starts at 1', (await page.locator('#fly-range').getAttribute('max')) === '684' && (await page.locator('#fly-range').getAttribute('min')) === '1' && (await page.locator('#fly-num').inputValue()) === '1');
    await page.fill('#fly-num', '500');
    await page.waitForTimeout(150);
    check('fly-in: typing an exact amount moves the slider and the Sell button', (await page.locator('#fly-range').inputValue()) === '500' && (await text('[data-fly-sell]')) === 'Sell 500 for 1,500 coins');
    await page.locator('#fly-num').blur();
    await page.locator('#fly-range').evaluate((r) => { (r as HTMLInputElement).value = '250'; r.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.waitForTimeout(150);
    check('fly-in: moving the slider changes the amount box', (await page.locator('#fly-num').inputValue()) === '250' && (await text('[data-fly-sell]')) === 'Sell 250 for 750 coins');
    await click('[data-fly-max]');
    check('fly-in: Max sets everything', (await page.locator('#fly-num').inputValue()) === '684' && (await page.locator('#fly-range').inputValue()) === '684');
    await page.fill('#fly-num', '9999');
    await page.waitForTimeout(150);
    check('fly-in: an amount above what you own is held at the total', (await text('[data-fly-sell]')) === 'Sell 684 for 2,052 coins');
    await click('#fly [data-fly-toggle]');
    check('fly-in: folding leaves only the edge tab and gives the grid its room back', (await page.locator('#fly .flytab').count()) === 1 && (await page.locator('#fly-range').count()) === 0 && (await page.evaluate(() => document.body.classList.contains('fly-tab'))));
    await click('#fly .flytab');
    check('fly-in: the tab opens it again', (await page.locator('#fly-range').count()) === 1);
    await click('.tile[data-pick="iron_dagger"]');
    check('fly-in: another item switches the panel and resets the amount; equipment shows what it gives and a Wear button', /Iron Dagger/.test(await text('#fly')) && /Gives/.test(await text('#fly')) && (await page.locator('#fly button[data-equip="iron_dagger"]').count()) === 1 && (await page.locator('#fly-num').inputValue()) === '1');
    await click('.tile[data-pick="raw_rat_meat"]');
    await page.fill('#fly-num', '84');
    await page.waitForTimeout(150);
    check('fly-in (D98): a sale under the share has no question waiting', (await page.locator('#confirm-ok').count()) === 0);
    await page.fill('#fly-num', '171');
    await page.waitForTimeout(150);
    page.once('dialog', (d) => d.dismiss());
    await click('[data-fly-sell]');
    check('fly-in (D98): selling a quarter of the stack or more asks in the game and names the share', (await page.locator('#confirm-ok').count()) === 1 && /25% of the 684 you have/.test(await text('#modal')), await text('#modal'));
    await click('#confirm-ok');
    check('fly-in: after the sale the panel shows what is left', (await text('#notice')).includes('Sold 171 Raw Rat Meat for 513 coins') && (await text('[data-fly-count]')) === '513', await text('#notice'));
  }
  {
    // D79: a question is asked inside the game page, never with the browser's confirm box (which an antivirus can block)
    let browserBoxes = 0;
    const count = () => { browserBoxes++; };
    page.on('dialog', (d) => { count(); d.dismiss(); });
    await click('#dev-tab'); await page.fill('#dev-qty', '1'); await page.selectOption('#dev-item', 'oricalcum_bar'); await click('#dev-give'); await click('#dev-tab');
    await click('button.nav[data-page="bank"]');
    await click('.tile[data-pick="oricalcum_bar"]');
    await click('[data-fly-max]');
    await click('[data-fly-sell]');
    check('confirm: selling the only one you have asks in the game, with Sell and Cancel, and nothing was sold yet', (await page.locator('#modal #confirm-ok').count()) === 1 && /Sell 1 Oricalcum Bar/.test(await text('#modal')) && (await page.locator('.tile[data-pick="oricalcum_bar"]').count()) === 1);
    await click('#modal [data-close]');
    check('confirm: Cancel closes only the question, the fly-in stays and nothing was sold', (await page.locator('#confirm-ok').count()) === 0 && (await page.locator('#fly [data-fly-sell]').count()) === 1);
    await click('[data-fly-sell]');
    await click('#confirm-ok');
    check('confirm: OK sells, saves at once and shows the notice; the browser showed no box at all', (await text('#notice')).includes('Sold 1 Oricalcum Bar for 120 coins') && browserBoxes === 0 && (await page.evaluate(() => Object.keys(localStorage).some((k) => localStorage.getItem(k)!.length > 100))), `${browserBoxes} browser boxes`);
    page.removeAllListeners('dialog');
    await page.keyboard.press('Escape');
  }
  {
    // D98: the share can be changed or turned off in Settings
    await click('button.nav[data-page="settings"]');
    check('settings (D98): the share box starts at 25', (await page.locator('#set-sell-pct').inputValue()) === '25');
    await page.fill('#set-sell-pct', '0');
    await page.locator('#set-sell-pct').dispatchEvent('change');
    await page.waitForTimeout(150);
    await click('button.nav[data-page="bank"]');
    await click('.tile[data-pick="raw_rat_meat"]');
    await click('[data-fly-max]');
    await click('[data-fly-sell]');
    check('settings (D98): with the share at 0 even selling a whole stack never asks', (await page.locator('#confirm-ok').count()) === 0 && (await text('#notice')).includes('Sold 513 Raw Rat Meat'), await text('#notice'));
    await click('button.nav[data-page="settings"]');
    await page.fill('#set-sell-pct', '25');
    await page.locator('#set-sell-pct').dispatchEvent('change');
    await page.waitForTimeout(150);
  }

  {
    // D85: the Bank panel groups many sources, and the Equipment page has a food and an arrows cell
    await click('button.nav[data-page="bank"]');
    await click('.tile[data-pick="coins"]');
    const grouped = await page.locator('#fly details.srcgroup').count();
    const monsters = page.locator('#fly details.srcgroup', { hasText: 'Monsters' });
    check('fly-in: an item with many sources lists them under expandable lines, one of them Monsters, closed until clicked', grouped >= 1 && (await monsters.count()) === 1 && (await monsters.getAttribute('open')) === null);
    await monsters.locator('summary').click();
    check('fly-in: opening the Monsters line shows its sources', (await monsters.getAttribute('open')) !== null && /\(\d/.test(await monsters.innerText()));
    await click('button.nav[data-page="equipment"]');
    check('equipment: a Food cell and an Arrows cell sit beside the head and the amulet', (await page.locator('.slotgrid [data-extra="food"]').count()) === 1 && (await page.locator('.slotgrid [data-extra="ammo"]').count()) === 1);
    await click('.slotgrid [data-extra="ammo"]');
    check('equipment: the Arrows cell opens the Arrows and spells tab', /Arrows|arrows/.test(await text('.menupanel')) && (await page.locator('.tabs .sel').innerText()).includes('Arrows'));
    await click('.slotgrid [data-extra="food"]');
    check('equipment: the Food cell opens the Food tab', (await page.locator('.tabs .sel').innerText()).includes('Food'));
  }
  // item card from the Bank, character chips
  await click('button.nav[data-page="bank"]');
  await click('.tile[data-pick]');
  check('fly-in: any Bank tile opens it with sources and uses', (await text('#fly')).includes('Comes from') && (await text('#fly')).includes('Used for'));
  await click('button.nav[data-page="equipment"]');
  check('fly-in: it goes away when the page changes', await page.locator('#fly').isHidden());
  check('chips: the header shows what the character is doing', (await text('.charchip .doing')).length > 3);

  // away report: leave, pretend three hours passed, come back
  await page.goto(`${base}nothing`);
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => k.startsWith('oathbound-save') && !k.endsWith('-settings') && !k.endsWith('-last'))!;
    const s = JSON.parse(localStorage.getItem(key)!);
    s.lastSeenMs -= 3 * 3600 * 1000;
    localStorage.setItem(key, JSON.stringify(s));
  });
  await page.goto(`${base}?dev`);
  await page.waitForSelector('[data-slot-play="1"]');
  check('title: slot 1 now shows its character and a Continue button', (await text('.slotcard')).includes('Continue'));
  await click('[data-slot-play="1"]');
  await page.waitForSelector('#modal:not([hidden])');
  check('away: the report opens after a long absence and names what the character was doing', (await text('#modal')).includes('While you were away') && (await text('#modal')).includes('was:'));
  await click('[data-away-collect]');
  check('away: collect and close shuts the dialog', await page.locator('#modal').isHidden());

  // layout: no horizontal scroll on the desktop pages
  for (const p of ['woodcutting', 'mining', 'smithing', 'adventure', 'bank', 'equipment', 'settings', 'attack']) {
    await click(`button.nav[data-page="${p}"]`);
    check(`layout: ${p} has no horizontal scroll`, await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  }
  await click('#menu');
  check('title: the Menu button saves and returns to the slots', (await page.locator('.slotcard').count()) === 3 && !(await page.locator('#nav').isVisible()));
  await click('[data-slot-play="2"]');
  await page.waitForSelector('#nav .nav');
  check('title: slot 2 starts its own fresh game while slot 1 is kept', await page.evaluate(() => Object.keys(localStorage).filter((k) => /^oathbound-save[^]*$/.test(k) && !k.endsWith('-settings') && !k.endsWith('-last')).length === 2));
  { // D99: the Equipment page says what each ability does
    await click('button.nav[data-page="equipment"]');
    await page.locator('[data-etab="ability"]').first().dispatchEvent('click');
    await page.waitForTimeout(250);
    const t = await text('#page');
    check('equipment (D99): the ability bar says what each ability does, its kind and its cooldown', /staggers the monster/.test(t) && /Offensive: arms your next attack/.test(t) && /Cooldown 30 seconds/.test(t) && /Defensive: works at once/.test(t) && /Cooldown 45 seconds/.test(t), t.slice(0, 200));
  }
  await click('button.nav[data-page="prayer"]');
  { const top = (sel: string) => page.evaluate((q) => document.querySelector(q)?.getBoundingClientRect().top ?? -1, sel); const h = [await top('[data-prayerpts]'), await top('[data-card="bury_bones"]'), await top('[data-prayerrow]')]; check('prayer: the order is the altar, then the Bury Bones card, then the prayers', h[0] > 0 && h[0] < h[1] && h[1] < h[2], h.join()); }
  check('prayer: the page has the altar, the Bury Bones card and every prayer', (await text('#page')).includes('Prayer points') && (await page.locator('[data-card="bury_bones"]').count()) === 1 && (await page.locator('[data-prayerrow]').count()) === 32);
  check('prayer: Offer Bones is a card of its own next to Bury Bones', (await page.locator('.grid [data-card="offer_bones"] [data-offer]').count()) === 2);
  await click('[data-prayerview="pills"]');
  check('prayer: the View button switches to pills, one per prayer that works, and the list is gone', (await page.locator('[data-prayerrow]').count()) === 0 && (await page.locator('#page .pill').count()) > 3 && /View: Pills/.test(await text('#page')));
  await click('#page .pill:not(.lock):not([disabled])');
  check('prayer: a pill on the page switches its prayer on', (await page.locator('#page .pill.on').count()) === 1);
  await click('#page .pill.on');
  await click('[data-prayerview="list"]');
  check('prayer: the View button switches back to the list of 32', (await page.locator('[data-prayerrow]').count()) === 32);
  await page.locator('button.nav[data-page="fishing"]').first().dispatchEvent('click'); await page.waitForTimeout(150);
  check('fishing: the page has four area tabs and starts on the Pond', (await page.locator('[data-spot]').count()) === 4 && /Carp/.test(await cardsOf()) && !/Trout/.test(await cardsOf()));
  await click('[data-spot="river"]');
  check('fishing: the River tab shows river fish only', /Trout/.test(await cardsOf()) && !/Carp/.test(await cardsOf()));
  await page.locator('button.nav[data-page="crafting"]').first().dispatchEvent('click'); await page.waitForTimeout(150);
  check('crafting: only the level 1 Plank shows on the opening Planks tab (the other planks are locked), no placeholder cards and no combat block', (await page.locator('[data-craft]').count()) === 0 && (await page.locator('[data-action]').count()) === 1 && /Plank/.test(await text('#page')) && !/Open Adventure|Your combat stats|undefined/.test(await text('#page')), (await text('#page')).slice(0, 200));
  await page.locator('button.nav[data-page="farming"]').first().dispatchEvent('click'); await page.waitForTimeout(150);
  check('farming: three empty plots that say there are no seeds, and no sign of a harvest', (await page.locator('[data-plot]').count()) === 3 && (await text('#page')).includes('No seeds in the Bank'));
  check('farming: no empty-tab message on a page without tabs', !/Nothing here yet/.test(await text('#page')));
  check('farming: no combat note, no Open Adventure button, no combat stats, no "undefined"', !/Open Adventure|Your combat stats|trained by fighting|undefined/i.test(await text('#page')), (await text('#page')).slice(0, 300));
  await page.locator('button.nav[data-page="cooking"]').first().dispatchEvent('click');
  await page.waitForTimeout(150);
  { const t = await cardsOf(); check('cooking: the page lists Tench (12) before Trout (15) before Eel (22) before Salmon (25)', t.indexOf('Tench') < t.indexOf('Trout') && t.indexOf('Trout') < t.indexOf('Eel') && t.indexOf('Eel') < t.indexOf('Salmon') && t.indexOf('Carp') < t.indexOf('Tench')); }
  check('cooking: tabs Fish and Meat, opening on Fish', (await page.locator('.metaltabs button').allInnerTexts()).join().replace(/\s+/g, '') === 'Fish,Meat');
  await click('[data-spot="meat"]');
  // D110: the fire, above the recipes
  check('cooking (D110): the fire offers no fuel and all eight logs, with No fuel chosen to begin with', (await page.locator('.fuelbox .fueltile').count()) === 9
    && /No fuel/.test(await text('.fuelbox')) && (await page.locator('.fuelbox .fueltile.on').first().innerText()).includes('No fuel'));
  await click('.fueltile[data-fuel="oak_logs"]');
  check('cooking (D110): choosing a log marks it and nothing else', (await page.locator('.fuelbox .fueltile.on').count()) === 1
    && (await page.locator('.fuelbox .fueltile.on').first().innerText()).includes('Oak'));
  await click('.fueltile[data-fuel=""]');
  check('cooking (D110): the fire can be put out again', (await page.locator('.fuelbox .fueltile.on').first().innerText()).includes('No fuel'));
  { const t = await cardsOf();
    check('cooking (D109): the Meat tab holds the three meats that drop, in level order', (await page.locator('[data-card], .card.locked').count()) === 3
      && t.indexOf('Rat Meat') >= 0 && t.indexOf('Rat Meat') < t.indexOf('Beef') && t.indexOf('Beef') < t.indexOf('Crab Meat'), t.replace(/\s+/g, ' ').slice(0, 160)); }
  await click('[data-spot="fish"]');
  await page.locator('button.nav[data-page="thieving"]').first().dispatchEvent('click'); await page.waitForTimeout(150);
  check('thieving: a card shows its chance to fail', (await text('[data-card="pickpocket_villager"]')).includes('% to fail'));
  check('no page errors during the run', errors.length === 0, errors.join(' | '));
} finally {
  await browser.close();
  server.close();
}
if (failures.length) {
  console.log(`SMOKE FAILED: ${failures.length} failed, ${passed} passed`);
  for (const f of failures) console.log(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`smoke: ${passed} checks passed`);
