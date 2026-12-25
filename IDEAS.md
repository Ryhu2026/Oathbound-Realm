# Ideas

What is not built yet. Items leave when built; the reasoning moves to DECISIONS.md.

- **First playable slice:** 2 gathering skills, 1 crafting skill, melee combat, a handful of monsters, 1–2 active abilities.
- **UI and graphic style:** from the designer's references; clickable mock-ups first.
- **Combat checks in the simulator:** ordinary monsters beatable idle at their level; bosses beatable idle above it (D4).
- **Active-session bonuses:** passives or unlocks that reward active play (e.g. double kills while active).
- **Skill and fight animations** in each skill's section.
- **Windows installer** via Tauri, as a job in the main workflow, once the first slice is playable (D5).
- **Browser smoke test** in the gate: start an action in a headless browser and assert it completes (D8).
- **Big numbers** (`break_eternity.js`) when values approach 10^15 (D2).
- **Ways to earn character slots and offline hours** (D3).
- **Thornfall skills** ported in changed form.
- **More combat stats, not built yet (D19):** damage reduction from armor (a percentage off each hit), critical hit chance and multiplier, attack-speed bonus on gear, extra maximum hit points on gear, a minimum hit above 1, damage types and resistances (melee, ranged, magic, with each enemy having a weakness), a monster level shown on its card, accuracy and defence from skills other than Attack and Defence (potions, prayers). Each would be one more field in `EquipmentStats` or a monster row, one more line in the rating formulas, and one more row in the stats panel.

## Proposals not yet built (D22 onward)

The design proposals the designer approved are tracked in the Project document "Oathbound Realm: design proposals, round 1". Skipped by the designer: P4 (phone layout, not a target). Deferred: P18 critical hits (damage reduction only), P16 mastery (roadmap, not built yet), P25 statistics and P29 first-run guide (lower priority).
