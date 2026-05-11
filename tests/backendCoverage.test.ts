/**
 * Focused backend edge coverage for branches that are awkward to reach through
 * full RunController workflows.
 */

import { describe, expect, it } from "vitest";
import {
  createDefaultGameState,
  createGeneratedBoard,
  findPath,
  findSegmentCircleIntersection,
  parseAuthoredMapJson,
  validateAuthoredMapCatalog,
  validateAuthoredMapDefinition,
  type AuthoredMapDefinition,
  type EnemyState,
  type EnemyTypeId,
  type GameState,
  type ProjectileState,
  type TowerState,
  type TowerTypeId,
  type Vec2
} from "../src/index.js";
import { DEFAULT_GAME_CONTENT } from "../src/backend/game/content.js";
import {
  consumeActiveSupportShieldDamage,
  getActiveSupportShieldTotals
} from "../src/backend/game/enemyShields.js";
import { createDefaultTowerTargeting } from "../src/backend/game/towerTargeting.js";
import { normalize } from "../src/backend/math/vector.js";
import {
  ageCombatEffects,
  applyDamage,
  applyRewards,
  cleanupEntities,
  expireProjectiles,
  fireReadyTowers,
  moveProjectiles,
  resolveProjectileCollisions,
  updateTowerCooldowns
} from "../src/backend/simulation/combat.js";
import { calculateProjectileAim } from "../src/backend/simulation/projectileAiming.js";
import {
  pruneExpiredSupportShieldGrants,
  updateSupportShieldGrants
} from "../src/backend/simulation/supportShields.js";
import { selectTowerTarget } from "../src/backend/simulation/targeting.js";
import { advanceClearedWaves, advanceWaveSpawning, startRun } from "../src/backend/simulation/waves.js";

describe("backend validation branch coverage", () => {
  it("reports authored-map validation failures for malformed JSON-shaped input", () => {
    const valid = playableLineMap();

    expectInvalidDefinition(null, "Authored map must be an object.");
    expectInvalidDefinition({ ...valid, id: " " }, "Authored map id must not be empty.");
    expectInvalidDefinition({ ...valid, label: 12 }, "Authored map label must be a string.");
    expectInvalidDefinition({ ...valid, entrance: { q: 0, r: 0 }, goal: { q: 0, r: 0 } }, "must be different");
    expectInvalidDefinition({ ...valid, tiles: "bad" }, "Authored map tiles must be an array.");
    expectInvalidDefinition({ ...valid, tiles: [valid.tiles[0], ...valid.tiles] }, "duplicate tile");
    expectInvalidDefinition({ ...valid, tiles: [null, ...valid.tiles.slice(1)] }, "tile at index 0 must be an object.");
    expectInvalidDefinition({ ...valid, tiles: valid.tiles.map((tile, index) => index === 2 ? { ...tile, buildable: "no" } : tile) }, "buildable must be a boolean");
    expectInvalidDefinition({ ...valid, entrance: { q: 1.5, r: 0 } }, "entrance.q must be an integer.");
    expectInvalidDefinition({ ...valid, tiles: [...valid.tiles.filter((tile) => tile.q !== -2), { q: 3, r: 0 }] }, "entrance tile");
    expectInvalidDefinition({ ...valid, tiles: [...valid.tiles.filter((tile) => tile.q !== 2), { q: 3, r: 0 }] }, "goal tile");
    expectInvalidDefinition(disconnectedMap(), "walkable entrance-to-goal path");
    expect(() => parseAuthoredMapJson("{ bad")).toThrow("could not be parsed");
    expect(() => validateAuthoredMapCatalog([valid, { ...valid, label: "Duplicate" }])).toThrow("duplicate id");
  });

  it("covers vector, swept-collision, and pathing edge cases directly", () => {
    const board = createGeneratedBoard({ shape: "square", radius: 2 });

    expect(normalize({ x: 0, y: 0 })).toEqual({ x: 0, y: 0 });
    expect(findPath(board, "missing", board.goalTileId)).toEqual([]);
    expect(findPath(board, board.entranceTileId, board.entranceTileId)).toEqual([board.entranceTileId]);
    expect(findPath({ ...board, tiles: { ...board.tiles, "0,0": { ...board.tiles["0,0"]!, blockedByTowerId: "tower" } } }, board.entranceTileId, board.goalTileId)).not.toEqual([]);

    expect(findSegmentCircleIntersection({ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }, 1)).toEqual({ t: 0, point: { x: 0, y: 0 } });
    expect(findSegmentCircleIntersection({ x: 2, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 0 }, 1)).toBeNull();
    expect(findSegmentCircleIntersection({ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 0 }, 1)).toEqual({ t: 0, point: { x: 0, y: 0 } });
    expect(findSegmentCircleIntersection({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 3, y: 0 }, 0.5)).toBeNull();
    expect(findSegmentCircleIntersection({ x: 0, y: 2 }, { x: 1, y: 2 }, { x: 0, y: 0 }, 0.5)).toBeNull();
  });
});

