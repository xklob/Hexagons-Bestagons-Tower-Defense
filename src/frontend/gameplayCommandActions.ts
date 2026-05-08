/**
 * Gameplay command callbacks for the DOM command shell.
 *
 * `FrontendGameApp` owns screen state and controller replacement. This helper
 * owns only active-run button behavior so the app coordinator stays focused on
 * lifecycle and rendering.
 */

import {
  TOWER_TARGET_MODES,
  type GameCommand,
  type RegularTowerTypeId,
  type RunSnapshot,
  type TileId,
  type TowerTargetMode,
  type TowerTypeId
} from "../index.js";
import {
  canBuildOnTile,
  canConvertPlacedWall,
  canRetargetPlacedTower,
  canSellPlacedTower,
  canUpgradePlacedTower,
  getSelectedPlacedTower,
  getSelectedTowerCatalogEntry
} from "./selection.js";
import type { FrontendScreen } from "./types.js";

interface GameplayCommandActionDependencies {
  getScreen(): FrontendScreen;
  getSnapshot(): RunSnapshot;
  getSelectedTileId(): TileId | null;
  getSelectedTowerType(): TowerTypeId;
  lockSetupSelectionForCommand(): boolean;
  enqueueAndStep(command: GameCommand): void;
  setSelectedTowerType(towerType: TowerTypeId): void;
  render(): void;
}

/** Routes command-shell gameplay callbacks through public backend commands. */
export class GameplayCommandActions {
  constructor(private readonly dependencies: GameplayCommandActionDependencies) {}

  /** Builds the selected tower type on the selected tile when allowed. */
  buildSelectedTower(): void {
    if (!this.isGameplayActive()) {
      return;
    }

    const snapshot = this.dependencies.getSnapshot();
    const selectedTile = snapshot.board.tiles.find((tile) => tile.id === this.dependencies.getSelectedTileId());
    const tower = getSelectedTowerCatalogEntry(snapshot, this.dependencies.getSelectedTowerType());

    if (!selectedTile || !tower || !canBuildOnTile(selectedTile, tower)) {
      return;
    }

    if (!this.dependencies.lockSetupSelectionForCommand()) {
      return;
    }

    this.dependencies.enqueueAndStep({
      type: "buildTower",
      tileId: selectedTile.id,
      towerType: tower.towerType,
      commandId: `build-${selectedTile.id}-${snapshot.tick}`
    });
  }

  sellSelectedTower(): void {
    if (!this.isGameplayActive()) {
      return;
    }

    const snapshot = this.dependencies.getSnapshot();
    const placedTower = getSelectedPlacedTower(snapshot, this.dependencies.getSelectedTileId());

    if (!placedTower || !canSellPlacedTower(snapshot)) {
      return;
    }

    this.dependencies.enqueueAndStep({
      type: "sellTower",
      tileId: placedTower.tileId,
      commandId: `sell-${placedTower.tileId}-${snapshot.tick}`
    });
  }

  upgradeSelectedTower(): void {
    if (!this.isGameplayActive()) {
      return;
    }

    const snapshot = this.dependencies.getSnapshot();
    const placedTower = getSelectedPlacedTower(snapshot, this.dependencies.getSelectedTileId());

    if (!placedTower || !canUpgradePlacedTower(snapshot, placedTower)) {
      return;
    }

    this.dependencies.enqueueAndStep({
      type: "upgradeTower",
      towerId: placedTower.id,
      commandId: `upgrade-${placedTower.id}-${snapshot.tick}`
    });
  }

  /** Converts the selected wall into a regular tower through the backend. */
  convertSelectedWall(targetTowerType: RegularTowerTypeId): void {
    if (!this.isGameplayActive()) {
      return;
    }

    const snapshot = this.dependencies.getSnapshot();
    const placedTower = getSelectedPlacedTower(snapshot, this.dependencies.getSelectedTileId());

    if (!placedTower || !canConvertPlacedWall(snapshot, placedTower, targetTowerType)) {
      return;
    }

    this.dependencies.enqueueAndStep({
      type: "convertWall",
      towerId: placedTower.id,
      targetTowerType,
      commandId: `convert-wall-${placedTower.id}-${targetTowerType}-${snapshot.tick}`
    });
  }

  chooseTowerTargetMode(mode: TowerTargetMode): void {
    if (!this.isGameplayActive()) {
      return;
    }

    const snapshot = this.dependencies.getSnapshot();
    const placedTower = getSelectedPlacedTower(snapshot, this.dependencies.getSelectedTileId());

    if (!placedTower || placedTower.targeting === null || !canRetargetPlacedTower(snapshot, placedTower)) {
      return;
    }

    if (placedTower.targeting.mode === mode || !TOWER_TARGET_MODES.includes(mode)) {
      return;
    }

    this.dependencies.enqueueAndStep({
      type: "setTowerTargetMode",
      towerId: placedTower.id,
      mode,
      commandId: `target-mode-${placedTower.id}-${snapshot.tick}`
    });
  }

  chooseTowerType(towerType: TowerTypeId): void {
    this.dependencies.setSelectedTowerType(towerType);
    this.dependencies.render();
  }

  private isGameplayActive(): boolean {
    return this.dependencies.getScreen() === "gameplay";
  }
}
