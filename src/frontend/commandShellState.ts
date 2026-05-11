/**
 * Pure view-model helpers for the hybrid DOM command shell.
 *
 * These helpers translate backend snapshots plus frontend-only selections into
 * presentation-ready labels, rows, and enabled states. They do not touch the
 * DOM or enqueue commands, so tests can cover command-shell behavior without a
 * browser.
 */

import { TOWER_TARGET_MODES, type TowerTargetMode } from "../index.js";
import {
  buildPlacedTowerStatRows,
  buildTowerStatRows,
  formatMapShape,
  formatSetupSummary,
  formatTargetMode,
  formatTowerType,
  formatWaveComposition
} from "./commandShellFormatters.js";
import {
  canBuildOnTile,
  canConvertPlacedWall,
  canRetargetPlacedTower,
  canSellPlacedTower,
  canUpgradePlacedTower
} from "./selection.js";
import type {
  CommandShellAction,
  EndRunActionView,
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
      gameSpeed: state.gameSpeed,
      money: state.snapshot.money.toString(),
      lives: state.snapshot.health.toString(),
      wave: formatWaveLabel(state.snapshot.wave.currentWaveNumber, state.snapshot.wave.totalWaves),
      waveProgress: `${Math.round(state.snapshot.wave.progressRatio * 100)}%`,
      nextWave: formatNextWave(state),
      campaignLevel: state.snapshot.campaign?.levelLabel ?? null,
      notice: state.latestNotice,
      pauseEnabled: state.snapshot.status === "running" || state.paused,
      soundMuted: state.soundMuted,
      soundLabel: state.soundMuted ? "Muted" : "Sound"
    },
    selected: buildSelectedModel(state),
    towerCards: state.snapshot.towerCatalog.map((tower) => buildTowerCard(tower, state.selectedTowerType, state.snapshot.board.tileRadius)),
    targetModes: buildTargetModeRows(state),
    setup: {
      unlocked: state.setup.isUnlocked,
      activeMode: state.setup.setupMode,
      summary: formatSetupSummary(state.snapshot, state.setup.setupValidationMessage),
      shapeLabel: formatMapShape(state.setup.setupSettings.shape),
      radiusLabel: state.setup.setupSettings.radius.toString(),
      authoredLabel: state.setup.selectedAuthoredMap?.label ?? "No authored map",
      authoredSourceLabel: state.setup.selectedAuthoredMapSourceLabel || "Unavailable",
      projectWriteAvailable: state.setup.projectMapWriteAvailable,
      campaignMapWriteAvailable: state.setup.campaignMapWriteAvailable,
      editorSourceLabel: state.setup.editorSourceLabel,
      isEditingCampaignMap: state.setup.isEditingCampaignMap,
      activeEditorTool: state.setup.editorTool,
      validationMessage: state.setup.setupValidationMessage
    },
    endRunOverlay: buildEndRunOverlay(state)
  };

  function buildSelectedModel(renderState: CommandShellRenderState): CommandShellViewModel["selected"] {
    if (placedTower) {
      return {
        kind: "tower",
        eyebrow: "Selected Tower",
        title: placedTower.towerType === "wall" ? "Wall" : `${formatTowerType(placedTower.towerType)} Tower`,
        meta: `Level ${placedTower.level}/${placedTower.maxLevel}`,
        stats: rowsToStats(buildPlacedTowerStatRows(placedTower, false, renderState.snapshot.board.tileRadius).slice(0, 6)),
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
        title: formatSelectedTileTitle(selectedTile),
        meta: selectedTower ? `${formatTowerType(selectedTower.towerType)} preview` : "Choose tower",
        stats: [
          { label: "Tower", value: selectedTower ? formatTowerType(selectedTower.towerType) : "None" },
          { label: "Cost", value: selectedTower?.cost.toString() ?? "-" },
          { label: "Range", value: selectedTower ? buildTowerStatRows(selectedTower, renderState.snapshot.board.tileRadius).find(([label]) => label === "Range")?.[1] ?? "-" : "-" }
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

    if (placedTower.towerType === "wall") {
      return [
        ...placedTower.conversionOptions.map((option) => ({
          id: "convert-wall",
          label: `${formatTowerType(option.targetTowerType)} -${option.cost}`,
          enabled: canConvertPlacedWall(renderState.snapshot, placedTower, option.targetTowerType),
          variant: "secondary" as const,
          targetTowerType: option.targetTowerType
        })),
        {
          id: "sell",
          label: `Sell +${placedTower.sellRefund}`,
          enabled: canSellPlacedTower(renderState.snapshot),
          variant: "danger" as const
        }
      ];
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

/** Builds the terminal run overlay, or null while the run is still active. */
function buildEndRunOverlay(state: CommandShellRenderState): CommandShellViewModel["endRunOverlay"] {
  if (state.snapshot.status !== "won" && state.snapshot.status !== "lost") {
    return null;
  }

  const campaign = state.snapshot.campaign;
  const won = state.snapshot.status === "won";
  const nextLevel =
    won && campaign
      ? state.campaign?.levels.find((level) => level.levelNumber === campaign.levelNumber + 1 && level.canStart)
      : undefined;
  const actions: EndRunActionView[] = [];

  if (nextLevel) {
    actions.push({ id: "next-level", label: "Next Level", variant: "primary" });
  }

  actions.push({ id: "try-again", label: "Try Again", variant: nextLevel ? "secondary" : "primary" });

  if (campaign) {
    actions.push({ id: "level-select", label: "Level Select", variant: "secondary" });
  }

  actions.push({ id: "main-menu", label: "Main Menu", variant: "secondary" });

  return {
    title: formatEndRunTitle(won, campaign?.levelLabel ?? null),
    message: formatEndRunMessage(won, campaign?.levelLabel ?? null, nextLevel?.label ?? null),
    actions
  };
}

/** Formats the terminal overlay title without leaking backend status ids. */
function formatEndRunTitle(won: boolean, campaignLevelLabel: string | null): string {
  if (campaignLevelLabel) {
    return won ? `${campaignLevelLabel} Complete` : `${campaignLevelLabel} Failed`;
  }

  return won ? "Run Complete" : "Run Failed";
}

/** Formats concise next-action copy for terminal runs. */
function formatEndRunMessage(won: boolean, campaignLevelLabel: string | null, nextLevelLabel: string | null): string {
  if (nextLevelLabel) {
    return `${campaignLevelLabel ?? "Campaign level"} is complete. Continue to ${nextLevelLabel}, replay, or leave the run.`;
  }

  if (won) {
    return "Replay this run or return to setup.";
  }

  return "Try this run again or return to setup.";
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
  selectedTowerType: CommandShellRenderState["selectedTowerType"],
  boardTileRadius = 32
): CommandShellTowerCard {
  return {
    towerType: tower.towerType,
    attackKind: tower.attackKind,
    label: formatTowerType(tower.towerType),
    cost: tower.cost.toString(),
    selected: tower.towerType === selectedTowerType,
    canAfford: tower.canAfford,
    stats: rowsToStats(buildTowerStatRows(tower, boardTileRadius).slice(0, 4))
  };
}

/** Builds target-mode rows from backend-supported mode ids. */
export function buildTargetModeRows(state: CommandShellRenderState): CommandShellTargetModeRow[] {
  const tower = state.placedTower;
  const canRetarget = tower?.targeting ? canRetargetPlacedTower(state.snapshot, tower) : false;
  const activeMode = tower?.targeting?.mode ?? null;

  if (!tower?.targeting) {
    return [];
  }

  return TOWER_TARGET_MODES.map((mode) => ({
    mode,
    label: formatTargetMode(mode),
    selected: mode === activeMode,
    enabled: canRetarget
  }));
}

/** Converts formatter row tuples into command-shell stat objects. */
function rowsToStats(rows: readonly [string, string][]): CommandShellStat[] {
  return rows.map(([label, value]) => ({ label, value }));
}

/** Describes a selected empty tile without exposing coordinates or obvious flags. */
function formatSelectedTileTitle(tile: CommandShellRenderState["selectedTile"]): string {
  if (!tile) {
    return "No tile selected";
  }

  if (tile.blocked) {
    return "Occupied tile";
  }

  if (!tile.buildable) {
    return "Unavailable tile";
  }

  return "Open tile";
}

/** Returns a compact label for a backend target mode id. */
export function formatCommandTargetMode(mode: TowerTargetMode): string {
  return formatTargetMode(mode);
}
