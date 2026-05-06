/**
 * Target-mode dropdown mapping for the Pixi selected-tower HUD.
 *
 * The backend owns the actual targeting rules and supported mode ids. This file
 * only converts those ids into stable dropdown rows so the HUD can use
 * `@pixi/ui` Select without duplicating targeting behavior.
 */

import { TOWER_TARGET_MODES, type TowerTargetMode } from "../index.js";

/** One row in the target-mode dropdown, pairing backend id with player-facing copy. */
export interface TargetModeSelectItem {
  mode: TowerTargetMode;
  label: string;
}

/** Ordered target-mode rows shown in the selected-tower dropdown. */
export const TARGET_MODE_SELECT_ITEMS: readonly TargetModeSelectItem[] = TOWER_TARGET_MODES.map((mode) => ({
  mode,
  label: formatTargetModeSelectLabel(mode)
}));

/** Returns the dropdown row index for the provided backend target mode. */
export function getTargetModeSelectIndex(mode: TowerTargetMode): number {
  const index = TARGET_MODE_SELECT_ITEMS.findIndex((item) => item.mode === mode);

  return Math.max(0, index);
}

/** Converts a dropdown row index back to a backend target mode. */
export function getTargetModeBySelectIndex(index: number): TowerTargetMode {
  return TARGET_MODE_SELECT_ITEMS[index]?.mode ?? TARGET_MODE_SELECT_ITEMS[0]!.mode;
}

/** Converts one backend target mode id into concise dropdown copy. */
function formatTargetModeSelectLabel(mode: TowerTargetMode): string {
  if (mode === "farthestAlongPath") {
    return "Goal first";
  }

  if (mode === "earliestAlongPath") {
    return "Spawn first";
  }

  if (mode === "nearestToTower") {
    return "Nearest";
  }

  if (mode === "farthestFromTower") {
    return "Farthest";
  }

  if (mode === "weakest") {
    return "Weakest";
  }

  if (mode === "strongest") {
    return "Strongest";
  }

  return "Enemy type";
}
