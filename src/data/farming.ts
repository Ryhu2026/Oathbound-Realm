// Farming (SKILLS.md, D54). Plots belong to the account; a character plants, waters and harvests them.
// There are no seeds yet: the designer will say which seeds exist. The table is empty on purpose and the
// mechanics are tested with a temporary seed.

import type { ItemStack } from './actions';

export interface Seed {
  /** The item that is planted; it is taken from the Bank. */
  item: string;
  /** Farming level needed to plant it. */
  level: number;
  /** Seconds a watered plant needs to grow. */
  growSeconds: number;
  /** Farming XP for the harvest. */
  xp: number;
  /** What the harvest adds to the Bank. */
  yield: ItemStack[];
}

export const SEEDS: Seed[] = [];

export const SEED_BY_ITEM = (item: string): Seed | undefined => SEEDS.find((s) => s.item === item);

/** How many plots every account has (D54). Placeholder; more plots will be something to earn. */
export const FARM_PLOTS = 3;

/** A plant that was never watered grows at this fraction of the speed, so it is never lost but is slow (D54). */
export const UNWATERED_SPEED = 0.5;
