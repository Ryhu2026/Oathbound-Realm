import { SELL_WARN_PERCENT } from '../data/constants';
// Player preferences kept in the browser, apart from the save (D22). They change how the page behaves, never the game.
export interface Settings {
  /** Show toasts for levels, unlocks and rare drops. The bell menu always keeps them. */
  toasts: boolean;
  /** Ask before an action that loses loot. */
  confirms: boolean;
  /** How the Bank is sorted and which tag it shows (D24). */
  bankSort: string;
  bankTag: string;
  /** How big the Bank tiles are: small, medium or large (D77). */
  bankSize: string;
  /** The metal shown on the Smithing page (D31). */
  smithMetal: string;
  /** The group tab chosen on each skill page that has groups, such as the fishing area (D51). */
  groupTab: Record<string, string>;
  /** The Prayer page shows the prayers as a list or as pills, like the fight window (D87). */
  prayerView: string;
  /** Selling this share of a stack or more asks first (D98); 0 never asks. */
  sellWarnPercent: number;
}

export const DEFAULT_SETTINGS: Settings = { toasts: true, confirms: true, bankSort: 'newest', bankTag: 'all', bankSize: 'medium', smithMetal: 'bronze', groupTab: {}, prayerView: 'list', sellWarnPercent: SELL_WARN_PERCENT };

/** Bank tile sizes (D77): tiles per row on a wide screen and the icon width in pixels. Large is the old look, Medium the default. */
export const BANK_SIZES: readonly { id: string; label: string; cols: number; icon: number }[] = [
  { id: 'small', label: 'Small', cols: 8, icon: 32 },
  { id: 'medium', label: 'Medium', cols: 6, icon: 44 },
  { id: 'large', label: 'Large', cols: 4, icon: 56 },
];

export const bankSize = (id: string) => BANK_SIZES.find((s) => s.id === id) ?? BANK_SIZES[1];

export const settingsKeyFor = (saveKey: string): string => `${saveKey}-settings`;

export function loadSettings(key: string): Settings {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    /* unreadable settings fall back to the defaults */
  }
  return { ...DEFAULT_SETTINGS };
}

export function saveSettings(key: string, s: Settings): void {
  try {
    localStorage.setItem(key, JSON.stringify(s));
  } catch {
    /* storage unavailable */
  }
}
