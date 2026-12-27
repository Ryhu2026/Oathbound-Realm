// Player preferences kept in the browser, apart from the save (D22). They change how the page behaves, never the game.
export interface Settings {
  /** Show toasts for levels, unlocks and rare drops. The bell menu always keeps them. */
  toasts: boolean;
  /** Ask before an action that loses loot. */
  confirms: boolean;
  /** How the Bank is sorted and which tag it shows (D24). */
  bankSort: string;
  bankTag: string;
  /** The metal shown on the Smithing page (D31). */
  smithMetal: string;
  /** The group tab chosen on each skill page that has groups, such as the fishing area (D51). */
  groupTab: Record<string, string>;
}

export const DEFAULT_SETTINGS: Settings = { toasts: true, confirms: true, bankSort: 'newest', bankTag: 'all', smithMetal: 'bronze', groupTab: {} };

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
