/**
 * Canvas HUD renderer for EDHB's Pixi frontend.
 *
 * `HudRenderer` owns panel graphics, transient text, persistent `@pixi/ui`
 * controls, and hit areas that prevent board clicks underneath the HUD. It does
 * not own gameplay state; callers pass a complete `HudRenderState` each render.
 */

import { FancyButton, ProgressBar } from "@pixi/ui";
import { Container, Graphics, Text } from "pixi.js";
import { MAP_RADIUS_LIMITS } from "../index.js";
import {
  BUILD_BUTTON_WIDTH,
  BUTTON_GAP,
  BUTTON_HEIGHT,
  COLORS,
  COMPACT_TOWER_STAT_GRID_COLUMNS,
  COMPACT_TOWER_STAT_GRID_GAP,
  COMPACT_TOWER_STAT_GRID_ROW_GAP,
  CONTROL_BUTTON_WIDTH,
  EDITOR_TOOL_BUTTON_WIDTH,
  HUD_CONTENT_PADDING,
  PANEL_RADIUS,
  PROGRESS_HEIGHT,
  SETUP_MODE_BUTTON_WIDTH,
  SETUP_RADIUS_BUTTON_WIDTH,
  SETUP_SHAPE_BUTTON_WIDTH,
  SETUP_SMALL_BUTTON_WIDTH,
  TOWER_ACTION_BUTTON_WIDTH,
  TOWER_PICKER_BUTTON_WIDTH,
  TOWER_PICKER_Y_OFFSET,
  TOWER_STAT_GRID_GAP
} from "./constants.js";
import {
  buildPlacedTowerStatRows,
  buildTowerStatRows,
  formatCompactStatLabel,
  formatEditorTool,
  formatMapShape,
  formatSetupSummary,
  formatTileState,
  formatTowerType,
  formatWaveComposition,
  type StatRow
} from "./hudFormatters.js";
import { buildHudMetrics } from "./hudMetrics.js";
import { createHudButton, createHudText, createProgressBar, type HudTextStyle } from "./hudWidgets.js";
import { canBuildOnTile, canSellPlacedTower, canUpgradePlacedTower } from "./selection.js";
import type { HudCallbacks, HudHitArea, HudMetrics, HudRenderState, Renderer } from "./types.js";

/** Draws the canvas HUD and synchronizes persistent Pixi controls. */
export class HudRenderer implements Renderer<HudRenderState> {
  private readonly hudPanelLayer = new Graphics();
  private readonly hudTextLayer = new Container();
  private readonly hudControlLayer = new Container();
  private readonly startButton: FancyButton;
  private readonly pauseButton: FancyButton;
  private readonly resetButton: FancyButton;
  private readonly buildButton: FancyButton;
  private readonly upgradeButton: FancyButton;
  private readonly sellButton: FancyButton;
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
  private hudHitAreas: HudHitArea[] = [];

