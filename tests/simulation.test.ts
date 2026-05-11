/**
 * Behavior tests for EDHB's headless simulation core.
 *
 * These tests drive the public `RunController` where possible so they verify
 * real caller workflows. They use direct `Simulation` ticks only for collision
 * setups that need precise projectile and enemy placement.
 */

import { describe, expect, it } from "vitest";
import {
  DEFAULT_MAP_GENERATION_SETTINGS,
  FIXED_DT,
  MAP_RADIUS_LIMITS,
  RunController,
  createDefaultGameState,
  createGameState,
  createGeneratedBoard,
  findPath,
  normalizeMapGenerationSettings
} from "../src/index.js";
import {
  DEFAULT_GAME_CONTENT,
  ENEMY_SPAWN_SPACING_MULTIPLIER,
  getWaveEnemyCount,
  getWaveEnemyDurabilityMultiplier
} from "../src/backend/game/content.js";
import { createDefaultTowerTargeting } from "../src/backend/game/towerTargeting.js";
import { Simulation } from "../src/backend/simulation/Simulation.js";
import { calculateProjectileAim } from "../src/backend/simulation/projectileAiming.js";
import { steerHomingProjectiles } from "../src/backend/simulation/projectileSteering.js";
import type { EnemyState, EnemyTypeId, GameState, ProjectileState, RunStatus, TowerState, TowerTargetMode, TowerTypeId, Vec2 } from "../src/backend/game/types.js";

/** Verifies deterministic map generation before simulation systems consume the board. */
describe("generated maps", () => {
  it("normalizes public map settings and rejects unsupported radii", () => {
    expect(normalizeMapGenerationSettings()).toEqual(DEFAULT_MAP_GENERATION_SETTINGS);
    expect(MAP_RADIUS_LIMITS.spiral).toEqual({ min: 4, max: 6 });
    expect(() => normalizeMapGenerationSettings({ shape: "spiral", radius: 3 })).toThrow(RangeError);
    expect(() => normalizeMapGenerationSettings({ shape: "square", radius: 1 })).toThrow(RangeError);
    expect(() => normalizeMapGenerationSettings({ shape: "hexagon", radius: 6.5 })).toThrow(RangeError);
  });

  it("creates deterministic square and hexagon maps with expected endpoints and tile counts", () => {
    const square = createGameState({ shape: "square", radius: 2 });
    const squareAgain = createGameState({ shape: "square", radius: 2 });
    const hexagon = createGameState({ shape: "hexagon", radius: 3 });

    expect(Object.keys(square.board.tiles)).toHaveLength(25);
    expect(square.board.entranceTileId).toBe("-2,0");
    expect(square.board.goalTileId).toBe("2,0");
    expect(JSON.stringify(square.board)).toBe(JSON.stringify(squareAgain.board));
    expect(Object.keys(hexagon.board.tiles)).toHaveLength(37);
    expect(hexagon.board.currentPath).toEqual(["-3,0", "-2,0", "-1,0", "0,0", "1,0", "2,0", "3,0"]);
  });

  it("creates a spiral with an outside entrance, center goal, long route, and buildable cells", () => {
    const board = createGeneratedBoard({ shape: "spiral", radius: 4 });
    const state = createGameState({ shape: "spiral", radius: 4 });
    const buildableCount = Object.values(state.board.tiles).filter((tile) => tile.buildable).length;

    expect(board.mapSettings).toEqual({ shape: "spiral", radius: 4 });
    expect(board.entranceTileId).toBe("-4,0");
    expect(board.goalTileId).toBe("0,0");
    expect(board.tiles["0,0"]?.buildable).toBe(false);
    expect(state.board.currentPath[0]).toBe("-4,0");
    expect(state.board.currentPath.at(-1)).toBe("0,0");
    expect(state.board.currentPath.length).toBeGreaterThan(12);
    expect(buildableCount).toBeGreaterThan(20);
  });

  it("exposes generated map settings through public snapshots", () => {
    const run = new RunController(createGameState({ shape: "hexagon", radius: 3 }));

    expect(run.getSnapshot().board.mapSettings).toEqual({ shape: "hexagon", radius: 3 });
  });
});

