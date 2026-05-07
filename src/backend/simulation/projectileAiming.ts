/**
 * Route-aware initial projectile aiming for non-instant tower attacks.
 *
 * Basic bullets use this as their full fixed-velocity travel direction.
 * Missiles use the same route-aware launch direction, then the later projectile
 * steering system bends them after launch. This module stays pure: it only
 * finds the first future point where a fixed-speed projectile can meet an enemy.
 */

import { add, copyVec2, distance, dot, normalize, scale, subtract } from "../math/vector.js";
import type { BoardState, EnemyState, Vec2 } from "../game/types.js";

const EPSILON = 0.000001;

/** The aiming result used by combat when creating one launched projectile. */
export interface ProjectileAimSolution {
  direction: Vec2;
  aimPoint: Vec2;
  interceptTime: number | null;
}

/**
 * Calculates a launch direction toward a predicted future enemy route position.
 *
 * The function is pure: it reads the enemy's current route and board tile
 * centers but does not mutate movement state. If no valid intercept exists
 * before projectile lifetime expires, it falls back to direct current-position
 * aiming so towers still fire deterministically.
 */
export function calculateProjectileAim(
  towerPosition: Vec2,
  target: EnemyState,
  board: BoardState,
  projectileSpeed: number,
  projectileMaxAge: number
): ProjectileAimSolution {
  if (target.speed <= 0 || projectileSpeed <= 0 || projectileMaxAge <= 0) {
    return aimDirectlyAtCurrentPosition(towerPosition, target);
  }

  let segmentStart = copyVec2(target.position);
  let elapsedBeforeSegment = 0;

  for (let routeIndex = target.routeIndex; routeIndex < target.route.length; routeIndex += 1) {
    const targetTileId = target.route[routeIndex];
    const targetTile = targetTileId ? board.tiles[targetTileId] : undefined;

    if (!targetTile) {
      return aimDirectlyAtCurrentPosition(towerPosition, target);
    }

    const segmentEnd = targetTile.center;
    const segmentLength = distance(segmentStart, segmentEnd);

    if (segmentLength <= EPSILON) {
      segmentStart = copyVec2(segmentEnd);
      continue;
    }

    const segmentTime = segmentLength / target.speed;
    const enemyVelocity = scale(normalize(subtract(segmentEnd, segmentStart)), target.speed);
    const segmentSolution = solveSegmentIntercept(
      towerPosition,
      segmentStart,
      enemyVelocity,
      projectileSpeed,
      elapsedBeforeSegment,
      segmentTime,
      projectileMaxAge
    );

    if (segmentSolution !== null) {
      return buildPredictedAim(towerPosition, segmentStart, enemyVelocity, elapsedBeforeSegment, segmentSolution);
    }

    elapsedBeforeSegment += segmentTime;

    if (elapsedBeforeSegment > projectileMaxAge + EPSILON) {
      break;
    }

    segmentStart = copyVec2(segmentEnd);
  }

  return aimDirectlyAtCurrentPosition(towerPosition, target);
}

/** Builds direct current-position aim used for stationary targets and impossible intercepts. */
function aimDirectlyAtCurrentPosition(towerPosition: Vec2, target: EnemyState): ProjectileAimSolution {
  const aimPoint = copyVec2(target.position);

  return {
    direction: normalize(subtract(aimPoint, towerPosition)),
    aimPoint,
    interceptTime: null
  };
}

/**
 * Solves one route segment for the earliest valid intercept time inside it.
 *
 * `elapsedBeforeSegment` is time spent before this segment. The unknown `s` is
 * seconds after `segmentStart`; total projectile travel time is
 * `elapsedBeforeSegment + s`.
 */
function solveSegmentIntercept(
  towerPosition: Vec2,
  segmentStart: Vec2,
  enemyVelocity: Vec2,
  projectileSpeed: number,
  elapsedBeforeSegment: number,
  segmentTime: number,
  projectileMaxAge: number
): number | null {
  const fromTower = subtract(segmentStart, towerPosition);
  const projectileSpeedSquared = projectileSpeed * projectileSpeed;
  const a = dot(enemyVelocity, enemyVelocity) - projectileSpeedSquared;
  const b = 2 * (dot(fromTower, enemyVelocity) - projectileSpeedSquared * elapsedBeforeSegment);
  const c = dot(fromTower, fromTower) - projectileSpeedSquared * elapsedBeforeSegment * elapsedBeforeSegment;
  const roots = solveQuadratic(a, b, c);

  return roots
    .filter((root) => isValidSegmentTime(root, elapsedBeforeSegment, segmentTime, projectileMaxAge))
    .sort((left, right) => left - right)[0] ?? null;
}

/** Solves a quadratic equation, falling back to a linear solve when needed. */
function solveQuadratic(a: number, b: number, c: number): number[] {
  if (Math.abs(a) <= EPSILON) {
    return Math.abs(b) <= EPSILON ? [] : [-c / b];
  }

  const discriminant = b * b - 4 * a * c;

  if (discriminant < -EPSILON) {
    return [];
  }

  const root = Math.sqrt(Math.max(0, discriminant));

  return [(-b - root) / (2 * a), (-b + root) / (2 * a)];
}

/** Checks that a root lies on the route segment and within projectile lifetime. */
function isValidSegmentTime(
  segmentSeconds: number,
  elapsedBeforeSegment: number,
  segmentTime: number,
  projectileMaxAge: number
): boolean {
  if (!Number.isFinite(segmentSeconds)) {
    return false;
  }

  if (segmentSeconds < -EPSILON || segmentSeconds > segmentTime + EPSILON) {
    return false;
  }

  const interceptTime = elapsedBeforeSegment + Math.max(0, segmentSeconds);

  return interceptTime <= projectileMaxAge + EPSILON;
}

/** Converts a valid segment solve into the direction and world-space aim point. */
function buildPredictedAim(
  towerPosition: Vec2,
  segmentStart: Vec2,
  enemyVelocity: Vec2,
  elapsedBeforeSegment: number,
  segmentSeconds: number
): ProjectileAimSolution {
  const clampedSegmentSeconds = Math.max(0, segmentSeconds);
  const aimPoint = add(segmentStart, scale(enemyVelocity, clampedSegmentSeconds));

  return {
    direction: normalize(subtract(aimPoint, towerPosition)),
    aimPoint,
    interceptTime: elapsedBeforeSegment + clampedSegmentSeconds
  };
}