  /** Creates HUD layers and persistent controls after board layers on the stage. */
  constructor(
    stage: Container,
    private readonly screen: { width: number; height: number },
    callbacks: HudCallbacks
  ) {
    this.startButton = createHudButton("Start", CONTROL_BUTTON_WIDTH, callbacks.startRun);
    this.pauseButton = createHudButton("Pause", CONTROL_BUTTON_WIDTH, callbacks.togglePause);
    this.resetButton = createHudButton("Reset", CONTROL_BUTTON_WIDTH, callbacks.resetRun);
    this.buildButton = createHudButton("Build Tower", BUILD_BUTTON_WIDTH, callbacks.buildSelectedTower);
    this.upgradeButton = createHudButton("Upgrade", TOWER_ACTION_BUTTON_WIDTH, callbacks.upgradeSelectedTower);
    this.sellButton = createHudButton("Sell +0", TOWER_ACTION_BUTTON_WIDTH, callbacks.sellSelectedTower);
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

    this.hudControlLayer.addChild(
      this.startButton,
      this.pauseButton,
      this.resetButton,
      this.buildButton,
      this.upgradeButton,
      this.sellButton,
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

    stage.addChild(this.hudPanelLayer, this.hudTextLayer, this.hudControlLayer);
  }

  /** Draws canvas HUD panels, text, controls, progress, and hit areas. */
  render(state: HudRenderState): void {
    const metrics = buildHudMetrics(this.screen.width, this.screen.height);

    this.hudHitAreas = [metrics.topPanel, metrics.selectedPanel, metrics.noticePanel];
    this.hudPanelLayer.clear();
    this.clearHudText();
    this.drawHudPanels(metrics);
    this.drawRunBar(metrics, state);

    if (state.setup.isUnlocked) {
      this.drawSetupPanel(metrics, state);
    } else {
      this.drawSelectedTilePanel(metrics, state);
    }

    this.drawNotice(metrics, state.latestNotice);
    this.updateHudControls(metrics, state);
  }

  /** Returns the screen-space panels that should consume pointer input. */
  getHitAreas(): readonly HudHitArea[] {
    return this.hudHitAreas;
  }

  /** Destroys Pixi display objects owned by this renderer. */
  destroy(): void {
    this.clearHudText();
    this.hudPanelLayer.destroy();
    this.hudTextLayer.destroy();
    this.hudControlLayer.destroy();
  }

  /** Draws shared panel backgrounds for the current screen size. */
  private drawHudPanels(metrics: HudMetrics): void {
    this.hudPanelLayer
      .roundRect(metrics.topPanel.x, metrics.topPanel.y, metrics.topPanel.width, metrics.topPanel.height, PANEL_RADIUS)
      .fill({ color: COLORS.panel, alpha: 0.92 })
      .stroke({ color: COLORS.grid, alpha: 0.72, width: 1 });
    this.hudPanelLayer
      .roundRect(
        metrics.selectedPanel.x,
        metrics.selectedPanel.y,
        metrics.selectedPanel.width,
        metrics.selectedPanel.height,
        PANEL_RADIUS
      )
      .fill({ color: COLORS.panel, alpha: 0.9 })
      .stroke({ color: COLORS.grid, alpha: 0.72, width: 1 });
    this.hudPanelLayer
      .roundRect(metrics.noticePanel.x, metrics.noticePanel.y, metrics.noticePanel.width, metrics.noticePanel.height, PANEL_RADIUS)
      .fill({ color: COLORS.panelWarm, alpha: 0.9 })
      .stroke({ color: COLORS.projectile, alpha: 0.55, width: 1 });
  }

  /** Draws status, resources, wave identity, and progress percentage in the run bar. */
  private drawRunBar(metrics: HudMetrics, state: HudRenderState): void {
    const currentSnapshot = state.snapshot;
    const waveLabel =
      currentSnapshot.wave.currentWaveNumber === null
        ? `Wave 0/${currentSnapshot.wave.totalWaves}`
        : `Wave ${currentSnapshot.wave.currentWaveNumber}/${currentSnapshot.wave.totalWaves}`;
    const wavePercent = `${Math.round(currentSnapshot.wave.progressRatio * 100)}%`;
    const baseX = metrics.topPanel.x + HUD_CONTENT_PADDING;
    const baseY = metrics.topPanel.y + 10;
    const secondRowY = baseY + 30;
    const waveCompositionX = metrics.isCompact || metrics.isNarrowDesktop ? baseX : metrics.progressX + metrics.progressWidth + 28;
    const waveCompositionY = metrics.isCompact ? baseY + 98 : metrics.isNarrowDesktop ? baseY + 72 : baseY + 8;
    const nextWaveLabel = currentSnapshot.wave.nextWaveNumber === null ? "Next" : `Next W${currentSnapshot.wave.nextWaveNumber}`;
    const waveLabelY = metrics.isCompact ? metrics.progressY - 24 : metrics.progressY - 20;
    const wavePercentY = metrics.progressY - 2;

    this.addHudText("EDHB", baseX, baseY, "title");
    this.addHudText(`Status ${currentSnapshot.status}${state.paused ? " paused" : ""}`, baseX + 90, baseY + 3, "label");
    this.addHudText(`Health ${currentSnapshot.health}`, baseX, secondRowY, "value");
    this.addHudText(`Money ${currentSnapshot.money}`, baseX + 106, secondRowY, "value");
    this.addHudText(`Enemies ${currentSnapshot.enemies.length}`, baseX + 212, secondRowY, "value");
    this.addHudText(waveLabel, metrics.progressX, waveLabelY, "label");
    this.addHudText(wavePercent, metrics.progressX + metrics.progressWidth + 10, wavePercentY, "value");
    this.addHudText(`Current ${formatWaveComposition(currentSnapshot.wave.currentWaveComposition)}`, waveCompositionX, waveCompositionY, "label");
    this.addHudText(`${nextWaveLabel} ${formatWaveComposition(currentSnapshot.wave.nextWaveComposition)}`, waveCompositionX, waveCompositionY + 18, "label");

    this.waveProgressBar.position.set(metrics.progressX, metrics.progressY);
    this.waveProgressBar.setSize(metrics.progressWidth, PROGRESS_HEIGHT);
    this.waveProgressBar.progress = currentSnapshot.wave.progressRatio * 100;
  }

  /** Draws selected tile state, tower catalog stats, or placed tower stats. */
  private drawSelectedTilePanel(metrics: HudMetrics, state: HudRenderState): void {
    const panel = metrics.selectedPanel;
    const x = panel.x + HUD_CONTENT_PADDING;
    const y = panel.y + HUD_CONTENT_PADDING;
    const tileState = state.selectedTile ? formatTileState(state.selectedTile) : "Select a tile";

    if (state.placedTower) {
      this.drawPlacedTowerPanel(metrics, state);
      return;
    }

    this.addHudText(state.selectedTile ? `Tile ${state.selectedTile.id}` : "No Tile Selected", x, y, "heading");
    this.addHudText(
      tileState,
      x,
      y + 24,
      state.selectedTile && canBuildOnTile(state.selectedTile, state.selectedTower) ? "success" : "label"
    );

    if (!state.selectedTower) {
      this.addHudText("No tower catalog entry", x, y + 58, "label");
      return;
    }

    this.addHudText(`${formatTowerType(state.selectedTower.towerType)} Tower`, x, y + 58, "heading");
    this.addHudText("Type", x, y + 82, "label");
    const statRows = buildTowerStatRows(state.selectedTower);
    const statGridGap = metrics.isCompact ? COMPACT_TOWER_STAT_GRID_GAP : TOWER_STAT_GRID_GAP;
    const statGridWidth = panel.width - HUD_CONTENT_PADDING * 2;
    const statGridY = y + TOWER_PICKER_Y_OFFSET + BUTTON_HEIGHT + statGridGap;

    if (metrics.isCompact) {
      this.addCompactStatGrid(x, statGridY, statGridWidth, COMPACT_TOWER_STAT_GRID_ROW_GAP, statRows);
      return;
    }

    this.addStatGrid(x, statGridY, statGridWidth, 30, statRows);
  }

  /** Draws the occupied-tile inspection state in the same panel used for builds. */
  private drawPlacedTowerPanel(metrics: HudMetrics, state: HudRenderState): void {
    const placedTower = state.placedTower;

    if (!placedTower) {
      return;
    }

    const panel = metrics.selectedPanel;
    const x = panel.x + HUD_CONTENT_PADDING;
    const y = panel.y + HUD_CONTENT_PADDING;
    const statRows = buildPlacedTowerStatRows(placedTower, metrics.isCompact);
    const statGridWidth = panel.width - HUD_CONTENT_PADDING * 2;
    const statGridY = y + 104;
    const upgradeLine =
      placedTower.nextUpgradePreview === null
        ? "Max level"
        : `Next level ${placedTower.nextUpgradePreview.level} - cost ${placedTower.nextUpgradePreview.cost}`;

    this.addHudText(`${formatTowerType(placedTower.towerType)} Tower`, x, y, "heading");
    this.addHudText(`Tile ${placedTower.tileId}`, x, y + 22, "success");
    this.addHudText(`Level ${placedTower.level}/${placedTower.maxLevel}`, x, y + 42, "value");
    this.addHudText(upgradeLine, x, y + 62, placedTower.nextUpgradePreview === null ? "success" : "label");
    this.addHudText(`Refund ${placedTower.sellRefund}`, x, y + 80, "label");

    if (metrics.isCompact) {
      this.addCompactStatGrid(x, statGridY, statGridWidth, COMPACT_TOWER_STAT_GRID_ROW_GAP, statRows);
      return;
    }

    this.addStatGrid(x, statGridY, statGridWidth, 30, statRows);
  }

  /** Draws pre-run generated, authored catalog, or editor controls. */
  private drawSetupPanel(metrics: HudMetrics, state: HudRenderState): void {
    const panel = metrics.selectedPanel;
    const x = panel.x + HUD_CONTENT_PADDING;
    const y = panel.y + HUD_CONTENT_PADDING;
    const routeLength = state.snapshot.board.currentPath.length;
    const tileCount = state.snapshot.board.tiles.length;
    const setup = state.setup;

    this.addHudText("Map Setup", x, y, "heading");
    this.addHudText(formatSetupSummary(state.snapshot, setup.setupValidationMessage), x, y + 22, setup.setupValidationMessage ? "label" : "success");
    this.addHudText("Mode", x, y + 52, "label");

    if (setup.setupMode === "generated") {
      const radiusLimits = MAP_RADIUS_LIMITS[setup.setupSettings.shape];

      this.addHudText("Shape", x, y + 114, "label");
      this.addHudText("Radius", x, y + 178, "label");
      this.addHudText(`${setup.setupSettings.radius}`, x + SETUP_RADIUS_BUTTON_WIDTH + 18, y + 202, "title");
      this.addHudText(`Range ${radiusLimits.min}-${radiusLimits.max}`, x + 170, y + 208, "label");
    }

    if (setup.setupMode === "authored") {
      const selected = setup.selectedAuthoredMap;

      this.addHudText(selected?.label ?? "No authored maps", x, y + 118, "heading");
      this.addHudText(selected ? `ID ${selected.id}` : "Import a map to continue", x, y + 140, "label");
      if (selected) {
        this.addHudText(setup.selectedAuthoredMapSourceLabel, x, y + 156, "label");
      }
    }

    if (setup.setupMode === "edit") {
      this.addHudText(`Tool ${formatEditorTool(setup.editorTool)}`, x, y + 116, "heading");
    }

    if (setup.setupMode === "generated") {
      this.addHudText(`Tiles ${tileCount}`, x, y + 260, "value");
      this.addHudText(`Route ${routeLength}`, x + 92, y + 260, "value");
      this.addHudText(`Start ${state.snapshot.board.entranceTileId}`, x, y + 282, "label");
      this.addHudText(`Goal ${state.snapshot.board.goalTileId}`, x + 128, y + 282, "label");
    }

    if (setup.setupMode === "authored" && !metrics.isCompact) {
      this.addHudText(`Tiles ${tileCount}`, x, y + 314, "value");
      this.addHudText(`Route ${routeLength}`, x + 92, y + 314, "value");
    }
  }

  /** Draws the latest simulation or setup notice in a persistent strip. */
  private drawNotice(metrics: HudMetrics, latestNotice: string): void {
    this.addHudText("Notice", metrics.noticePanel.x + HUD_CONTENT_PADDING, metrics.noticePanel.y + 11, "label");
    this.addHudText(latestNotice, metrics.noticePanel.x + 84, metrics.noticePanel.y + 11, "value");
  }

  /** Positions Pixi UI controls and synchronizes their enabled states. */
  private updateHudControls(metrics: HudMetrics, state: HudRenderState): void {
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

  /** Adds the desktop two-column stat grid to the HUD text layer. */
  private addStatGrid(x: number, y: number, width: number, rowGap: number, rows: StatRow[]): void {
    const columnWidth = Math.max(118, width / 2);

    rows.forEach(([label, value], index) => {
      const column = index % 2;
      const row = Math.floor(index / 2);
      const rowX = x + column * columnWidth;
      const rowY = y + row * rowGap;

      this.addHudText(label, rowX, rowY, "label");
      this.addHudText(value, rowX, rowY + 14, "value");
    });
  }

  /** Adds the compact stat grid as single-line cells. */
  private addCompactStatGrid(x: number, y: number, width: number, rowGap: number, rows: StatRow[]): void {
    const columnWidth = width / COMPACT_TOWER_STAT_GRID_COLUMNS;

    rows.forEach(([label, value], index) => {
      const column = index % COMPACT_TOWER_STAT_GRID_COLUMNS;
      const row = Math.floor(index / COMPACT_TOWER_STAT_GRID_COLUMNS);
      const rowX = x + column * columnWidth;
      const rowY = y + row * rowGap;

      this.addHudText(`${formatCompactStatLabel(label)} ${value}`, rowX, rowY, "value");
    });
  }

  /** Adds one text object to the HUD text layer. */
  private addHudText(text: string, x: number, y: number, style: HudTextStyle): Text {
    const textObject = createHudText(text, style);

    textObject.position.set(x, y);
    this.hudTextLayer.addChild(textObject);

    return textObject;
  }

  /** Removes old HUD text objects before writing current snapshot values. */
  private clearHudText(): void {
    for (const child of this.hudTextLayer.removeChildren()) {
      child.destroy();
    }
  }
}
