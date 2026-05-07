/**
 * Public command handlers for tower placement, selling, and upgrades.
 *
 * `Simulation` dispatches commands at the start of each tick. This module owns
 * the command-specific validation and mutations for tower-related commands,
 * including economy changes, board occupancy, path recomputation, and active
 * enemy reroutes.
 */

import { findPath } from "./pathing.js";
import { isActiveEnemy, nextEntityId } from "./entities.js";
import { pushNotice } from "./notices.js";
import { startRun } from "./waves.js";
import { REGULAR_TOWER_TYPES, getTowerDefinition, type TowerContentDefinition } from "../game/content.js";
import {
  calculateTowerSellRefund,
  calculateWallConversionCost,
  getNextTowerUpgradeCost
} from "../game/towerEconomy.js";
import { createDefaultTowerTargeting, isTowerTargetMode } from "../game/towerTargeting.js";
import { getTowerLevelStats, getTowerMaxLevel } from "../game/towerStats.js";
import type {
  BoardState,
  BuildTowerCommand,
  ConvertWallCommand,
  EntityId,
  GameCommand,
  GameState,
  RegularTowerTypeId,
  SellTowerCommand,
  SetTowerTargetModeCommand,
  TileId,
  TowerAttackDefinition,
  TowerTargetingState,
  TowerState,
  UpgradeTowerCommand
} from "../game/types.js";

/** Dispatches a public command to the matching command handler. */
export function applyCommand(state: GameState, command: GameCommand): void {
  if (command.type === "buildTower") {
    applyBuildTower(state, command);
    return;
  }

  if (command.type === "sellTower") {
    applySellTower(state, command);
    return;
  }

  if (command.type === "upgradeTower") {
    applyUpgradeTower(state, command);
    return;
  }

  if (command.type === "convertWall") {
    applyConvertWall(state, command);
    return;
  }

  if (command.type === "setTowerTargetMode") {
    applySetTowerTargetMode(state, command);
    return;
  }

  startRun(state, command.commandId);
}

/**
 * Validates and applies a tower build command.
 *
 * The function first rejects impossible or unaffordable placements, then checks
 * a preview board to prove future spawns and every active enemy still have
 * routes to the goal. Only after all validation succeeds does it mutate the
 * real board, spend money, create the tower, and apply enemy reroutes.
 */
function applyBuildTower(state: GameState, command: BuildTowerCommand): void {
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
function applySellTower(state: GameState, command: SellTowerCommand): void {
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
function applyUpgradeTower(state: GameState, command: UpgradeTowerCommand): void {
  if (state.status === "won" || state.status === "lost") {
    pushNotice(state, "upgradeRejectedRunTerminal", command.commandId, undefined, command.towerId);
    return;
  }

  const tower = state.towers.find((candidate) => candidate.id === command.towerId);

  if (!tower) {
    pushNotice(state, "upgradeRejectedInvalidTower", command.commandId, undefined, command.towerId);
    return;
  }

  if (tower.level >= getTowerMaxLevel(tower.towerType)) {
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
 * Converts a cheap wall into one regular tower while preserving its tile.
 *
 * Conversion is an economy and tower-stat mutation only. The board is already
 * blocked by the wall, so path versions, active enemy routes, projectiles, and
 * combat effects are intentionally left unchanged.
 */
function applyConvertWall(state: GameState, command: ConvertWallCommand): void {
  if (state.status === "won" || state.status === "lost") {
    pushNotice(state, "convertRejectedRunTerminal", command.commandId, undefined, command.towerId);
    return;
  }

  const tower = state.towers.find((candidate) => candidate.id === command.towerId);

  if (!tower) {
    pushNotice(state, "convertRejectedInvalidTower", command.commandId, undefined, command.towerId);
    return;
  }

  if (tower.towerType !== "wall") {
    pushNotice(state, "convertRejectedNotWall", command.commandId, undefined, command.towerId);
    return;
  }

  if (!isRegularTowerType(command.targetTowerType)) {
    pushNotice(state, "convertRejectedInvalidTarget", command.commandId, undefined, command.towerId);
    return;
  }

  const conversionCost = calculateWallConversionCost(tower.totalInvested, command.targetTowerType);

  if (state.player.money < conversionCost) {
    pushNotice(state, "convertRejectedInsufficientMoney", command.commandId, undefined, command.towerId);
    return;
  }

  const targetDefinition = getTowerDefinition(command.targetTowerType);
  const targetStats = getTowerLevelStats(command.targetTowerType, 1);

  state.player.money -= conversionCost;
  tower.towerType = command.targetTowerType;
  tower.level = 1;
  tower.totalInvested = targetDefinition.cost;
  tower.range = targetStats.range;
  tower.fireRate = targetStats.fireRate;
  tower.cooldownRemaining = 0;
  tower.attack = cloneTowerAttack(targetStats.attack);
  tower.targeting = targetStats.attack.kind === "boost" ? null : createDefaultTowerTargeting();
}

/** Changes how one attacking tower chooses among enemies already inside its range. */
function applySetTowerTargetMode(state: GameState, command: SetTowerTargetModeCommand): void {
  const tower = findTargetableTowerForCommand(state, command.towerId, command.commandId);

  if (!tower) {
    return;
  }

  if (!isTowerTargetMode(command.mode)) {
    pushNotice(state, "targetingRejectedInvalidMode", command.commandId, undefined, command.towerId);
    return;
  }

  tower.targeting = {
    ...tower.targeting,
    mode: command.mode
  };
}

/** Finds an attacking tower for target-setting commands and emits the matching rejection notice. */
function findTargetableTowerForCommand(
  state: GameState,
  towerId: EntityId,
  commandId: string | undefined
): (TowerState & { targeting: TowerTargetingState }) | null {
  if (state.status === "won" || state.status === "lost") {
    pushNotice(state, "targetingRejectedRunTerminal", commandId, undefined, towerId);
    return null;
  }

  const tower = state.towers.find((candidate) => candidate.id === towerId);

  if (!tower) {
    pushNotice(state, "targetingRejectedInvalidTower", commandId, undefined, towerId);
    return null;
  }

  if (tower.targeting === null) {
    pushNotice(state, "targetingRejectedUnsupportedTower", commandId, undefined, towerId);
    return null;
  }

  return tower as TowerState & { targeting: TowerTargetingState };
}

/** Returns whether an unknown target id is a regular tower conversion target. */
function isRegularTowerType(value: unknown): value is RegularTowerTypeId {
  return typeof value === "string" && REGULAR_TOWER_TYPES.includes(value as RegularTowerTypeId);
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
    attack: cloneTowerAttack(levelStats.attack),
    targeting: levelStats.attack.kind === "boost" || levelStats.attack.kind === "wall"
      ? null
      : createDefaultTowerTargeting()
  };
}

/** Copies a tower attack definition so placed towers do not share nested content objects. */
function cloneTowerAttack(attack: TowerAttackDefinition): TowerAttackDefinition {
  return { ...attack };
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
