# Backlog

Everything that is decided to come later, so no idea is lost. Nothing in this file is built. When an item is built it leaves this file and its reasoning goes to `DECISIONS.md`. P and Q numbers refer to the design proposals documents in the Project.

Progress is tracked on the Oathbound Realm board (a Kanban artifact in claude.ai: https://claude.ai/artifact/D3roa155s9KSNX9K6fZjCL); this file stays the full record.

Every entry has the same shape: a title with its references, **Open** (what is still to decide or do) and **Now** (what exists today).

## Order of work (designer)

1. Finish the current plan (done through Batch 10).
2. Balance tuning, and the boss and elite classification.
3. The first-run guide, as the very last action.
4. Promote `main`, only when the designer says so (P56).

## Balance tuning

Every new piece of content is one list item here, so the balance pass knows what to go back to. All numbers below are placeholders. Add a line whenever content is created; remove a line when it has been balanced.

- Gold: ore and bar values (15, 25), mining level 28 (D69); XP set by the pace (D95, D97)
- Adamantite and Oricalcum: levels 40 and 50, XP, seconds, ore and bar values, the seven gear pieces with their defence and sword damage multiples (D70)
- Leather: value 7, crafting XP 3, 2 s (D71)
- Daggers and maces for every metal: damage and speed ratios (0.75 and 1.25 times a sword), bar counts, smithing level, XP and values (D72)
- Weakness bonus 1.25 times damage, and which monster is weak to which attack type (D72)
- Titanite and Cinderite: levels 64 and 76, mining 5 s, ore and bar values (XP set by the pace, D95, D97), the nine gear pieces with their defence, damage and accuracy steps, smithing XP and seconds (D81)
- Trees Amberwood, Duskwood, Elderwood, Prismwood and Aetherbark: levels, seconds and XP copied from the matching ore, log values 13 to 35 (D82)
- Planks (eight woods): Crafting level, XP and time copied from the tree (D84, D97), two logs each, values double the logs
- Silver Ring, Silver Necklace and Silver Key: Crafting level 1, 10 XP, 2 s, one bar each, values 55 (D76)
- Monster attack types: every monster slashes for now (D93)
- Combat pace under the OSRS table (D94): monster XP not retuned yet (D90 removed the multiplier)
- Prayer and Runecrafting pace (D95): too few actions to reach level 99 in 220 to 250 h until their new content comes (see Economy)
- Smithing gear and Cooking XP after D97 (Carp 2 XP, Bronze Sword 6 XP): check how it feels in play

## Combat

- **Boss and elite classification (P35, Q12)**
  - Open: decide which monsters get a boss or elite tag.
  - Now: the framework exists; no monster is tagged.
- **Swamp Hydra as the progress boss (Q3, Q4)**
  - Open: make it the one progress boss and decide what beating it unlocks (a fifth area was floated).
  - Now: a normal monster.
- **Ability balance (Q5)**
  - Open: numbers, cooldowns and costs.
  - Now: the framework exists (D49); the values are placeholders.
- **Crafting recipes (D56, D64)**
  - Open: the real names, materials, levels and XP for the craftables, and the materials themselves; the skill is meant to make the early and middle bows, staves and arrows, while the best stay drop-only.
  - Now: Crafting has real recipes (Leather, the three silver items and the eight planks, D71, D76, D84) on three tabs (D86); no bow, staff or arrow can be crafted, and those come from drops and the Shop.
- **Growing spell damage (D55)**
  - Open: spell damage that rises with Magic level.
  - Now: weapons need a level since D91; the Magic level only unlocks stronger spells.
- **Ranged and Magic balance (D55)**
  - Open: measure with the simulator; arrow and rune costs.
  - Now: the style skill gets a full share of kill XP and may level too fast.
- **Advanced and utility spells (P44), special runes (P43)**
  - Open: everything beyond the basic elemental spells and the four element runes.
  - Now: four strike spells.
- **Prayers with no mechanic (D50)**
  - Open: Protect from Magic, Missiles and Melee, Protect Item, Rapid Restore, Retribution, Smite and Preserve.
  - Now: listed but cannot be switched on; the other 24 work. Every monster has an attack type since D93 (all Slashing), which the protection prayers will check.
- **More bone types and a prayer potion (D50, Q7)**
  - Open: bigger bones for more XP and points; a second way to refill prayer points.
  - Now: plain Bones only; they refill points first.

## Economy and items

- **More Prayer XP sources (designer, 2026-12-30)**
  - Open: new bones that give more XP (Big Bones, Hydra Bones, Giant Bones and others), and altars made with Crafting that give an XP multiplier; how altars work is still being thought through.
  - Now: only Bones exist, buried for Prayer XP or offered for points.
- **More runes (designer, 2026-12-30)**
  - Open: more runes and combination runes for the higher tiers.
  - Now: Runecrafting has actions up to level 14.

- **A Tier 8 and the levels above 76 (P51, D81)**
  - Open: ideas for Tier 8 (tree, ore, bar and gear); levels 77 to 99 have no content yet.
  - Now: none; every tier up to 7 is real (D70, D81, D82).
- **Boss-drop woods: Pale Sovereign and Eidolon Timber**
  - Open: the designer noted these two as possible boss drops (not trees you can chop); which boss drops which, and what they are used for.
  - Now: not built; only a note.
- **Which items are unique (D92)**
  - Open: mark the special boss drops as unique when they exist.
  - Now: the unique mark exists and blocks selling; no item has it.
- **Bank tools (P52)**
  - Open: nothing asked for; a new ask opens a new entry.
  - Now: a slot limit (more slots bought in the Shop), selling, search by name or `from:` a monster or area, five sorts including the skill that uses an item, a tag filter, three tile sizes and the fly-in panel (D77, D80, D101).
- **Items with no use yet**
  - Open: what the Tomb key, Seed pouch and charms do.
  - Now: items only.
- **Cloth and Meat recipes (D86)**
  - Open: cloth recipes (from Tattered Cloth) and meat cooking recipes, as the designer defines them; each action gets `group: 'cloth'` or `'meat'`.
  - Now: the Crafting Cloth tab and the Cooking Meat tab exist and are empty.
- **Farming (D54, P41)**
  - Open: seeds and their sources, more plots, a watering can.
  - Now: three plots with plant, water and harvest buttons; no seeds exist.
- **Archaeology dig sites (P45)**
  - Open: the designer supplies the site names.
  - Now: placeholder names.
- **Character slots and offline hours (D3)**
  - Open: ways to earn more.
  - Now: two character slots to start, one more bought in the Shop; a 12 h base offline cap, raised by Longer Rest, and the time banked is worth 70% of play, raised by Restful Sleep (D103, D104).

## New systems (in this order; not scheduled yet)

The designer agreed the order on 2026-12-29: one system at a time, after the balance pass.

1. **Jewelry slots and charm use (P48)**
   - Open: rings and amulets, and what charms do.
   - Now: the Ring and Amulet slots exist and the Silver Ring and Silver Necklace fit them (defence 0, D76); no jewelry gives a bonus and charms are only items.
2. **Critical hits and more gear stats (D19)**
   - Open: critical hit chance and multiplier, attack speed on gear, extra maximum hit points on gear.
   - Now: gear gives damage, accuracy, defence and damage reduction.
3. **Status effects (P47)** — built (D105, D106)
   - Open: bleed and stun, which the designer left off the list for now; Antitoxin and the restore potions, which wait on Alchemy; the balance pass on the damage, durations and chances.
   - Now: Poison, Toxic and the three drains (Enfeeble, Blind, Addled), applied by the Bog Toad, the Swamp Hydra and the Fen Hag, announced on the monster's attack bar before they land, and cleared by Second Wind or by the fight ending.
   - Now: none.
4. **Area equipment sets (P49)**
   - Open: a set bonus for gear found in one area.
   - Now: none.
5. **Ranged defence and effectiveness tables (P46)** — built (D112)
   - Open: hide and robe armour, and monsters that do not all attack with slash. Until both land the triangle changes no fight, and doing either alone is worse than doing neither.
   - Now: every piece of armour has a class, and it keeps a quarter of its defence against the style that beats it — ranged beats magic armour, magic beats melee armour, melee beats ranged armour. A monster rolls against the rating for the blow it deals.
6. **Special abilities**
   - Open: abilities bought in the Shop or dropped by bosses; which ones.
   - Now: the unlock rules exist; no ability uses them.
7. **Cooking fuel and burning (D51)** — built (D109, D110, D111)
   - Open: nothing from this item. The balance pass holds the heal values, the fuel multipliers and the perfect-cook spread.
   - Now: every fish and every dropped meat has a cooked version and raw meat is no longer food; a log can be burned under the fire for more XP, never required; and a cook can come out perfect for two helpings. Nothing burns, by the designer's decision.
8. **Thieving extras (D52)**
   - Open: a stun or damage on failure, more targets and loot tables.
   - Now: success or failure only.
9. **Mastery (P16)**
   - Open: a per-action mastery system.
   - Now: none.
10. **Active-session bonuses (P54)** — the offline share is done (D103, D104)
   - Open: bonuses beyond the share, for example double kills while active.
   - Now: an hour away is worth 70% of an hour played (the credited time is scaled, not the rewards), and the Shop's Restful Sleep buys that up to 90% in four steps. The active abilities are the other active-only reward.
11. **Auto-collect (Q10)**
   - Open: an upgrade or item that collects loot; planned as a reward.
   - Now: none.
12. **Shop unlock items (P53)**
   - Open: what goes into the Unlocks section.
   - Now: the Unlocks section exists and is empty (the five bought upgrades, Bank Slot, Longer Rest, Restful Sleep, Auto-eat and Extra Character Slot, are under Upgrades).

## Progression and play

- **First-run guide (P29, P55)**
  - Open: a short guide for a new player; the very last action.
  - Now: none.

## Saves and platform

- **Cloud saves (Q1)**
  - Open: hosted saves.
  - Now: saves stay in the browser, with export and import.
- **Windows installer (D5)**
  - Open: build with Tauri once the game is playable end to end.
  - Now: browser only.

## Look and feel

- **Better icon art (P55)**
  - Open: replace the code-drawn icons file by file with finished art.
  - Now: every item, monster, skill and sidebar page has a flat icon (D59 to D61); `ICON_BACKLOG` is empty.

## Decided against

Kept so that nothing here is proposed again. Each line says what was turned down and why.

- **Skill and fight animations** (designer, 2026-12-30): out of scope, and the noise would not add to the game. No animations exist and none are planned.
- **Big numbers, as `break_eternity.js` (D2, closed 2026-12-31)**: measured and not needed. A browser counts exactly to 9.0e15; the biggest hit is 52 at level 99, the dearest item is 1,080, one skill passes 1e15 XP only at level 283, and three characters thieving non-stop for twenty years hold about 60.5 billion coins. There will be no prestige that multiplies rewards. The readable half of the item was done instead (P57, D102).
