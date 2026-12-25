// Notices the engine raises while it ticks (D22): a level reached, an action unlocked, a rare drop, a goal reached.
// The UI shows them as toasts and keeps them in the bell menu; offline catch-up collects them for the away report.
import { EVENT_LIMIT } from '../data/constants';

export type EventKind = 'level' | 'unlock' | 'rare' | 'goal';

export interface GameEvent {
  kind: EventKind;
  /** Character id the notice is about. */
  character: string;
  text: string;
  /** The page a click on the notice opens (a skill id). */
  page: string;
}

/** Add a notice to a report's list, dropping any past EVENT_LIMIT. */
export function pushEvent(events: GameEvent[], e: GameEvent): void {
  if (events.length < EVENT_LIMIT) events.push(e);
}
