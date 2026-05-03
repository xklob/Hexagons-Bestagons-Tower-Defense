/**
 * Ordered simulation systems for EDHB's headless tower-defense run.
 *
 * `Simulation` mutates `GameState` in place. Commands enter at the top of a
 * tick, then wave spawning, movement, targeting, projectile collision, damage,
 * rewards, cleanup, and status updates run in a fixed order. Keeping these
 * rules centralized avoids entity callbacks or event buses for gameplay.
 */

import { findPath } from "./pathing.js";
import { findSegmentCircleIntersection } from "./collision.js";
import { add, copyVec2, distance, distanceSquared, normalize, scale, subtract } from "../math/vector.js";
import {
  DEFAULT_GAME_CONTENT,
  getEnemyDefinition,
  getTowerDefinition,
  type TowerContentDefinition
} from "../game/content.js";
import type {
  BoardState,
  BuildTowerCommand,
  DamagePacket,
  EnemyState,
  EntityId,
  GameCommand,
  GameState,
  ProjectileState,
  SimulationNotice,
  SimulationNoticeCode,
  TileId,
  TowerState
} from "../game/types.js";

const EPSILON = 0.0001;

/** Runs one deterministic simulation tick against the mutable game state. */
export class Simulation {
  /**
   * Applies queued commands and advances every ordered system once.
   *
   * The order is gameplay-significant: towers can be built before spawning,
   * enemies move before towers fire, projectiles collide before damage is
   * applied, and rewards are paid before dead entities are removed.
   */
  tick(state: GameState, commands: GameCommand[], dt: number): void {
    state.notices = [];

    // Commands are the only external input for the tick; each is applied before autonomous systems run.
    for (const command of commands) {
      this.applyCommand(state, command);
    }

    this.updateWaveSpawning(state, dt);
    this.moveEnemies(state, dt);
    this.updateTowerCooldowns(state, dt);
    this.fireReadyTowers(state);
    this.moveProjectiles(state, dt);
    this.resolveProjectileCollisions(state);
    this.expireProjectiles(state);
    this.applyDamage(state);
    this.applyRewards(state);
    this.cleanupEntities(state);
    this.updateRunStatus(state);

    state.tick += 1;
    state.time += dt;
  }

  /** Dispatches a public command to the matching private command handler. */
  private applyCommand(state: GameState, command: GameCommand): void {
    if (command.type === "buildTower") {
      this.applyBuildTower(state, command);
      return;
    }

    this.applyStartWave(state, command.commandId);
  }

