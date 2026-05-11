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
  createGameState,
  type GameCommand,
  type TileId,
  type TowerTypeId,
  type Vec2
} from "../index.js";
import { BoardRenderer } from "./boardRenderer.js";
import { CommandShell } from "./commandShell.js";
import { MAX_FRAME_CATCHUP_SECONDS } from "./constants.js";
import { getCanvasPoint } from "./dom.js";
import { FrontendAudioController } from "./audioController.js";
import { formatNotice } from "./commandShellFormatters.js";
import type { GameSpeedMultiplier } from "./gameSpeed.js";
import { CampaignController } from "./campaignController.js";
import { CampaignMapEditorActions } from "./campaignMapEditorActions.js";
import { GameplayCommandActions } from "./gameplayCommandActions.js";
import { getTileScreenPoint } from "./frontendTestState.js";
import { findTileAtPoint, type BoardLayout } from "./lib.js";
import {
  canBuildOnTile,
  getSelectedPlacedTower,
  getSelectedTile,
  getSelectedTowerCatalogEntry,
  shouldAutoAdvance
} from "./selection.js";
import { SetupAppActions } from "./setupAppActions.js";
import { SetupController } from "./setupController.js";
import { SetupHub } from "./setupHub.js";
import type { ActiveRunSource, FrontendGameAppTestState, FrontendScreen, SetupSelection } from "./types.js";