/** Verifies pathfinding and tower placement behavior on the default board. */
describe("hex pathing and tower builds", () => {
  it("returns an actual route through the default axial hex board", () => {
    // Verify the default board always yields a non-empty path from entrance to goal.
    const state = createDefaultGameState();
    const path = findPath(state.board, state.board.entranceTileId, state.board.goalTileId);

    expect(state.board.mapSettings).toEqual(DEFAULT_MAP_GENERATION_SETTINGS);
    expect(path[0]).toBe("-4,0");
    expect(path.at(-1)).toBe("0,0");
    expect(path.length).toBeGreaterThan(DEFAULT_MAP_GENERATION_SETTINGS.radius * 2);
  });

  it("creates a tower when the build preserves all required routes", () => {
    // Build on a valid tile and confirm economy, placement, and notices are updated as expected.
    const run = new RunController();

    run.enqueueCommand({ type: "buildTower", tileId: "-1,0", commandId: "build-ok" });
    run.tick();

    const snapshot = run.getSnapshot();
    expect(snapshot.towers).toHaveLength(1);
    expect(snapshot.towers[0]?.tileId).toBe("-1,0");
    expect(snapshot.money).toBe(90);
    expect(snapshot.notices).toEqual([]);
  });

  it("sells a tower for a half-cost refund and frees its tile", () => {
    // Selling uses public commands and should update economy, occupancy, and placed tower snapshots together.
    const run = new RunController();

    run.enqueueCommand({ type: "buildTower", tileId: "-1,0", commandId: "build" });
    run.tick();

    const afterBuild = run.getSnapshot();
    expect(afterBuild.towers[0]).toMatchObject({
      tileId: "-1,0",
      sellRefund: 5
    });
    expect(afterBuild.money).toBe(90);
    expect(afterBuild.board.tiles.find((tile) => tile.id === "-1,0")?.blocked).toBe(true);

    run.enqueueCommand({ type: "sellTower", tileId: "-1,0", commandId: "sell" });
    run.tick();

    const afterSell = run.getSnapshot();
    expect(afterSell.towers).toHaveLength(0);
    expect(afterSell.money).toBe(95);
    expect(afterSell.board.tiles.find((tile) => tile.id === "-1,0")?.blocked).toBe(false);
    expect(afterSell.notices).toEqual([]);
  });

  it("builds, inspects, and sells cheap walls through normal tower commands", () => {
    // Walls reuse tower placement and selling so they block paths without gaining attack behavior.
    const run = new RunController();

    expect(run.getSnapshot().towerCatalog.map((tower) => tower.towerType)).toEqual([
      "basic",
      "laser",
      "missile",
      "boost",
      "wall"
    ]);
    expect(run.getSnapshot().towerCatalog.find((tower) => tower.towerType === "wall")).toMatchObject({
      attackKind: "wall",
      cost: 3,
      range: 0,
      fireRate: 0,
      damage: null,
      projectileSpeed: null,
      fireRateMultiplier: null,
      canAfford: true
    });

    run.enqueueCommand({ type: "buildTower", tileId: "-1,0", towerType: "wall", commandId: "wall" });
    run.tick();

    const afterBuild = run.getSnapshot();
    const wall = afterBuild.towers[0];
    expect(afterBuild.money).toBe(97);
    expect(afterBuild.board.tiles.find((tile) => tile.id === "-1,0")?.blocked).toBe(true);
    expect(wall).toMatchObject({
      towerType: "wall",
      attackKind: "wall",
      level: 1,
      maxLevel: 1,
      totalInvested: 3,
      range: 0,
      fireRate: 0,
      effectiveFireRate: 0,
      damage: null,
      sellRefund: 1,
      upgradeCost: null,
      canAffordUpgrade: false,
      nextUpgradePreview: null,
      targeting: null
    });
    expect(wall?.conversionOptions).toEqual([
      { targetTowerType: "basic", cost: 7, canAfford: true },
      { targetTowerType: "laser", cost: 22, canAfford: true },
      { targetTowerType: "missile", cost: 32, canAfford: true },
      { targetTowerType: "boost", cost: 27, canAfford: true }
    ]);

    run.enqueueCommand({ type: "upgradeTower", towerId: wall?.id ?? "", commandId: "wall-upgrade" });
    run.tick();
    expect(run.getSnapshot().notices).toContainEqual({
      code: "upgradeRejectedMaxLevel",
      commandId: "wall-upgrade",
      towerId: wall?.id,
      tick: 1
    });

    run.enqueueCommand({ type: "setTowerTargetMode", towerId: wall?.id ?? "", mode: "weakest", commandId: "wall-target" });
    run.tick();
    expect(run.getSnapshot().notices).toContainEqual({
      code: "targetingRejectedUnsupportedTower",
      commandId: "wall-target",
      towerId: wall?.id,
      tick: 2
    });

    run.enqueueCommand({ type: "sellTower", tileId: "-1,0", commandId: "sell-wall" });
    run.tick();

    const afterSell = run.getSnapshot();
    expect(afterSell.money).toBe(98);
    expect(afterSell.towers).toHaveLength(0);
    expect(afterSell.board.tiles.find((tile) => tile.id === "-1,0")?.blocked).toBe(false);
  });

  it("converts walls into regular towers with wall investment credit", () => {
    // Conversion preserves the board blocker and tower identity while changing stats and spending only the delta.
    const run = new RunController();

    run.enqueueCommand({ type: "buildTower", tileId: "-1,0", towerType: "wall", commandId: "wall" });
    run.tick();

    const wallSnapshot = run.getSnapshot();
    const wall = wallSnapshot.towers[0];
    const pathVersionAfterBuild = wallSnapshot.board.pathVersion;

    run.enqueueCommand({
      type: "convertWall",
      towerId: wall?.id ?? "",
      targetTowerType: "basic",
      commandId: "convert-basic"
    });
    run.tick();

    const afterConvert = run.getSnapshot();
    expect(afterConvert.money).toBe(90);
    expect(afterConvert.board.pathVersion).toBe(pathVersionAfterBuild);
    expect(afterConvert.board.tiles.find((tile) => tile.id === "-1,0")?.blocked).toBe(true);
    expect(afterConvert.towers[0]).toMatchObject({
      id: wall?.id,
      tileId: "-1,0",
      towerType: "basic",
      level: 1,
      totalInvested: 10,
      attackKind: "bullet",
      targeting: { mode: "farthestAlongPath" },
      conversionOptions: []
    });

    const boostRun = new RunController();
    boostRun.enqueueCommand({ type: "buildTower", tileId: "-1,0", towerType: "wall", commandId: "wall" });
    boostRun.tick();
    boostRun.enqueueCommand({
      type: "convertWall",
      towerId: boostRun.getSnapshot().towers[0]?.id ?? "",
      targetTowerType: "boost",
      commandId: "convert-boost"
    });
    boostRun.tick();

    expect(boostRun.getSnapshot().money).toBe(70);
    expect(boostRun.getSnapshot().towers[0]).toMatchObject({
      towerType: "boost",
      totalInvested: 30,
      targeting: null
    });
  });

  it("rejects invalid wall conversion commands with structured notices", () => {
    // Every failed conversion should leave tower state and economy unchanged for callers and UI.
    const missingRun = new RunController();
    missingRun.enqueueCommand({ type: "convertWall", towerId: "missing", targetTowerType: "basic", commandId: "missing" });
    missingRun.tick();
    expect(missingRun.getSnapshot().notices).toContainEqual({
      code: "convertRejectedInvalidTower",
      commandId: "missing",
      towerId: "missing",
      tick: 0
    });

    const nonWallRun = new RunController();
    nonWallRun.enqueueCommand({ type: "buildTower", tileId: "-1,0", towerType: "basic", commandId: "basic" });
    nonWallRun.tick();
    nonWallRun.enqueueCommand({
      type: "convertWall",
      towerId: nonWallRun.getSnapshot().towers[0]?.id ?? "",
      targetTowerType: "laser",
      commandId: "not-wall"
    });
    nonWallRun.tick();
    expect(nonWallRun.getSnapshot().notices).toContainEqual({
      code: "convertRejectedNotWall",
      commandId: "not-wall",
      towerId: nonWallRun.getSnapshot().towers[0]?.id,
      tick: 1
    });

    const invalidTargetRun = new RunController();
    invalidTargetRun.enqueueCommand({ type: "buildTower", tileId: "-1,0", towerType: "wall", commandId: "wall" });
    invalidTargetRun.tick();
    invalidTargetRun.enqueueCommand({
      type: "convertWall",
      towerId: invalidTargetRun.getSnapshot().towers[0]?.id ?? "",
      targetTowerType: "wall" as never,
      commandId: "bad-target"
    });
    invalidTargetRun.tick();
    expect(invalidTargetRun.getSnapshot().notices).toContainEqual({
      code: "convertRejectedInvalidTarget",
      commandId: "bad-target",
      towerId: invalidTargetRun.getSnapshot().towers[0]?.id,
      tick: 1
    });

    const poorState = createDefaultGameState();
    poorState.player.money = 3;
    const poorRun = new RunController(poorState);
    poorRun.enqueueCommand({ type: "buildTower", tileId: "-1,0", towerType: "wall", commandId: "wall" });
    poorRun.tick();
    poorRun.enqueueCommand({
      type: "convertWall",
      towerId: poorRun.getSnapshot().towers[0]?.id ?? "",
      targetTowerType: "basic",
      commandId: "poor"
    });
    poorRun.tick();
    expect(poorRun.getSnapshot().money).toBe(0);
    expect(poorRun.getSnapshot().towers[0]?.towerType).toBe("wall");
    expect(poorRun.getSnapshot().notices).toContainEqual({
      code: "convertRejectedInsufficientMoney",
      commandId: "poor",
      towerId: poorRun.getSnapshot().towers[0]?.id,
      tick: 1
    });

    const terminalRun = new RunController(createTerminalTowerState("won", "wall"));
    terminalRun.enqueueCommand({
      type: "convertWall",
      towerId: "tower-terminal",
      targetTowerType: "basic",
      commandId: "won"
    });
    terminalRun.tick();
    expect(terminalRun.getSnapshot().notices).toContainEqual({
      code: "convertRejectedRunTerminal",
      commandId: "won",
      towerId: "tower-terminal",
      tick: 0
    });
  });

  it("rejects invalid or empty sell targets with structured notices", () => {
    // The command reports why no sale happened instead of silently ignoring bad UI or caller input.
    const run = new RunController();

    run.enqueueCommand({ type: "sellTower", tileId: "missing", commandId: "invalid" });
    run.tick();

    expect(run.getSnapshot().notices).toContainEqual({
      code: "sellRejectedInvalidTile",
      commandId: "invalid",
      tileId: "missing",
      tick: 0
    });

    run.enqueueCommand({ type: "sellTower", tileId: "-1,0", commandId: "empty" });
    run.tick();

    expect(run.getSnapshot().notices).toContainEqual({
      code: "sellRejectedNoTower",
      commandId: "empty",
      tileId: "-1,0",
      tick: 1
    });
  });

  it("rejects selling after terminal win or loss states", () => {
    // Terminal snapshots should stay stable even if a caller submits a late sell command.
    const wonRun = new RunController(createTerminalTowerState("won"));
    expect(wonRun.getSnapshot().status).toBe("won");

    wonRun.enqueueCommand({ type: "sellTower", tileId: "-1,0", commandId: "sell-won" });
    wonRun.tick();

    expect(wonRun.getSnapshot().towers).toHaveLength(1);
    expect(wonRun.getSnapshot().notices).toContainEqual({
      code: "sellRejectedRunTerminal",
      commandId: "sell-won",
      tileId: "-1,0",
      tick: 0
    });

    const lostRun = new RunController(createTerminalTowerState("lost"));
    expect(lostRun.getSnapshot().status).toBe("lost");

    lostRun.enqueueCommand({ type: "sellTower", tileId: "-1,0", commandId: "sell-lost" });
    lostRun.tick();

    expect(lostRun.getSnapshot().towers).toHaveLength(1);
    expect(lostRun.getSnapshot().notices).toContainEqual({
      code: "sellRejectedRunTerminal",
      commandId: "sell-lost",
      tileId: "-1,0",
      tick: 0
    });
  });

  it("exposes render-relevant content values through public snapshots", () => {
    // The frontend should draw from snapshot data, not from copied gameplay constants.
    const run = new RunController();

    expect(run.getSnapshot().board.tileRadius).toBe(32);
    expect(run.getSnapshot().towerCatalog.map((tower) => tower.towerType)).toEqual([
      "basic",
      "laser",
      "missile",
      "boost",
      "wall"
    ]);
    expect(run.getSnapshot().towerCatalog[0]).toMatchObject({
      towerType: "basic",
      attackKind: "bullet",
      cost: 10,
      range: 125,
      fireRate: 0.75,
      damage: 12,
      projectileSpeed: 130,
      projectileRadius: 4,
      projectileMaxAge: 10,
      projectileTurnRate: null,
      canAfford: true
    });
    expect(run.getSnapshot().towerCatalog.find((tower) => tower.towerType === "missile")).toMatchObject({
      attackKind: "missile",
      projectileSpeed: 70,
      projectileTurnRate: 4,
      splashRadius: 44
    });
    expect(run.getSnapshot().towerCatalog.find((tower) => tower.towerType === "laser")).toMatchObject({
      attackKind: "laser",
      fireRate: 0.45
    });
    expect(Object.fromEntries(Object.entries(DEFAULT_GAME_CONTENT.enemies).map(([enemyType, enemy]) => [enemyType, enemy.speed]))).toEqual({
      drone: 21,
      fast: 36,
      shielded: 16,
      support: 17,
      boss: 12
    });

    run.enqueueCommand({ type: "buildTower", tileId: "-1,0", commandId: "content-tower" });
    run.tick();

    expect(run.getSnapshot().towers[0]).toMatchObject({
      towerType: "basic",
      attackKind: "bullet",
      level: 1,
      maxLevel: 5,
      totalInvested: 10,
      range: 125,
      fireRate: 0.75,
      effectiveFireRate: 0.75,
      damage: 12,
      projectileSpeed: 130,
      projectileRadius: 4,
      projectileMaxAge: 10,
      projectileTurnRate: null,
      beamWidth: null,
      splashRadius: null,
      fireRateMultiplier: null,
      sellRefund: 5,
      upgradeCost: 15,
      canAffordUpgrade: true,
      nextUpgradePreview: {
        level: 2,
        cost: 15,
        range: 135,
        fireRate: 1.05,
        effectiveFireRate: 1.05,
        damage: 16,
        fireRateMultiplier: null
      }
    });

    run.enqueueCommand({ type: "startRun", commandId: "content-run" });
    run.tick();

    expect(run.getSnapshot().enemies[0]).toMatchObject({
      enemyType: "drone",
      maxHp: 18,
      radius: 10
    });

    for (let i = 0; i < 120 && run.getSnapshot().projectiles.length === 0; i += 1) {
      run.tick();
    }

    expect(run.getSnapshot().projectiles[0]).toMatchObject({
      radius: 4
    });
  });

  it("updates tower catalog affordability from current run resources", () => {
    // Catalog stats are static content, while affordability follows the current player's money.
    const state = createDefaultGameState();
    state.player.money = 5;
    const run = new RunController(state);

    expect(run.getSnapshot().towerCatalog[0]).toMatchObject({
      towerType: "basic",
      cost: 10,
      canAfford: false
    });
  });

  it("exposes placed tower inspection stats with boost-adjusted fire rate", () => {
    // Placed tower snapshots should expose actual support-adjusted values for the Pixi inspection panel.
    const run = new RunController();

    run.enqueueCommand({ type: "buildTower", tileId: "-1,0", towerType: "basic", commandId: "basic" });
    run.tick();
    run.enqueueCommand({ type: "buildTower", tileId: "0,-1", towerType: "boost", commandId: "boost" });
    run.tick();

    const snapshot = run.getSnapshot();
    const basicTower = snapshot.towers.find((tower) => tower.towerType === "basic");
    const boostTower = snapshot.towers.find((tower) => tower.towerType === "boost");

    expect(basicTower).toMatchObject({
      tileId: "-1,0",
      range: 125,
      fireRate: 0.75,
      damage: 12,
      fireRateMultiplier: null
    });
    expect(basicTower?.effectiveFireRate).toBeCloseTo(0.75 * 1.35);
    expect(boostTower).toMatchObject({
      tileId: "0,-1",
      attackKind: "boost",
      damage: null,
      fireRate: 0,
      effectiveFireRate: 0,
      fireRateMultiplier: 1.35
    });
  });

  it("upgrades a placed tower with exact next-level stats and investment refund", () => {
    // A successful upgrade should spend only the next level cost and expose the next preview in snapshots.
    const run = new RunController();

    run.enqueueCommand({ type: "buildTower", tileId: "-1,0", towerType: "basic", commandId: "build" });
    run.tick();

    const builtTower = run.getSnapshot().towers[0];
    expect(builtTower).toMatchObject({
      level: 1,
      totalInvested: 10,
      upgradeCost: 15,
      sellRefund: 5,
      nextUpgradePreview: {
        level: 2,
        cost: 15,
        range: 135,
        fireRate: 1.05,
        damage: 16
      }
    });

    run.enqueueCommand({ type: "upgradeTower", towerId: builtTower?.id ?? "", commandId: "upgrade" });
    run.tick();

    const upgradedTower = run.getSnapshot().towers[0];
    expect(run.getSnapshot().money).toBe(75);
    expect(run.getSnapshot().notices).toEqual([]);
    expect(upgradedTower).toMatchObject({
      level: 2,
      totalInvested: 25,
      range: 135,
      fireRate: 1.05,
      effectiveFireRate: 1.05,
      damage: 16,
      sellRefund: 12,
      upgradeCost: 25,
      canAffordUpgrade: true,
      nextUpgradePreview: {
        level: 3,
        cost: 25,
        range: 145,
        fireRate: 1.43,
        effectiveFireRate: 1.43,
        damage: 20
      }
    });

    run.enqueueCommand({ type: "sellTower", tileId: "-1,0", commandId: "sell-upgraded" });
    run.tick();

    expect(run.getSnapshot().money).toBe(87);
    expect(run.getSnapshot().towers).toHaveLength(0);
  });

  it("uses aggressive upgrade costs and reaches max level with null preview", () => {
    // The first upgrade ladder is expensive by design, so exact costs are locked by tests.
    const state = createDefaultGameState();
    state.player.money = 1000;
    const run = new RunController(state);

    run.enqueueCommand({ type: "buildTower", tileId: "-1,0", towerType: "basic", commandId: "build" });
    run.tick();

    const towerId = run.getSnapshot().towers[0]?.id ?? "";
    const costs: Array<number | null> = [];

    for (let i = 0; i < 4; i += 1) {
      costs.push(run.getSnapshot().towers[0]?.upgradeCost ?? null);
      run.enqueueCommand({ type: "upgradeTower", towerId, commandId: `upgrade-${i}` });
      run.tick();
    }

    const maxTower = run.getSnapshot().towers[0];
    expect(costs).toEqual([15, 25, 40, 60]);
    expect(maxTower).toMatchObject({
      level: 5,
      totalInvested: 150,
      range: 173,
      fireRate: 2.63,
      damage: 34,
      sellRefund: 75,
      upgradeCost: null,
      canAffordUpgrade: false,
      nextUpgradePreview: null
    });

    run.enqueueCommand({ type: "upgradeTower", towerId, commandId: "too-far" });
    run.tick();

    expect(run.getSnapshot().notices).toContainEqual({
      code: "upgradeRejectedMaxLevel",
      commandId: "too-far",
      towerId,
      tick: 5
    });
  });

  it("exposes per-type upgrade costs for the initial tower set", () => {
    // Upgrade prices are derived from each tower's base cost instead of one shared flat price.
    const state = createDefaultGameState();
    state.player.money = 1000;
    const run = new RunController(state);

    run.enqueueCommand({ type: "buildTower", tileId: "-1,0", towerType: "basic", commandId: "basic" });
    run.tick();
    run.enqueueCommand({ type: "buildTower", tileId: "0,-1", towerType: "laser", commandId: "laser" });
    run.tick();
    run.enqueueCommand({ type: "buildTower", tileId: "1,-1", towerType: "missile", commandId: "missile" });
    run.tick();
    run.enqueueCommand({ type: "buildTower", tileId: "1,0", towerType: "boost", commandId: "boost" });
    run.tick();

    const upgradeCostsByType = Object.fromEntries(
      run.getSnapshot().towers.map((tower) => [tower.towerType, tower.upgradeCost])
    );

    expect(upgradeCostsByType).toEqual({
      basic: 15,
      laser: 40,
      missile: 55,
      boost: 45
    });
  });

  it("rejects invalid, unaffordable, terminal, and max-level upgrade commands", () => {
    // Upgrade failures should produce structured notices so UI and scenario tooling can explain them.
    const missingRun = new RunController();

    missingRun.enqueueCommand({ type: "upgradeTower", towerId: "missing", commandId: "missing" });
    missingRun.tick();

    expect(missingRun.getSnapshot().notices).toContainEqual({
      code: "upgradeRejectedInvalidTower",
      commandId: "missing",
      towerId: "missing",
      tick: 0
    });

    const poorState = createDefaultGameState();
    poorState.player.money = 24;
    const poorRun = new RunController(poorState);

    poorRun.enqueueCommand({ type: "buildTower", tileId: "-1,0", towerType: "basic", commandId: "build" });
    poorRun.tick();
    const poorTowerId = poorRun.getSnapshot().towers[0]?.id ?? "";
    poorRun.enqueueCommand({ type: "upgradeTower", towerId: poorTowerId, commandId: "poor" });
    poorRun.tick();

    expect(poorRun.getSnapshot().towers[0]?.level).toBe(1);
    expect(poorRun.getSnapshot().notices).toContainEqual({
      code: "upgradeRejectedInsufficientMoney",
      commandId: "poor",
      towerId: poorTowerId,
      tick: 1
    });

    const wonRun = new RunController(createTerminalTowerState("won"));
    wonRun.enqueueCommand({ type: "upgradeTower", towerId: "tower-terminal", commandId: "won" });
    wonRun.tick();

    expect(wonRun.getSnapshot().notices).toContainEqual({
      code: "upgradeRejectedRunTerminal",
      commandId: "won",
      towerId: "tower-terminal",
      tick: 0
    });
  });

  it("readies an upgraded tower for a same-tick attack", () => {
    // Upgrade commands apply before autonomous firing, so the v1 instant refresh is observable in one tick.
    const state = createCollisionState([makeEnemy("enemy-durable", { x: 100, y: 0 })]);
    state.player.money = 100;
    state.towers.push({
      ...makeTower("tower-basic", "basic", { x: 0, y: 0 }, 125),
      cooldownRemaining: 999
    });
    const run = new RunController(state);

    run.enqueueCommand({ type: "upgradeTower", towerId: "tower-basic", commandId: "refresh" });
    run.tick(FIXED_DT);

    expect(run.getSnapshot().towers[0]).toMatchObject({
      level: 2,
      cooldownRemaining: expect.any(Number)
    });
    expect(run.getSnapshot().towers[0]?.cooldownRemaining).toBeGreaterThan(0);
    expect(run.getSnapshot().projectiles).toHaveLength(1);
  });

  it("can apply queued tower commands without advancing combat systems", () => {
    // Paused browser commands need backend validation without a full autonomous combat tick.
    const state = createDefaultGameState();
    const buildTile = Object.values(state.board.tiles).find(
      (tile) => tile.buildable && !state.board.currentPath.includes(tile.id)
    );

    if (!buildTile) {
      throw new Error("Expected default board to include an open non-path tower test tile.");
    }

    state.status = "running";
    const enemy = makeEnemy("enemy-in-range", { x: buildTile.center.x + 64, y: buildTile.center.y });
    enemy.currentTileId = state.board.entranceTileId;
    enemy.route = [...state.board.currentPath];
    state.enemies.push(enemy);
    const run = new RunController(state);

    run.enqueueCommand({ type: "buildTower", tileId: buildTile.id, towerType: "laser", commandId: "paused-laser" });
    run.applyQueuedCommands();

    expect(run.getSnapshot()).toMatchObject({
      tick: 0,
      time: 0,
      towers: [
        expect.objectContaining({
          tileId: buildTile.id,
          towerType: "laser"
        })
      ],
      combatEffects: []
    });
    expect(run.getSnapshot().enemies.find((enemy) => enemy.id === "enemy-in-range")?.hp).toBe(18);

    run.tick(FIXED_DT);

    expect(run.getSnapshot().tick).toBe(1);
    expect(run.getSnapshot().combatEffects).toContainEqual(
      expect.objectContaining({
        effectType: "laser"
      })
    );
    expect(run.getSnapshot().enemies.find((enemy) => enemy.id === "enemy-in-range")?.hp).toBe(10);
  });

  it("lets laser towers target across the board and clips beams at the board edge", () => {
    // Lasers are board-wide, but the combat effect should remain bounded to the visible tileset.
    const state = createGameState({ shape: "square", radius: 2 });
    const towerTile = state.board.tiles["-2,0"];
    const targetTile = state.board.tiles["2,0"];

    if (!towerTile || !targetTile) {
      throw new Error("Expected square laser test tiles.");
    }

    state.enemies = [makeEnemy("distant", { ...targetTile.center })];
    state.towers = [makeTower("laser-map", "laser", { ...towerTile.center }, 1)];
    state.wave.status = "complete";
    const run = new RunController(state);

    run.tick(FIXED_DT);

    const laserEffect = run.getSnapshot().combatEffects.find((effect) => effect.effectType === "laser");
    const maxBoardX = Math.max(...Object.values(state.board.tiles).map((tile) => tile.center.x)) + state.board.tileRadius;

    expect(run.getSnapshot().enemies.find((enemy) => enemy.id === "distant")?.hp).toBe(10);
    expect(laserEffect).toMatchObject({ start: towerTile.center });
    expect(laserEffect?.end.x).toBeCloseTo(maxBoardX, 5);
    expect(laserEffect?.end.y).toBeCloseTo(towerTile.center.y, 5);
  });

  it("upgrades boost range and multiplier for nearby tower snapshots", () => {
    // Boost upgrades do not deal damage, but they should increase covered towers' actual fire rate.
    const run = new RunController();

    run.enqueueCommand({ type: "buildTower", tileId: "-1,0", towerType: "basic", commandId: "basic" });
    run.tick();
    run.enqueueCommand({ type: "buildTower", tileId: "0,-1", towerType: "boost", commandId: "boost" });
    run.tick();

    const before = run.getSnapshot();
    const boostTowerId = before.towers.find((tower) => tower.towerType === "boost")?.id ?? "";
    expect(before.towers.find((tower) => tower.towerType === "basic")?.effectiveFireRate).toBeCloseTo(0.75 * 1.35);

    run.enqueueCommand({ type: "upgradeTower", towerId: boostTowerId, commandId: "boost-upgrade" });
    run.tick();

    const after = run.getSnapshot();
    const upgradedBoost = after.towers.find((tower) => tower.towerType === "boost");
    const boostedBasic = after.towers.find((tower) => tower.towerType === "basic");

    expect(upgradedBoost).toMatchObject({
      level: 2,
      range: 124,
      fireRate: 0,
      damage: null,
      fireRateMultiplier: 1.49
    });
    expect(boostedBasic?.effectiveFireRate).toBeCloseTo(0.75 * 1.49);
  });

  it("builds every initial tower type and spends their typed costs", () => {
    // A missing towerType remains a public shorthand for the basic tower.
    const run = new RunController();

    run.enqueueCommand({ type: "buildTower", tileId: "-1,0", commandId: "basic-default" });
    run.tick();
    run.enqueueCommand({ type: "buildTower", tileId: "0,-1", towerType: "laser", commandId: "laser" });
    run.tick();
    run.enqueueCommand({ type: "buildTower", tileId: "1,-1", towerType: "missile", commandId: "missile" });
    run.tick();
    run.enqueueCommand({ type: "buildTower", tileId: "1,0", towerType: "boost", commandId: "boost" });
    run.tick();

    const snapshot = run.getSnapshot();
    expect(snapshot.notices).toEqual([]);
    expect(snapshot.money).toBe(0);
    expect(snapshot.towers.map((tower) => tower.towerType)).toEqual(["basic", "laser", "missile", "boost"]);
    expect(snapshot.towers.map((tower) => tower.attackKind)).toEqual(["bullet", "laser", "missile", "boost"]);
  });

  it("rejects higher-cost typed towers when money is insufficient", () => {
    // Cost checks must use the selected tower definition, not the basic tower cost.
    const state = createDefaultGameState();
    state.player.money = 20;
    const run = new RunController(state);

    run.enqueueCommand({ type: "buildTower", tileId: "-1,0", towerType: "laser", commandId: "too-expensive" });
    run.tick();

    expect(run.getSnapshot().towers).toHaveLength(0);
    expect(run.getSnapshot().notices).toContainEqual({
      code: "buildRejectedInsufficientMoney",
      commandId: "too-expensive",
      tileId: "-1,0",
      tick: 0
    });
  });

  it("reroutes an active enemy when a tower is built on its projected path", () => {
    // Start a run, block a tile on the active route, then assert rerouting and continued movement.
    const run = new RunController(createGameState({ shape: "square", radius: 2 }));

    run.enqueueCommand({ type: "startRun", commandId: "run" });
    run.tick();

    expect(run.getSnapshot().enemies[0]?.route).toContain("-1,0");

    run.enqueueCommand({ type: "buildTower", tileId: "-1,0", commandId: "reroute" });
    run.tick();

    const afterBuild = run.getSnapshot();
    const reroutedEnemyId = afterBuild.enemies[0]?.id;
    expect(afterBuild.notices).toEqual([]);
    expect(afterBuild.towers[0]?.tileId).toBe("-1,0");
    expect(afterBuild.enemies[0]?.route).not.toContain("-1,0");

    for (let i = 0; i < 360; i += 1) {
      run.tick();
    }

    const afterMovement = run.getSnapshot();
    const reroutedEnemy = afterMovement.enemies.find((enemy) => enemy.id === reroutedEnemyId);
    expect(reroutedEnemy === undefined || reroutedEnemy.currentTileId !== "-2,0").toBe(true);
    expect(afterMovement.enemies.every((enemy) => !enemy.route.includes("-1,0"))).toBe(true);
  });

  it("keeps active enemies moving forward after a mid-edge reroute", () => {
    // Ensure rerouting mid-segment does not reset progress or force enemies to move backward.
    const run = new RunController(createGameState({ shape: "square", radius: 2 }));

    run.enqueueCommand({ type: "startRun", commandId: "run" });
    run.tick();

    for (let i = 0; i < 20; i += 1) {
      run.tick();
    }

    const beforeReroute = run.getSnapshot().enemies[0];
    expect(beforeReroute?.currentTileId).toBe("-2,0");
    expect(beforeReroute?.routeIndex).toBe(1);

    run.enqueueCommand({ type: "buildTower", tileId: "-1,0", commandId: "reroute" });
    run.tick();

    const afterReroute = run.getSnapshot().enemies[0];
    expect(afterReroute?.route).not.toContain("-1,0");
    expect(afterReroute?.routeIndex).toBe(1);
    expect(afterReroute?.position.x).toBeGreaterThan(beforeReroute?.position.x ?? Number.POSITIVE_INFINITY);
  });

  it("reroutes active enemies immediately when a sold tower reopens a shorter path", () => {
    // Selling is the inverse board change of building, so active enemies should pick up reopened routes.
    const run = new RunController(createGameState({ shape: "square", radius: 2 }));

    run.enqueueCommand({ type: "startRun", commandId: "run" });
    run.tick();
    run.enqueueCommand({ type: "buildTower", tileId: "-1,0", commandId: "block-route" });
    run.tick();

    const afterBuild = run.getSnapshot();
    expect(afterBuild.enemies[0]?.route).not.toContain("-1,0");
    expect(afterBuild.board.currentPath).not.toContain("-1,0");

    run.enqueueCommand({ type: "sellTower", tileId: "-1,0", commandId: "open-route" });
    run.tick();

    const afterSell = run.getSnapshot();
    expect(afterSell.notices).toEqual([]);
    expect(afterSell.towers).toHaveLength(0);
    expect(afterSell.money).toBe(95);
    expect(afterSell.board.currentPath).toContain("-1,0");
    expect(afterSell.enemies[0]?.route).toContain("-1,0");
    expect(afterSell.enemies[0]?.routeIndex).toBe(1);
  });

  it("rejects a build only when future spawns would have no route to the goal", () => {
    // Confirm the simulator accepts path-preserving builds and rejects the build that fully blocks routing.
    const run = new RunController(createGameState({ shape: "square", radius: 2 }));

    run.enqueueCommand({ type: "buildTower", tileId: "-1,0", commandId: "block-center" });
    run.tick();
    run.enqueueCommand({ type: "buildTower", tileId: "-1,-1", commandId: "block-upper" });
    run.tick();
    run.enqueueCommand({ type: "buildTower", tileId: "-1,1", commandId: "block-lower" });
    run.tick();
    run.enqueueCommand({ type: "buildTower", tileId: "-1,-2", commandId: "block-corner" });
    run.tick();
    run.enqueueCommand({ type: "buildTower", tileId: "-1,2", commandId: "block-final" });
    run.tick();

    const snapshot = run.getSnapshot();
    expect(snapshot.towers.map((tower) => tower.tileId)).toEqual(["-1,0", "-1,-1", "-1,1", "-1,-2"]);
    expect(snapshot.notices).toContainEqual({
      code: "buildRejectedNoPath",
      commandId: "block-final",
      tileId: "-1,2",
      tick: 4
    });
  });

  it("rejects a build on the tile an active enemy currently occupies", () => {
    // Drive the enemy onto a tile and verify building on that occupied tile is rejected.
    const run = new RunController(createGameState({ shape: "square", radius: 2 }));

    run.enqueueCommand({ type: "startRun", commandId: "run" });
    run.tick();

    let occupiedTile: string | undefined;

    for (let i = 0; i < 160; i += 1) {
      run.tick();
      occupiedTile = run.getSnapshot().enemies[0]?.currentTileId;

      if (occupiedTile === "-1,0") {
        break;
      }
    }

    expect(occupiedTile).toBe("-1,0");

    run.enqueueCommand({ type: "buildTower", tileId: "-1,0", commandId: "occupied" });
    run.tick();

    expect(run.getSnapshot().notices).toContainEqual({
      code: "buildRejectedOccupiedTile",
      commandId: "occupied",
      tileId: "-1,0",
      tick: run.getSnapshot().tick - 1
    });
  });

  it("uses tower projectiles, damage, cleanup, and rewards in a public run", () => {
    // Run a focused one-wave state and assert terminal status plus combat/economy cleanup outcomes.
    const state = createDefaultGameState();
    state.wave.totalWaves = 1;
    const run = new RunController(state);

    run.enqueueCommand({ type: "buildTower", tileId: "-1,0", commandId: "tower" });
    run.tick();
    run.enqueueCommand({ type: "buildTower", tileId: "0,-1", commandId: "tower-2" });
    run.tick();
    run.enqueueCommand({ type: "buildTower", tileId: "1,-1", commandId: "tower-3" });
    run.tick();
    run.enqueueCommand({ type: "buildTower", tileId: "1,0", commandId: "tower-4" });
    run.tick();
    run.enqueueCommand({ type: "buildTower", tileId: "-3,1", commandId: "tower-5" });
    run.tick();
    run.enqueueCommand({ type: "buildTower", tileId: "-3,3", commandId: "tower-6" });
    run.tick();
    run.enqueueCommand({ type: "buildTower", tileId: "-4,4", commandId: "tower-7" });
    run.tick();
    run.enqueueCommand({ type: "startRun", commandId: "run" });

    for (let i = 0; i < 1500; i += 1) {
      run.tick();
    }

    const snapshot = run.getSnapshot();
    expect(snapshot.status).toBe("won");
    expect(snapshot.health).toBeGreaterThan(0);
    expect(snapshot.money).toBeGreaterThan(70);
    expect(snapshot.enemies).toHaveLength(0);
    expect(snapshot.projectiles).toHaveLength(0);
  });
});

