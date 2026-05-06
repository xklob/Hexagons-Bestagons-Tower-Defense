/**
 * Persistent Pixi UI controls for EDHB's canvas HUD.
 *
 * `HudControlSet` owns the reusable `@pixi/ui` buttons and progress bar that
 * survive across HUD renders. The renderer still decides what text and panels to
 * draw each frame; this class handles control creation, placement, visibility,
 * enabled state, selected-state alpha, and callback wiring.
 */

import { FancyButton, ProgressBar } from "@pixi/ui";
import { Container } from "pixi.js";
import {
  DEFAULT_ENEMY_TYPE_PRIORITY,
  MAP_RADIUS_LIMITS,
  TOWER_TARGET_MODES,
  type EnemyTypeId,
  type TowerTargetMode
} from "../index.js";
import {
  BUILD_BUTTON_WIDTH,
  BUTTON_GAP,
  BUTTON_HEIGHT,
  CONTROL_BUTTON_WIDTH,
  EDITOR_TOOL_BUTTON_WIDTH,
  HUD_CONTENT_PADDING,
  PROGRESS_HEIGHT,
  SETUP_MODE_BUTTON_WIDTH,
  SETUP_RADIUS_BUTTON_WIDTH,
  SETUP_SHAPE_BUTTON_WIDTH,
  SETUP_SMALL_BUTTON_WIDTH,
  TARGET_MODE_BUTTON_WIDTH,
  TARGET_PRIORITY_BUTTON_WIDTH,
  TARGET_PRIORITY_STEP_BUTTON_WIDTH,
  TOWER_ACTION_BUTTON_WIDTH,
  TOWER_PICKER_BUTTON_WIDTH,
  TOWER_PICKER_Y_OFFSET
} from "./constants.js";
import { formatEnemyType, formatTargetMode } from "./hudFormatters.js";
import { createHudButton, createProgressBar } from "./hudWidgets.js";
import { canBuildOnTile, canRetargetPlacedTower, canSellPlacedTower, canUpgradePlacedTower } from "./selection.js";
import type { HudCallbacks, HudMetrics, HudRenderState } from "./types.js";

/** Owns all persistent HUD controls and keeps them synchronized with render state. */
export class HudControlSet {
  /** Display layer that the HUD renderer adds above panel and text graphics. */
  readonly layer = new Container();
  private readonly startButton: FancyButton;
  private readonly pauseButton: FancyButton;
  private readonly resetButton: FancyButton;
  private readonly buildButton: FancyButton;
  private readonly upgradeButton: FancyButton;
  private readonly sellButton: FancyButton;
  private readonly targetModeButtons: Record<TowerTargetMode, FancyButton>;
  private readonly targetPriorityButtons: Record<EnemyTypeId, FancyButton>;
  private readonly targetPriorityUpButton: FancyButton;
  private readonly targetPriorityDownButton: FancyButton;
  private readonly basicTowerButton: FancyButton;
  private readonly laserTowerButton: FancyButton;
  private readonly missileTowerButton: FancyButton;
  private readonly boostTowerButton: FancyButton;
  private readonly squareMapButton: FancyButton;
  private readonly hexagonMapButton: FancyButton;
  private readonly spiralMapButton: FancyButton;
  private readonly radiusDownButton: FancyButton;
  private readonly radiusUpButton: FancyButton;
  private readonly generatedModeButton: FancyButton;
  private readonly authoredModeButton: FancyButton;
  private readonly editModeButton: FancyButton;
  private readonly previousAuthoredMapButton: FancyButton;
  private readonly nextAuthoredMapButton: FancyButton;
  private readonly addTileToolButton: FancyButton;
  private readonly eraseTileToolButton: FancyButton;
  private readonly entranceToolButton: FancyButton;
  private readonly goalToolButton: FancyButton;
  private readonly buildableToolButton: FancyButton;
  private readonly copyMapJsonButton: FancyButton;
  private readonly importMapJsonButton: FancyButton;
  private readonly saveProjectMapButton: FancyButton;
  private readonly deleteProjectMapButton: FancyButton;
  private readonly waveProgressBar: ProgressBar;

