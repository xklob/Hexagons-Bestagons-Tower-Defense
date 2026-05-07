/**
 * Browser app coordinator for EDHB's Pixi frontend.
 *
 * `FrontendGameApp` wires the public backend `RunController` to setup state,
 * board rendering, DOM command-shell rendering, pointer input, and the
 * fixed-step browser ticker. It coordinates modules but keeps gameplay mutation
 * behind backend commands and snapshots.
 */

import type { Application } from "pixi.js";
import {
  DEFAULT_MAP_GENERATION_SETTINGS,
  FIXED_DT,
  RunController,
  TOWER_TARGET_MODES,
  createGameState,
  type GameCommand,
  type RegularTowerTypeId,
  type TileId,
  type TowerTargetMode,
  type TowerTypeId,
  type Vec2
} from "../index.js";
import { BoardRenderer } from "./boardRenderer.js";
import { CommandShell } from "./commandShell.js";
import { MAX_FRAME_CATCHUP_SECONDS } from "./constants.js";
import { getCanvasPoint } from "./dom.js";
import { formatNotice } from "./commandShellFormatters.js";
import { findNearestHexCoordAtPoint, findTileAtPoint, toScreen, type BoardLayout } from "./lib.js";
import {
  canBuildOnTile,
  canConvertPlacedWall,
  canRetargetPlacedTower,
  canSellPlacedTower,
  canUpgradePlacedTower,
  getSelectedPlacedTower,
  getSelectedTile,
  getSelectedTowerCatalogEntry,
  shouldAutoAdvance
} from "./selection.js";
import { SetupController } from "./setupController.js";
import { SetupHub } from "./setupHub.js";
import type { EditorTool, FrontendScreen, SetupMode, SetupSelection, SetupViewState } from "./types.js";

/** Read-only browser state exposed through the test bridge during Playwright runs. */
export interface FrontendGameAppTestState {
  snapshot: ReturnType<RunController["getSnapshot"]>;
  paused: boolean;
  screen: FrontendScreen;
  selectedTileId: TileId | null;
  latestNotice: string;
  setup: SetupViewState;
}

/** Coordinates browser input, frontend state, backend commands, and renderers. */
export class FrontendGameApp {
  private readonly setupController = new SetupController();
  private readonly boardRenderer: BoardRenderer;
  private readonly commandShell: CommandShell;
  private readonly setupHub: SetupHub;
  private controller = new RunController(createGameState({ ...DEFAULT_MAP_GENERATION_SETTINGS }));
  private snapshot = this.controller.getSnapshot();
  private activeScreen: FrontendScreen = "setup";
  private selectedTileId: TileId | null = null;
  private paused = false;
  private accumulator = 0;
  private latestNotice = "Ready";
  private latestLayout!: BoardLayout;
  private selectedTowerType: TowerTypeId = "basic";
  private lastAutoShellRenderTick = -1;
  private readonly handlePointerDownBound = (event: PointerEvent) => this.handlePointerDown(event);
  private readonly handleDoubleClickBound = (event: MouseEvent) => this.handleDoubleClick(event);
  private readonly handleResizeBound = () => this.render();
  private readonly handleTickBound = (ticker: { deltaMS: number }) => this.handleTick(ticker.deltaMS);

  /** Creates renderers, attaches browser listeners, and computes the first layout. */
  constructor(
    private readonly app: Application,
    private readonly shellRoot: HTMLElement,
    setupHubRoot: HTMLElement
  ) {
    this.boardRenderer = new BoardRenderer(app.stage, app.screen);
    this.commandShell = new CommandShell(shellRoot, {
      togglePause: () => this.togglePause(),
      resetRun: () => this.resetRun(),
      buildSelectedTower: () => this.buildSelectedTower(),
      upgradeSelectedTower: () => this.upgradeSelectedTower(),
      sellSelectedTower: () => this.sellSelectedTower(),
      convertSelectedWall: (targetTowerType) => this.convertSelectedWall(targetTowerType),
      chooseTowerTargetMode: (mode) => this.chooseTowerTargetMode(mode),
      chooseTowerType: (towerType) => this.chooseTowerType(towerType)
    });
    this.setupHub = new SetupHub(setupHubRoot, {
      startRun: () => this.startRun(),
      chooseMapShape: (shape) => this.chooseMapShape(shape),
      changeSetupRadius: (delta) => this.changeSetupRadius(delta),
      chooseSetupMode: (mode) => this.chooseSetupMode(mode),
      cycleAuthoredMap: (delta) => this.cycleAuthoredMap(delta),
      chooseEditorTool: (tool) => this.chooseEditorTool(tool),
      copyCurrentMapJson: () => void this.copyCurrentMapJson(),
      importMapJson: () => this.importMapJson(),
      saveCurrentMapToProject: () => void this.saveCurrentMapToProject(),
      deleteSelectedProjectMap: () => void this.deleteSelectedProjectMap()
    });
  }

