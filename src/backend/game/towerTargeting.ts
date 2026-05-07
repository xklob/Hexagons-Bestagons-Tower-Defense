/**
 * Shared tower-targeting defaults and validation helpers.
 *
 * The simulation stores targeting settings on each placed attacking tower, and
 * the frontend reads those same settings from snapshots. This module keeps the
 * supported mode list and enemy-type priority validation in one backend-owned
 * place so command handlers, tests, and UI code do not invent separate orders.
 */

import type { EnemyTypeId, TowerTargetMode, TowerTargetingState } from "./types.js";

/** Stable target-mode order used by command-shell controls and command validation. */
export const TOWER_TARGET_MODES = [
  "farthestAlongPath",
  "earliestAlongPath",
  "nearestToTower",
  "farthestFromTower",
  "weakest",
  "strongest",
  "enemyTypePriority"
] as const satisfies readonly TowerTargetMode[];

/** Default enemy-type priority chosen from the issue's listed order. */
export const DEFAULT_ENEMY_TYPE_PRIORITY = [
  "drone",
  "fast",
  "support",
  "shielded",
  "boss"
] as const satisfies readonly EnemyTypeId[];

/** Returns a fresh mutable targeting state for a newly placed attacking tower. */
export function createDefaultTowerTargeting(): TowerTargetingState {
  return {
    mode: "farthestAlongPath",
    enemyTypePriority: [...DEFAULT_ENEMY_TYPE_PRIORITY]
  };
}

/** Copies targeting state without sharing the mutable priority-order array. */
export function cloneTowerTargeting(targeting: TowerTargetingState | null): TowerTargetingState | null {
  return targeting === null
    ? null
    : {
        mode: targeting.mode,
        enemyTypePriority: [...targeting.enemyTypePriority]
      };
}

/** Returns whether an unknown value is one of the supported target modes. */
export function isTowerTargetMode(value: unknown): value is TowerTargetMode {
  return typeof value === "string" && TOWER_TARGET_MODES.includes(value as TowerTargetMode);
}

/** Returns whether an order contains each currently supported enemy type exactly once. */
export function isValidEnemyTypePriorityOrder(value: unknown): value is EnemyTypeId[] {
  if (!Array.isArray(value)) {
    return false;
  }

  if (value.length !== DEFAULT_ENEMY_TYPE_PRIORITY.length) {
    return false;
  }

  const seenTypes = new Set<unknown>();

  for (const enemyType of value) {
    if (!DEFAULT_ENEMY_TYPE_PRIORITY.includes(enemyType as EnemyTypeId) || seenTypes.has(enemyType)) {
      return false;
    }

    seenTypes.add(enemyType);
  }

  return true;
}