describe("backend wave and aiming branch coverage", () => {
  it("handles wave scheduler no-op, waiting, broken-state, and missing-spawn prerequisites", () => {
    const idle = createDefaultGameState();

    expect(advanceWaveSpawning(idle, 1, allocateEntityId)).toEqual({ enemyMovementDt: 0 });

    startRun(idle, "start");
    startRun(idle, "again");
    expect(idle.notices.at(-1)).toMatchObject({ code: "runAlreadyStarted", commandId: "again" });

    const waiting = createDefaultGameState();
    waiting.status = "running";
    waiting.wave.status = "waiting";
    waiting.wave.nextWaveTimer = 1;
    expect(advanceWaveSpawning(waiting, 0.25, allocateEntityId)).toEqual({ enemyMovementDt: 0 });

    const missingWave = createDefaultGameState();
    missingWave.status = "running";
    missingWave.wave.status = "spawning";
    missingWave.wave.currentWaveIndex = null;
    missingWave.wave.remainingEnemies = 1;
    expect(() => advanceWaveSpawning(missingWave, 1, allocateEntityId)).toThrow("current wave");

    const missingGroup = createDefaultGameState();
    missingGroup.status = "running";
    missingGroup.wave.status = "spawning";
    missingGroup.wave.currentWaveIndex = 0;
    missingGroup.wave.currentSpawnGroupIndex = 999;
    missingGroup.wave.remainingEnemies = 1;
    missingGroup.wave.remainingGroupEnemies = 1;
    expect(() => advanceWaveSpawning(missingGroup, 1, allocateEntityId)).toThrow("Missing spawn group");

    const noRoute = createDefaultGameState();
    noRoute.status = "running";
    noRoute.wave.status = "spawning";
    noRoute.wave.currentWaveIndex = 0;
    noRoute.wave.currentSpawnGroupIndex = 0;
    noRoute.wave.remainingEnemies = 1;
    noRoute.wave.remainingGroupEnemies = 1;
    noRoute.board.currentPath = [];
    advanceWaveSpawning(noRoute, 1, allocateEntityId);
    expect(noRoute.enemies).toHaveLength(0);

    const clearedWithoutWave = createDefaultGameState();
    clearedWithoutWave.status = "running";
    clearedWithoutWave.wave.status = "spawning";
    clearedWithoutWave.wave.currentWaveIndex = null;
    clearedWithoutWave.wave.remainingEnemies = 0;
    advanceClearedWaves(clearedWithoutWave);
    expect(clearedWithoutWave.wave.status).toBe("spawning");
  });

  it("falls back for projectile aiming edge cases that cannot produce an intercept", () => {
    const state = createCombatState([]);
    const target = { ...makeEnemy("target", { x: 0, y: 10 }), speed: 10, route: ["same", "end"] };

    addRouteTile(state, "same", { x: 0, y: 10 });
    addRouteTile(state, "end", { x: 100, y: 10 });

    expect(calculateProjectileAim({ x: 0, y: 0 }, target, state.board, 0, 10).interceptTime).toBeNull();
    expect(calculateProjectileAim({ x: 0, y: 0 }, { ...target, route: ["missing"] }, state.board, 10, 10).interceptTime).toBeNull();
    expect(calculateProjectileAim({ x: 0, y: 0 }, target, state.board, 10, 10).interceptTime).toBeNull();
    expect(calculateProjectileAim({ x: -10, y: 0 }, { ...target, position: { x: 0, y: 0 }, route: ["end"] }, state.board, 10, 10).interceptTime).toBeNull();
  });
});