/** Verifies the authored wave library and automatic wave-sequence behavior. */
describe("wave content library", () => {
  it("defines twenty default mixed waves with milestone boss counts", () => {
    expect(DEFAULT_GAME_CONTENT.waves).toHaveLength(20);
    expect(Object.keys(DEFAULT_GAME_CONTENT.enemies)).toEqual(["drone", "fast", "shielded", "support", "boss"]);

    for (const wave of DEFAULT_GAME_CONTENT.waves) {
      expect(getWaveEnemyCount(wave)).toBeGreaterThanOrEqual(10);
      expect(wave.spawnGroups.every((spawnGroup) => spawnGroup.enemyCount > 0)).toBe(true);
    }

    expect(ENEMY_SPAWN_SPACING_MULTIPLIER).toBe(3);
    expect(getWaveEnemyDurabilityMultiplier(20)).toBe(20);
    expect(DEFAULT_GAME_CONTENT.waves.map((wave) => wave.enemyDurabilityMultiplier)).toEqual(
      Array.from({ length: 20 }, (_, index) => index + 1)
    );
    expect(DEFAULT_GAME_CONTENT.waves[0]?.spawnGroups[0]?.spawnInterval).toBe(2.25);
    expect(DEFAULT_GAME_CONTENT.waves[19]?.spawnGroups.at(-1)?.spawnInterval).toBe(0.66);

    const bossCounts = DEFAULT_GAME_CONTENT.waves.map((wave) =>
      wave.spawnGroups
        .filter((spawnGroup) => spawnGroup.enemyType === "boss")
        .reduce((total, spawnGroup) => total + spawnGroup.enemyCount, 0)
    );

    expect(bossCounts[4]).toBe(3);
    expect(bossCounts[9]).toBe(5);
    expect(bossCounts[14]).toBe(7);
    expect(bossCounts[19]).toBe(10);
  });

  it("starts the run with wave debug detail in the public snapshot", () => {
    const run = new RunController();

    expect(run.getSnapshot().wave).toMatchObject({
      status: "idle",
      currentWaveNumber: null,
      currentWaveComposition: [],
      nextWaveNumber: 1,
      nextWaveComposition: [{ enemyType: "drone", enemyCount: 10 }],
      totalWaves: 20,
      currentWaveEnemyCount: null,
      spawnedEnemyCount: 0,
      clearedEnemyCount: 0,
      progressRatio: 0
    });

    run.enqueueCommand({ type: "startRun", commandId: "run" });
    run.tick();

    expect(run.getSnapshot().wave).toMatchObject({
      status: "spawning",
      currentWaveId: "wave-1",
      currentWaveLabel: "Wave 1",
      currentWaveIndex: 0,
      currentWaveNumber: 1,
      currentWaveComposition: [{ enemyType: "drone", enemyCount: 10 }],
      nextWaveId: "wave-2",
      nextWaveLabel: "Wave 2",
      nextWaveNumber: 2,
      nextWaveComposition: [
        { enemyType: "drone", enemyCount: 8 },
        { enemyType: "fast", enemyCount: 6 }
      ],
      totalWaves: 20,
      remainingEnemies: 9,
      currentWaveEnemyCount: 10,
      spawnedEnemyCount: 1,
      clearedEnemyCount: 0,
      progressRatio: 0
    });
  });

  it("spawns default wave enemies with wave-number durability scaling", () => {
    const firstWaveRun = new RunController(createSpawningWaveState(0));
    firstWaveRun.tick(0);

    expect(firstWaveRun.getSnapshot().enemies[0]).toMatchObject({
      enemyType: "drone",
      hp: 18,
      maxHp: 18,
      baseShieldHp: 0,
      baseShieldMax: 0
    });

    const fourthWaveRun = new RunController(createSpawningWaveState(3));
    fourthWaveRun.tick(0);

    expect(fourthWaveRun.getSnapshot().enemies[0]).toMatchObject({
      enemyType: "shielded",
      hp: 112,
      maxHp: 112,
      baseShieldHp: 96,
      baseShieldMax: 96
    });
  });

  it("uses scaled support enemies for support shield grants", () => {
    const state = createSpawningWaveState(4);
    const entrance = state.board.tiles[state.board.entranceTileId];

    if (!entrance) {
      throw new Error("Expected the default board to include its entrance tile.");
    }

    state.enemies.push(makeEnemy("drone-target", entrance.center));
    const run = new RunController(state);

    run.tick(0);

    expect(run.getSnapshot().enemies.find((enemy) => enemy.id === "drone-target")).toMatchObject({
      hp: 18,
      maxHp: 18,
      bonusShieldHp: 60,
      bonusShieldMax: 60
    });
  });

  it("reports wave percentage as enemies clear", () => {
    // A short-path state makes each spawned enemy leak immediately, which gives a deterministic progress signal.
    const run = new RunController(createFastLeakState(1));

    run.enqueueCommand({ type: "startRun", commandId: "run" });
    run.tick();

    expect(run.getSnapshot().wave).toMatchObject({
      status: "spawning",
      currentWaveEnemyCount: 10,
      spawnedEnemyCount: 1,
      clearedEnemyCount: 1,
      progressRatio: 0.1
    });

    run.tick(30);

    expect(run.getSnapshot()).toMatchObject({
      status: "won",
      wave: {
        status: "complete",
        currentWaveEnemyCount: 10,
        spawnedEnemyCount: 10,
        clearedEnemyCount: 10,
        progressRatio: 1
      }
    });
  });

  it("rejects repeated run starts with a structured notice", () => {
    const run = new RunController();

    run.enqueueCommand({ type: "startRun", commandId: "first" });
    run.tick();
    run.enqueueCommand({ type: "startRun", commandId: "second" });
    run.tick();

    expect(run.getSnapshot().notices).toContainEqual({
      code: "runAlreadyStarted",
      commandId: "second",
      tick: 1
    });
  });

  it("auto-advances to the next wave only after delay once the previous wave clears", () => {
    const run = new RunController(createFastLeakState(2));

    run.enqueueCommand({ type: "startRun", commandId: "run" });
    run.tick(30);

    expect(run.getSnapshot()).toMatchObject({
      status: "running",
      wave: {
        status: "waiting",
        currentWaveNumber: 2,
        remainingEnemies: 14,
        nextWaveIn: 3
      }
    });

    run.tick(2.9);
    expect(run.getSnapshot().wave.status).toBe("waiting");

    run.tick(0.11);
    expect(run.getSnapshot().wave).toMatchObject({
      status: "spawning",
      currentWaveNumber: 2,
      remainingEnemies: 13
    });
  });

  it("does not schedule another wave after a losing leak clears the current wave", () => {
    const run = new RunController(createFastLeakState(2, 10));

    run.enqueueCommand({ type: "startRun", commandId: "run" });
    run.tick(30);

    expect(run.getSnapshot()).toMatchObject({
      status: "lost",
      health: 0,
      enemies: [],
      wave: {
        status: "spawning",
        currentWaveNumber: 1,
        remainingEnemies: 0
      }
    });

    run.tick(13);

    expect(run.getSnapshot()).toMatchObject({
      status: "lost",
      health: 0,
      enemies: [],
      wave: {
        status: "spawning",
        currentWaveNumber: 1,
        remainingEnemies: 0,
        nextWaveIn: 0
      }
    });
  });

  it("moves enemies only for the elapsed post-delay time when a waiting wave starts mid-tick", () => {
    const state = createDefaultGameState();
    state.status = "running";
    state.wave.status = "waiting";
    state.wave.currentWaveIndex = 1;
    state.wave.currentSpawnGroupIndex = 0;
    state.wave.totalWaves = 2;
    state.wave.remainingEnemies = getWaveEnemyCount(DEFAULT_GAME_CONTENT.waves[1]!);
    state.wave.remainingGroupEnemies = DEFAULT_GAME_CONTENT.waves[1]?.spawnGroups[0]?.enemyCount ?? 0;
    state.wave.nextWaveTimer = 3;
    state.wave.nextSpawnTimer = 0;

    const run = new RunController(state);
    const entrance = state.board.tiles[state.board.entranceTileId];

    run.tick(3.1);

    const enemy = run.getSnapshot().enemies[0];

    expect(enemy).toBeDefined();
    expect(enemy?.currentTileId).toBe(state.board.entranceTileId);
    expect(enemy?.position.x).toBeCloseTo((entrance?.center.x ?? 0) + 2.1, 5);
  });

  it("does not win after wave one when later waves remain", () => {
    const run = new RunController(createFastLeakState(2));

    run.enqueueCommand({ type: "startRun", commandId: "run" });
    run.tick(30);

    expect(run.getSnapshot()).toMatchObject({
      status: "running",
      wave: {
        status: "waiting",
        currentWaveNumber: 2
      }
    });
  });

  it("wins after the twentieth wave clears", () => {
    const run = new RunController(createFastLeakState(20));

    run.enqueueCommand({ type: "startRun", commandId: "run" });
    run.tick(30);

    for (let wave = 2; wave <= 20; wave += 1) {
      run.tick(120);
    }

    expect(run.getSnapshot()).toMatchObject({
      status: "won",
      health: expect.any(Number),
      wave: {
        status: "complete",
        currentWaveNumber: 20,
        totalWaves: 20,
        remainingEnemies: 0
      }
    });
    expect(run.getSnapshot().health).toBeGreaterThan(0);
  });
});