  /**
   * Validates and applies a tower build command.
   *
   * The function first rejects impossible or unaffordable placements, then
   * checks a preview board to prove future spawns and every active enemy still
   * have routes to the goal. Only after all validation succeeds does it mutate
   * the real board, spend money, create the tower, and apply enemy reroutes.
   */
  private applyBuildTower(state: GameState, command: BuildTowerCommand): void {
    const tile = state.board.tiles[command.tileId];
    const towerDefinition = getTowerDefinition(command.towerType ?? "starter");

    if (!tile) {
      pushNotice(state, "buildRejectedInvalidTile", command.commandId, command.tileId);
      return;
    }

    if (!tile.buildable || tile.blockedByTowerId !== null) {
      pushNotice(state, "buildRejectedTileUnavailable", command.commandId, command.tileId);
      return;
    }

    if (state.player.money < towerDefinition.cost) {
      pushNotice(state, "buildRejectedInsufficientMoney", command.commandId, command.tileId);
      return;
    }

    // Builds cannot appear directly under an active enemy because that would create ambiguous collision.
    if (state.enemies.some((enemy) => isActiveEnemy(enemy) && enemy.currentTileId === command.tileId)) {
      pushNotice(state, "buildRejectedOccupiedTile", command.commandId, command.tileId);
      return;
    }

    // Preview the blockage before mutating the real board so failed builds leave state untouched.
    const previewBoard = cloneBoardWithBlockedTile(state.board, command.tileId);
    const futureSpawnPath = findPath(previewBoard, previewBoard.entranceTileId, previewBoard.goalTileId);

    if (futureSpawnPath.length === 0) {
      pushNotice(state, "buildRejectedNoPath", command.commandId, command.tileId);
      return;
    }

    // Store valid reroutes by enemy ID so they can be applied after the build is committed.
    const reroutes = new Map<EntityId, TileId[]>();

    for (const enemy of state.enemies) {
      if (!isActiveEnemy(enemy)) {
        continue;
      }

      // Active enemies route from their current tile, not the original entrance.
      const route = findPath(previewBoard, enemy.currentTileId, previewBoard.goalTileId);

      if (route.length === 0) {
        pushNotice(state, "buildRejectedNoPath", command.commandId, command.tileId);
        return;
      }

      reroutes.set(enemy.id, route);
    }

    // Every required path is valid now, so commit all placement side effects together.
    const towerId = nextEntityId(state, "tower");
    tile.blockedByTowerId = towerId;
    state.player.money -= towerDefinition.cost;
    state.board.currentPath = futureSpawnPath;
    state.board.pathVersion += 1;

    state.towers.push(createTower(towerId, command.tileId, tile.center, towerDefinition));

    for (const enemy of state.enemies) {
      const route = reroutes.get(enemy.id);

      if (route) {
        enemy.route = route;
        // Index 1 means "head toward the next tile" because index 0 is the enemy's current tile.
        enemy.routeIndex = Math.min(1, route.length);
      }
    }
  }

  /** Starts wave spawning unless another wave or active enemy is still in progress. */
  private applyStartWave(state: GameState, commandId: string | undefined): void {
    if (state.wave.status === "spawning" || state.enemies.some(isActiveEnemy)) {
      pushNotice(state, "waveAlreadyActive", commandId);
      return;
    }

    state.status = "running";
    state.wave.status = "spawning";
    state.wave.remainingEnemies = state.wave.totalEnemies;
    state.wave.spawnTimer = 0;
  }

  /**
   * Advances the wave spawn timer and creates enemies whenever the timer crosses zero.
   *
   * The loop supports large `dt` values by spawning multiple enemies if one
   * tick covers more than one spawn interval.
   */
  private updateWaveSpawning(state: GameState, dt: number): void {
    if (state.wave.status !== "spawning") {
      return;
    }

    state.wave.spawnTimer -= dt;

    while (state.wave.remainingEnemies > 0 && state.wave.spawnTimer <= 0) {
      this.spawnEnemy(state);
      state.wave.remainingEnemies -= 1;
      // Push the timer forward by one interval while preserving any overshoot from this tick.
      state.wave.spawnTimer += state.wave.spawnInterval;
    }

    if (state.wave.remainingEnemies === 0) {
      state.wave.status = "complete";
    }
  }

  /** Creates one enemy at the entrance using the board path that was current at spawn time. */
  private spawnEnemy(state: GameState): void {
    const route = [...state.board.currentPath];
    const entrance = state.board.tiles[state.board.entranceTileId];
    const enemyDefinition = getEnemyDefinition(DEFAULT_GAME_CONTENT.wave.enemyType);

    if (!entrance || route.length === 0) {
      return;
    }

    state.enemies.push({
      id: nextEntityId(state, "enemy"),
      enemyType: enemyDefinition.enemyType,
      position: { ...entrance.center },
      currentTileId: state.board.entranceTileId,
      route,
      routeIndex: 1,
      hp: enemyDefinition.maxHp,
      maxHp: enemyDefinition.maxHp,
      speed: enemyDefinition.speed,
      radius: enemyDefinition.radius,
      reward: enemyDefinition.reward,
      leakDamage: enemyDefinition.leakDamage,
      dead: false,
      reachedGoal: false
    });
  }

