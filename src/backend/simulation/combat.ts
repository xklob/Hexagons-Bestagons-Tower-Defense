/**
 * Tower combat, projectile resolution, damage, rewards, and cleanup systems.
 *
 * These functions run after wave spawning and enemy movement inside the ordered
 * simulation tick. They mutate only combat-related fields on `GameState` and
 * intentionally defer health, reward, and cleanup side effects into separate
 * phases so collision scans stay deterministic.
 */

import { findSegmentCircleIntersection } from "./collision.js";
import { isActiveEnemy, nextEntityId } from "./entities.js";
import { calculateProjectileAim } from "./projectileAiming.js";
import { selectTowerTarget } from "./targeting.js";
import { add, copyVec2, distance, normalize, scale, subtract } from "../math/vector.js";
import {
  consumeActiveSupportShieldDamage,
  getActiveSupportShieldTotals,
  getActiveSupportShieldSourceIds
} from "../game/enemyShields.js";
import { getEffectiveFireRate } from "../game/towerStats.js";
import type { EnemyState, GameState, ProjectileState, ShieldBreakKind, TowerState, Vec2 } from "../game/types.js";

const LASER_EFFECT_MAX_AGE = 0.18;
const PROJECTILE_IMPACT_EFFECT_MAX_AGE = 0.16;
const EXPLOSION_EFFECT_MAX_AGE = 0.24;
const SHIELD_BREAK_EFFECT_MAX_AGE = 0.34;
const ENEMY_DEATH_EFFECT_MAX_AGE = 0.42;
const BOSS_DEATH_EFFECT_MAX_AGE = 0.76;

/** Reduces each tower cooldown by the elapsed tick time without going below zero. */
export function updateTowerCooldowns(state: GameState, dt: number): void {
  for (const tower of state.towers) {
    tower.cooldownRemaining = Math.max(0, tower.cooldownRemaining - dt);
  }
}

/**
 * Lets ready towers choose targets and perform their attack behavior.
 *
 * Basic towers launch fixed-velocity bullets. Missile towers launch projectiles
 * that remember a sticky target for the separate steering phase. Laser towers
 * queue immediate line damage. Boost towers never attack directly.
 */
export function fireReadyTowers(state: GameState): void {
  for (const tower of state.towers) {
    if (tower.cooldownRemaining > 0 || tower.targeting === null || tower.attack.kind === "boost" || tower.attack.kind === "wall") {
      continue;
    }

    const target = selectTowerTarget(tower, state.enemies);

    if (!target) {
      continue;
    }

    const fired = fireTowerAtTarget(state, tower, target);

    if (fired) {
      // Fire rate is shots per second, so cooldown is the inverse interval between shots.
      tower.cooldownRemaining = 1 / getEffectiveFireRate(state.towers, tower);
    }
  }
}

/** Routes one ready tower to the concrete attack implementation for its mode. */
function fireTowerAtTarget(state: GameState, tower: TowerState, target: EnemyState): boolean {
  if (tower.attack.kind === "laser") {
    return fireLaser(state, tower, target);
  }

  if (tower.attack.kind === "bullet" || tower.attack.kind === "missile") {
    return fireProjectile(state, tower, target);
  }

  return false;
}

/**
 * Launches a free projectile from a basic or missile tower.
 *
 * The projectile remembers its starting position for the current tick so the
 * collision system can later sweep from previous to current position.
 */
function fireProjectile(state: GameState, tower: TowerState, target: EnemyState): boolean {
  if (tower.attack.kind !== "bullet" && tower.attack.kind !== "missile") {
    return false;
  }

  const aim = calculateProjectileAim(
    tower.position,
    target,
    state.board,
    tower.attack.projectileSpeed,
    tower.attack.projectileMaxAge
  );
  const direction = aim.direction;

  // A zero vector would create a stationary projectile, so skip perfectly overlapping shots.
  if (direction.x === 0 && direction.y === 0) {
    return false;
  }

  const projectile: ProjectileState = {
    id: nextEntityId(state, "projectile"),
    sourceTowerId: tower.id,
    projectileType: tower.attack.kind === "missile" ? "missile" : "bullet",
    targetEnemyId: tower.attack.kind === "missile" ? target.id : null,
    position: copyVec2(tower.position),
    previousPosition: copyVec2(tower.position),
    velocity: scale(direction, tower.attack.projectileSpeed),
    turnRate: tower.attack.kind === "missile" ? tower.attack.projectileTurnRate : null,
    radius: tower.attack.projectileRadius,
    damage: tower.attack.damage,
    age: 0,
    maxAge: tower.attack.projectileMaxAge,
    destroyed: false
  };

  if (tower.attack.kind === "missile") {
    projectile.splashRadius = tower.attack.splashRadius;
  }

  state.projectiles.push(projectile);
  return true;
}

