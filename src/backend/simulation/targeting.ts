/**
 * Tower target-selection rules for active combat.
 *
 * Combat asks this module for a single enemy when an attacking tower is ready.
 * The selector filters to active enemies inside the tower's range, then applies
 * the tower's stored targeting mode without mutating game state. Keeping these
 * comparisons here lets `combat.ts` stay focused on firing, collision, damage,
 * rewards, and cleanup.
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
    if (!isActiveEnemy(enemy) || distanceSquared(tower.position, enemy.position) > rangeSquared) {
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

  return getEnemyTypePriorityIndex(tower, enemy);
}

/** Returns whether a candidate score beats the current best score for the mode. */
function isBetterScore(mode: TowerTargetMode, score: number, bestScore: number): boolean {
  if (
    mode === "earliestAlongPath" ||
    mode === "nearestToTower" ||
    mode === "weakest" ||
    mode === "enemyTypePriority"
  ) {
    return score < bestScore;
  }

  return score > bestScore;
}

/** Counts remaining health plus currently protective shields for strength comparisons. */
function getCurrentDurability(enemies: EnemyState[], enemy: EnemyState): number {
  return enemy.hp + enemy.baseShieldHp + getActiveSupportShieldTotals(enemies, enemy).hp;
}

/** Converts the tower's enemy priority order into a low-is-better ranking score. */
function getEnemyTypePriorityIndex(tower: TowerState, enemy: EnemyState): number {
  const priorityIndex = tower.targeting?.enemyTypePriority.indexOf(enemy.enemyType) ?? -1;

  return priorityIndex === -1 ? Number.MAX_SAFE_INTEGER : priorityIndex;
}
