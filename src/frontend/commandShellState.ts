/**
 * Pure view-model helpers for the hybrid DOM command shell.
 *
 * These helpers translate backend snapshots plus frontend-only selections into
 * presentation-ready labels, rows, and enabled states. They do not touch the
 * DOM or enqueue commands, so tests can cover command-shell behavior without a
 * browser.
 */

import { TOWER_TARGET_MODES, type EnemyTypeId, type TowerTargetMode } from "../index.js";
import {
  buildPlacedTowerStatRows,
  buildTowerStatRows,
  formatEnemyType,
  formatMapShape,
  formatSetupSummary,
  formatTargetMode,
  formatTileState,
  formatTowerType,
  formatWaveComposition
} from "./commandShellFormatters.js";
import { canBuildOnTile, canRetargetPlacedTower, canSellPlacedTower, canUpgradePlacedTower } from "./selection.js";
import type {
  CommandShellAction,
  CommandShellPriorityRow,
  CommandShellRenderState,
  CommandShellStat,
  CommandShellTargetModeRow,
  CommandShellTowerCard,
  CommandShellViewModel
} from "./types.js";

/** Builds the complete DOM command-shell view model for one render pass. */
export function buildCommandShellViewModel(state: CommandShellRenderState): CommandShellViewModel {
  const selectedTower = state.selectedTower;
  const selectedTile = state.selectedTile;
  const placedTower = state.placedTower;

  return {
    status: {
      runStatus: formatRunStatus(state.snapshot.status, state.paused),
      pausedLabel: state.paused ? "Resume" : "Pause",
      money: state.snapshot.money.toString(),
      lives: state.snapshot.health.toString(),
      wave: formatWaveLabel(state.snapshot.wave.currentWaveNumber, state.snapshot.wave.totalWaves),
      waveProgress: `${Math.round(state.snapshot.wave.progressRatio * 100)}%`,
      nextWave: formatNextWave(state),
      notice: state.latestNotice,
      pauseEnabled: state.snapshot.status === "running" || state.paused
    },
    selected: buildSelectedModel(state),
    towerCards: state.snapshot.towerCatalog.map((tower) => buildTowerCard(tower, state.selectedTowerType)),
    targetModes: buildTargetModeRows(state),
    priorityRows: buildPriorityRows(state),
    setup: {
      unlocked: state.setup.isUnlocked,
      activeMode: state.setup.setupMode,
      summary: formatSetupSummary(state.snapshot, state.setup.setupValidationMessage),
      shapeLabel: formatMapShape(state.setup.setupSettings.shape),
      radiusLabel: state.setup.setupSettings.radius.toString(),
      authoredLabel: state.setup.selectedAuthoredMap?.label ?? "No authored map",
      authoredSourceLabel: state.setup.selectedAuthoredMapSourceLabel || "Unavailable",
      projectWriteAvailable: state.setup.projectMapWriteAvailable,
      activeEditorTool: state.setup.editorTool,
      validationMessage: state.setup.setupValidationMessage
    }
  };

  function buildSelectedModel(renderState: CommandShellRenderState): CommandShellViewModel["selected"] {
    if (placedTower) {
      return {
        kind: "tower",
        eyebrow: "Selected Tower",
        title: `${formatTowerType(placedTower.towerType)} Tower`,
        meta: `Level ${placedTower.level}/${placedTower.maxLevel}`,
        stats: rowsToStats(buildPlacedTowerStatRows(placedTower, false).slice(0, 6)),
        actions: buildTowerActions(renderState),
        tileBuildLabel: "Tile occupied",
        tileBuildEnabled: false
      };
    }

    if (selectedTile) {
      const canBuild = selectedTower ? canBuildOnTile(selectedTile, selectedTower) : false;

      return {
        kind: "tile",
        eyebrow: "Selected Tile",
        title: selectedTile.id,
        meta: formatTileState(selectedTile),
        stats: [
          { label: "Buildable", value: selectedTile.buildable ? "Yes" : "No" },
          { label: "Blocked", value: selectedTile.blocked ? "Yes" : "No" },
          { label: "Tower", value: selectedTower ? formatTowerType(selectedTower.towerType) : "None" },
          { label: "Cost", value: selectedTower?.cost.toString() ?? "-" }
        ],
        actions: [
          {
            id: "build",
            label: selectedTower ? `Build ${formatTowerType(selectedTower.towerType)} -${selectedTower.cost}` : "Choose Tower",
            enabled: canBuild,
            variant: "primary"
          }
        ],
        tileBuildLabel: selectedTower ? `Build ${formatTowerType(selectedTower.towerType)} -${selectedTower.cost}` : "Choose Tower",
        tileBuildEnabled: canBuild
      };
    }

    return {
      kind: "none",
      eyebrow: "Selection",
      title: "No tile selected",
      meta: "Select a board tile",
      stats: [
        { label: "Build", value: selectedTower ? formatTowerType(selectedTower.towerType) : "None" },
        { label: "Cost", value: selectedTower?.cost.toString() ?? "-" }
      ],
      actions: [{ id: "build", label: "Select Tile", enabled: false, variant: "primary" }],
      tileBuildLabel: "Select Tile",
      tileBuildEnabled: false
    };
  }

  function buildTowerActions(renderState: CommandShellRenderState): CommandShellAction[] {
    if (!placedTower) {
      return [];
    }

    return [
      {
        id: "upgrade",
        label: placedTower.upgradeCost === null ? "Max Level" : `Upgrade -${placedTower.upgradeCost}`,
        enabled: canUpgradePlacedTower(renderState.snapshot, placedTower),
        variant: "primary"
      },
      {
        id: "sell",
        label: `Sell +${placedTower.sellRefund}`,
        enabled: canSellPlacedTower(renderState.snapshot),
        variant: "danger"
      }
    ];
  }
}