/** Verifies enemy shields and stackable support-aura behavior. */
describe("enemy shield mechanics", () => {
  it("stacks support shields on fast enemies but not support enemies", () => {
    const state = createDefaultGameState();
    state.enemies = [
      makeEnemy("support-a", { x: 0, y: 0 }, "support"),
      makeEnemy("support-b", { x: 8, y: 0 }, "support"),
      makeEnemy("fast-target", { x: 16, y: 0 }, "fast")
    ];
    const run = new RunController(state);

    run.tick(0);

    const snapshot = run.getSnapshot();
    const fastEnemy = snapshot.enemies.find((enemy) => enemy.id === "fast-target");
    const supportEnemy = snapshot.enemies.find((enemy) => enemy.id === "support-a");

    expect(fastEnemy).toMatchObject({
      enemyType: "fast",
      bonusShieldHp: 24,
      bonusShieldMax: 24
    });
    expect(supportEnemy).toMatchObject({
      enemyType: "support",
      bonusShieldHp: 0,
      bonusShieldMax: 0,
      supportShieldRadius: 92
    });
  });

  it("consumes support and innate shields before stopping one hit from overflowing into health", () => {
    const state = createDefaultGameState();
    state.enemies = [
      makeEnemy("support", { x: 0, y: 0 }, "support"),
      makeEnemy("shielded-target", { x: 16, y: 0 }, "shielded")
    ];
    state.damagePackets.push({
      sourceId: "tower-test",
      targetId: "shielded-target",
      amount: 100
    });
    const run = new RunController(state);

    run.tick(0);

    expect(run.getSnapshot().enemies.find((enemy) => enemy.id === "shielded-target")).toMatchObject({
      hp: 28,
      baseShieldHp: 0,
      baseShieldMax: 24,
      bonusShieldHp: 0,
      bonusShieldMax: 12
    });

    state.damagePackets.push({
      sourceId: "tower-test",
      targetId: "shielded-target",
      amount: 5
    });
    run.tick(0);

    expect(run.getSnapshot().enemies.find((enemy) => enemy.id === "shielded-target")).toMatchObject({
      hp: 23,
      bonusShieldHp: 0,
      bonusShieldMax: 12
    });
  });

  it("toggles a remaining support stack when the target leaves and re-enters aura range", () => {
    const state = createDefaultGameState();
    state.enemies = [
      makeEnemy("support", { x: 0, y: 0 }, "support"),
      makeEnemy("drone-target", { x: 16, y: 0 }, "drone")
    ];
    const run = new RunController(state);

    run.tick(0);
    state.damagePackets.push({
      sourceId: "tower-test",
      targetId: "drone-target",
      amount: 5
    });
    run.tick(0);

    expect(run.getSnapshot().enemies.find((enemy) => enemy.id === "drone-target")).toMatchObject({
      hp: 18,
      bonusShieldHp: 7,
      bonusShieldMax: 12
    });

    const target = state.enemies.find((enemy) => enemy.id === "drone-target");

    if (!target) {
      throw new Error("Expected drone-target to survive support shield test.");
    }

    target.position = { x: 500, y: 0 };
    run.tick(0);

    expect(run.getSnapshot().enemies.find((enemy) => enemy.id === "drone-target")).toMatchObject({
      bonusShieldHp: 0,
      bonusShieldMax: 0
    });

    target.position = { x: 16, y: 0 };
    run.tick(0);

    expect(run.getSnapshot().enemies.find((enemy) => enemy.id === "drone-target")).toMatchObject({
      bonusShieldHp: 7,
      bonusShieldMax: 12
    });
  });

  it("keeps a dying support shield active through current damage packets then removes it", () => {
    const state = createDefaultGameState();
    state.enemies = [
      makeEnemy("support", { x: 0, y: 0 }, "support"),
      makeEnemy("drone-target", { x: 16, y: 0 }, "drone")
    ];
    state.damagePackets.push(
      {
        sourceId: "tower-test",
        targetId: "support",
        amount: 24
      },
      {
        sourceId: "tower-test",
        targetId: "drone-target",
        amount: 12
      }
    );
    const run = new RunController(state);

    run.tick(0);

    expect(run.getSnapshot().enemies.map((enemy) => enemy.id)).toEqual(["drone-target"]);
    expect(run.getSnapshot().enemies[0]).toMatchObject({
      hp: 18,
      bonusShieldHp: 0,
      bonusShieldMax: 0
    });
  });
});

