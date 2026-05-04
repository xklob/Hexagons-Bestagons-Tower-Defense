/**
 * Shared placed-tower stat helpers for combat and snapshots.
 *
 * The simulation uses these helpers when resetting attack cooldowns, while the
 * snapshot builder uses them to expose the same current values to the frontend.
 * Keeping this calculation outside Pixi code prevents the UI from duplicating
 * gameplay support-aura rules.
 */

import { distanceSquared } from "../math/vector.js";
import type { TowerState } from "./types.js";

/** Calculates a tower's fire rate after nearby boost support is considered. */
export function getEffectiveFireRate(towers: readonly TowerState[], tower: TowerState): number {
  let multiplier = 1;

  for (const supportTower of towers) {
    if (supportTower.attack.kind !== "boost" || supportTower.id === tower.id) {
      continue;
    }

    if (distanceSquared(tower.position, supportTower.position) > supportTower.range * supportTower.range) {
      continue;
    }

    // Boost towers do not stack in v1; the strongest in-range multiplier wins.
    multiplier = Math.max(multiplier, supportTower.attack.fireRateMultiplier);
  }

  return tower.fireRate * multiplier;
}
