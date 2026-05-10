/**
 * Tower target-selection rules for active combat.
 *
 * Combat asks this module for a single enemy when an attacking tower is ready.
 * The selector filters to eligible active enemies, then applies the tower's
 * stored targeting mode without mutating game state. Most towers require range
 * checks; laser towers are board-wide and let combat clip the beam at the map
 * edge.
 */

import { getActiveSupportShieldTotals } from "../game/enemyShields.js";
import { distanceSquared } from "../math/vector.js";
import { isActiveEnemy } from "./entities.js";
import type { EnemyState, TowerState, TowerTargetMode } from "../game/types.js";

/** Selects the best active enemy for the tower's current targeting mode. */
export function selectTowerTarget(tower: TowerState, enemies: EnemyState[]): EnemyState | null {
  if (tower.targeting === null) {
    return null;
  }

  let best: EnemyState | null = null;
  let bestScore = 0;
  const rangeSquared = tower.range * tower.range;

  for (const enemy of enemies) {
    if (!isActiveEnemy(enemy) || isOutsideTowerRange(tower, enemy, rangeSquared)) {
      continue;
    }

    const score = getTargetScore(tower, enemies, enemy);

    if (!best || isBetterScore(tower.targeting.mode, score, bestScore)) {
      best = enemy;
      bestScore = score;
    }
  }

  return best;
}

/** Returns whether the enemy is outside this tower's targetable area. */
function isOutsideTowerRange(tower: TowerState, enemy: EnemyState, rangeSquared: number): boolean {
  return tower.attack.kind !== "laser" && distanceSquared(tower.position, enemy.position) > rangeSquared;
}

/** Converts one candidate enemy into a numeric score for the active target mode. */
function getTargetScore(tower: TowerState, enemies: EnemyState[], enemy: EnemyState): number {
  const mode = tower.targeting?.mode ?? "farthestAlongPath";

  if (mode === "farthestAlongPath" || mode === "earliestAlongPath") {
    return enemy.routeIndex;
  }

  if (mode === "nearestToTower" || mode === "farthestFromTower") {
    return distanceSquared(tower.position, enemy.position);
  }

  if (mode === "weakest" || mode === "strongest") {
    return getCurrentDurability(enemies, enemy);
  }

  const exhaustiveMode: never = mode;
  return exhaustiveMode;
}

/** Returns whether a candidate score beats the current best score for the mode. */
function isBetterScore(mode: TowerTargetMode, score: number, bestScore: number): boolean {
  if (
    mode === "earliestAlongPath" ||
    mode === "nearestToTower" ||
    mode === "weakest"
  ) {
    return score < bestScore;
  }

  return score > bestScore;
}

/** Counts remaining health plus currently protective shields for strength comparisons. */
function getCurrentDurability(enemies: EnemyState[], enemy: EnemyState): number {
  return enemy.hp + enemy.baseShieldHp + getActiveSupportShieldTotals(enemies, enemy).hp;
}