  /** Creates all controls once so renders only update position and state. */
  constructor(callbacks: HudCallbacks) {
    this.startButton = createHudButton("Start", CONTROL_BUTTON_WIDTH, callbacks.startRun);
    this.pauseButton = createHudButton("Pause", CONTROL_BUTTON_WIDTH, callbacks.togglePause);
    this.resetButton = createHudButton("Reset", CONTROL_BUTTON_WIDTH, callbacks.resetRun);
    this.buildButton = createHudButton("Build Tower", BUILD_BUTTON_WIDTH, callbacks.buildSelectedTower);
    this.upgradeButton = createHudButton("Upgrade", TOWER_ACTION_BUTTON_WIDTH, callbacks.upgradeSelectedTower);
    this.sellButton = createHudButton("Sell +0", TOWER_ACTION_BUTTON_WIDTH, callbacks.sellSelectedTower);
    this.targetModeButtons = {
      farthestAlongPath: createHudButton(formatTargetMode("farthestAlongPath"), TARGET_MODE_BUTTON_WIDTH, () =>
        callbacks.chooseTowerTargetMode("farthestAlongPath")
      ),
      earliestAlongPath: createHudButton(formatTargetMode("earliestAlongPath"), TARGET_MODE_BUTTON_WIDTH, () =>
        callbacks.chooseTowerTargetMode("earliestAlongPath")
      ),
      nearestToTower: createHudButton(formatTargetMode("nearestToTower"), TARGET_MODE_BUTTON_WIDTH, () =>
        callbacks.chooseTowerTargetMode("nearestToTower")
      ),
      farthestFromTower: createHudButton(formatTargetMode("farthestFromTower"), TARGET_MODE_BUTTON_WIDTH, () =>
        callbacks.chooseTowerTargetMode("farthestFromTower")
      ),
      weakest: createHudButton(formatTargetMode("weakest"), TARGET_MODE_BUTTON_WIDTH, () =>
        callbacks.chooseTowerTargetMode("weakest")
      ),
      strongest: createHudButton(formatTargetMode("strongest"), TARGET_MODE_BUTTON_WIDTH, () =>
        callbacks.chooseTowerTargetMode("strongest")
      ),
      enemyTypePriority: createHudButton(formatTargetMode("enemyTypePriority"), TARGET_MODE_BUTTON_WIDTH, () =>
        callbacks.chooseTowerTargetMode("enemyTypePriority")
      )
    };
    this.targetPriorityButtons = {
      drone: createHudButton("Drone", TARGET_PRIORITY_BUTTON_WIDTH, () => callbacks.chooseTargetPriorityEnemy("drone")),
      fast: createHudButton("Fast", TARGET_PRIORITY_BUTTON_WIDTH, () => callbacks.chooseTargetPriorityEnemy("fast")),
      support: createHudButton("Support", TARGET_PRIORITY_BUTTON_WIDTH, () => callbacks.chooseTargetPriorityEnemy("support")),
      shielded: createHudButton("Shield", TARGET_PRIORITY_BUTTON_WIDTH, () => callbacks.chooseTargetPriorityEnemy("shielded")),
      boss: createHudButton("Boss", TARGET_PRIORITY_BUTTON_WIDTH, () => callbacks.chooseTargetPriorityEnemy("boss"))
    };
    this.targetPriorityUpButton = createHudButton("Up", TARGET_PRIORITY_STEP_BUTTON_WIDTH, () => callbacks.moveTargetPriorityEnemy(-1));
    this.targetPriorityDownButton = createHudButton("Down", TARGET_PRIORITY_STEP_BUTTON_WIDTH, () => callbacks.moveTargetPriorityEnemy(1));
    this.basicTowerButton = createHudButton("Basic", TOWER_PICKER_BUTTON_WIDTH, () => callbacks.chooseTowerType("basic"));
    this.laserTowerButton = createHudButton("Laser", TOWER_PICKER_BUTTON_WIDTH, () => callbacks.chooseTowerType("laser"));
    this.missileTowerButton = createHudButton("Missile", TOWER_PICKER_BUTTON_WIDTH, () => callbacks.chooseTowerType("missile"));
    this.boostTowerButton = createHudButton("Boost", TOWER_PICKER_BUTTON_WIDTH, () => callbacks.chooseTowerType("boost"));
    this.squareMapButton = createHudButton("Square", SETUP_SHAPE_BUTTON_WIDTH, () => callbacks.chooseMapShape("square"));
    this.hexagonMapButton = createHudButton("Hex", SETUP_SHAPE_BUTTON_WIDTH, () => callbacks.chooseMapShape("hexagon"));
    this.spiralMapButton = createHudButton("Spiral", SETUP_SHAPE_BUTTON_WIDTH, () => callbacks.chooseMapShape("spiral"));
    this.radiusDownButton = createHudButton("-", SETUP_RADIUS_BUTTON_WIDTH, () => callbacks.changeSetupRadius(-1));
    this.radiusUpButton = createHudButton("+", SETUP_RADIUS_BUTTON_WIDTH, () => callbacks.changeSetupRadius(1));
    this.generatedModeButton = createHudButton("Generated", SETUP_MODE_BUTTON_WIDTH, () => callbacks.chooseSetupMode("generated"));
    this.authoredModeButton = createHudButton("Authored", SETUP_MODE_BUTTON_WIDTH, () => callbacks.chooseSetupMode("authored"));
    this.editModeButton = createHudButton("Edit", SETUP_MODE_BUTTON_WIDTH, () => callbacks.chooseSetupMode("edit"));
    this.previousAuthoredMapButton = createHudButton("Prev", SETUP_SMALL_BUTTON_WIDTH, () => callbacks.cycleAuthoredMap(-1));
    this.nextAuthoredMapButton = createHudButton("Next", SETUP_SMALL_BUTTON_WIDTH, () => callbacks.cycleAuthoredMap(1));
    this.addTileToolButton = createHudButton("Add", EDITOR_TOOL_BUTTON_WIDTH, () => callbacks.chooseEditorTool("add"));
    this.eraseTileToolButton = createHudButton("Erase", EDITOR_TOOL_BUTTON_WIDTH, () => callbacks.chooseEditorTool("erase"));
    this.entranceToolButton = createHudButton("Entry", EDITOR_TOOL_BUTTON_WIDTH, () => callbacks.chooseEditorTool("entrance"));
    this.goalToolButton = createHudButton("Goal", EDITOR_TOOL_BUTTON_WIDTH, () => callbacks.chooseEditorTool("goal"));
    this.buildableToolButton = createHudButton("Build", EDITOR_TOOL_BUTTON_WIDTH, () => callbacks.chooseEditorTool("buildable"));
    this.copyMapJsonButton = createHudButton("Copy JSON", TOWER_ACTION_BUTTON_WIDTH, callbacks.copyCurrentMapJson);
    this.importMapJsonButton = createHudButton("Import", TOWER_ACTION_BUTTON_WIDTH, callbacks.importMapJson);
    this.saveProjectMapButton = createHudButton("Save to Project", TOWER_ACTION_BUTTON_WIDTH, callbacks.saveCurrentMapToProject);
    this.deleteProjectMapButton = createHudButton("Delete", TOWER_ACTION_BUTTON_WIDTH, callbacks.deleteSelectedProjectMap);
    this.waveProgressBar = createProgressBar();

    this.layer.addChild(
      this.startButton,
      this.pauseButton,
      this.resetButton,
      this.buildButton,
      this.upgradeButton,
      this.sellButton,
      ...Object.values(this.targetModeButtons),
      ...Object.values(this.targetPriorityButtons),
      this.targetPriorityUpButton,
      this.targetPriorityDownButton,
      this.basicTowerButton,
      this.laserTowerButton,
      this.missileTowerButton,
      this.boostTowerButton,
      this.squareMapButton,
      this.hexagonMapButton,
      this.spiralMapButton,
      this.radiusDownButton,
      this.radiusUpButton,
      this.generatedModeButton,
      this.authoredModeButton,
      this.editModeButton,
      this.previousAuthoredMapButton,
      this.nextAuthoredMapButton,
      this.addTileToolButton,
      this.eraseTileToolButton,
      this.entranceToolButton,
      this.goalToolButton,
      this.buildableToolButton,
      this.copyMapJsonButton,
      this.importMapJsonButton,
      this.saveProjectMapButton,
      this.deleteProjectMapButton,
      this.waveProgressBar
    );
  }

