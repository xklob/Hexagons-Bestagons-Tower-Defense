/**
 * Canvas HUD renderer for EDHB's Pixi frontend.
 *
 * `HudRenderer` owns panel graphics, transient text, and hit areas that prevent
 * board clicks underneath the HUD. Persistent button and progress controls live
 * in `HudControlSet`, while callers still pass a complete `HudRenderState` each
 * render so the HUD never owns gameplay state.
 */

import { Container, Graphics, Text } from "pixi.js";
import { MAP_RADIUS_LIMITS } from "../index.js";
import {
  COLORS,
  COMPACT_TOWER_STAT_GRID_COLUMNS,
  COMPACT_TOWER_STAT_GRID_ROW_GAP,
  HUD_CONTENT_PADDING,
  PANEL_RADIUS,
  SETUP_RADIUS_BUTTON_WIDTH
} from "./constants.js";
import {
  buildPlacedTowerStatRows,
  buildTowerStatRows,
  formatCompactStatLabel,
  formatEnemyType,
  formatEditorTool,
  formatSetupSummary,
  formatTileState,
  formatTowerType,
  formatWaveComposition,
  type StatRow
} from "./hudFormatters.js";
import { buildHudMetrics } from "./hudMetrics.js";
import { createHudText, type HudTextStyle } from "./hudWidgets.js";
import { HudControlSet } from "./hudControls.js";
import { canBuildOnTile } from "./selection.js";
import type { HudCallbacks, HudHitArea, HudMetrics, HudRenderState, Renderer } from "./types.js";

/** Draws the canvas HUD and synchronizes persistent Pixi controls. */
export class HudRenderer implements Renderer<HudRenderState> {
  private readonly hudPanelLayer = new Graphics();
  private readonly hudTextLayer = new Container();
  private readonly controls: HudControlSet;
  private hudHitAreas: HudHitArea[] = [];

  /** Creates HUD layers and persistent controls after board layers on the stage. */
  constructor(
    stage: Container,
    private readonly screen: { width: number; height: number },
    callbacks: HudCallbacks
  ) {
    this.controls = new HudControlSet(callbacks);

    stage.addChild(this.hudPanelLayer, this.hudTextLayer, this.controls.layer);
  }

  /** Draws canvas HUD panels, text, controls, progress, and hit areas. */
  render(state: HudRenderState): void {
    const setupOpen = state.setup.isUnlocked;
    const metrics = buildHudMetrics(this.screen.width, this.screen.height, setupOpen ? "setup" : "selected");

    this.hudHitAreas = setupOpen
      ? [metrics.topPanel, metrics.setupPanel, metrics.noticePanel]
      : [metrics.topPanel, metrics.selectedInfoPanel, metrics.selectedActionPanel, metrics.noticePanel];
    this.hudPanelLayer.clear();
    this.clearHudText();
    this.drawHudPanels(metrics, setupOpen);
    this.drawRunBar(metrics, state);

    if (setupOpen) {
      this.drawSetupPanel(metrics, state);
    } else {
      this.drawSelectedTilePanel(metrics, state);
    }

    this.drawNotice(metrics, state.latestNotice);
    this.controls.update(metrics, state);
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
    this.controls.destroy();
  }

  /** Draws shared panel backgrounds for the current screen size. */
  private drawHudPanels(metrics: HudMetrics, setupOpen: boolean): void {
    this.hudPanelLayer
      .roundRect(metrics.topPanel.x, metrics.topPanel.y, metrics.topPanel.width, metrics.topPanel.height, PANEL_RADIUS)
      .fill({ color: COLORS.panel, alpha: 0.92 })
      .stroke({ color: COLORS.grid, alpha: 0.72, width: 1 });
    if (setupOpen) {
      this.drawPanel(metrics.setupPanel, 0.9);
    } else {
      this.drawPanel(metrics.selectedInfoPanel, 0.9);
      this.drawPanel(metrics.selectedActionPanel, 0.9);
    }
    this.hudPanelLayer
      .roundRect(metrics.noticePanel.x, metrics.noticePanel.y, metrics.noticePanel.width, metrics.noticePanel.height, PANEL_RADIUS)
      .fill({ color: COLORS.panelWarm, alpha: 0.9 })
      .stroke({ color: COLORS.projectile, alpha: 0.55, width: 1 });
  }

  /** Draws one standard HUD panel background. */
  private drawPanel(panel: HudHitArea, alpha: number): void {
    this.hudPanelLayer
      .roundRect(panel.x, panel.y, panel.width, panel.height, PANEL_RADIUS)
      .fill({ color: COLORS.panel, alpha })
      .stroke({ color: COLORS.grid, alpha: 0.72, width: 1 });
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

    this.controls.updateWaveProgress(metrics, currentSnapshot.wave.progressRatio);
  }

