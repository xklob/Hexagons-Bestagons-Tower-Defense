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
  BUTTON_HEIGHT,
  COLORS,
  COMPACT_TOWER_STAT_GRID_COLUMNS,
  COMPACT_TOWER_STAT_GRID_GAP,
  COMPACT_TOWER_STAT_GRID_ROW_GAP,
  HUD_CONTENT_PADDING,
  PANEL_RADIUS,
  SETUP_RADIUS_BUTTON_WIDTH,
  TOWER_PICKER_Y_OFFSET,
  TOWER_STAT_GRID_GAP
} from "./constants.js";
import {
  buildPlacedTowerStatRows,
  buildTowerStatRows,
  formatCompactStatLabel,
  formatEnemyType,
  formatEditorTool,
  formatSetupSummary,
  formatTargetMode,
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

    this.controls.updateWaveProgress(metrics, currentSnapshot.wave.progressRatio);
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
    const statGridY = placedTower.targeting === null ? y + 104 : metrics.isCompact ? y + 146 : y + 166;
    const upgradeLine =
      placedTower.nextUpgradePreview === null
        ? "Max level"
        : `Next level ${placedTower.nextUpgradePreview.level} - cost ${placedTower.nextUpgradePreview.cost}`;

    this.addHudText(`${formatTowerType(placedTower.towerType)} Tower`, x, y, "heading");
    this.addHudText(`Tile ${placedTower.tileId}`, x, y + 22, "success");
    this.addHudText(`Level ${placedTower.level}/${placedTower.maxLevel}`, x, y + 42, "value");
    this.addHudText(upgradeLine, x, y + 62, placedTower.nextUpgradePreview === null ? "success" : "label");
    this.addHudText(`Refund ${placedTower.sellRefund}`, x, y + 80, "label");

    if (placedTower.targeting !== null) {
      const targetingLabelY = metrics.isCompact ? y + 100 : y + 116;

      this.addHudText(`Target ${formatTargetMode(placedTower.targeting.mode)}`, x + 142, targetingLabelY + 7, "label");

      if (placedTower.targeting.mode === "enemyTypePriority") {
        const selectedEnemy = state.selectedTargetPriorityEnemyType;

        if (!metrics.isCompact) {
          this.addHudText("Priority Order", x, y + 144, "label");
        }

        this.addHudText(`Selected ${formatEnemyType(selectedEnemy)}`, x + 142, metrics.isCompact ? y + 126 : y + 144, "label");
        return;
      }
    }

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
