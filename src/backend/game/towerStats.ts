/**
 * Shared placed-tower stat helpers for combat and snapshots.
 *
 * The simulation uses these helpers when resetting attack cooldowns, while the
 * snapshot builder uses them to expose the same current values to the frontend.
 * Keeping this calculation outside Pixi code prevents the UI from duplicating
 * gameplay support-aura rules.
 */

import { distanceSquared } from "../math/vector.js";
import { getTowerDefinition } from "./content.js";
import type { TowerAttackDefinition, TowerState, TowerTypeId } from "./types.js";

/** Highest upgrade level supported by the first tower-upgrade system. */
export const TOWER_MAX_LEVEL = 5;

/** Per-level range multipliers for tower levels 1 through 5. */
const TOWER_RANGE_MULTIPLIERS = [1, 1.08, 1.16, 1.26, 1.38] as const;

/** Per-level fire-rate multipliers for tower levels 1 through 5. */
const TOWER_FIRE_RATE_MULTIPLIERS = [1, 1.4, 1.9, 2.6, 3.5] as const;

/** Per-level damage multipliers for damaging tower levels 1 through 5. */
const TOWER_DAMAGE_MULTIPLIERS = [1, 1.3, 1.7, 2.2, 2.8] as const;

/** Backend-owned stats for one concrete tower type at one upgrade level. */
export interface TowerLevelStats {
  level: number;
  range: number;
  fireRate: number;
  attack: TowerAttackDefinition;
}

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

/** Returns the highest direct upgrade level for one tower type. */
export function getTowerMaxLevel(towerType: TowerTypeId): number {
  return towerType === "wall" ? 1 : TOWER_MAX_LEVEL;
}

/** Derives the concrete stats for a tower type at one upgrade level. */
export function getTowerLevelStats(towerType: TowerTypeId, level: number): TowerLevelStats {
  const definition = getTowerDefinition(towerType);
  const index = getLevelIndex(towerType, level);
  const rangeMultiplier = TOWER_RANGE_MULTIPLIERS[index]!;
  const fireRateMultiplier = TOWER_FIRE_RATE_MULTIPLIERS[index]!;
  const damageMultiplier = TOWER_DAMAGE_MULTIPLIERS[index]!;
  const range = Math.round(definition.range * rangeMultiplier);

  if (definition.attack.kind === "wall") {
    return {
      level,
      range: 0,
      fireRate: 0,
      attack: {
        kind: "wall"
      }
    };
  }

  if (definition.attack.kind === "boost") {
    return {
      level,
      range,
      fireRate: 0,
      attack: {
        kind: "boost",
        fireRateMultiplier: roundToDecimals(
          1 + (definition.attack.fireRateMultiplier - 1) * fireRateMultiplier,
          3
        )
      }
    };
  }

  const fireRate = roundToDecimals(definition.fireRate * fireRateMultiplier, 2);

  if (definition.attack.kind === "bullet") {
    return {
      level,
      range,
      fireRate,
      attack: {
        ...definition.attack,
        damage: Math.round(definition.attack.damage * damageMultiplier)
      }
    };
  }

  if (definition.attack.kind === "laser") {
    return {
      level,
      range,
      fireRate,
      attack: {
        ...definition.attack,
        damage: Math.round(definition.attack.damage * damageMultiplier)
      }
    };
  }

  return {
    level,
    range,
    fireRate,
    attack: {
      ...definition.attack,
      damage: Math.round(definition.attack.damage * damageMultiplier)
    }
  };
}

/** Converts a one-based tower level into a safe array index for level multiplier tables. */
function getLevelIndex(towerType: TowerTypeId, level: number): number {
  const maxLevel = getTowerMaxLevel(towerType);

  if (!Number.isInteger(level) || level < 1 || level > maxLevel) {
    throw new RangeError(`Tower level must be an integer between 1 and ${maxLevel}.`);
  }

  return level - 1;
}

/** Rounds a derived fractional stat without leaving binary floating-point noise in snapshots. */
function roundToDecimals(value: number, decimals: number): number {
  const factor = 10 ** decimals;

  return Math.round((value + Number.EPSILON) * factor) / factor;
}
