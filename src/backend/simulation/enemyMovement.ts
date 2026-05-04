/**
 * Enemy movement for the ordered simulation tick.
 *
 * Enemies follow their current tile route one segment at a time. Build and sell
 * commands may replace those routes, but this module owns only per-tick motion
 * and leak damage when an enemy reaches the end of its route.
 */

import { add, distance, normalize, scale, subtract } from "../math/vector.js";
import type { GameState } from "../game/types.js";
import { isActiveEnemy } from "./entities.js";

const EPSILON = 0.0001;

/**
 * Moves active enemies along their current tile routes.
 *
 * Each enemy spends its available distance for this tick one segment at a time.
 * If it reaches a tile center with distance left over, it advances to the next
 * route index and continues moving in the same tick.
 */
export function moveEnemies(state: GameState, dt: number): void {
  for (const enemy of state.enemies) {
    if (!isActiveEnemy(enemy)) {
      continue;
    }

    // Remaining distance is consumed across one or more tile-to-tile segments.
    let remainingDistance = enemy.speed * dt;

    while (remainingDistance > EPSILON && isActiveEnemy(enemy)) {
      if (enemy.routeIndex >= enemy.route.length) {
        // No route targets remain, so this enemy has leaked through the goal.
        enemy.reachedGoal = true;
        state.player.health -= enemy.leakDamage;
        break;
      }

      const targetTileId = enemy.route[enemy.routeIndex];
      const targetTile = targetTileId ? state.board.tiles[targetTileId] : undefined;

      if (!targetTile) {
        // Missing route data is treated as a leak rather than crashing the tick.
        enemy.reachedGoal = true;
        state.player.health -= enemy.leakDamage;
        break;
      }

      const distanceToTarget = distance(enemy.position, targetTile.center);

      if (distanceToTarget <= remainingDistance || distanceToTarget <= EPSILON) {
        // Snap exactly to tile centers to avoid tiny floating-point errors accumulating along routes.
        enemy.position = { ...targetTile.center };
        enemy.currentTileId = targetTile.id;
        enemy.routeIndex += 1;
        remainingDistance -= distanceToTarget;
        continue;
      }

      const direction = normalize(subtract(targetTile.center, enemy.position));
      enemy.position = add(enemy.position, scale(direction, remainingDistance));
      remainingDistance = 0;
    }
  }
}