  /** Updates the wave progress bar size, position, and percentage. */
  updateWaveProgress(metrics: HudMetrics, progressRatio: number): void {
    this.waveProgressBar.position.set(metrics.progressX, metrics.progressY);
    this.waveProgressBar.setSize(metrics.progressWidth, PROGRESS_HEIGHT);
    this.waveProgressBar.progress = progressRatio * 100;
  }

  /** Positions controls and synchronizes visibility, labels, alpha, and enabled state. */
  update(metrics: HudMetrics, state: HudRenderState): void {
    const setup = state.setup;
    const setupOpen = setup.isUnlocked;
    const selectedHasPlacedTower = Boolean(state.placedTower);
    const setupX = metrics.selectedPanel.x + HUD_CONTENT_PADDING;
    const setupY = metrics.selectedPanel.y + HUD_CONTENT_PADDING;
    const setupModeY = setupY + 74;
    const radiusLimits = MAP_RADIUS_LIMITS[setup.setupSettings.shape];
    const towerPickerX = metrics.selectedPanel.x + HUD_CONTENT_PADDING;
    const towerPickerY = metrics.selectedPanel.y + HUD_CONTENT_PADDING + TOWER_PICKER_Y_OFFSET;
    const towerActionGroupWidth = TOWER_ACTION_BUTTON_WIDTH * 2 + BUTTON_GAP;
    const towerActionY = metrics.selectedPanel.y + metrics.selectedPanel.height - BUTTON_HEIGHT - HUD_CONTENT_PADDING;
    const towerActionX = metrics.selectedPanel.x + (metrics.selectedPanel.width - towerActionGroupWidth) / 2;

    this.startButton.position.set(metrics.controlsX, metrics.controlsY);
    this.pauseButton.position.set(metrics.controlsX + CONTROL_BUTTON_WIDTH + BUTTON_GAP, metrics.controlsY);
    this.resetButton.position.set(metrics.controlsX + (CONTROL_BUTTON_WIDTH + BUTTON_GAP) * 2, metrics.controlsY);
    this.buildButton.position.set(
      metrics.selectedPanel.x + (metrics.selectedPanel.width - BUILD_BUTTON_WIDTH) / 2,
      metrics.selectedPanel.y + metrics.selectedPanel.height - BUTTON_HEIGHT - HUD_CONTENT_PADDING
    );
    this.upgradeButton.position.set(towerActionX, towerActionY);
    this.sellButton.position.set(towerActionX + TOWER_ACTION_BUTTON_WIDTH + BUTTON_GAP, towerActionY);
    this.updateTargetingControls(metrics, setupOpen, selectedHasPlacedTower, state);
    this.basicTowerButton.position.set(towerPickerX, towerPickerY);
    this.laserTowerButton.position.set(towerPickerX + TOWER_PICKER_BUTTON_WIDTH + BUTTON_GAP, towerPickerY);
    this.missileTowerButton.position.set(towerPickerX + (TOWER_PICKER_BUTTON_WIDTH + BUTTON_GAP) * 2, towerPickerY);
    this.boostTowerButton.position.set(towerPickerX + (TOWER_PICKER_BUTTON_WIDTH + BUTTON_GAP) * 3, towerPickerY);
    this.generatedModeButton.position.set(setupX, setupModeY);
    this.authoredModeButton.position.set(setupX + SETUP_MODE_BUTTON_WIDTH + BUTTON_GAP, setupModeY);
    this.editModeButton.position.set(setupX + (SETUP_MODE_BUTTON_WIDTH + BUTTON_GAP) * 2, setupModeY);
    this.squareMapButton.position.set(setupX, setupY + 136);
    this.hexagonMapButton.position.set(setupX + SETUP_SHAPE_BUTTON_WIDTH + BUTTON_GAP, setupY + 136);
    this.spiralMapButton.position.set(setupX + (SETUP_SHAPE_BUTTON_WIDTH + BUTTON_GAP) * 2, setupY + 136);
    this.radiusDownButton.position.set(setupX, setupY + 202);
    this.radiusUpButton.position.set(setupX + SETUP_RADIUS_BUTTON_WIDTH + 56, setupY + 202);
    this.previousAuthoredMapButton.position.set(setupX, setupY + 176);
    this.nextAuthoredMapButton.position.set(setupX + SETUP_SMALL_BUTTON_WIDTH + BUTTON_GAP, setupY + 176);
    this.addTileToolButton.position.set(setupX, setupY + 142);
    this.eraseTileToolButton.position.set(setupX + EDITOR_TOOL_BUTTON_WIDTH + BUTTON_GAP, setupY + 142);
    this.entranceToolButton.position.set(setupX + (EDITOR_TOOL_BUTTON_WIDTH + BUTTON_GAP) * 2, setupY + 142);
    this.goalToolButton.position.set(setupX, setupY + 184);
    this.buildableToolButton.position.set(setupX + EDITOR_TOOL_BUTTON_WIDTH + BUTTON_GAP, setupY + 184);
    this.copyMapJsonButton.position.set(setupX, setupY + 226);
    this.importMapJsonButton.position.set(setupX + TOWER_ACTION_BUTTON_WIDTH + BUTTON_GAP, setupY + 226);
    this.saveProjectMapButton.position.set(setupX, setupY + 268);
    this.deleteProjectMapButton.position.set(setupX + TOWER_ACTION_BUTTON_WIDTH + BUTTON_GAP, setupY + 268);

    this.startButton.enabled = state.snapshot.status === "ready" && setup.setupValidationMessage === null;
    this.pauseButton.text = state.paused ? "Resume" : "Pause";
    this.pauseButton.enabled = !setupOpen;
    this.resetButton.enabled = true;
    this.buildButton.visible = !setupOpen && !selectedHasPlacedTower;
    this.buildButton.enabled =
      !setupOpen &&
      !selectedHasPlacedTower &&
      Boolean(state.selectedTile && state.selectedTower && canBuildOnTile(state.selectedTile, state.selectedTower));
    this.upgradeButton.text =
      state.placedTower?.upgradeCost === null
        ? "Max Level"
        : state.placedTower?.upgradeCost === undefined
          ? "Upgrade"
          : `Upgrade -${state.placedTower.upgradeCost}`;
    this.upgradeButton.visible = !setupOpen && selectedHasPlacedTower;
    this.upgradeButton.enabled =
      !setupOpen &&
      selectedHasPlacedTower &&
      state.placedTower !== undefined &&
      canUpgradePlacedTower(state.snapshot, state.placedTower);
    this.sellButton.text = state.placedTower ? `Sell +${state.placedTower.sellRefund}` : "Sell +0";
    this.sellButton.visible = !setupOpen && selectedHasPlacedTower;
    this.sellButton.enabled = !setupOpen && selectedHasPlacedTower && canSellPlacedTower(state.snapshot);

    this.updateTowerPickerControls(setupOpen, selectedHasPlacedTower, state);
    this.updateSetupModeControls(setupOpen, setup);
    this.updateGeneratedSetupControls(setupOpen, setup, radiusLimits);
    this.updateAuthoredSetupControls(setupOpen, setup);
    this.updateEditorControls(setupOpen, setup);
    this.updateJsonProjectControls(setupOpen, setup);
  }

