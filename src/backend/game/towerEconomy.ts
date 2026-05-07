/**
 * Shared tower economy helpers for commands and snapshots.
 *
 * Tower costs come from backend content definitions, while commands and
 * renderers both need the same derived upgrade costs and sell refunds. Keeping
 * those calculations here prevents the simulation and command shell from
 * drifting on economy rules.
 */

import { getTowerDefinition } from "./content.js";
import { getTowerMaxLevel } from "./towerStats.js";
import type { RegularTowerTypeId, TowerTypeId } from "./types.js";

/** Fraction of original tower cost returned when a player sells a placed tower. */
export const TOWER_SELL_REFUND_RATIO = 0.5;

/** Upgrade purchase cost multipliers for levels 2 through 5. */
const TOWER_UPGRADE_COST_MULTIPLIERS = [1.5, 2.5, 4, 6] as const;

/** Upgrade prices are rounded up to this money increment so UI values stay readable. */
const TOWER_UPGRADE_COST_INCREMENT = 5;

/** Calculates the integer money returned when selling a tower with the given total investment. */
export function calculateTowerSellRefund(totalInvested: number): number {
  return Math.floor(totalInvested * TOWER_SELL_REFUND_RATIO);
}

/** Returns the cost to move one tower type from its current level to the next level. */
export function getNextTowerUpgradeCost(towerType: TowerTypeId, currentLevel: number): number | null {
  if (currentLevel >= getTowerMaxLevel(towerType)) {
    return null;
  }

  const nextLevel = currentLevel + 1;
  const multiplier = TOWER_UPGRADE_COST_MULTIPLIERS[nextLevel - 2];

  if (multiplier === undefined) {
    return null;
  }

  return roundUpToIncrement(getTowerDefinition(towerType).cost * multiplier, TOWER_UPGRADE_COST_INCREMENT);
}

/** Calculates the remaining cost for a placed wall to become one regular tower type. */
export function calculateWallConversionCost(wallInvested: number, targetTowerType: RegularTowerTypeId): number {
  return Math.max(0, getTowerDefinition(targetTowerType).cost - wallInvested);
}

/** Rounds a positive money value up to the next supported clean display increment. */
function roundUpToIncrement(value: number, increment: number): number {
  return Math.ceil(value / increment) * increment;
}