  /** Loads project-authored maps, attaches events, and renders the ready app. */
  async initialize(): Promise<void> {
    try {
      const notice = await this.setupController.loadProjectAuthoredMapData();

      if (notice) {
        this.latestNotice = notice;
      }
    } catch (error) {
      this.latestNotice = error instanceof Error ? error.message : String(error);
    }

    this.render();
    this.app.canvas.addEventListener("pointerdown", this.handlePointerDownBound);
    this.app.canvas.addEventListener("dblclick", this.handleDoubleClickBound);
    window.addEventListener("resize", this.handleResizeBound);
    this.app.ticker.add(this.handleTickBound);
  }

  /** Removes browser listeners and destroys renderer-owned Pixi resources. */
  destroy(): void {
    this.app.canvas.removeEventListener("pointerdown", this.handlePointerDownBound);
    this.app.canvas.removeEventListener("dblclick", this.handleDoubleClickBound);
    window.removeEventListener("resize", this.handleResizeBound);
    this.app.ticker.remove(this.handleTickBound);
    this.boardRenderer.destroy();
    this.commandShell.destroy();
    this.setupHub.destroy();
  }

  /** Returns read-only state for browser workflow tests. */
  readTestState(): FrontendGameAppTestState {
    return {
      snapshot: this.snapshot,
      paused: this.paused,
      screen: this.activeScreen,
      selectedTileId: this.selectedTileId,
      latestNotice: this.latestNotice,
      setup: this.setupController.getViewState(this.snapshot)
    };
  }

  /** Returns viewport-relative click coordinates for a rendered board tile. */
  getTestTileScreenPoint(tileId: TileId): Vec2 | null {
    const tile = this.snapshot.board.tiles.find((candidate) => candidate.id === tileId);

    if (!tile) {
      return null;
    }

    const point = toScreen(tile.center, this.latestLayout);
    const bounds = this.app.canvas.getBoundingClientRect();

    return {
      x: bounds.left + point.x,
      y: bounds.top + point.y
    };
  }

  /** Redraws board and command shell from the latest snapshot and frontend selection state. */
  private render(updateCommandShell = true): BoardLayout {
    this.shellRoot.classList.toggle("is-setup-screen", this.activeScreen === "setup");
    const latestSnapshotNotice = this.snapshot.notices.at(-1);

    if (latestSnapshotNotice) {
      this.latestNotice = formatNotice(latestSnapshotNotice);
    }

    const selectedTile = getSelectedTile(this.snapshot, this.selectedTileId);
    const selectedTower = getSelectedTowerCatalogEntry(this.snapshot, this.selectedTowerType);
    const placedTower = getSelectedPlacedTower(this.snapshot, this.selectedTileId);
    const setupUnlocked = this.setupController.isSetupUnlocked(this.snapshot);
    const layout = this.boardRenderer.render({
      snapshot: this.snapshot,
      selectedTile,
      selectedTower,
      placedTower,
      setupUnlocked
    });

    const renderState = {
      snapshot: this.snapshot,
      paused: this.paused,
      selectedTile,
      selectedTower,
      placedTower,
      selectedTowerType: this.selectedTowerType,
      latestNotice: this.latestNotice,
      setup: this.setupController.getViewState(this.snapshot)
    };

    if (updateCommandShell) {
      if (this.activeScreen === "setup") {
        this.setupHub.render(renderState);
      } else {
        this.commandShell.render(renderState);
      }
    }

    this.latestLayout = layout;

    return layout;
  }