  /** Destroys the control layer and its persistent child widgets. */
  destroy(): void {
    this.layer.destroy({ children: true });
  }

  /** Updates tower picker button visibility, enabled state, and selected alpha. */
  private updateTowerPickerControls(setupOpen: boolean, selectedHasPlacedTower: boolean, state: HudRenderState): void {
    this.basicTowerButton.visible = !setupOpen && !selectedHasPlacedTower;
    this.laserTowerButton.visible = !setupOpen && !selectedHasPlacedTower;
    this.missileTowerButton.visible = !setupOpen && !selectedHasPlacedTower;
    this.boostTowerButton.visible = !setupOpen && !selectedHasPlacedTower;
    this.basicTowerButton.enabled = !setupOpen && !selectedHasPlacedTower;
    this.laserTowerButton.enabled = !setupOpen && !selectedHasPlacedTower;
    this.missileTowerButton.enabled = !setupOpen && !selectedHasPlacedTower;
    this.boostTowerButton.enabled = !setupOpen && !selectedHasPlacedTower;
    this.basicTowerButton.alpha = state.selectedTowerType === "basic" ? 1 : 0.72;
    this.laserTowerButton.alpha = state.selectedTowerType === "laser" ? 1 : 0.72;
    this.missileTowerButton.alpha = state.selectedTowerType === "missile" ? 1 : 0.72;
    this.boostTowerButton.alpha = state.selectedTowerType === "boost" ? 1 : 0.72;
  }

