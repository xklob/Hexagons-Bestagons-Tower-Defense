/**
 * Homing projectile steering system.
 *
 * Combat creates projectile records, this module adjusts only missile heading
 * between ticks, and `combat.ts` remains responsible for movement, swept
 * collision, damage, splash, and cleanup. Keeping steering isolated makes the
 * ordered simulation tick easier to audit.
 */

import { isActiveEnemy } from "./entities.js";
import { distanceSquared, lengthSquared, normalize, scale, subtract } from "../math/vector.js";
import type { EnemyState, GameState, ProjectileState, Vec2 } from "../game/types.js";

/** Rotates live homing missiles toward active targets or into targetless loiter. */
export function steerHomingProjectiles(state: GameState, dt: number): void {
  const maxTurnScale = Math.max(0, dt);

  for (const projectile of state.projectiles) {
    if (!canSteerProjectile(projectile)) {
      continue;
    }

    const speed = Math.sqrt(lengthSquared(projectile.velocity));

    if (speed === 0) {
      continue;
    }

    const target = findSteeringTarget(state, projectile);
    projectile.targetEnemyId = target?.id ?? null;

    const currentDirection = normalize(projectile.velocity);
    const turnAmount = projectile.turnRate * maxTurnScale;
    const nextDirection = target
      ? rotateToward(currentDirection, subtract(target.position, projectile.position), turnAmount)
      : rotateVector(currentDirection, turnAmount);

    projectile.velocity = scale(nextDirection, speed);
  }
}

/** Narrows projectile records to live missile projectiles with configured steering. */
function canSteerProjectile(projectile: ProjectileState): projectile is ProjectileState & { turnRate: number } {
  return !projectile.destroyed && projectile.projectileType === "missile" && projectile.turnRate !== null;
}

/** Keeps a sticky active target, otherwise picks the closest active replacement. */
function findSteeringTarget(state: GameState, projectile: ProjectileState): EnemyState | null {
  const stickyTarget = findActiveEnemyById(state, projectile.targetEnemyId);

  if (stickyTarget) {
    return stickyTarget;
  }

  return findClosestActiveEnemy(state, projectile.position);
}

/** Finds the stored missile target only when it is still present and active. */
function findActiveEnemyById(state: GameState, enemyId: string | null): EnemyState | null {
  if (enemyId === null) {
    return null;
  }

  return state.enemies.find((enemy) => enemy.id === enemyId && isActiveEnemy(enemy)) ?? null;
}

/** Chooses the closest active enemy while preserving enemy-array order for ties. */
function findClosestActiveEnemy(state: GameState, position: Vec2): EnemyState | null {
  let closestEnemy: EnemyState | null = null;
  let closestDistance = Infinity;

  for (const enemy of state.enemies) {
    if (!isActiveEnemy(enemy)) {
      continue;
    }

    const candidateDistance = distanceSquared(position, enemy.position);

    if (candidateDistance < closestDistance) {
      closestEnemy = enemy;
      closestDistance = candidateDistance;
    }
  }

  return closestEnemy;
}

/** Turns one unit direction toward a target offset without exceeding the turn cap. */
function rotateToward(currentDirection: Vec2, targetOffset: Vec2, maxTurn: number): Vec2 {
  const targetDirection = normalize(targetOffset);

  if (targetDirection.x === 0 && targetDirection.y === 0) {
    return currentDirection;
  }

  return rotateVector(currentDirection, clampSignedAngle(signedAngleBetween(currentDirection, targetDirection), maxTurn));
}

/** Measures signed angle where positive values rotate clockwise in EDHB's screen-space coordinates. */
function signedAngleBetween(from: Vec2, to: Vec2): number {
  return Math.atan2(cross(from, to), from.x * to.x + from.y * to.y);
}

/** Computes the 2D cross product scalar used for signed angle direction. */
function cross(a: Vec2, b: Vec2): number {
  return a.x * b.y - a.y * b.x;
}

/** Limits steering to the maximum angle allowed for this tick. */
function clampSignedAngle(angle: number, maxTurn: number): number {
  return Math.max(-maxTurn, Math.min(maxTurn, angle));
}

/** Rotates a unit direction by a signed angle, preserving unit length aside from floating-point noise. */
function rotateVector(direction: Vec2, angle: number): Vec2 {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  return {
    x: direction.x * cos - direction.y * sin,
    y: direction.x * sin + direction.y * cos
  };
}
