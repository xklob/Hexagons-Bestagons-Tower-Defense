/**
 * Pure snapshot selection and command-eligibility helpers.
 *
 * The app coordinator stores selected ids and selected tower type. These helpers
 * re-read the current snapshot each render so UI state never holds stale tile or
 * tower objects after reset, setup changes, or backend command handling.
 */

import type {
  BoardTileSnapshot,
  RegularTowerTypeId,
  RunSnapshot,
  TileId,
  TowerCatalogEntrySnapshot,
  TowerTypeId
} from "../index.js";

/** Returns whether the browser loop should advance the backend automatically. */
export function shouldAutoAdvance(currentSnapshot: RunSnapshot): boolean {
  return (
    currentSnapshot.status === "running" ||
    currentSnapshot.enemies.length > 0 ||
    currentSnapshot.projectiles.length > 0 ||
    currentSnapshot.combatEffects.length > 0
  );
}

/** Returns the selected tile from the latest snapshot, if it still exists. */
export function getSelectedTile(currentSnapshot: RunSnapshot, selectedTileId: TileId | null): BoardTileSnapshot | undefined {
  return selectedTileId ? currentSnapshot.board.tiles.find((tile) => tile.id === selectedTileId) : undefined;
}

/** Returns the catalog entry selected in the command-shell tower picker. */
export function getSelectedTowerCatalogEntry(
  currentSnapshot: RunSnapshot,
  selectedTowerType: TowerTypeId
): TowerCatalogEntrySnapshot | undefined {
  return currentSnapshot.towerCatalog.find((tower) => tower.towerType === selectedTowerType) ?? currentSnapshot.towerCatalog[0];
}

/** Returns the placed tower occupying the selected tile, if one exists. */
export function getSelectedPlacedTower(
  currentSnapshot: RunSnapshot,
  selectedTileId: TileId | null
): RunSnapshot["towers"][number] | undefined {
  return selectedTileId ? currentSnapshot.towers.find((tower) => tower.tileId === selectedTileId) : undefined;
}

/** Returns whether a selected tile can request a build from the command shell. */
export function canBuildOnTile(
  tile: BoardTileSnapshot,
  tower: TowerCatalogEntrySnapshot | undefined
): tower is TowerCatalogEntrySnapshot {
  return tile.buildable && !tile.blocked && Boolean(tower?.canAfford);
}

/** Returns whether the selected placed tower can be sold in the current run lifecycle. */
export function canSellPlacedTower(currentSnapshot: RunSnapshot): boolean {
  return currentSnapshot.status === "ready" || currentSnapshot.status === "running";
}

/** Returns whether the selected placed tower can request its next paid upgrade. */
export function canUpgradePlacedTower(currentSnapshot: RunSnapshot, tower: RunSnapshot["towers"][number]): boolean {
  return canSellPlacedTower(currentSnapshot) && tower.upgradeCost !== null && tower.canAffordUpgrade;
}

/** Returns one selected wall conversion option, if the backend snapshot exposes it. */
export function getWallConversionOption(
  tower: RunSnapshot["towers"][number],
  targetTowerType: RegularTowerTypeId
): RunSnapshot["towers"][number]["conversionOptions"][number] | undefined {
  return tower.conversionOptions.find((option) => option.targetTowerType === targetTowerType);
}

/** Returns whether one placed wall can request conversion into the target tower type. */
export function canConvertPlacedWall(
  currentSnapshot: RunSnapshot,
  tower: RunSnapshot["towers"][number],
  targetTowerType: RegularTowerTypeId
): boolean {
  const option = getWallConversionOption(tower, targetTowerType);

  return canSellPlacedTower(currentSnapshot) && tower.towerType === "wall" && option?.canAfford === true;
}

/** Returns whether the selected placed tower can change targeting through a public command. */
export function canRetargetPlacedTower(currentSnapshot: RunSnapshot, tower: RunSnapshot["towers"][number]): boolean {
  return canSellPlacedTower(currentSnapshot) && tower.targeting !== null;
}