  /** Routes canvas pointer input to editor tools or tile selection. */
  private handlePointerDown(event: PointerEvent): void {
    const point = getCanvasPoint(this.app.canvas, event);

    if (this.activeScreen === "setup") {
      if (this.setupController.isSetupUnlocked(this.snapshot) && this.setupController.getSetupMode() === "edit") {
        this.applyEditorToolAtPoint(point);
      }

      return;
    }

    this.selectTileAtPoint(point);
  }

  /** Auto-builds a wall on a double-clicked empty board tile. */
  private handleDoubleClick(event: MouseEvent): void {
    if (this.activeScreen === "setup") {
      return;
    }

    const point = getCanvasPoint(this.app.canvas, event);
    const targetTile = findTileAtPoint(point, this.snapshot, this.latestLayout);
    this.selectedTileId = targetTile?.id ?? null;

    if (!targetTile) {
      this.render();
      return;
    }

    const wall = this.snapshot.towerCatalog.find((tower) => tower.towerType === "wall");

    if (!wall || !canBuildOnTile(targetTile, wall)) {
      this.render();
      return;
    }

    if (!this.lockSetupSelectionForCommand()) {
      return;
    }

    this.enqueueAndStep({
      type: "buildTower",
      tileId: targetTile.id,
      towerType: "wall",
      commandId: `wall-autobuild-${targetTile.id}-${this.snapshot.tick}`
    });
  }

  /** Advances the backend through fixed ticks when the browser loop should run. */
  private handleTick(deltaMS: number): void {
    if (this.activeScreen === "setup" || this.paused || !shouldAutoAdvance(this.snapshot)) {
      return;
    }

    this.accumulator = Math.min(this.accumulator + deltaMS / 1000, MAX_FRAME_CATCHUP_SECONDS);

    while (this.accumulator >= FIXED_DT) {
      this.controller.tick(FIXED_DT);
      this.accumulator -= FIXED_DT;
    }

    this.snapshot = this.controller.getSnapshot();
    this.render(this.shouldRenderShellAfterAutoTick());
  }

  /** Keeps clickable DOM controls stable while the Pixi board animates at 60 Hz. */
  private shouldRenderShellAfterAutoTick(): boolean {
    if (this.snapshot.status !== "running") {
      this.lastAutoShellRenderTick = this.snapshot.tick;
      return true;
    }

    if (this.snapshot.tick - this.lastAutoShellRenderTick >= 60) {
      this.lastAutoShellRenderTick = this.snapshot.tick;
      return true;
    }

    return false;
  }

  /** Applies one public command, respecting browser-side pause state. */
  private enqueueAndStep(command: GameCommand): void {
    this.controller.enqueueCommand(command);

    if (this.paused) {
      this.controller.applyQueuedCommands();
    } else {
      this.controller.tick(FIXED_DT);
    }

    this.accumulator = 0;
    this.snapshot = this.controller.getSnapshot();
    this.render();
  }

  /** Starts the wave sequence through the public command boundary. */
  private startRun(): void {
    if (this.snapshot.status !== "ready") {
      return;
    }

    if (!this.setupController.isSettingsLocked()) {
      const selection = this.setupController.readCurrentSetupSelection();

      if (!selection) {
        this.latestNotice = this.setupController.getSetupValidationMessage() ?? this.latestNotice;
        this.render();
        return;
      }

      this.setupController.lockSelection(selection);
      this.replaceControllerForSelection(selection);
    }

    this.activeScreen = "gameplay";
    this.enqueueAndStep({ type: "startRun", commandId: `run-${this.snapshot.tick}` });
  }

  /** Toggles browser-side pause without changing backend run status. */
  private togglePause(): void {
    if (!this.paused && !shouldAutoAdvance(this.snapshot)) {
      return;
    }

    this.paused = !this.paused;
    this.render();
  }

