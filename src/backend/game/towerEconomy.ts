/**
 * Shared tower economy helpers for commands and snapshots.
 *
 * Tower costs come from backend content definitions, while commands and
 * renderers both need the same derived sell refund. Keeping that calculation
 * here prevents the simulation and Pixi HUD from drifting on economy rules.
 */

/** Fraction of original tower cost returned when a player sells a placed tower. */
export const TOWER_SELL_REFUND_RATIO = 0.5;

/** Calculates the integer money returned when selling a tower with the given original cost. */
export function calculateTowerSellRefund(cost: number): number {
  return Math.floor(cost * TOWER_SELL_REFUND_RATIO);
}