/** Verifies route-aware initial aiming before projectiles fly freely. */
describe("projectile leading", () => {
  it("aims ahead of a target moving across the tower's firing line", () => {
    // Direct current-position aim would have no Y velocity for this setup.
    const state = createCollisionState([]);
    const target = {
      ...makeEnemy("moving-target", { x: 100, y: 0 }),
      speed: 40,
      route: ["lead-end"]
    };

    addRouteTile(state, "lead-end", { x: 100, y: 80 });

    const aim = calculateProjectileAim({ x: 0, y: 0 }, target, state.board, 260, 10);

    expect(aim.interceptTime).not.toBeNull();
    expect(aim.direction.x).toBeGreaterThan(0);
    expect(aim.direction.y).toBeGreaterThan(0);
  });

  it("can lead a target after the target turns onto a later route segment", () => {
    // The first short segment is too far away to intercept, so the solve should continue past the turn.
    const state = createCollisionState([]);
    const target = {
      ...makeEnemy("turning-target", { x: 100, y: 0 }),
      speed: 40,
      route: ["turn-corner", "turn-end"]
    };

    addRouteTile(state, "turn-corner", { x: 100, y: 10 });
    addRouteTile(state, "turn-end", { x: 40, y: 10 });

    const aim = calculateProjectileAim({ x: 0, y: 0 }, target, state.board, 50, 10);

    expect(aim.interceptTime).toBeGreaterThan(0.25);
    expect(aim.aimPoint.x).toBeLessThan(100);
  });

  it("falls back to direct aim when no route intercept fits inside projectile lifetime", () => {
    const state = createCollisionState([]);
    const target = {
      ...makeEnemy("too-fast-target", { x: 100, y: 0 }),
      speed: 80,
      route: ["far-end"]
    };

    addRouteTile(state, "far-end", { x: 100, y: 200 });

    const aim = calculateProjectileAim({ x: 0, y: 0 }, target, state.board, 5, 0.1);

    expect(aim.interceptTime).toBeNull();
    expect(aim.aimPoint).toEqual({ x: 100, y: 0 });
    expectProjectileDirection(aim.direction, { x: 1, y: 0 });
  });

  it("uses led missile aim while preserving ordinary splash-on-collision behavior", () => {
    // The missile starts by aiming ahead and then uses the homing system without changing splash damage authority.
    const state = createCollisionState([
      {
        ...makeEnemy("missile-target", { x: 100, y: 0 }),
        speed: 40,
        route: ["missile-end"]
      },
      makeEnemy("missile-splash", { x: 120, y: 25 })
    ]);
    state.towers.push(makeTower("tower-missile", "missile", { x: 0, y: 0 }, 200));
    addRouteTile(state, "missile-end", { x: 100, y: 80 });

    new Simulation().tick(state, [], 0.01);

    expect(state.projectiles[0]?.velocity.y).toBeGreaterThan(0);

    for (let i = 0; i < 90 && state.projectiles.length > 0; i += 1) {
      new Simulation().tick(state, [], FIXED_DT);
    }

    expect(state.projectiles).toHaveLength(0);
    expect(state.enemies.find((enemy) => enemy.id === "missile-target")?.hp).toBe(2);
    expect(state.enemies.find((enemy) => enemy.id === "missile-splash")?.hp).toBe(2);
    expect(state.combatEffects).toContainEqual(
      expect.objectContaining({
        effectType: "explosion",
        sourceTowerId: "tower-missile"
      })
    );
  });

  it("keeps led projectile runs deterministic for identical command streams", () => {
    expect(JSON.stringify(runLedProjectileTrace())).toBe(JSON.stringify(runLedProjectileTrace()));
  });
});