  /** Replaces the current run controller with a fresh run for the active setup selection. */
  private resetRun(): void {
    if (this.activeScreen === "gameplay") {
      this.returnToSetupHub();
      return;
    }

    const selection = this.setupController.readResetSelection();

    if (!selection) {
      this.latestNotice = this.setupController.getSetupValidationMessage() ?? this.latestNotice;
      this.render();
      return;
    }

    this.replaceControllerForSelection(selection);
    this.selectedTileId = null;
    this.paused = false;
    this.accumulator = 0;
    this.render();
  }

  /** Returns from gameplay to the approved main-menu setup screen. */
  private returnToSetupHub(): void {
    this.setupController.unlockSelection();
    this.activeScreen = "setup";
    this.setupHub.showMenu();
    this.selectedTileId = null;
    this.paused = false;
    this.accumulator = 0;
    this.rebuildSetupPreview();
  }

  /** Recreates the preview run after setup settings or authored maps change. */
  private rebuildSetupPreview(): void {
    const selection = this.setupController.readCurrentSetupSelection();

    if (!selection) {
      this.latestNotice = this.setupController.getSetupValidationMessage() ?? this.latestNotice;
      this.render();
      return;
    }

    this.replaceControllerForSelection(selection);
    this.selectedTileId = null;
    this.paused = false;
    this.accumulator = 0;
    this.latestNotice = "Ready";
    this.render();
  }

  /** Replaces the backend run and resets tick-based frontend throttles to the new timeline. */
  private replaceControllerForSelection(selection: SetupSelection): void {
    this.controller = new RunController(this.setupController.createGameStateForSelection(selection));
    this.snapshot = this.controller.getSnapshot();
    this.lastAutoShellRenderTick = this.snapshot.tick;
  }

  private chooseMapShape(shape: Parameters<SetupController["chooseMapShape"]>[0]): void {
    if (this.setupController.chooseMapShape(shape, this.snapshot)) {
      this.rebuildSetupPreview();
    }
  }

  private changeSetupRadius(delta: number): void {
    if (this.setupController.changeSetupRadius(delta, this.snapshot)) {
      this.rebuildSetupPreview();
    }
  }

  private chooseSetupMode(mode: SetupMode): void {
    if (this.setupController.chooseSetupMode(mode, this.snapshot)) {
      this.rebuildSetupPreview();
    }
  }

  private cycleAuthoredMap(delta: number): void {
    if (this.setupController.cycleAuthoredMap(delta, this.snapshot)) {
      this.rebuildSetupPreview();
    }
  }

  private chooseEditorTool(tool: EditorTool): void {
    const result = this.setupController.chooseEditorTool(tool, this.snapshot);
    this.applySetupActionResult(result);
  }

  private async copyCurrentMapJson(): Promise<void> {
    this.applySetupActionResult(await this.setupController.copyCurrentMapJson(this.snapshot));
  }

  private importMapJson(): void {
    this.applySetupActionResult(this.setupController.importMapJson(this.snapshot));
  }

  private async saveCurrentMapToProject(): Promise<void> {
    this.applySetupActionResult(await this.setupController.saveCurrentMapToProject(this.snapshot));
  }

  private async deleteSelectedProjectMap(): Promise<void> {
    this.applySetupActionResult(await this.setupController.deleteSelectedProjectMap(this.snapshot));
  }

  /** Applies a setup result notice and rebuilds preview state when requested. */
  private applySetupActionResult(result: { notice: string | null; shouldRebuild: boolean }): void {
    if (result.notice) {
      this.latestNotice = result.notice;
    }

    if (result.shouldRebuild) {
      this.rebuildSetupPreview();
      return;
    }

    this.render();
  }

  /** Builds the selected tower type on the selected tile when the command shell allows it. */
  private buildSelectedTower(): void {
    if (this.activeScreen !== "gameplay") {
      return;
    }

    const selectedTile = getSelectedTile(this.snapshot, this.selectedTileId);
    const tower = getSelectedTowerCatalogEntry(this.snapshot, this.selectedTowerType);

    if (!selectedTile || !tower || !canBuildOnTile(selectedTile, tower)) {
      return;
    }

    if (!this.lockSetupSelectionForCommand()) {
      return;
    }

    this.enqueueAndStep({
      type: "buildTower",
      tileId: selectedTile.id,
      towerType: tower.towerType,
      commandId: `build-${selectedTile.id}-${this.snapshot.tick}`
    });
  }

