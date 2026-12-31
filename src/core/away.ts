// The while-you-were-away report (D23): what each character did during the time credited by offline catch-up.
import { OFFLINE_SHARE } from '../data/constants';
import { ITEM_BY_ID } from '../data/items';
import { MONSTER_BY_ID } from '../data/monsters';
import { SKILLS, SKILL_BY_ID } from '../data/skills';
import { describeActivity } from './activity';
import type { CatchUpResult } from './offline';
import { offlineCapHours } from './rules';
import type { GameState } from './state';
import { levelForXp } from './xp';

export interface AwayCharacter {
  id: string;
  name: string;
  /** What they were doing when you left. */
  doing: string;
  completions: number;
  xp: { name: string; amount: number }[];
  levels: { skill: string; name: string; from: number; to: number }[];
  kills: { name: string; count: number }[];
  deaths: number;
  items: { name: string; qty: number }[];
  /** Loot that did not fit in the 20-slot window and was lost. */
  lost: { name: string; qty: number }[];
  /** Stacks waiting in the loot window now. */
  waiting: number;
}

export interface AwaySummary {
  awayMs: number;
  /** The time away after the cap, before the share (D103). */
  bankedMs: number;
  creditedMs: number;
  /** What an hour away was worth, as a percentage (D103). */
  sharePercent: number;
  capHours: number;
  /** True when the time away was longer than the offline cap. */
  capped: boolean;
  characters: AwayCharacter[];
}

const rows = (m: Record<string, number>, name: (id: string) => string) => Object.entries(m).map(([id, n]) => ({ name: name(id), n }));

export function awaySummary(state: GameState, r: CatchUpResult): AwaySummary {
  const characters = state.characters.map((ch): AwayCharacter => {
    const c = r.report.by[ch.id];
    const start = r.before[ch.id];
    return {
      id: ch.id,
      name: ch.name,
      doing: start ? describeActivity(start.activity) : 'Idle',
      completions: c?.completions ?? 0,
      xp: rows(c?.xp ?? {}, (id) => SKILL_BY_ID[id]?.name ?? id).map((x) => ({ name: x.name, amount: x.n })),
      levels: SKILLS.map((sk) => ({ skill: sk.id, name: sk.name, from: start?.levels[sk.id] ?? 1, to: levelForXp(ch.skillXp[sk.id] ?? 0) })).filter((l) => l.to > l.from),
      kills: rows(c?.kills ?? {}, (id) => MONSTER_BY_ID[id]?.name ?? id).map((x) => ({ name: x.name, count: x.n })),
      deaths: c?.deaths ?? 0,
      items: rows(c?.items ?? {}, (id) => ITEM_BY_ID[id]?.name ?? id).map((x) => ({ name: x.name, qty: x.n })),
      lost: rows(c?.lost ?? {}, (id) => ITEM_BY_ID[id]?.name ?? id).map((x) => ({ name: x.name, qty: x.n })),
      waiting: ch.loot.length,
    };
  });
  return { awayMs: r.awayMs, bankedMs: r.bankedMs, creditedMs: r.creditedMs, sharePercent: Math.round(OFFLINE_SHARE * 100), capHours: offlineCapHours(state), capped: r.awayMs > r.bankedMs, characters };
}