/** Verifies live missile steering before projectile movement and collision run. */
describe("projectile steering", () => {
  it("turns a homing missile toward its target by no more than the tick turn cap", () => {
    const state = createCollisionState([makeEnemy("target", { x: 100, y: 100 })]);
    const missile = makeHomingMissile({ x: 0, y: 0 }, { x: 100, y: 0 }, "target", 1);

    state.projectiles.push(missile);
    steerHomingProjectiles(state, 0.25);

    expect(missile.targetEnemyId).toBe("target");
    expect(missile.velocity.x).toBeCloseTo(Math.cos(0.25) * 100);
    expect(missile.velocity.y).toBeCloseTo(Math.sin(0.25) * 100);
    expect(Math.hypot(missile.velocity.x, missile.velocity.y)).toBeCloseTo(100);
  });

  it("keeps a sticky target while that enemy remains active even when another enemy is closer", () => {
    const state = createCollisionState([
      makeEnemy("sticky", { x: 100, y: 0 }),
      makeEnemy("closer", { x: 0, y: 10 })
    ]);
    const missile = makeHomingMissile({ x: 0, y: 0 }, { x: 100, y: 0 }, "sticky", 4);

    state.projectiles.push(missile);
    steerHomingProjectiles(state, FIXED_DT);

    expect(missile.targetEnemyId).toBe("sticky");
  });

  it("re-acquires the closest active enemy after the stored target is gone", () => {
    const oldTarget = { ...makeEnemy("old-target", { x: 5, y: 0 }), dead: true };
    const state = createCollisionState([
      oldTarget,
      makeEnemy("far", { x: 100, y: 0 }),
      makeEnemy("close", { x: 20, y: 0 })
    ]);
    const missile = makeHomingMissile({ x: 0, y: 0 }, { x: 100, y: 0 }, "old-target", 4);

    state.projectiles.push(missile);
    steerHomingProjectiles(state, FIXED_DT);

    expect(missile.targetEnemyId).toBe("close");
  });

  it("loiters clockwise and clears its target when no active enemies exist", () => {
    const state = createCollisionState([]);
    const missile = makeHomingMissile({ x: 0, y: 0 }, { x: 100, y: 0 }, "missing", 2);

    state.projectiles.push(missile);
    steerHomingProjectiles(state, 0.5);

    expect(missile.targetEnemyId).toBeNull();
    expect(missile.velocity.x).toBeCloseTo(Math.cos(1) * 100);
    expect(missile.velocity.y).toBeCloseTo(Math.sin(1) * 100);
  });

  it("exposes missile turn rates and live target ids through public snapshots", () => {
    const run = new RunController();

    run.enqueueCommand({ type: "buildTower", tileId: "-1,0", towerType: "missile", commandId: "missile" });
    run.tick();
    expect(run.getSnapshot().towers[0]).toMatchObject({
      towerType: "missile",
      projectileSpeed: 70,
      projectileTurnRate: 4,
      splashRadius: 44
    });

    run.enqueueCommand({ type: "startRun", commandId: "start" });
    run.tick();

    for (let i = 0; i < 180 && run.getSnapshot().projectiles.length === 0; i += 1) {
      run.tick();
    }

    expect(run.getSnapshot().projectiles[0]).toMatchObject({
      projectileType: "missile",
      targetEnemyId: expect.stringMatching(/^enemy-/)
    });
  });

  it("keeps homing missile traces deterministic for identical command streams", () => {
    expect(JSON.stringify(runHomingMissileTrace())).toBe(JSON.stringify(runHomingMissileTrace()));
  });
});