  /** Locks the selected setup source before a pre-run command mutates the preview run. */
  private lockSetupSelectionForCommand(): boolean {
    if (this.setupController.isSettingsLocked()) {
      return true;
    }

    const selection = this.setupController.readCurrentSetupSelection();

    if (!selection) {
      this.latestNotice = this.setupController.getSetupValidationMessage() ?? this.latestNotice;
      this.render();
      return false;
    }

    this.setupController.lockSelection(selection);
    return true;
  }

  /** Sells the selected placed tower when the occupied-tile panel allows it. */
  private sellSelectedTower(): void {
    if (this.activeScreen !== "gameplay") {
      return;
    }

    const placedTower = getSelectedPlacedTower(this.snapshot, this.selectedTileId);

    if (!placedTower || !canSellPlacedTower(this.snapshot)) {
      return;
    }

    this.enqueueAndStep({
      type: "sellTower",
      tileId: placedTower.tileId,
      commandId: `sell-${placedTower.tileId}-${this.snapshot.tick}`
    });
  }

  /** Upgrades the selected placed tower when the occupied-tower panel allows it. */
  private upgradeSelectedTower(): void {
    if (this.activeScreen !== "gameplay") {
      return;
    }

    const placedTower = getSelectedPlacedTower(this.snapshot, this.selectedTileId);

    if (!placedTower || !canUpgradePlacedTower(this.snapshot, placedTower)) {
      return;
    }

    this.enqueueAndStep({
      type: "upgradeTower",
      towerId: placedTower.id,
      commandId: `upgrade-${placedTower.id}-${this.snapshot.tick}`
    });
  }

  /** Converts the selected wall into a regular tower through the backend command boundary. */
  private convertSelectedWall(targetTowerType: RegularTowerTypeId): void {
    if (this.activeScreen !== "gameplay") {
      return;
    }

    const placedTower = getSelectedPlacedTower(this.snapshot, this.selectedTileId);

    if (!placedTower || !canConvertPlacedWall(this.snapshot, placedTower, targetTowerType)) {
      return;
    }

    this.enqueueAndStep({
      type: "convertWall",
      towerId: placedTower.id,
      targetTowerType,
      commandId: `convert-wall-${placedTower.id}-${targetTowerType}-${this.snapshot.tick}`
    });
  }

  /** Selects one backend-supported target mode for the selected attacking tower. */
  private chooseTowerTargetMode(mode: TowerTargetMode): void {
    if (this.activeScreen !== "gameplay") {
      return;
    }

    const placedTower = getSelectedPlacedTower(this.snapshot, this.selectedTileId);

    if (!placedTower || placedTower.targeting === null || !canRetargetPlacedTower(this.snapshot, placedTower)) {
      return;
    }

    if (placedTower.targeting.mode === mode || !TOWER_TARGET_MODES.includes(mode)) {
      return;
    }

    this.enqueueAndStep({
      type: "setTowerTargetMode",
      towerId: placedTower.id,
      mode,
      commandId: `target-mode-${placedTower.id}-${this.snapshot.tick}`
    });
  }

  private chooseTowerType(towerType: TowerTypeId): void {
    this.selectedTowerType = towerType;
    this.render();
  }

  private selectTileAtPoint(point: Vec2): void {
    const targetTile = findTileAtPoint(point, this.snapshot, this.latestLayout);
    this.selectedTileId = targetTile?.id ?? null;
    this.render();
  }

  /** Applies the active custom-map editor tool to the nearest hex under the pointer. */
  private applyEditorToolAtPoint(point: Vec2): void {
    const coord = findNearestHexCoordAtPoint(point, this.latestLayout, this.snapshot.board.tileRadius);
    this.applySetupActionResult(this.setupController.applyEditorTool(coord));
  }
}