/**
 * Applies one instant laser beam through the target and out to the board edge.
 *
 * The beam uses circle-vs-segment checks against every active enemy so a single
 * shot can pierce several enemies without depending on scan order. Laser target
 * selection is board-wide; this function keeps the visual and damage segment
 * bounded to the current tileset.
 */
function fireLaser(state: GameState, tower: TowerState, target: EnemyState): boolean {
  if (tower.attack.kind !== "laser") {
    return false;
  }

  const direction = normalize(subtract(target.position, tower.position));

  // A zero-length beam would have no stable facing direction.
  if (direction.x === 0 && direction.y === 0) {
    return false;
  }

  const start = copyVec2(tower.position);
  const end = getBoardEdgePoint(start, direction, state.board);

  state.combatEffects.push({
    id: nextEntityId(state, "effect"),
    effectType: "laser",
    sourceTowerId: tower.id,
    start,
    end,
    width: tower.attack.beamWidth,
    age: 0,
    maxAge: LASER_EFFECT_MAX_AGE
  });

  for (const enemy of state.enemies) {
    if (!isActiveEnemy(enemy)) {
      continue;
    }

    const hit = findSegmentCircleIntersection(start, end, enemy.position, enemy.radius + tower.attack.beamWidth / 2);

    if (!hit) {
      continue;
    }

    state.damagePackets.push({
      sourceId: tower.id,
      targetId: enemy.id,
      amount: tower.attack.damage
    });
  }

  return true;
}

/** Extends a ray from the tower until it exits the board's rendered tile bounds. */
function getBoardEdgePoint(start: Vec2, direction: Vec2, board: GameState["board"]): Vec2 {
  const bounds = getBoardBounds(board);
  const distances = [
    getAxisExitDistance(start.x, direction.x, bounds.minX, bounds.maxX),
    getAxisExitDistance(start.y, direction.y, bounds.minY, bounds.maxY)
  ].filter((distanceToEdge) => Number.isFinite(distanceToEdge) && distanceToEdge >= 0);
  const distanceToBoardEdge = Math.min(...distances);

  if (!Number.isFinite(distanceToBoardEdge)) {
    return copyVec2(start);
  }

  return add(start, scale(direction, distanceToBoardEdge));
}

/** Measures the rectangular world-space bounds occupied by board tile hexes. */
function getBoardBounds(board: GameState["board"]): { minX: number; maxX: number; minY: number; maxY: number } {
  const centers = Object.values(board.tiles).map((tile) => tile.center);

  return {
    minX: Math.min(...centers.map((center) => center.x)) - board.tileRadius,
    maxX: Math.max(...centers.map((center) => center.x)) + board.tileRadius,
    minY: Math.min(...centers.map((center) => center.y)) - board.tileRadius,
    maxY: Math.max(...centers.map((center) => center.y)) + board.tileRadius
  };
}

/** Returns how far a ray travels along one axis before it reaches a min or max edge. */
function getAxisExitDistance(start: number, direction: number, min: number, max: number): number {
  if (direction > 0) {
    return (max - start) / direction;
  }

  if (direction < 0) {
    return (min - start) / direction;
  }

  return Number.POSITIVE_INFINITY;
}

/**
 * Moves projectiles forward and records the swept segment for collision.
 *
 * Movement is capped to the projectile's remaining lifetime so collision can
 * still run against the final live segment before the projectile expires.
 */
export function moveProjectiles(state: GameState, dt: number): void {
  for (const projectile of state.projectiles) {
    if (projectile.destroyed) {
      continue;
    }

    projectile.previousPosition = copyVec2(projectile.position);
    // `liveDt` prevents a projectile from traveling after its lifetime has already ended.
    const liveDt = Math.min(dt, Math.max(0, projectile.maxAge - projectile.age));
    projectile.position = add(projectile.position, scale(projectile.velocity, liveDt));
    projectile.age += liveDt;

    if (liveDt === 0) {
      // Mark already-expired projectiles for cleanup after collision/damage systems finish.
      projectile.destroyed = true;
    }
  }
}