  /** Draws selected tile state, tower catalog stats, or placed tower stats. */
  private drawSelectedTilePanel(metrics: HudMetrics, state: HudRenderState): void {
    const infoPanel = metrics.selectedInfoPanel;
    const actionPanel = metrics.selectedActionPanel;
    const infoX = infoPanel.x + HUD_CONTENT_PADDING;
    const infoY = infoPanel.y + HUD_CONTENT_PADDING;
    const actionX = actionPanel.x + HUD_CONTENT_PADDING;
    const actionY = actionPanel.y + HUD_CONTENT_PADDING;
    const tileState = state.selectedTile ? formatTileState(state.selectedTile) : "Select a tile";

    if (state.placedTower) {
      this.drawPlacedTowerPanel(metrics, state);
      return;
    }

    this.addHudText(state.selectedTile ? `Tile ${state.selectedTile.id}` : "No Tile Selected", infoX, infoY, "heading");
    this.addHudText(
      tileState,
      infoX,
      infoY + 24,
      state.selectedTile && canBuildOnTile(state.selectedTile, state.selectedTower) ? "success" : "label"
    );

    if (!state.selectedTower) {
      this.addHudText("No tower catalog entry", infoX, infoY + 58, "label");
      this.addHudText("Tower Stats", actionX, actionY, "heading");
      this.addHudText("Choose a tower type to inspect stats.", actionX, actionY + 28, "label");
      return;
    }

    this.addHudText(`${formatTowerType(state.selectedTower.towerType)} Tower`, infoX, infoY + 58, "heading");
    this.addHudText("Type", infoX, infoY + 82, "label");
    this.addHudText("Tower Stats", actionX, actionY, "heading");
    const statRows = buildTowerStatRows(state.selectedTower);
    const statGridWidth = actionPanel.width - HUD_CONTENT_PADDING * 2;
    const statGridY = actionY + 30;

    if (metrics.isCompact) {
      this.addCompactStatGrid(actionX, statGridY, statGridWidth, COMPACT_TOWER_STAT_GRID_ROW_GAP, statRows);
      return;
    }

    this.addStatGrid(actionX, statGridY, statGridWidth, 36, statRows);
  }

  /** Draws the occupied-tile inspection state in the same panel used for builds. */
  private drawPlacedTowerPanel(metrics: HudMetrics, state: HudRenderState): void {
    const placedTower = state.placedTower;

    if (!placedTower) {
      return;
    }

    const infoPanel = metrics.selectedInfoPanel;
    const actionPanel = metrics.selectedActionPanel;
    const infoX = infoPanel.x + HUD_CONTENT_PADDING;
    const infoY = infoPanel.y + HUD_CONTENT_PADDING;
    const actionX = actionPanel.x + HUD_CONTENT_PADDING;
    const actionY = actionPanel.y + HUD_CONTENT_PADDING;
    const statRows = buildPlacedTowerStatRows(placedTower, metrics.isCompact);
    const statGridWidth = infoPanel.width - HUD_CONTENT_PADDING * 2;
    const statGridY = metrics.isCompact ? infoY + 62 : infoY + 72;
    const statGridRowGap = metrics.isCompact ? 15 : 25;
    const upgradeLine =
      placedTower.nextUpgradePreview === null
        ? "Max level"
        : `Next level ${placedTower.nextUpgradePreview.level} - cost ${placedTower.nextUpgradePreview.cost}`;
    const compactUpgradeLine =
      placedTower.nextUpgradePreview === null
        ? "Max level"
        : `Next ${placedTower.nextUpgradePreview.level} cost ${placedTower.nextUpgradePreview.cost}`;

    this.addHudText(`${formatTowerType(placedTower.towerType)} Tower`, infoX, infoY, "heading");
    if (metrics.isCompact) {
      this.addHudText(`Tile ${placedTower.tileId}`, infoX, infoY + 20, "success");
      this.addHudText(`Level ${placedTower.level}/${placedTower.maxLevel}`, infoX, infoY + 40, "value");
      this.addHudText(compactUpgradeLine, infoX + 104, infoY + 40, placedTower.nextUpgradePreview === null ? "success" : "label");
    } else {
      this.addHudText(`Tile ${placedTower.tileId}`, infoX, infoY + 22, "success");
      this.addHudText(`Level ${placedTower.level}/${placedTower.maxLevel}`, infoX, infoY + 42, "value");
      this.addHudText(upgradeLine, infoX, infoY + 60, placedTower.nextUpgradePreview === null ? "success" : "label");
    }

    if (placedTower.targeting !== null) {
      this.addHudText("Targeting", actionX, actionY, "heading");
      this.addHudText("Mode", actionX, actionY + 20, "label");

      if (placedTower.targeting.mode === "enemyTypePriority") {
        const selectedEnemy = state.selectedTargetPriorityEnemyType;

        this.addHudText("Priority Order", actionX, actionY + 76, "label");
        this.addHudText(`Selected ${formatEnemyType(selectedEnemy)}`, actionX + 136, actionY + 76, "label");
      }
    } else {
      this.addHudText("Support Aura", actionX, actionY, "heading");
      this.addHudText("Boost towers do not attack.", actionX, actionY + 28, "label");
      this.addHudText("They improve nearby tower fire rate.", actionX, actionY + 46, "label");
    }

    if (metrics.isCompact) {
      this.addCompactStatGrid(infoX, statGridY, statGridWidth, statGridRowGap, statRows);
      return;
    }

    this.addStatGrid(infoX, statGridY, statGridWidth, statGridRowGap, statRows);
  }

  /** Draws pre-run generated, authored catalog, or editor controls. */
  private drawSetupPanel(metrics: HudMetrics, state: HudRenderState): void {
    const panel = metrics.setupPanel;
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
