/**
 * Shared tower-targeting defaults and validation helpers.
 *
 * The simulation stores targeting settings on each placed attacking tower, and
 * the frontend reads those same settings from snapshots. This module keeps the
 * supported mode list in one backend-owned place so command handlers, tests,
 * and UI code do not invent separate orders.
 */

import type { TowerTargetMode, TowerTargetingState } from "./types.js";

/** Stable target-mode order used by command-shell controls and command validation. */
export const TOWER_TARGET_MODES = [
  "farthestAlongPath",
  "earliestAlongPath",
  "nearestToTower",
  "farthestFromTower",
  "weakest",
  "strongest"
] as const satisfies readonly TowerTargetMode[];

/** Returns a fresh mutable targeting state for a newly placed attacking tower. */
export function createDefaultTowerTargeting(): TowerTargetingState {
  return {
    mode: "farthestAlongPath"
  };
}

/** Copies targeting state so snapshots never expose mutable tower records. */
export function cloneTowerTargeting(targeting: TowerTargetingState | null): TowerTargetingState | null {
  return targeting === null
    ? null
    : {
        mode: targeting.mode
      };
}

/** Returns whether an unknown value is one of the supported target modes. */
export function isTowerTargetMode(value: unknown): value is TowerTargetMode {
  return typeof value === "string" && TOWER_TARGET_MODES.includes(value as TowerTargetMode);
}