/**
 * Converts projectile/enemy intersections into deferred damage packets.
 *
 * A projectile may cross several enemies in one tick. The earliest hit along
 * the movement segment wins, matching a physical shot that stops on contact.
 */
export function resolveProjectileCollisions(state: GameState): void {
  for (const projectile of state.projectiles) {
    if (projectile.destroyed) {
      continue;
    }

    // `t` is the hit fraction from previousPosition (0) to position (1).
    let bestHit: { enemy: EnemyState; t: number } | null = null;
    let bestHitPoint = projectile.position;

    for (const enemy of state.enemies) {
      if (!isActiveEnemy(enemy)) {
        continue;
      }

      // Use combined radii so circular projectiles collide with circular enemies.
      const hit = findSegmentCircleIntersection(
        projectile.previousPosition,
        projectile.position,
        enemy.position,
        projectile.radius + enemy.radius
      );

      if (!hit) {
        continue;
      }

      // Keep the closest hit along this tick's travel segment.
      if (!bestHit || hit.t < bestHit.t) {
        bestHit = { enemy, t: hit.t };
        bestHitPoint = hit.point;
      }
    }

    if (!bestHit) {
      continue;
    }

    projectile.destroyed = true;

    if (projectile.projectileType === "missile" && projectile.splashRadius !== undefined) {
      resolveMissileExplosion(state, projectile, bestHitPoint);
      continue;
    }

    addProjectileImpactEffect(state, projectile, bestHitPoint);
    // Damage is deferred so collision detection does not mutate enemy health mid-scan.
    state.damagePackets.push({
      sourceId: projectile.sourceTowerId,
      targetId: bestHit.enemy.id,
      amount: projectile.damage
    });
  }
}

/** Records a short impact event for non-missile projectiles before damage is applied. */
function addProjectileImpactEffect(state: GameState, projectile: ProjectileState, position: ProjectileState["position"]): void {
  state.combatEffects.push({
    id: nextEntityId(state, "effect"),
    effectType: "projectileImpact",
    sourceTowerId: projectile.sourceTowerId,
    position: copyVec2(position),
    radius: projectile.radius * 2.4,
    age: 0,
    maxAge: PROJECTILE_IMPACT_EFFECT_MAX_AGE
  });
}

/** Queues missile splash damage and records the explosion effect for snapshots. */
function resolveMissileExplosion(state: GameState, projectile: ProjectileState, position: ProjectileState["position"]): void {
  const splashRadius = projectile.splashRadius ?? 0;

  state.combatEffects.push({
    id: nextEntityId(state, "effect"),
    effectType: "explosion",
    sourceTowerId: projectile.sourceTowerId,
    position: copyVec2(position),
    radius: splashRadius,
    age: 0,
    maxAge: EXPLOSION_EFFECT_MAX_AGE
  });

  for (const enemy of state.enemies) {
    if (!isActiveEnemy(enemy)) {
      continue;
    }

    // Include the enemy collision radius so splash behaves like a physical area effect.
    if (distance(enemy.position, position) > splashRadius + enemy.radius) {
      continue;
    }

    state.damagePackets.push({
      sourceId: projectile.sourceTowerId,
      targetId: enemy.id,
      amount: projectile.damage
    });
  }
}

/** Marks projectiles whose lifetime has elapsed so cleanup can remove them. */
export function expireProjectiles(state: GameState): void {
  for (const projectile of state.projectiles) {
    if (projectile.destroyed) {
      continue;
    }

    if (projectile.age >= projectile.maxAge) {
      projectile.destroyed = true;
    }
  }
}

/** Advances short-lived combat visuals and removes effects whose display time elapsed. */
export function ageCombatEffects(state: GameState, dt: number): void {
  for (const effect of state.combatEffects) {
    effect.age += dt;
  }

  state.combatEffects = state.combatEffects.filter((effect) => effect.age < effect.maxAge);
}

/**
 * Applies queued damage packets to active enemies and queues rewards for kills.
 *
 * Damage is processed after all projectile collision checks, which keeps
 * collision scanning independent of enemy health mutations inside the same tick.
 * A packet that starts against any active shield can break through shield
 * layers, but its overflow stops before health so one shielded hit cannot kill.
 */
