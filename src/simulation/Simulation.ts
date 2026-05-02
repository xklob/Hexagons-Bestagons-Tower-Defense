import { findPath } from "./pathing.js";
import { findSegmentCircleIntersection } from "./collision.js";
import { add, copyVec2, distance, distanceSquared, normalize, scale, subtract } from "../math/vector.js";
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

const STARTER_TOWER_COST = 10;
const STARTER_TOWER_RANGE = 125;
const STARTER_TOWER_FIRE_RATE = 1.5;
const STARTER_TOWER_DAMAGE = 12;
const STARTER_PROJECTILE_SPEED = 260;
const STARTER_PROJECTILE_RADIUS = 4;
const PROJECTILE_MAX_AGE = 2.5;
const ENEMY_MAX_HP = 18;
const ENEMY_SPEED = 42;
const ENEMY_RADIUS = 10;
const ENEMY_REWARD = 5;
const ENEMY_LEAK_DAMAGE = 1;
const EPSILON = 0.0001;

export class Simulation {
  tick(state: GameState, commands: GameCommand[], dt: number): void {
    if (isTerminalStatus(state.status)) {
      return;
    }

    state.notices = [];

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

  private applyCommand(state: GameState, command: GameCommand): void {
    if (command.type === "buildTower") {
      this.applyBuildTower(state, command);
      return;
    }

    this.applyStartWave(state, command.commandId);
  }

  private applyBuildTower(state: GameState, command: BuildTowerCommand): void {
    const tile = state.board.tiles[command.tileId];

    if (!tile) {
      pushNotice(state, "buildRejectedInvalidTile", command.commandId, command.tileId);
      return;
    }

    if (!tile.buildable || tile.blockedByTowerId !== null) {
      pushNotice(state, "buildRejectedTileUnavailable", command.commandId, command.tileId);
      return;
    }

    if (state.player.money < STARTER_TOWER_COST) {
      pushNotice(state, "buildRejectedInsufficientMoney", command.commandId, command.tileId);
      return;
    }

    if (state.enemies.some((enemy) => isActiveEnemy(enemy) && enemy.currentTileId === command.tileId)) {
      pushNotice(state, "buildRejectedOccupiedTile", command.commandId, command.tileId);
      return;
    }

    const previewBoard = cloneBoardWithBlockedTile(state.board, command.tileId);
    const futureSpawnPath = findPath(previewBoard, previewBoard.entranceTileId, previewBoard.goalTileId);

    if (futureSpawnPath.length === 0) {
      pushNotice(state, "buildRejectedNoPath", command.commandId, command.tileId);
      return;
    }

    const reroutes = new Map<EntityId, TileId[]>();

    for (const enemy of state.enemies) {
      if (!isActiveEnemy(enemy)) {
        continue;
      }

      const route = findPath(previewBoard, enemy.currentTileId, previewBoard.goalTileId);

      if (route.length === 0) {
        pushNotice(state, "buildRejectedNoPath", command.commandId, command.tileId);
        return;
      }

      reroutes.set(enemy.id, route);
    }

    const towerId = nextEntityId(state, "tower");
    tile.blockedByTowerId = towerId;
    state.player.money -= STARTER_TOWER_COST;
    state.board.currentPath = futureSpawnPath;
    state.board.pathVersion += 1;

    state.towers.push(createStarterTower(towerId, command.tileId, tile.center));

    for (const enemy of state.enemies) {
      const route = reroutes.get(enemy.id);

      if (route) {
        enemy.route = route;
        enemy.routeIndex = Math.min(1, route.length);
      }
    }
  }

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

  private updateWaveSpawning(state: GameState, dt: number): void {
    if (state.wave.status !== "spawning") {
      return;
    }

    state.wave.spawnTimer -= dt;

    while (state.wave.remainingEnemies > 0 && state.wave.spawnTimer <= 0) {
      this.spawnEnemy(state);
      state.wave.remainingEnemies -= 1;
      state.wave.spawnTimer += state.wave.spawnInterval;
    }

    if (state.wave.remainingEnemies === 0) {
      state.wave.status = "complete";
    }
  }

  private spawnEnemy(state: GameState): void {
    const route = [...state.board.currentPath];
    const entrance = state.board.tiles[state.board.entranceTileId];

    if (!entrance || route.length === 0) {
      return;
    }

    state.enemies.push({
      id: nextEntityId(state, "enemy"),
      enemyType: "drone",
      position: { ...entrance.center },
      currentTileId: state.board.entranceTileId,
      route,
      routeIndex: 1,
      hp: ENEMY_MAX_HP,
      maxHp: ENEMY_MAX_HP,
      speed: ENEMY_SPEED,
      radius: ENEMY_RADIUS,
      reward: ENEMY_REWARD,
      leakDamage: ENEMY_LEAK_DAMAGE,
      dead: false,
      reachedGoal: false
    });
  }

  private moveEnemies(state: GameState, dt: number): void {
    for (const enemy of state.enemies) {
      if (!isActiveEnemy(enemy)) {
        continue;
      }

      let remainingDistance = enemy.speed * dt;

      while (remainingDistance > EPSILON && isActiveEnemy(enemy)) {
        if (enemy.routeIndex >= enemy.route.length) {
          enemy.reachedGoal = true;
          state.player.health -= enemy.leakDamage;
          break;
        }

        const targetTileId = enemy.route[enemy.routeIndex];
        const targetTile = targetTileId ? state.board.tiles[targetTileId] : undefined;

        if (!targetTile) {
          enemy.reachedGoal = true;
          state.player.health -= enemy.leakDamage;
          break;
        }

        const distanceToTarget = distance(enemy.position, targetTile.center);

        if (distanceToTarget <= remainingDistance || distanceToTarget <= EPSILON) {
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

  private updateTowerCooldowns(state: GameState, dt: number): void {
    for (const tower of state.towers) {
      tower.cooldownRemaining = Math.max(0, tower.cooldownRemaining - dt);
    }
  }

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
        maxAge: PROJECTILE_MAX_AGE,
        destroyed: false
      };

      state.projectiles.push(projectile);
      tower.cooldownRemaining = 1 / tower.fireRate;
    }
  }

  private moveProjectiles(state: GameState, dt: number): void {
    for (const projectile of state.projectiles) {
      if (projectile.destroyed) {
        continue;
      }

      projectile.previousPosition = copyVec2(projectile.position);
      const liveDt = Math.min(dt, Math.max(0, projectile.maxAge - projectile.age));
      projectile.position = add(projectile.position, scale(projectile.velocity, liveDt));
      projectile.age += liveDt;

      if (liveDt === 0) {
        projectile.destroyed = true;
      }
    }
  }

  private resolveProjectileCollisions(state: GameState): void {
    for (const projectile of state.projectiles) {
      if (projectile.destroyed) {
        continue;
      }

      let bestHit: { enemy: EnemyState; t: number } | null = null;

      for (const enemy of state.enemies) {
        if (!isActiveEnemy(enemy)) {
          continue;
        }

        const hit = findSegmentCircleIntersection(
          projectile.previousPosition,
          projectile.position,
          enemy.position,
          projectile.radius + enemy.radius
        );

        if (!hit) {
          continue;
        }

        if (!bestHit || hit.t < bestHit.t) {
          bestHit = { enemy, t: hit.t };
        }
      }

      if (!bestHit) {
        continue;
      }

      projectile.destroyed = true;
      state.damagePackets.push({
        sourceId: projectile.sourceTowerId,
        targetId: bestHit.enemy.id,
        amount: projectile.damage
      });
    }
  }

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

  private applyDamage(state: GameState): void {
    for (const packet of state.damagePackets) {
      const enemy = state.enemies.find((candidate) => candidate.id === packet.targetId);

      if (!enemy || !isActiveEnemy(enemy)) {
        continue;
      }

      enemy.hp -= packet.amount;

      if (enemy.hp <= 0) {
        enemy.dead = true;
        state.pendingRewards.push({
          sourceId: packet.sourceId,
          amount: enemy.reward
        });
      }
    }

    state.damagePackets = [];
  }

  private applyRewards(state: GameState): void {
    for (const reward of state.pendingRewards) {
      state.player.money += reward.amount;
    }

    state.pendingRewards = [];
  }

  private cleanupEntities(state: GameState): void {
    state.enemies = state.enemies.filter((enemy) => !enemy.dead && !enemy.reachedGoal);
    state.projectiles = state.projectiles.filter((projectile) => !projectile.destroyed);
  }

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

function createStarterTower(id: EntityId, tileId: TileId, position: TowerState["position"]): TowerState {
  return {
    id,
    towerType: "starter",
    tileId,
    position: { ...position },
    range: STARTER_TOWER_RANGE,
    fireRate: STARTER_TOWER_FIRE_RATE,
    cooldownRemaining: 0,
    projectileSpeed: STARTER_PROJECTILE_SPEED,
    projectileRadius: STARTER_PROJECTILE_RADIUS,
    damage: STARTER_TOWER_DAMAGE
  };
}

function findBestTarget(tower: TowerState, enemies: EnemyState[]): EnemyState | null {
  let best: EnemyState | null = null;
  const rangeSquared = tower.range * tower.range;

  for (const enemy of enemies) {
    if (!isActiveEnemy(enemy) || distanceSquared(tower.position, enemy.position) > rangeSquared) {
      continue;
    }

    if (!best || enemy.routeIndex > best.routeIndex) {
      best = enemy;
    }
  }

  return best;
}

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

function isActiveEnemy(enemy: EnemyState): boolean {
  return !enemy.dead && !enemy.reachedGoal;
}

function isTerminalStatus(status: GameState["status"]): boolean {
  return status === "won" || status === "lost";
}

function nextEntityId(state: GameState, prefix: string): EntityId {
  const id = `${prefix}-${state.nextEntityNumber}`;
  state.nextEntityNumber += 1;
  return id;
}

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

  if (commandId !== undefined) {
    notice.commandId = commandId;
  }

  if (tileId !== undefined) {
    notice.tileId = tileId;
  }

  state.notices.push(notice);
}