describe("backend combat and shield branch coverage", () => {
  it("covers tower firing no-ops, projectile lifecycle, and combat cleanup branches", () => {
    const state = createCombatState([makeEnemy("target", { x: 0, y: 0 })]);

    state.towers.push(
      { ...makeTower("cooling", "basic", { x: 0, y: 0 }, 100), cooldownRemaining: 1 },
      makeTower("boost", "boost", { x: 0, y: 0 }, 100),
      makeTower("empty", "basic", { x: 500, y: 500 }, 50),
      makeTower("overlap-laser", "laser", { x: 0, y: 0 }, 100)
    );

    updateTowerCooldowns(state, 0.25);
    fireReadyTowers(state);
    expect(state.projectiles).toHaveLength(0);
    expect(state.combatEffects).toHaveLength(0);

    state.projectiles.push(
      { ...makeProjectile({ x: 0, y: 0 }, { x: 100, y: 0 }, 4), destroyed: true },
      { ...makeProjectile({ x: 0, y: 0 }, { x: 100, y: 0 }, 4), id: "expired", age: 2, maxAge: 2 }
    );
    moveProjectiles(state, 1);
    expect(state.projectiles.every((projectile) => projectile.destroyed)).toBe(true);
    cleanupEntities(state);
    expect(state.projectiles).toHaveLength(0);

    state.projectiles.push({ ...makeProjectile({ x: 0, y: 20 }, { x: 100, y: 0 }, 4), position: { x: 10, y: 20 } });
    resolveProjectileCollisions(state);
    expect(state.damagePackets).toHaveLength(0);

    state.projectiles = [{ ...makeProjectile({ x: -20, y: 0 }, { x: 0, y: 0 }, 3), projectileType: "missile" }];
    state.projectiles[0]!.position = { x: 20, y: 0 };
    resolveProjectileCollisions(state);
    expect(state.damagePackets).toEqual([{ sourceId: "tower-test", targetId: "target", amount: 3 }]);

    state.damagePackets.push({ sourceId: "missing-source", targetId: "missing-target", amount: 50 });
    applyDamage(state);
    expect(state.enemies[0]?.hp).toBe(15);

    state.projectiles.push({ ...makeProjectile({ x: 0, y: 0 }, { x: 0, y: 0 }, 99), age: 5, maxAge: 2 });
    expireProjectiles(state);
    expect(state.projectiles.at(-1)?.destroyed).toBe(true);

    state.combatEffects.push({ id: "effect", effectType: "explosion", sourceTowerId: "tower", position: { x: 0, y: 0 }, radius: 10, age: 0, maxAge: 0.1 });
    ageCombatEffects(state, 0.2);
    expect(state.combatEffects).toHaveLength(0);

    state.pendingRewards.push({ sourceId: "tower", amount: 7 });
    applyRewards(state);
    expect(state.player.money).toBe(107);

    state.enemies[0]!.dead = true;
    cleanupEntities(state);
    expect(state.enemies).toHaveLength(0);
  });

  it("covers support shield grant, absorption, target-selection, and pruning branches", () => {
    const support = makeEnemy("support", { x: 0, y: 0 }, "support");
    const target = makeEnemy("target", { x: 20, y: 0 });
    const outside = makeEnemy("outside", { x: 1000, y: 0 });
    const state = createCombatState([support, target, outside]);

    updateSupportShieldGrants(state);
    updateSupportShieldGrants(state);
    expect(getActiveSupportShieldTotals(state.enemies, target).hp).toBeGreaterThan(0);
    expect(getActiveSupportShieldTotals(state.enemies, outside).hp).toBe(0);

    const remaining = consumeActiveSupportShieldDamage(state.enemies, target, 3, new Set([support.id]));
    expect(remaining).toBe(0);

    state.damagePackets.push({ sourceId: "tower", targetId: target.id, amount: 100 });
    applyDamage(state);
    expect(target.dead).toBe(false);
    expect(target.hp).toBe(target.maxHp);

    state.damagePackets.push({ sourceId: "tower", targetId: target.id, amount: 100 });
    applyDamage(state);
    expect(target.dead).toBe(true);
    expect(state.pendingRewards).toContainEqual({ sourceId: "tower", amount: target.reward });

    support.dead = true;
    pruneExpiredSupportShieldGrants(state);
    expect(target.supportShieldGrants).toEqual([]);

    const tower = makeTower("targeter", "basic", { x: 0, y: 0 }, 500);
    expect(selectTowerTarget({ ...tower, targeting: null }, state.enemies)).toBeNull();
    expect(selectTowerTarget({ ...tower, targeting: { mode: "strongest" } }, [outside, makeEnemy("boss", { x: 40, y: 0 }, "boss")])?.id).toBe("boss");
  });
});