/** Coordinates browser input, frontend state, backend commands, and renderers. */
export class FrontendGameApp {
  private readonly setupController = new SetupController();
  private readonly campaignController = new CampaignController();
  private readonly setupActions = new SetupAppActions({
    setupController: this.setupController,
    getSnapshot: () => this.snapshot,
    getLayout: () => this.latestLayout,
    setNotice: (notice) => {
      this.latestNotice = notice;
    },
    rebuildSetupPreview: () => this.rebuildSetupPreview(),
    render: () => this.render()
  });
  private readonly boardRenderer: BoardRenderer;
  private readonly commandShell: CommandShell;
  private readonly setupHub: SetupHub;
  private readonly audioController = new FrontendAudioController();
  private readonly campaignMapEditorActions: CampaignMapEditorActions;
  private controller = new RunController(createGameState({ ...DEFAULT_MAP_GENERATION_SETTINGS }));
  private snapshot = this.controller.getSnapshot();
  private activeScreen: FrontendScreen = "setup";
  private activeRunSource: ActiveRunSource = "setup";
  private selectedTileId: TileId | null = null;
  private paused = false;
  private gameSpeed: GameSpeedMultiplier = 1;
  private accumulator = 0;
  private latestNotice = "Ready";
  private latestLayout!: BoardLayout;
  private selectedTowerType: TowerTypeId = "basic";
  private lastAutoShellRenderTick = -1;
  private latestReadySetupSelection: SetupSelection = { kind: "generated", settings: { ...DEFAULT_MAP_GENERATION_SETTINGS } };
  private readonly gameplayActions = new GameplayCommandActions({
    getScreen: () => this.activeScreen,
    getSnapshot: () => this.snapshot,
    getSelectedTileId: () => this.selectedTileId,
    getSelectedTowerType: () => this.selectedTowerType,
    lockSetupSelectionForCommand: () => this.lockSetupSelectionForCommand(),
    enqueueAndStep: (command) => this.enqueueAndStep(command),
    setSelectedTowerType: (towerType) => {
      this.selectedTowerType = towerType;
    },
    render: () => this.render()
  });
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
      chooseGameSpeed: (speed) => this.chooseGameSpeed(speed),
      toggleSound: () => this.toggleSound(),
      resetRun: () => this.resetRun(),
      retryRun: () => this.retryRun(),
      startNextCampaignLevel: () => this.startNextCampaignLevel(),
      returnToCampaignLevelSelect: () => this.returnToCampaignLevelSelect(),
      returnToMainMenu: () => this.returnToSetupHub(),
      buildSelectedTower: () => this.gameplayActions.buildSelectedTower(),
      upgradeSelectedTower: () => this.gameplayActions.upgradeSelectedTower(),
      sellSelectedTower: () => this.gameplayActions.sellSelectedTower(),
      convertSelectedWall: (targetTowerType) => this.gameplayActions.convertSelectedWall(targetTowerType),
      chooseTowerTargetMode: (mode) => this.gameplayActions.chooseTowerTargetMode(mode),
      chooseTowerType: (towerType) => this.gameplayActions.chooseTowerType(towerType)
    });
    this.setupHub = new SetupHub(setupHubRoot, {
      startRun: () => this.startRun(),
      startCampaignLevel: (levelId) => this.startCampaignLevel(levelId),
      editCampaignLevel: (levelId) => this.campaignMapEditorActions.editCampaignLevel(levelId),
      chooseMapShape: (shape) => this.setupActions.chooseMapShape(shape),
      changeSetupRadius: (delta) => this.setupActions.changeSetupRadius(delta),
      chooseSetupMode: (mode) => this.setupActions.chooseSetupMode(mode),
      cycleAuthoredMap: (delta) => this.setupActions.cycleAuthoredMap(delta),
      chooseEditorTool: (tool) => this.setupActions.chooseEditorTool(tool),
      copyCurrentMapJson: () => void this.setupActions.copyCurrentMapJson(),
      importMapJson: () => this.setupActions.importMapJson(),
      saveCurrentCampaignMap: () => void this.campaignMapEditorActions.saveCurrentCampaignMap(),
      saveCurrentMapToProject: () => void this.setupActions.saveCurrentMapToProject(),
      deleteSelectedProjectMap: () => void this.setupActions.deleteSelectedProjectMap(),
      refreshSetupLayout: () => this.render()
    });
    this.campaignMapEditorActions = new CampaignMapEditorActions({
      setupController: this.setupController,
      campaignController: this.campaignController,
      getSnapshot: () => this.snapshot,
      setNotice: (notice) => {
        this.latestNotice = notice;
      },
      showEditorPanel: () => this.setupHub.showEditorPanel(),
      rebuildSetupPreview: () => this.rebuildSetupPreview(),
      render: () => this.render()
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

    try {
      const notice = await this.campaignController.loadCampaignData();

      if (notice) {
        this.latestNotice = notice;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.latestNotice = `Campaign unavailable: ${message}`;
      this.campaignController.recordLoadFailure(this.latestNotice);
    }

    this.render();
    this.audioController.attachUnlockListeners(window);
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
    this.audioController.destroy();
  }

  /** Returns read-only state for browser workflow tests. */
  readTestState(): FrontendGameAppTestState {
    return {
      snapshot: this.snapshot,
      paused: this.paused,
      gameSpeed: this.gameSpeed,
      soundMuted: this.audioController.isMuted(),
      screen: this.activeScreen,
      selectedTileId: this.selectedTileId,
      latestNotice: this.latestNotice,
      setup: this.setupController.getViewState(this.snapshot),
      campaign: this.campaignController.getViewState()
    };
  }

  /** Returns viewport-relative click coordinates for a rendered board tile. */
  getTestTileScreenPoint(tileId: TileId): Vec2 | null {
    return getTileScreenPoint(this.snapshot, this.latestLayout, this.app.canvas, tileId);
  }

  private render(updateCommandShell = true): BoardLayout {
    const isSetupScreen = this.activeScreen === "setup";
    const isEditorSetup = isSetupScreen && this.setupHub.isEditorPanelActive();
    const layoutChanged =
      this.shellRoot.classList.contains("is-setup-screen") !== isSetupScreen || this.shellRoot.classList.contains("is-editor-setup") !== isEditorSetup;

    this.shellRoot.classList.toggle("is-setup-screen", isSetupScreen);
    this.shellRoot.classList.toggle("is-editor-setup", isEditorSetup);

    if (layoutChanged) {
      this.app.resize();
    }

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
      gameSpeed: this.gameSpeed,
      soundMuted: this.audioController.isMuted(),
      selectedTile,
      selectedTower,
      placedTower,
      selectedTowerType: this.selectedTowerType,
      latestNotice: this.latestNotice,
      setup: this.setupController.getViewState(this.snapshot),
      campaign: this.campaignController.getViewState()
    };

    if (updateCommandShell) {
      if (this.activeScreen === "setup") {
        this.setupHub.render(renderState);
      } else {
        this.commandShell.render(renderState);
      }
    }

    this.latestLayout = layout;
    this.audioController.render(this.snapshot);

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

    const clampedFrameSeconds = Math.min(deltaMS / 1000, MAX_FRAME_CATCHUP_SECONDS);
    this.accumulator += clampedFrameSeconds * this.gameSpeed;

    while (this.accumulator >= FIXED_DT) {
      this.controller.tick(FIXED_DT);
      this.accumulator -= FIXED_DT;
    }

    this.refreshSnapshot();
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
    this.refreshSnapshot();
    this.render();
  }

  /** Refreshes the cached snapshot and records campaign completion once. */
  private refreshSnapshot(): void {
    const previousStatus = this.snapshot.status;
    this.snapshot = this.controller.getSnapshot();

    if (previousStatus !== "won" && this.snapshot.status === "won" && this.snapshot.campaign) {
      const notice = this.campaignController.completeLevel(this.snapshot.campaign);

      if (notice) {
        this.latestNotice = notice;
      }
    }
  }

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
      this.activeRunSource = "setup";
      this.replaceControllerForSelection(selection);
    }

    this.activeScreen = "gameplay";
    this.enqueueAndStep({ type: "startRun", commandId: `run-${this.snapshot.tick}` });
  }

  /** Starts one unlocked campaign level from the setup-hub level-select panel. */
  private startCampaignLevel(levelId: string): void {
    if (this.activeScreen !== "setup") {
      return;
    }

    this.launchCampaignLevel(levelId);
  }

  /** Creates and starts one campaign level from setup or a terminal overlay. */
  private launchCampaignLevel(levelId: string): void {
    const result = this.campaignController.createGameStateForLevel(levelId);

    if (result.kind === "blocked") {
      this.latestNotice = result.notice;
      this.render();
      return;
    }

    this.activeRunSource = "campaign";
    this.controller = new RunController(result.state);
    this.snapshot = this.controller.getSnapshot();
    this.lastAutoShellRenderTick = this.snapshot.tick;
    this.selectedTileId = null;
    // Campaign levels should give the player a build window before the first
    // autonomous tick. `enqueueAndStep` will drain the start command without
    // advancing waves while this flag is set.
    this.paused = true;
    this.accumulator = 0;
    this.activeScreen = "gameplay";
    this.enqueueAndStep({ type: "startRun", commandId: `campaign-${levelId}-${this.snapshot.tick}` });
  }

  /** Starts the next unlocked campaign level from a completed campaign run. */
  private startNextCampaignLevel(): void {
    if (this.activeScreen !== "gameplay" || this.snapshot.status !== "won" || !this.snapshot.campaign) {
      return;
    }

    const nextLevelId = this.campaignController.getNextUnlockedLevelId(this.snapshot.campaign);

    if (!nextLevelId) {
      this.latestNotice = "Next campaign level is not unlocked.";
      this.render();
      return;
    }

    this.launchCampaignLevel(nextLevelId);
  }

  private togglePause(): void {
    if (!this.paused && !shouldAutoAdvance(this.snapshot)) {
      return;
    }

    this.paused = !this.paused;
    this.render();
  }

  private chooseGameSpeed(speed: GameSpeedMultiplier): void {
    this.gameSpeed = speed;
    this.render();
  }

  /** Toggles presentation-only combat audio without changing simulation pause state. */
  private toggleSound(): void {
    this.audioController.toggleMuted();
    this.render();
  }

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

  /** Replays the same setup or campaign run after a terminal outcome. */
  private retryRun(): void {
    if (this.activeScreen !== "gameplay" || !isTerminalRunStatus(this.snapshot.status)) {
      return;
    }

    if (this.snapshot.campaign) {
      this.launchCampaignLevel(this.snapshot.campaign.levelId);
      return;
    }

    const selection = this.setupController.readResetSelection();

    if (!selection) {
      this.latestNotice = this.setupController.getSetupValidationMessage() ?? this.latestNotice;
      this.render();
      return;
    }

    this.activeRunSource = "setup";
    this.replaceControllerForSelection(selection);
    this.selectedTileId = null;
    this.paused = false;
    this.accumulator = 0;
    this.activeScreen = "gameplay";
    this.enqueueAndStep({ type: "startRun", commandId: `retry-${this.snapshot.tick}` });
  }

  private returnToSetupHub(): void {
    this.prepareSetupReturn();
    this.setupHub.showMenu();
    this.rebuildSetupPreview();
  }

  private returnToCampaignLevelSelect(): void {
    if (!this.snapshot.campaign) {
      return;
    }

    this.prepareSetupReturn();
    this.setupHub.showCampaignLevelSelect();
    this.rebuildSetupPreview();
  }

  private prepareSetupReturn(): void {
    this.setupController.unlockSelection();
    this.activeRunSource = "setup";
    this.activeScreen = "setup";
    this.selectedTileId = null;
    this.paused = false;
    this.accumulator = 0;
  }

  private rebuildSetupPreview(): void {
    const selection = this.setupController.readCurrentSetupSelection();

    if (!selection) {
      this.latestNotice = this.setupController.getSetupValidationMessage() ?? this.latestNotice;
      this.restoreReadySetupPreview();
      this.render();
      return;
    }

    this.latestReadySetupSelection = selection;
    this.replaceControllerForSelection(selection);
    this.activeRunSource = "setup";
    this.selectedTileId = null;
    this.paused = false;
    this.accumulator = 0;
    this.latestNotice = "Ready";
    this.render();
  }

  /** Restores the latest valid setup preview when the active setup draft cannot rebuild. */
  private restoreReadySetupPreview(): void {
    this.replaceControllerForSelection(this.latestReadySetupSelection);
    this.activeRunSource = "setup";
    this.selectedTileId = null;
    this.paused = false;
    this.accumulator = 0;
  }

  private replaceControllerForSelection(selection: SetupSelection): void {
    this.controller = new RunController(this.setupController.createGameStateForSelection(selection));
    this.snapshot = this.controller.getSnapshot();
    this.lastAutoShellRenderTick = this.snapshot.tick;
  }

  /** Locks the selected setup source before a pre-run command mutates the preview run. */
  private lockSetupSelectionForCommand(): boolean {
    if (this.activeRunSource === "campaign") {
      return true;
    }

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

  private selectTileAtPoint(point: Vec2): void {
    const targetTile = findTileAtPoint(point, this.snapshot, this.latestLayout);
    this.selectedTileId = targetTile?.id ?? null;
    this.render();
  }

  /** Applies the active custom-map editor tool to the nearest hex under the pointer. */
  private applyEditorToolAtPoint(point: Vec2): void {
    this.setupActions.applyEditorToolAtPoint(point);
  }
}

/** Returns whether a run has reached a win or loss screen. */
function isTerminalRunStatus(status: FrontendGameAppTestState["snapshot"]["status"]): boolean {
  return status === "won" || status === "lost";
}