  /** Updates selected-tower targeting controls and the priority reorder buttons. */
  private updateTargetingControls(
    metrics: HudMetrics,
    setupOpen: boolean,
    selectedHasPlacedTower: boolean,
    state: HudRenderState
  ): void {
    const tower = state.placedTower;
    const targeting = tower?.targeting ?? null;
    const canRetarget = !setupOpen && tower !== undefined && canRetargetPlacedTower(state.snapshot, tower);
    const showTargetModes = !setupOpen && selectedHasPlacedTower && targeting !== null;
    const showPriorityControls = showTargetModes && targeting?.mode === "enemyTypePriority";
    const panelX = metrics.selectedPanel.x + HUD_CONTENT_PADDING;
    const panelY = metrics.selectedPanel.y + HUD_CONTENT_PADDING;
    const targetModeStartY = panelY + 104;
    const priorityStepY = panelY + 190;
    const priorityStartY = panelY + 232;
    const priorityOrder = targeting?.enemyTypePriority ?? [...DEFAULT_ENEMY_TYPE_PRIORITY];
    const selectedPriorityIndex = priorityOrder.indexOf(state.selectedTargetPriorityEnemyType);
    const stepButtonY = priorityStepY;
    const stepButtonGroupWidth = TARGET_PRIORITY_STEP_BUTTON_WIDTH * 2 + BUTTON_GAP;
    const stepButtonX =
      panelX +
      (metrics.selectedPanel.width - HUD_CONTENT_PADDING * 2 - stepButtonGroupWidth);

    TOWER_TARGET_MODES.forEach((mode, index) => {
      const row = Math.floor(index / 4);
      const column = index % 4;
      const button = this.targetModeButtons[mode];

      button.position.set(
        panelX + column * (TARGET_MODE_BUTTON_WIDTH + BUTTON_GAP),
        targetModeStartY + row * (BUTTON_HEIGHT + BUTTON_GAP)
      );
      button.visible = showTargetModes;
      button.enabled = canRetarget;
      button.alpha = targeting?.mode === mode ? 1 : 0.66;
    });

    priorityOrder.forEach((enemyType, index) => {
      const row = Math.floor(index / 3);
      const column = index % 3;
      const button = this.targetPriorityButtons[enemyType];

      button.position.set(
        panelX + column * (TARGET_PRIORITY_BUTTON_WIDTH + BUTTON_GAP),
        priorityStartY + row * (BUTTON_HEIGHT + BUTTON_GAP)
      );
      button.text = `${index + 1} ${formatShortEnemyType(enemyType)}`;
      button.visible = showPriorityControls;
      button.enabled = canRetarget;
      button.alpha = enemyType === state.selectedTargetPriorityEnemyType ? 1 : 0.72;
    });

    this.targetPriorityUpButton.position.set(stepButtonX, stepButtonY);
    this.targetPriorityDownButton.position.set(stepButtonX + TARGET_PRIORITY_STEP_BUTTON_WIDTH + BUTTON_GAP, stepButtonY);
    this.targetPriorityUpButton.visible = showPriorityControls;
    this.targetPriorityDownButton.visible = showPriorityControls;
    this.targetPriorityUpButton.enabled = canRetarget && selectedPriorityIndex > 0;
    this.targetPriorityDownButton.enabled = canRetarget && selectedPriorityIndex >= 0 && selectedPriorityIndex < priorityOrder.length - 1;
  }