/** Formats one run status id into compact user-facing copy. */
export function formatRunStatus(status: CommandShellRenderState["snapshot"]["status"], paused = false): string {
  if (paused && status === "running") {
    return "Paused";
  }

  if (status === "ready") {
    return "Ready";
  }

  if (status === "running") {
    return "Running";
  }

  if (status === "won") {
    return "Won";
  }

  return "Lost";
}

/** Formats wave progress using the stable `Wave N/Total` convention. */
export function formatWaveLabel(currentWaveNumber: number | null, totalWaves: number): string {
  return `Wave ${currentWaveNumber ?? 0}/${totalWaves}`;
}

/** Returns the next or current wave composition summary for status chips. */
export function formatNextWave(state: CommandShellRenderState): string {
  const nextComposition = state.snapshot.wave.nextWaveComposition;
  const currentComposition = state.snapshot.wave.currentWaveComposition;
  const composition = nextComposition.length > 0 ? nextComposition : currentComposition;

  return formatWaveComposition(composition);
}

/** Builds tower cards for desktop trays and mobile build sheets. */
export function buildTowerCard(
  tower: CommandShellRenderState["snapshot"]["towerCatalog"][number],
  selectedTowerType: CommandShellRenderState["selectedTowerType"]
): CommandShellTowerCard {
  return {
    towerType: tower.towerType,
    label: formatTowerType(tower.towerType),
    cost: tower.cost.toString(),
    selected: tower.towerType === selectedTowerType,
    canAfford: tower.canAfford,
    stats: rowsToStats(buildTowerStatRows(tower).slice(0, 4))
  };
}

/** Builds target-mode rows from backend-supported mode ids. */
export function buildTargetModeRows(state: CommandShellRenderState): CommandShellTargetModeRow[] {
  const tower = state.placedTower;
  const canRetarget = tower ? canRetargetPlacedTower(state.snapshot, tower) : false;
  const activeMode = tower?.targeting?.mode ?? null;

  return TOWER_TARGET_MODES.map((mode) => ({
    mode,
    label: formatTargetMode(mode),
    selected: mode === activeMode,
    enabled: canRetarget
  }));
}

/** Builds enemy-priority rows in the selected tower's current order. */
export function buildPriorityRows(state: CommandShellRenderState): CommandShellPriorityRow[] {
  const tower = state.placedTower;
  const canRetarget = tower ? canRetargetPlacedTower(state.snapshot, tower) : false;
  const priorityOrder = tower?.targeting?.enemyTypePriority ?? defaultEnemyPriority();

  return priorityOrder.map((enemyType, index) => ({
    enemyType,
    label: formatEnemyType(enemyType),
    rank: index + 1,
    selected: enemyType === state.selectedTargetPriorityEnemyType,
    enabled: canRetarget && tower?.targeting?.mode === "enemyTypePriority"
  }));
}

/** Converts formatter row tuples into command-shell stat objects. */
function rowsToStats(rows: readonly [string, string][]): CommandShellStat[] {
  return rows.map(([label, value]) => ({ label, value }));
}

/** Mirrors backend default priority order for empty selected-tower states. */
function defaultEnemyPriority(): EnemyTypeId[] {
  return ["drone", "fast", "support", "shielded", "boss"];
}

/** Returns a compact label for a backend target mode id. */
export function formatCommandTargetMode(mode: TowerTargetMode): string {
  return formatTargetMode(mode);
}