  /**
   * Moves active enemies along their current tile routes.
   *
   * Each enemy spends its available distance for this tick one segment at a
   * time. If it reaches a tile center with distance left over, it advances to
   * the next route index and continues moving in the same tick.
   */
  private moveEnemies(state: GameState, dt: number): void {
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

  /** Reduces each tower cooldown by the elapsed tick time without going below zero. */
  private updateTowerCooldowns(state: GameState, dt: number): void {
    for (const tower of state.towers) {
      tower.cooldownRemaining = Math.max(0, tower.cooldownRemaining - dt);
    }
  }

  /**
   * Lets ready towers choose targets and launch free, non-homing projectiles.
   *
   * Projectiles remember their starting position for the current tick so the
   * collision system can later sweep from previous to current position.
   */
  private fireReadyTowers(state: GameState): void {
    for (const tower of state.towers) {
      if (tower.cooldownRemaining > 0) {
        continue;
      }

      const target = findBestTarget(tower, state.enemies);

      if (!target) {
        continue;
      }

      const direction = normalize(subtract(target.position, tower.position));

      // A zero vector would create a stationary projectile, so skip perfectly overlapping shots.
      if (direction.x === 0 && direction.y === 0) {
        continue;
      }

      const projectile: ProjectileState = {
        id: nextEntityId(state, "projectile"),
        sourceTowerId: tower.id,
        position: copyVec2(tower.position),
        previousPosition: copyVec2(tower.position),
        velocity: scale(direction, tower.projectileSpeed),
        radius: tower.projectileRadius,
        damage: tower.damage,
        age: 0,
        maxAge: tower.projectileMaxAge,
        destroyed: false
      };

      state.projectiles.push(projectile);
      // Fire rate is shots per second, so cooldown is the inverse interval between shots.
      tower.cooldownRemaining = 1 / tower.fireRate;
    }
  }

  /**
   * Moves projectiles forward and records the swept segment for collision.
   *
   * Movement is capped to the projectile's remaining lifetime so collision can
   * still run against the final live segment before the projectile expires.
   */
  private moveProjectiles(state: GameState, dt: number): void {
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
  private resolveProjectileCollisions(state: GameState): void {
    for (const projectile of state.projectiles) {
      if (projectile.destroyed) {
        continue;
      }

      // `t` is the hit fraction from previousPosition (0) to position (1).
      let bestHit: { enemy: EnemyState; t: number } | null = null;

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
        }
      }

      if (!bestHit) {
        continue;
      }

      projectile.destroyed = true;
      // Damage is deferred so collision detection does not mutate enemy health mid-scan.
      state.damagePackets.push({
        sourceId: projectile.sourceTowerId,
        targetId: bestHit.enemy.id,
        amount: projectile.damage
      });
    }
  }

  /** Marks projectiles whose lifetime has elapsed so cleanup can remove them. */
  private expireProjectiles(state: GameState): void {
    for (const projectile of state.projectiles) {
      if (projectile.destroyed) {
        continue;
      }

      if (projectile.age >= projectile.maxAge) {
        projectile.destroyed = true;
      }
    }
  }

  /**
   * Applies queued damage packets to active enemies and queues rewards for kills.
   *
   * Damage is processed after all projectile collision checks, which keeps
   * collision scanning independent of enemy health mutations inside the same tick.
   */
  private applyDamage(state: GameState): void {
    for (const packet of state.damagePackets) {
      const enemy = state.enemies.find((candidate) => candidate.id === packet.targetId);

      if (!enemy || !isActiveEnemy(enemy)) {
        continue;
      }

      enemy.hp -= packet.amount;

      if (enemy.hp <= 0) {
        enemy.dead = true;
        // Rewards are deferred so money changes happen in the dedicated reward system.
        state.pendingRewards.push({
          sourceId: packet.sourceId,
          amount: enemy.reward
        });
      }
    }

    state.damagePackets = [];
  }