  /** Updates top-level Generated/Authored/Edit setup mode buttons. */
  private updateSetupModeControls(setupOpen: boolean, setup: HudRenderState["setup"]): void {
    this.generatedModeButton.visible = setupOpen;
    this.authoredModeButton.visible = setupOpen;
    this.editModeButton.visible = setupOpen;
    this.generatedModeButton.enabled = setupOpen;
    this.authoredModeButton.enabled = setupOpen;
    this.editModeButton.enabled = setupOpen;
    this.generatedModeButton.alpha = setup.setupMode === "generated" ? 1 : 0.72;
    this.authoredModeButton.alpha = setup.setupMode === "authored" ? 1 : 0.72;
    this.editModeButton.alpha = setup.setupMode === "edit" ? 1 : 0.72;
  }

  /** Updates generated-map shape and radius controls. */
  private updateGeneratedSetupControls(
    setupOpen: boolean,
    setup: HudRenderState["setup"],
    radiusLimits: { min: number; max: number }
  ): void {
    this.squareMapButton.visible = setupOpen && setup.setupMode === "generated";
    this.hexagonMapButton.visible = setupOpen && setup.setupMode === "generated";
    this.spiralMapButton.visible = setupOpen && setup.setupMode === "generated";
    this.radiusDownButton.visible = setupOpen && setup.setupMode === "generated";
    this.radiusUpButton.visible = setupOpen && setup.setupMode === "generated";
    this.squareMapButton.enabled = setupOpen && setup.setupMode === "generated";
    this.hexagonMapButton.enabled = setupOpen && setup.setupMode === "generated";
    this.spiralMapButton.enabled = setupOpen && setup.setupMode === "generated";
    this.radiusDownButton.enabled = setupOpen && setup.setupMode === "generated" && setup.setupSettings.radius > radiusLimits.min;
    this.radiusUpButton.enabled = setupOpen && setup.setupMode === "generated" && setup.setupSettings.radius < radiusLimits.max;
  }

