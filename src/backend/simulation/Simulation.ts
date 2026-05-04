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
import { advanceClearedWaves, advanceWaveSpawning, areAllWavesComplete, startRun } from "./waves.js";
import { add, copyVec2, distance, distanceSquared, normalize, scale, subtract } from "../math/vector.js";
import { getTowerDefinition, type TowerContentDefinition } from "../game/content.js";
import { calculateTowerSellRefund, getNextTowerUpgradeCost } from "../game/towerEconomy.js";
import { getEffectiveFireRate, getTowerLevelStats, TOWER_MAX_LEVEL } from "../game/towerStats.js";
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
  SellTowerCommand,
  TileId,
  TowerAttackDefinition,
  UpgradeTowerCommand,
  TowerState
} from "../game/types.js";

const EPSILON = 0.0001;
const LASER_EFFECT_MAX_AGE = 0.18;
const EXPLOSION_EFFECT_MAX_AGE = 0.24;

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

    const waveAdvance = advanceWaveSpawning(state, dt, (prefix) => nextEntityId(state, prefix));
    this.moveEnemies(state, waveAdvance.enemyMovementDt);
    this.updateTowerCooldowns(state, dt);
    this.ageCombatEffects(state, dt);
    this.fireReadyTowers(state);
    this.moveProjectiles(state, dt);
    this.resolveProjectileCollisions(state);
    this.expireProjectiles(state);
    this.applyDamage(state);
    this.applyRewards(state);
    this.cleanupEntities(state);
    advanceClearedWaves(state);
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

    if (command.type === "sellTower") {
      this.applySellTower(state, command);
      return;
    }

    if (command.type === "upgradeTower") {
      this.applyUpgradeTower(state, command);
      return;
    }

    startRun(state, command.commandId);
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
    const towerDefinition = getTowerDefinition(command.towerType ?? "basic");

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

  /**
   * Removes a placed tower, refunds part of its cost, and opens the board tile again.
   *
   * Selling is an active-run command, but terminal outcomes stay immutable. The
   * board path and active enemy routes are recomputed after the tile opens so
   * future spawns and current enemies can immediately use the new shortest path.
   */
  private applySellTower(state: GameState, command: SellTowerCommand): void {
    if (state.status === "won" || state.status === "lost") {
      pushNotice(state, "sellRejectedRunTerminal", command.commandId, command.tileId);
      return;
    }

    const tile = state.board.tiles[command.tileId];

    if (!tile) {
      pushNotice(state, "sellRejectedInvalidTile", command.commandId, command.tileId);
      return;
    }

    const tower =
      tile.blockedByTowerId === null
        ? undefined
        : state.towers.find((candidate) => candidate.id === tile.blockedByTowerId);

    if (!tower) {
      pushNotice(state, "sellRejectedNoTower", command.commandId, command.tileId);
      return;
    }

    state.player.money += calculateTowerSellRefund(tower.totalInvested);
    state.towers = state.towers.filter((candidate) => candidate.id !== tower.id);
    tile.blockedByTowerId = null;
    state.board.currentPath = findPath(state.board, state.board.entranceTileId, state.board.goalTileId);
    state.board.pathVersion += 1;

    for (const enemy of state.enemies) {
      if (!isActiveEnemy(enemy)) {
        continue;
      }

      const route = findPath(state.board, enemy.currentTileId, state.board.goalTileId);

      if (route.length === 0) {
        continue;
      }

      enemy.route = route;
      // Index 1 means "head toward the next tile" because index 0 is the enemy's current tile.
      enemy.routeIndex = Math.min(1, route.length);
    }
  }

  /**
   * Advances one placed tower to its next level and refreshes its next shot.
   *
   * Upgrading changes only that tower's stats and economy fields. Board
   * occupancy, enemy routes, already-fired projectiles, and combat effects are
   * left alone because an upgrade does not move or remove the tower.
   */
  private applyUpgradeTower(state: GameState, command: UpgradeTowerCommand): void {
    if (state.status === "won" || state.status === "lost") {
      pushNotice(state, "upgradeRejectedRunTerminal", command.commandId, undefined, command.towerId);
      return;
    }

    const tower = state.towers.find((candidate) => candidate.id === command.towerId);

    if (!tower) {
      pushNotice(state, "upgradeRejectedInvalidTower", command.commandId, undefined, command.towerId);
      return;
    }

    if (tower.level >= TOWER_MAX_LEVEL) {
      pushNotice(state, "upgradeRejectedMaxLevel", command.commandId, undefined, command.towerId);
      return;
    }

    const upgradeCost = getNextTowerUpgradeCost(tower.towerType, tower.level);

    if (upgradeCost === null) {
      pushNotice(state, "upgradeRejectedMaxLevel", command.commandId, undefined, command.towerId);
      return;
    }

    if (state.player.money < upgradeCost) {
      pushNotice(state, "upgradeRejectedInsufficientMoney", command.commandId, undefined, command.towerId);
      return;
    }

    const nextLevelStats = getTowerLevelStats(tower.towerType, tower.level + 1);

    state.player.money -= upgradeCost;
    tower.level = nextLevelStats.level;
    tower.totalInvested += upgradeCost;
    tower.range = nextLevelStats.range;
    tower.fireRate = nextLevelStats.fireRate;
    tower.attack = cloneTowerAttack(nextLevelStats.attack);
    // The v1 upgrade is intentionally tactical: a paid upgrade readies the next shot immediately.
    tower.cooldownRemaining = 0;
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
   * Lets ready towers choose targets and perform their attack behavior.
   *
   * Basic and missile towers launch free, non-homing projectiles. Laser towers
   * queue immediate line damage. Boost towers never attack directly.
   */
  private fireReadyTowers(state: GameState): void {
    for (const tower of state.towers) {
      if (tower.cooldownRemaining > 0 || tower.attack.kind === "boost") {
        continue;
      }

      const target = findBestTarget(tower, state.enemies);

      if (!target) {
        continue;
      }

      const fired = this.fireTowerAtTarget(state, tower, target);

      if (fired) {
        // Fire rate is shots per second, so cooldown is the inverse interval between shots.
        tower.cooldownRemaining = 1 / getEffectiveFireRate(state.towers, tower);
      }
    }
  }

  /** Routes one ready tower to the concrete attack implementation for its mode. */
  private fireTowerAtTarget(state: GameState, tower: TowerState, target: EnemyState): boolean {
    if (tower.attack.kind === "laser") {
      return this.fireLaser(state, tower, target);
    }

    if (tower.attack.kind === "bullet" || tower.attack.kind === "missile") {
      return this.fireProjectile(state, tower, target);
    }

    return false;
  }

  /**
   * Launches a free projectile from a basic or missile tower.
   *
   * The projectile remembers its starting position for the current tick so the
   * collision system can later sweep from previous to current position.
   */
  private fireProjectile(state: GameState, tower: TowerState, target: EnemyState): boolean {
    if (tower.attack.kind !== "bullet" && tower.attack.kind !== "missile") {
      return false;
    }

    const direction = normalize(subtract(target.position, tower.position));

    // A zero vector would create a stationary projectile, so skip perfectly overlapping shots.
    if (direction.x === 0 && direction.y === 0) {
      return false;
    }

    const projectile: ProjectileState = {
      id: nextEntityId(state, "projectile"),
      sourceTowerId: tower.id,
      projectileType: tower.attack.kind === "missile" ? "missile" : "bullet",
      position: copyVec2(tower.position),
      previousPosition: copyVec2(tower.position),
      velocity: scale(direction, tower.attack.projectileSpeed),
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
   * Applies one instant laser beam through the target and out to tower range.
   *
   * The beam uses circle-vs-segment checks against every active enemy so a
   * single shot can pierce several enemies without depending on scan order.
   */
  private fireLaser(state: GameState, tower: TowerState, target: EnemyState): boolean {
    if (tower.attack.kind !== "laser") {
      return false;
    }

    const direction = normalize(subtract(target.position, tower.position));

    // A zero-length beam would have no stable facing direction.
    if (direction.x === 0 && direction.y === 0) {
      return false;
    }

    const start = copyVec2(tower.position);
    const end = add(start, scale(direction, tower.range));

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
        this.resolveMissileExplosion(state, projectile, bestHitPoint);
        continue;
      }

      // Damage is deferred so collision detection does not mutate enemy health mid-scan.
      state.damagePackets.push({
        sourceId: projectile.sourceTowerId,
        targetId: bestHit.enemy.id,
        amount: projectile.damage
      });
    }
  }

  /** Queues missile splash damage and records the explosion effect for snapshots. */
  private resolveMissileExplosion(state: GameState, projectile: ProjectileState, position: ProjectileState["position"]): void {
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

  /** Advances short-lived combat visuals and removes effects whose display time elapsed. */
  private ageCombatEffects(state: GameState, dt: number): void {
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
      areAllWavesComplete(state) &&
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
  const levelStats = getTowerLevelStats(definition.towerType, 1);

  return {
    id,
    towerType: definition.towerType,
    tileId,
    position: { ...position },
    level: 1,
    totalInvested: definition.cost,
    range: levelStats.range,
    fireRate: levelStats.fireRate,
    cooldownRemaining: 0,
    attack: cloneTowerAttack(levelStats.attack)
  };
}

/** Copies a tower attack definition so placed towers do not share nested content objects. */
function cloneTowerAttack(attack: TowerAttackDefinition): TowerAttackDefinition {
  return { ...attack };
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
  tileId?: TileId,
  towerId?: EntityId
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

  if (towerId !== undefined) {
    notice.towerId = towerId;
  }

  state.notices.push(notice);
}