export function applyDamage(state: GameState): void {
  // Capture support sources once so a support killed by one packet still protects allies for this tick.
  const activeSupportIdsAtDamageStart = getActiveSupportShieldSourceIds(state.enemies);

  for (const packet of state.damagePackets) {
    const enemy = state.enemies.find((candidate) => candidate.id === packet.targetId);

    if (!enemy || !isActiveEnemy(enemy)) {
      continue;
    }

    const supportShieldHpBefore = getActiveSupportShieldTotals(state.enemies, enemy, activeSupportIdsAtDamageStart).hp;
    const baseShieldHpBefore = enemy.baseShieldHp;
    const shieldProtectedAtPacketStart = supportShieldHpBefore > 0 || baseShieldHpBefore > 0;
    let remainingDamage = consumeActiveSupportShieldDamage(
      state.enemies,
      enemy,
      packet.amount,
      activeSupportIdsAtDamageStart
    );
    const supportShieldHpAfter = getActiveSupportShieldTotals(state.enemies, enemy, activeSupportIdsAtDamageStart).hp;

    if (supportShieldHpBefore > 0 && supportShieldHpAfter === 0) {
      addShieldBreakEffect(state, packet.sourceId, enemy, "support");
    }

    if (remainingDamage > 0 && enemy.baseShieldHp > 0) {
      const absorbed = Math.min(enemy.baseShieldHp, remainingDamage);
      enemy.baseShieldHp -= absorbed;
      remainingDamage -= absorbed;
    }

    if (baseShieldHpBefore > 0 && enemy.baseShieldHp === 0) {
      addShieldBreakEffect(state, packet.sourceId, enemy, "base");
    }

    if (remainingDamage <= 0 || shieldProtectedAtPacketStart) {
      // Any shield present at packet start absorbs the whole hit, so overflow cannot damage health.
      continue;
    }

    enemy.hp -= remainingDamage;

    if (enemy.hp <= 0) {
      enemy.dead = true;
      addEnemyDeathEffect(state, packet.sourceId, enemy);
      // Rewards are deferred so money changes happen in the dedicated reward system.
      state.pendingRewards.push({
        sourceId: packet.sourceId,
        amount: enemy.reward
      });
    }
  }

  state.damagePackets = [];
}

/** Records a short burst at an enemy when one of its shield pools is depleted. */
function addShieldBreakEffect(
  state: GameState,
  sourceId: string,
  enemy: EnemyState,
  shieldKind: ShieldBreakKind
): void {
  state.combatEffects.push({
    id: nextEntityId(state, "effect"),
    effectType: "shieldBreak",
    sourceId,
    shieldKind,
    enemyType: enemy.enemyType,
    position: copyVec2(enemy.position),
    radius: enemy.radius * (shieldKind === "support" ? 2.5 : 2.2),
    age: 0,
    maxAge: SHIELD_BREAK_EFFECT_MAX_AGE
  });
}

/** Records a death burst before cleanup removes the defeated enemy from state. */
function addEnemyDeathEffect(state: GameState, sourceId: string, enemy: EnemyState): void {
  const isBoss = enemy.enemyType === "boss";

  state.combatEffects.push({
    id: nextEntityId(state, "effect"),
    effectType: "enemyDeath",
    sourceId,
    enemyType: enemy.enemyType,
    position: copyVec2(enemy.position),
    radius: enemy.radius * (isBoss ? 3.8 : 2.6),
    age: 0,
    maxAge: isBoss ? BOSS_DEATH_EFFECT_MAX_AGE : ENEMY_DEATH_EFFECT_MAX_AGE
  });
}

/** Pays all queued rewards to the player and clears the reward queue. */
export function applyRewards(state: GameState): void {
  for (const reward of state.pendingRewards) {
    state.player.money += reward.amount;
  }

  state.pendingRewards = [];
}

/** Removes dead, leaked, and destroyed entities after their effects have been applied. */
export function cleanupEntities(state: GameState): void {
  state.enemies = state.enemies.filter((enemy) => !enemy.dead && !enemy.reachedGoal);
  state.projectiles = state.projectiles.filter((projectile) => !projectile.destroyed);
}
