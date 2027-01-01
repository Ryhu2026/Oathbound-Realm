// The baseline configuration (D1). Every variant is a row of multipliers on these, never an edit to them.
// Every constant here must be documented in REFERENCE.md and read somewhere in src/ (the audit checks both).

/** Name of the game (D1, D10). One value, so renaming the game is one line. */
export const GAME_NAME = 'Oathbound Realm';

/**
 * The skill XP curve is the Old School RuneScape table (D94): total XP for level L is
 * floor( Σ_{l=1}^{L−1} floor(l + XP_CURVE_BASE × 2^(l / XP_CURVE_DOUBLING)) / XP_CURVE_DIVISOR ). Open-ended: no level cap.
 */
export const XP_CURVE_BASE = 300;
export const XP_CURVE_DOUBLING = 7;
export const XP_CURVE_DIVISOR = 4;

/**
 * What an hour away is worth against an hour of play (D103). The time banked is multiplied by this before the game
 * replays it, so a twelve-hour night becomes 8.4 hours of the ordinary simulation: fewer actions and fewer kills,
 * each of them whole and with its honest odds. Placeholder (D6); the Shop raises it (D104).
 */
export const OFFLINE_SHARE = 0.7;

/** The most the Shop can raise the offline share to, so an hour away never matches an hour played (D104, placeholder). */
export const OFFLINE_SHARE_CAP = 0.9;

/** Offline progress is capped at this many hours before unlocks (D1). */
export const BASE_OFFLINE_HOURS = 12;

/** Character slots an account starts with (D3, placeholder). */
export const BASE_CHARACTER_SLOTS = 2;

/** Offline catch-up advances the simulation in steps of this many milliseconds (D2). */
export const CATCH_UP_STEP_MS = 1000;

/** The browser game saves this often, in seconds (D2). */
export const AUTOSAVE_SECONDS = 10;

/** Save format version; bump it and add a migration in core/save.ts when the shape of the state changes (D2). */
export const SAVE_VERSION = 22;

/** Browser save slot of the released page; the playtest page under /dev/ uses its own (D12). */
export const SAVE_KEY = 'oathbound-save';
export const DEV_SAVE_KEY = 'oathbound-save-dev';

/** A new character's Hitpoints skill starts at this level (D14). */
export const START_HITPOINTS_LEVEL = 10;

/** Maximum hit points = Hitpoints level × this (D14, placeholder). */
export const HP_PER_LEVEL = 5;

/** Both sides' accuracy: (attacker + this) / (attacker + this + defender + this) (D14, placeholder). */
export const ACCURACY_PAD = 5;

/** One extra maximum hit per this many Strength levels (D14, placeholder). */
export const STRENGTH_PER_MAX_HIT = 2;

/** Seconds between a character's attacks with no weapon (D14, placeholder). */
export const UNARMED_SPEED_SECONDS = 3;

/** Seconds before the next monster appears after a kill (D14, placeholder). */
export const MONSTER_RESPAWN_SECONDS = 1.5;

/**
 * Every this many seconds a character heals REGEN_FRACTION of maximum hit points, rounded up (D14, retuned in D114).
 * Slow on purpose: healing that outpaces a monster carries fights on its own, and food and prayers should be what
 * keeps a character standing. The rounding up leaves a floor of one hit point a tick for a low-level character.
 */
export const REGEN_INTERVAL_SECONDS = 10;
export const REGEN_FRACTION = 0.01;

/** The fight log keeps this many lines (D14). */
export const COMBAT_LOG_LINES = 8;

/** Combat level = floor(WEIGHT_BASE × (Defence + Hitpoints) + WEIGHT_MELEE × (Attack + Strength)) (D16, from Melvor's shape). */
export const COMBAT_LEVEL_BASE_WEIGHT = 0.25;
export const COMBAT_LEVEL_MELEE_WEIGHT = 0.325;

/** Slots in a character's loot window; every item type takes one slot however many there are (D21). */
export const LOOT_SLOTS = 20;


/**
 * A perfect cook (D111): a cooking action has this chance to come out twice. It is the chance at the recipe's own
 * level, and it grows by PERFECT_COOK_PER_LEVEL for every level above it, never past PERFECT_COOK_MAX. Placeholders (D6).
 */
export const PERFECT_COOK_BASE = 0.05;
export const PERFECT_COOK_PER_LEVEL = 0.004;
export const PERFECT_COOK_MAX = 0.25;

/**
 * The shares of a kill's XP a character gets, whatever style they fight in (D113). Melee trains three skills and the
 * other two styles train two, so without this a focused melee character would reach 99 half again as fast as a
 * focused archer. The pool is the same for everyone: focus one skill and it takes all of it.
 */
export const TRAINING_POOL = 3;

/**
 * What a piece of armour keeps against the attacking style its class is weak to (D112): a quarter, the sharp triangle
 * the designer chose. Against the other two styles a piece brings all of its defence. Placeholder (D6).
 */
export const DEFENCE_WEAK_SHARE = 0.25;

/** A risky action (thieving) fails with its `risk` chance, which falls by this much per level above its requirement and never below FAIL_MIN (D52). */
export const FAIL_DROP_PER_LEVEL = 0.01;
export const FAIL_MIN = 0.05;

/** Prayer drain (D50): a prayer with OSRS drain value d loses one prayer point every PRAYER_DRAIN_UNIT_SECONDS / d seconds while its character is in a fight. Several prayers add their values. */
export const PRAYER_DRAIN_UNIT_SECONDS = 36;

/** Redemption heals this fraction of maximum hit points (D50). */
export const REDEMPTION_HEAL = 0.25;

/** Redemption triggers when a hit leaves you below this percent of maximum hit points (D50). */
export const REDEMPTION_PERCENT = 10;

/** A drop with a chance below this counts as rare and raises a notice (D22). */
export const RARE_DROP_CHANCE = 0.1;
/** Most notices one tick report keeps, so a long offline stretch cannot flood it (D22). */
export const EVENT_LIMIT = 200;
/** Seconds a toast stays on screen (D22). */
export const TOAST_SECONDS = 4;
/** Notices the bell menu keeps (D22). */
export const NOTICE_HISTORY = 50;
/** XP per hour and time to next level are measured over this many seconds of play (D22). */
export const XP_RATE_WINDOW_SECONDS = 300;

/** Time away (in seconds) after which the game shows the while-you-were-away report (D23). */
export const AWAY_REPORT_MIN_SECONDS = 120;

/** Item types the Bank holds before unlocks; one slot per type, any quantity (D24, placeholder). */
export const BASE_BANK_SLOTS = 25;
/** Selling this share of a stack or more asks first, so a stack is never emptied by accident (D24, D98). The player can change it, or set 0 to never ask. */
export const SELL_WARN_PERCENT = 25;

/** How long each attack a stagger delays is pushed back, in milliseconds (D99). Placeholder (D6). */
export const STAGGER_DELAY_MS = 300;

/** The most damage reduction (percent) worn equipment can give; hits that land still do at least 1 (D26). Placeholder (D6). */
export const DAMAGE_REDUCTION_CAP = 50;

/** Auto-eat eats when hit points fall below this percent of the maximum (D34). Placeholder (D6). */
export const AUTO_EAT_PERCENT = 50;

/** Longest character name (D35). */
export const NAME_MAX_LENGTH = 20;

/** A progress boss needs an active session until the account has beaten it this many times (D36). Placeholder (D6). */
export const BOSS_ACTIVE_KILLS = 2;

/** How many drops the loot log keeps per character (D37). */
export const LOOT_LOG_SIZE = 20;