function expectInvalidDefinition(definition: unknown, message: string | RegExp): void {
  expect(() => validateAuthoredMapDefinition(definition as AuthoredMapDefinition)).toThrow(message);
}

function playableLineMap(): AuthoredMapDefinition {
  return {
    id: "line-test",
    label: "Line Test",
    entrance: { q: -2, r: 0 },
    goal: { q: 2, r: 0 },
    tiles: [
      { q: -2, r: 0 },
      { q: -1, r: 0 },
      { q: 0, r: 0 },
      { q: 1, r: 0 },
      { q: 2, r: 0 }
    ]
  };
}

function disconnectedMap(): AuthoredMapDefinition {
  return {
    id: "disconnected",
    label: "Disconnected",
    entrance: { q: -2, r: 0 },
    goal: { q: 2, r: 0 },
    tiles: [
      { q: -2, r: 0 },
      { q: -2, r: 1 },
      { q: -2, r: 2 },
      { q: 2, r: -2 },
      { q: 2, r: -1 },
      { q: 2, r: 0 }
    ]
  };
}

function allocateEntityId(kind: string): string {
  return `${kind}-coverage`;
}

function createCombatState(enemies: EnemyState[]): GameState {
  const state = createDefaultGameState();

  state.enemies = enemies;
  state.towers = [];
  state.projectiles = [];
  state.damagePackets = [];
  state.pendingRewards = [];
  state.wave.status = "complete";

  return state;
}

function addRouteTile(state: GameState, tileId: string, center: Vec2): void {
  state.board.tiles[tileId] = {
    id: tileId,
    coord: { q: 0, r: 0 },
    center: { ...center },
    buildable: true,
    blockedByTowerId: null
  };
}

function makeEnemy(id: string, position: Vec2, enemyType: EnemyTypeId = "drone"): EnemyState {
  const definition = DEFAULT_GAME_CONTENT.enemies[enemyType];

  return {
    id,
    enemyType,
    position: { ...position },
    currentTileId: "0,1",
    route: ["0,1"],
    routeIndex: 0,
    hp: definition.maxHp,
    maxHp: definition.maxHp,
    speed: 0,
    radius: definition.radius,
    reward: definition.reward,
    leakDamage: definition.leakDamage,
    baseShieldHp: definition.baseShield,
    baseShieldMax: definition.baseShield,
    supportShieldGrants: [],
    supportShield: definition.supportShield === null ? null : { ...definition.supportShield },
    dead: false,
    reachedGoal: false
  };
}

function makeTower(id: string, towerType: TowerTypeId, position: Vec2, range: number): TowerState {
  const base = {
    id,
    towerType,
    tileId: "0,0",
    position: { ...position },
    level: 1,
    totalInvested: DEFAULT_GAME_CONTENT.towers[towerType].cost,
    range,
    cooldownRemaining: 0,
    targeting: towerType === "boost" || towerType === "wall" ? null : createDefaultTowerTargeting()
  };

  if (towerType === "wall") {
    return {
      ...base,
      fireRate: 0,
      attack: {
        kind: "wall"
      }
    };
  }

  if (towerType === "laser") {
    return {
      ...base,
      fireRate: 1,
      attack: {
        kind: "laser",
        damage: 8,
        beamWidth: 12
      }
    };
  }

  if (towerType === "missile") {
    return {
      ...base,
      fireRate: 1,
      attack: {
        kind: "missile",
        damage: 16,
        projectileSpeed: 140,
        projectileRadius: 6,
        projectileMaxAge: 10,
        projectileTurnRate: 4,
        splashRadius: 44
      }
    };
  }

  if (towerType === "boost") {
    return {
      ...base,
      fireRate: 0,
      attack: {
        kind: "boost",
        fireRateMultiplier: 1.35
      }
    };
  }

  return {
    ...base,
    fireRate: 1,
    attack: {
      kind: "bullet",
      damage: 12,
      projectileSpeed: 260,
      projectileRadius: 4,
      projectileMaxAge: 10
    }
  };
}

function makeProjectile(position: Vec2, velocity: Vec2, damage: number): ProjectileState {
  return {
    id: "projectile-test",
    sourceTowerId: "tower-test",
    projectileType: "bullet",
    targetEnemyId: null,
    position: { ...position },
    previousPosition: { ...position },
    velocity: { ...velocity },
    turnRate: null,
    radius: 4,
    damage,
    age: 0,
    maxAge: 2,
    destroyed: false
  };
}
