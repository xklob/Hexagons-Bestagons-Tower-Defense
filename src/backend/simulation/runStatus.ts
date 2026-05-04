/**
 * Run lifecycle updates for the ordered simulation tick.
 *
 * This module owns only the coarse win/loss status transition after movement,
 * combat, rewards, cleanup, and wave advancement have already run.
 */

import type { GameState } from "../game/types.js";
import { isActiveEnemy } from "./entities.js";
import { areAllWavesComplete } from "./waves.js";

/** Updates the coarse run lifecycle after combat, leaks, and cleanup complete. */
export function updateRunStatus(state: GameState): void {
  if (state.player.health <= 0) {
    state.status = "lost";
    return;
  }

  if (state.status === "running" && areAllWavesComplete(state) && !state.enemies.some(isActiveEnemy)) {
    state.status = "won";
  }
}