  /** Updates authored-map previous and next selector controls. */
  private updateAuthoredSetupControls(setupOpen: boolean, setup: HudRenderState["setup"]): void {
    this.previousAuthoredMapButton.visible = setupOpen && setup.setupMode === "authored";
    this.nextAuthoredMapButton.visible = setupOpen && setup.setupMode === "authored";
    this.previousAuthoredMapButton.enabled = setupOpen && setup.setupMode === "authored" && setup.authoredCatalogCount > 1;
    this.nextAuthoredMapButton.enabled = setupOpen && setup.setupMode === "authored" && setup.authoredCatalogCount > 1;
  }

  /** Updates editor tool controls and active-tool alpha. */
  private updateEditorControls(setupOpen: boolean, setup: HudRenderState["setup"]): void {
    this.addTileToolButton.visible = setupOpen && setup.setupMode === "edit";
    this.eraseTileToolButton.visible = setupOpen && setup.setupMode === "edit";
    this.entranceToolButton.visible = setupOpen && setup.setupMode === "edit";
    this.goalToolButton.visible = setupOpen && setup.setupMode === "edit";
    this.buildableToolButton.visible = setupOpen && setup.setupMode === "edit";
    this.addTileToolButton.enabled = setupOpen && setup.setupMode === "edit";
    this.eraseTileToolButton.enabled = setupOpen && setup.setupMode === "edit";
    this.entranceToolButton.enabled = setupOpen && setup.setupMode === "edit";
    this.goalToolButton.enabled = setupOpen && setup.setupMode === "edit";
    this.buildableToolButton.enabled = setupOpen && setup.setupMode === "edit";
    this.addTileToolButton.alpha = setup.editorTool === "add" ? 1 : 0.72;
    this.eraseTileToolButton.alpha = setup.editorTool === "erase" ? 1 : 0.72;
    this.entranceToolButton.alpha = setup.editorTool === "entrance" ? 1 : 0.72;
    this.goalToolButton.alpha = setup.editorTool === "goal" ? 1 : 0.72;
    this.buildableToolButton.alpha = setup.editorTool === "buildable" ? 1 : 0.72;
  }

  /** Updates JSON import/export and local project save/delete controls. */
  private updateJsonProjectControls(setupOpen: boolean, setup: HudRenderState["setup"]): void {
    this.copyMapJsonButton.visible = setupOpen && setup.setupMode !== "generated";
    this.importMapJsonButton.visible = setupOpen && setup.setupMode !== "generated";
    this.copyMapJsonButton.enabled = setupOpen && setup.setupMode !== "generated";
    this.importMapJsonButton.enabled = setupOpen && setup.setupMode !== "generated";
    this.saveProjectMapButton.visible = setupOpen && setup.setupMode !== "generated";
    this.saveProjectMapButton.enabled = setupOpen && setup.setupMode !== "generated" && setup.projectMapWriteAvailable;
    this.deleteProjectMapButton.visible = setupOpen && setup.setupMode === "authored";
    this.deleteProjectMapButton.enabled =
      setupOpen &&
      setup.setupMode === "authored" &&
      setup.projectMapWriteAvailable &&
      setup.selectedAuthoredMapSourceLabel === "Project map";
  }
}

/** Keeps priority button labels short enough for the narrow selected-tower panel. */
function formatShortEnemyType(enemyType: EnemyTypeId): string {
  if (enemyType === "shielded") {
    return "Shield";
  }

  return formatEnemyType(enemyType);
}