/** Verifies swept projectile collision independent of full wave timing. */
describe("free projectile collision", () => {
  it("hits the first enemy intersected by the movement segment, even when another enemy is farther along the shot", () => {
    // Validate swept-segment collision chooses the earliest hit along projectile travel.
    const state = createCollisionState([
      makeEnemy("enemy-far", { x: 80, y: 0 }),
      makeEnemy("enemy-near", { x: 35, y: 0 })
    ]);

    state.projectiles.push(makeProjectile({ x: 0, y: 0 }, { x: 260, y: 0 }, 12));

    new Simulation().tick(state, [], 0.25);

    const near = state.enemies.find((enemy) => enemy.id === "enemy-near");
    const far = state.enemies.find((enemy) => enemy.id === "enemy-far");

    expect(near?.hp).toBe(6);
    expect(far?.hp).toBe(18);
    expect(state.projectiles).toHaveLength(0);
  });

  it("does not tunnel through enemies when the projectile crosses them in one large tick", () => {
    // Large dt should still register collision against crossed enemies (anti-tunneling behavior).
    const state = createCollisionState([makeEnemy("enemy-midpoint", { x: 250, y: 0 })]);

    state.projectiles.push(makeProjectile({ x: 0, y: 0 }, { x: 500, y: 0 }, 20));

    new Simulation().tick(state, [], 1);

    expect(state.enemies).toHaveLength(0);
    expect(state.player.money).toBe(105);
  });

  it("checks collision on the final live projectile segment before expiry", () => {
    // Collision detection must still run on the last segment before projectile lifetime expires.
    const state = createCollisionState([makeEnemy("enemy-final-segment", { x: 40, y: 0 })]);

    state.projectiles.push({
      ...makeProjectile({ x: 0, y: 0 }, { x: 500, y: 0 }, 20),
      age: 1.9,
      maxAge: 2
    });

    new Simulation().tick(state, [], 1);

    expect(state.enemies).toHaveLength(0);
    expect(state.projectiles).toHaveLength(0);
    expect(state.player.money).toBe(105);
  });
});

/** Verifies the initial diverse tower behaviors beyond basic bullets. */
describe("initial tower diversity combat", () => {
  it("laser beams damage every active enemy intersecting the beam line", () => {
    // The laser aims at the first in-range enemy and pierces other enemies along the same segment.
    const state = createCollisionState([
      makeEnemy("enemy-target", { x: 90, y: 0 }),
      makeEnemy("enemy-pierced", { x: 45, y: 5 }),
      makeEnemy("enemy-off-line", { x: 60, y: 40 })
    ]);
    state.towers.push(makeTower("tower-laser", "laser", { x: 0, y: 0 }, 145));

    new Simulation().tick(state, [], 0);

    expect(state.enemies.find((enemy) => enemy.id === "enemy-target")?.hp).toBe(10);
    expect(state.enemies.find((enemy) => enemy.id === "enemy-pierced")?.hp).toBe(10);
    expect(state.enemies.find((enemy) => enemy.id === "enemy-off-line")?.hp).toBe(18);
    expect(state.combatEffects).toContainEqual(
      expect.objectContaining({
        effectType: "laser",
        sourceTowerId: "tower-laser"
      })
    );
  });

  it("missile explosions damage enemies inside splash radius", () => {
    // A missile stops on the first swept collision, then applies area damage around that hit point.
    const state = createCollisionState([
      makeEnemy("enemy-direct-hit", { x: 50, y: 0 }),
      makeEnemy("enemy-splashed", { x: 70, y: 20 }),
      makeEnemy("enemy-outside-splash", { x: 130, y: 90 })
    ]);
    state.projectiles.push({
      ...makeProjectile({ x: 0, y: 0 }, { x: 260, y: 0 }, 16),
      projectileType: "missile",
      radius: 6,
      splashRadius: 44
    });

    new Simulation().tick(state, [], 0.25);

    expect(state.enemies.find((enemy) => enemy.id === "enemy-direct-hit")?.hp).toBe(2);
    expect(state.enemies.find((enemy) => enemy.id === "enemy-splashed")?.hp).toBe(2);
    expect(state.enemies.find((enemy) => enemy.id === "enemy-outside-splash")?.hp).toBe(18);
    expect(state.projectiles).toHaveLength(0);
    expect(state.combatEffects).toContainEqual(
      expect.objectContaining({
        effectType: "explosion",
        sourceTowerId: "tower-test",
        radius: 44
      })
    );
  });

  it("boost towers increase nearby non-boost tower fire rate without firing directly", () => {
    // Compare identical combat setups so the only difference is the nearby boost aura.
    const unboostedState = createBoostComparisonState(false);
    const boostedState = createBoostComparisonState(true);

    for (let i = 0; i < 180; i += 1) {
      new Simulation().tick(unboostedState, [], FIXED_DT);
      new Simulation().tick(boostedState, [], FIXED_DT);
    }

    const unboostedEnemy = unboostedState.enemies[0];
    const boostedEnemy = boostedState.enemies[0];

    expect(boostedState.towers.find((tower) => tower.towerType === "boost")?.cooldownRemaining).toBe(0);
    expect(boostedEnemy?.hp).toBeLessThan(unboostedEnemy?.hp ?? Number.NEGATIVE_INFINITY);
  });
});

/** Verifies per-tower target selection and public retargeting commands. */
describe("tower targeting modes", () => {
  it("initializes and updates targeting through public commands", () => {
    const run = new RunController();

    run.enqueueCommand({ type: "buildTower", tileId: "-1,0", towerType: "basic", commandId: "build" });
    run.tick();

    const towerId = run.getSnapshot().towers[0]?.id ?? "";
    expect(run.getSnapshot().towers[0]?.targeting).toEqual({
      mode: "farthestAlongPath"
    });

    run.enqueueCommand({ type: "setTowerTargetMode", towerId, mode: "nearestToTower", commandId: "mode" });
    run.tick();

    expect(run.getSnapshot().towers[0]?.targeting?.mode).toBe("nearestToTower");

    expect(run.getSnapshot().notices).toEqual([]);
    expect(run.getSnapshot().towers[0]?.targeting).toEqual({
      mode: "nearestToTower"
    });
  });

  it("rejects invalid targeting commands with structured notices", () => {
    const state = createDefaultGameState();
    state.player.money = 1000;
    const run = new RunController(state);

    run.enqueueCommand({ type: "setTowerTargetMode", towerId: "missing", mode: "weakest", commandId: "missing" });
    run.tick();

    expect(run.getSnapshot().notices).toContainEqual({
      code: "targetingRejectedInvalidTower",
      commandId: "missing",
      towerId: "missing",
      tick: 0
    });

    run.enqueueCommand({ type: "buildTower", tileId: "-1,0", towerType: "boost", commandId: "boost" });
    run.tick();
    const boostTowerId = run.getSnapshot().towers[0]?.id ?? "";

    run.enqueueCommand({ type: "setTowerTargetMode", towerId: boostTowerId, mode: "strongest", commandId: "boost-mode" });
    run.tick();

    expect(run.getSnapshot().notices).toContainEqual({
      code: "targetingRejectedUnsupportedTower",
      commandId: "boost-mode",
      towerId: boostTowerId,
      tick: 2
    });

    run.enqueueCommand({ type: "buildTower", tileId: "0,-1", towerType: "basic", commandId: "basic" });
    run.tick();
    const basicTowerId = run.getSnapshot().towers.find((tower) => tower.towerType === "basic")?.id ?? "";

    run.enqueueCommand({
      type: "setTowerTargetMode",
      towerId: basicTowerId,
      mode: "missing-mode" as TowerTargetMode,
      commandId: "bad-mode"
    });
    run.tick();

    expect(run.getSnapshot().notices).toContainEqual({
      code: "targetingRejectedInvalidMode",
      commandId: "bad-mode",
      towerId: basicTowerId,
      tick: 4
    });

    const wonRun = new RunController(createTerminalTowerState("won"));
    wonRun.enqueueCommand({ type: "setTowerTargetMode", towerId: "tower-terminal", mode: "weakest", commandId: "won" });
    wonRun.tick();

    expect(wonRun.getSnapshot().notices).toContainEqual({
      code: "targetingRejectedRunTerminal",
      commandId: "won",
      towerId: "tower-terminal",
      tick: 0
    });
  });

  it("selects targets by path progress and tower distance modes", () => {
    const earlyEnemy = { ...makeEnemy("early", { x: 80, y: 0 }), routeIndex: 1 };
    const farEnemy = { ...makeEnemy("far", { x: 0, y: 80 }), routeIndex: 4 };
    const nearEnemy = makeEnemy("near", { x: 50, y: 0 });
    const distantEnemy = makeEnemy("distant", { x: 0, y: 120 });

    expectProjectileVelocity(fireTargetingShot("farthestAlongPath", [earlyEnemy, farEnemy]), { x: 0, y: 260 });
    expectProjectileVelocity(fireTargetingShot("earliestAlongPath", [earlyEnemy, farEnemy]), { x: 260, y: 0 });
    expectProjectileVelocity(fireTargetingShot("nearestToTower", [distantEnemy, nearEnemy]), { x: 260, y: 0 });
    expectProjectileVelocity(fireTargetingShot("farthestFromTower", [distantEnemy, nearEnemy]), { x: 0, y: 260 });
  });

  it("selects weakest and strongest by shield-aware current durability", () => {
    const healthyEnemy = makeEnemy("healthy", { x: 0, y: 80 });
    const shieldedLowHealthEnemy = {
      ...makeEnemy("shielded-low-health", { x: 80, y: 0 }),
      hp: 10
    };
    const supportOutsideTowerRange = makeEnemy("support", { x: 160, y: 0 }, "support");

    expectProjectileVelocity(
      fireTargetingShot("weakest", [healthyEnemy, shieldedLowHealthEnemy, supportOutsideTowerRange]),
      { x: 0, y: 260 }
    );
    expectProjectileVelocity(
      fireTargetingShot("strongest", [healthyEnemy, shieldedLowHealthEnemy, supportOutsideTowerRange]),
      { x: 260, y: 0 }
    );
  });

});