  /** Pays all queued rewards to the player and clears the reward queue. */
  private applyRewards(state: GameState): void {
    for (const reward of state.pendingRewards) {
      state.player.money += reward.amount;
    }

    state.pendingRewards = [];
  }

  /** Removes dead, leaked, and destroyed entities after their effects have been applied. */
  private cleanupEntities(state: GameState): void {
    state.enemies = state.enemies.filter((enemy) => !enemy.dead && !enemy.reachedGoal);
    state.projectiles = state.projectiles.filter((projectile) => !projectile.destroyed);
  }

  /** Updates the coarse run lifecycle after combat, leaks, and cleanup complete. */
  private updateRunStatus(state: GameState): void {
    if (state.player.health <= 0) {
      state.status = "lost";
      return;
    }

    if (
      state.status === "running" &&
      state.wave.status === "complete" &&
      !state.enemies.some(isActiveEnemy)
    ) {
      state.status = "won";
    }
  }
}

/** Builds the concrete mutable tower state from a static tower definition. */
function createTower(
  id: EntityId,
  tileId: TileId,
  position: TowerState["position"],
  definition: TowerContentDefinition
): TowerState {
  return {
    id,
    towerType: definition.towerType,
    tileId,
    position: { ...position },
    range: definition.range,
    fireRate: definition.fireRate,
    cooldownRemaining: 0,
    projectileSpeed: definition.projectileSpeed,
    projectileRadius: definition.projectileRadius,
    projectileMaxAge: definition.projectileMaxAge,
    damage: definition.damage
  };
}

/**
 * Selects the active enemy farthest along its route within tower range.
 *
 * `routeIndex` is a simple progress proxy for this first simulation slice.
 */
function findBestTarget(tower: TowerState, enemies: EnemyState[]): EnemyState | null {
  let best: EnemyState | null = null;
  const rangeSquared = tower.range * tower.range;

  for (const enemy of enemies) {
    // Compare squared distance to avoid a square root for every range check.
    if (!isActiveEnemy(enemy) || distanceSquared(tower.position, enemy.position) > rangeSquared) {
      continue;
    }

    if (!best || enemy.routeIndex > best.routeIndex) {
      best = enemy;
    }
  }

  return best;
}

/**
 * Clones board tiles while pretending one tile is blocked by a tower.
 *
 * Build validation uses this preview to test future paths and active reroutes
 * before committing money, tower state, or board mutation to the real state.
 */
function cloneBoardWithBlockedTile(board: BoardState, blockedTileId: TileId): BoardState {
  const tiles = Object.fromEntries(
    Object.entries(board.tiles).map(([id, tile]) => [
      id,
      {
        ...tile,
        coord: { ...tile.coord },
        center: { ...tile.center },
        blockedByTowerId: id === blockedTileId ? "__preview__" : tile.blockedByTowerId
      }
    ])
  );

  return {
    ...board,
    tiles
  };
}

/** Returns whether an enemy still participates in movement, targeting, and collision. */
function isActiveEnemy(enemy: EnemyState): boolean {
  return !enemy.dead && !enemy.reachedGoal;
}

/** Allocates deterministic entity IDs from the state's monotonically increasing counter. */
function nextEntityId(state: GameState, prefix: string): EntityId {
  const id = `${prefix}-${state.nextEntityNumber}`;
  state.nextEntityNumber += 1;
  return id;
}

/** Adds a structured simulation notice without embedding human-facing UI text. */
function pushNotice(
  state: GameState,
  code: SimulationNoticeCode,
  commandId?: string,
  tileId?: TileId
): void {
  const notice: SimulationNotice = {
    code,
    tick: state.tick
  };

  // Optional fields are omitted instead of set to undefined so snapshots stay compact.
  if (commandId !== undefined) {
    notice.commandId = commandId;
  }

  if (tileId !== undefined) {
    notice.tileId = tileId;
  }

  state.notices.push(notice);
}