/** Verifies that identical command streams produce identical public snapshots. */
describe("deterministic run snapshots", () => {
  it("replays the same command sequence into the same snapshot sequence", () => {
    // Deterministic simulation should reproduce byte-identical snapshot streams for identical input.
    expect(runScenario()).toEqual(runScenario());
  });
});

/**
 * Runs a fixed public scenario and serializes every snapshot.
 *
 * String comparison catches nondeterministic ordering or hidden state changes
 * across the same command sequence.
 */
function runScenario(): string[] {
  const run = new RunController();
  const snapshots: string[] = [];

  run.enqueueCommand({ type: "buildTower", tileId: "-1,0", commandId: "build" });
  run.tick();
  snapshots.push(JSON.stringify(run.getSnapshot()));

  run.enqueueCommand({ type: "startRun", commandId: "run" });

  for (let i = 0; i < 90; i += 1) {
    run.tick();
    snapshots.push(JSON.stringify(run.getSnapshot()));
  }

  return snapshots;
}

/** Fires one basic tower at static enemies and returns the created projectile. */
function fireTargetingShot(
  mode: TowerTargetMode,
  enemies: EnemyState[]
): ProjectileState {
  const state = createCollisionState(enemies);
  const tower = makeTower("tower-basic", "basic", { x: 0, y: 0 }, 145);

  if (!tower.targeting) {
    throw new Error("Expected basic targeting test tower to support targeting.");
  }

  tower.targeting = {
    mode
  };
  state.towers.push(tower);

  new Simulation().tick(state, [], 0.01);

  const projectile = state.projectiles[0];

  if (!projectile) {
    throw new Error("Expected targeting test tower to fire a projectile.");
  }

  return projectile;
}

/** Asserts the projectile was aimed at an expected cardinal target direction. */
function expectProjectileVelocity(projectile: ProjectileState, expected: { x: number; y: number }): void {
  expect(projectile.velocity.x).toBeCloseTo(expected.x);
  expect(projectile.velocity.y).toBeCloseTo(expected.y);
}

/** Asserts a normalized direction vector without tying the test to projectile speed. */
function expectProjectileDirection(direction: Vec2, expected: Vec2): void {
  expect(direction.x).toBeCloseTo(expected.x);
  expect(direction.y).toBeCloseTo(expected.y);
}

/** Creates a focused combat state for projectile collision tests. */
function createCollisionState(enemies: EnemyState[]): GameState {
  const state = createDefaultGameState();
  // Replace normal wave contents so collision tests control exactly which enemies exist.
  state.enemies = enemies;
  state.towers = [];
  state.projectiles = [];
  state.wave.status = "complete";
  return state;
}

/** Adds a synthetic route tile so aiming tests can control enemy future movement exactly. */
function addRouteTile(state: GameState, tileId: string, center: Vec2): void {
  state.board.tiles[tileId] = {
    id: tileId,
    coord: { q: 0, r: 0 },
    center: { ...center },
    buildable: true,
    blockedByTowerId: null
  };
}

/** Runs a focused led-projectile setup and returns a compact deterministic trace. */
function runLedProjectileTrace(): Array<{
  tick: number;
  enemyHp: number;
  projectileCount: number;
  firstProjectilePosition: Vec2 | null;
}> {
  const state = createCollisionState([
    {
      ...makeEnemy("trace-target", { x: 100, y: 0 }),
      speed: 40,
      route: ["trace-end"]
    }
  ]);
  const simulation = new Simulation();
  const trace: Array<{
    tick: number;
    enemyHp: number;
    projectileCount: number;
    firstProjectilePosition: Vec2 | null;
  }> = [];

  addRouteTile(state, "trace-end", { x: 100, y: 80 });
  state.towers.push(makeTower("tower-basic", "basic", { x: 0, y: 0 }, 200));

  for (let tick = 0; tick < 45; tick += 1) {
    simulation.tick(state, [], FIXED_DT);
    trace.push({
      tick,
      enemyHp: state.enemies[0]?.hp ?? 0,
      projectileCount: state.projectiles.length,
      firstProjectilePosition: state.projectiles[0] ? { ...state.projectiles[0].position } : null
    });
  }

  return trace;
}

/** Runs a focused homing missile setup and returns target plus motion data for replay comparison. */
function runHomingMissileTrace(): Array<{
  tick: number;
  targetEnemyId: string | null;
  projectilePosition: Vec2 | null;
  projectileVelocity: Vec2 | null;
}> {
  const state = createCollisionState([
    {
      ...makeEnemy("homing-target", { x: 100, y: 0 }),
      speed: 40,
      route: ["homing-end"]
    }
  ]);
  const simulation = new Simulation();
  const trace: Array<{
    tick: number;
    targetEnemyId: string | null;
    projectilePosition: Vec2 | null;
    projectileVelocity: Vec2 | null;
  }> = [];

  addRouteTile(state, "homing-end", { x: 100, y: 80 });
  state.towers.push(makeTower("tower-missile", "missile", { x: 0, y: 0 }, 200));

  for (let tick = 0; tick < 80; tick += 1) {
    simulation.tick(state, [], FIXED_DT);
    trace.push({
      tick,
      targetEnemyId: state.projectiles[0]?.targetEnemyId ?? null,
      projectilePosition: state.projectiles[0] ? { ...state.projectiles[0].position } : null,
      projectileVelocity: state.projectiles[0] ? { ...state.projectiles[0].velocity } : null
    });
  }

  return trace;
}

/** Creates a run state where spawned enemies leak immediately so wave sequencing is fast to test. */
function createFastLeakState(totalWaves: number, health = 1000): GameState {
  const state = createDefaultGameState();

  state.player.health = health;
  state.wave.totalWaves = totalWaves;
  state.board.currentPath = [state.board.entranceTileId];

  return state;
}

/** Creates a run already positioned to spawn the first enemy of one default wave. */
function createSpawningWaveState(waveIndex: number): GameState {
  const state = createDefaultGameState();
  const wave = DEFAULT_GAME_CONTENT.waves[waveIndex];

  if (!wave) {
    throw new Error(`Expected default wave ${waveIndex + 1} to exist.`);
  }

  state.status = "running";
  state.wave.status = "spawning";
  state.wave.currentWaveIndex = waveIndex;
  state.wave.currentSpawnGroupIndex = 0;
  state.wave.remainingEnemies = getWaveEnemyCount(wave);
  state.wave.remainingGroupEnemies = wave.spawnGroups[0]?.enemyCount ?? 0;
  state.wave.nextSpawnTimer = 0;

  return state;
}

/** Creates a terminal run that still has a placed tower for rejection tests. */
function createTerminalTowerState(status: Extract<RunStatus, "won" | "lost">, towerType: TowerTypeId = "basic"): GameState {
  const state = createDefaultGameState();
  const tile = state.board.tiles["-1,0"];

  if (!tile) {
    throw new Error("Expected default board to include tower test tile -1,0.");
  }

  tile.blockedByTowerId = "tower-terminal";
  state.status = status;
  state.towers.push({
    ...makeTower("tower-terminal", towerType, tile.center, towerType === "wall" ? 0 : 125),
    tileId: tile.id,
    position: { ...tile.center }
  });

  return state;
}

/** Builds a stationary test enemy with stats copied from backend enemy content. */
function makeEnemy(id: string, position: { x: number; y: number }, enemyType: EnemyTypeId = "drone"): EnemyState {
  const definition = DEFAULT_GAME_CONTENT.enemies[enemyType];

  return {
    id,
    enemyType,
    position,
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

/** Builds a focused tower record for direct simulation combat tests. */
function makeTower(id: string, towerType: TowerTypeId, position: { x: number; y: number }, range: number): TowerState {
  const base = {
    id,
    towerType,
    tileId: "0,0",
    position,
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
      fireRate: 0.9,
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
      fireRate: 0.6,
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
    fireRate: 1.5,
    attack: {
      kind: "bullet",
      damage: 12,
      projectileSpeed: 260,
      projectileRadius: 4,
      projectileMaxAge: 10
    }
  };
}

/** Creates paired states where only one has a boost aura near the basic tower. */
function createBoostComparisonState(withBoost: boolean): GameState {
  const enemy = {
    ...makeEnemy("enemy-durable", { x: 100, y: 0 }),
    hp: 1000,
    maxHp: 1000
  };
  const state = createCollisionState([enemy]);

  state.towers.push(makeTower("tower-basic", "basic", { x: 0, y: 0 }, 125));

  if (withBoost) {
    state.towers.push(makeTower("tower-boost", "boost", { x: 0, y: 50 }, 115));
  }

  return state;
}

/** Builds a projectile with caller-controlled motion for collision tests. */
function makeProjectile(
  position: { x: number; y: number },
  velocity: { x: number; y: number },
  damage: number
): ProjectileState {
  return {
    id: "projectile-test",
    sourceTowerId: "tower-test",
    projectileType: "bullet",
    targetEnemyId: null,
    position: { ...position },
    previousPosition: { ...position },
    velocity,
    turnRate: null,
    radius: 4,
    damage,
    age: 0,
    maxAge: 2,
    destroyed: false
  };
}

/** Builds a caller-controlled missile projectile for direct steering tests. */
function makeHomingMissile(
  position: { x: number; y: number },
  velocity: { x: number; y: number },
  targetEnemyId: string | null,
  turnRate: number
): ProjectileState {
  return {
    ...makeProjectile(position, velocity, 16),
    projectileType: "missile",
    targetEnemyId,
    turnRate,
    radius: 6,
    maxAge: 10,
    splashRadius: 44
  };
}
