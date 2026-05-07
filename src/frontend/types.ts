/**
 * Shared frontend-only types for the hybrid browser frontend.
 *
 * Backend types describe authoritative game state and snapshots. The types in
 * this file describe frontend presentation state, renderer contracts, setup
 * controls, and authored-map editor modes used only inside `src/frontend/`.
 */

import type {
  AuthoredMapDefinition,
  BoardTileSnapshot,
  EnemyTypeId,
  MapGenerationSettings,
  RunSnapshot,
  TileId,
  TowerCatalogEntrySnapshot,
  TowerTargetMode,
  TowerTypeId
} from "../index.js";

/** Minimal shared contract for stateful renderer classes. */
export interface Renderer<TState> {
  /** Redraws the renderer from a complete snapshot of frontend render state. */
  render(state: TState): void;
  /** Releases Pixi objects or browser listeners when a renderer owns disposable resources. */
  destroy?(): void;
}

/** Pre-run setup screens that choose or author the board before Start locks it. */
export type SetupMode = "generated" | "authored" | "edit";

/** Core authored-map editing tools available in the Pixi setup panel. */
export type EditorTool = "add" | "erase" | "entrance" | "goal" | "buildable";

/** Current setup selection that can be turned into a fresh `GameState`. */
export type SetupSelection =
  | {
      kind: "generated";
      settings: MapGenerationSettings;
    }
  | {
      kind: "authored";
      definition: AuthoredMapDefinition;
    };

/** Read-only setup state needed by command-shell rendering and button state calculation. */
export interface SetupViewState {
  setupMode: SetupMode;
  setupSettings: MapGenerationSettings;
  projectMapWriteAvailable: boolean;
  selectedAuthoredMap: AuthoredMapDefinition | undefined;
  selectedAuthoredMapSourceLabel: string;
  authoredCatalogCount: number;
  editorTool: EditorTool;
  setupValidationMessage: string | null;
  isUnlocked: boolean;
}

/** DOM command-shell callbacks that submit user intent back to `FrontendGameApp`. */
export interface CommandShellCallbacks {
  startRun(): void;
  togglePause(): void;
  resetRun(): void;
  buildSelectedTower(): void;
  upgradeSelectedTower(): void;
  sellSelectedTower(): void;
  chooseTowerTargetMode(mode: TowerTargetMode): void;
  chooseTargetPriorityEnemy(enemyType: EnemyTypeId): void;
  moveTargetPriorityEnemy(delta: number): void;
  chooseTowerType(towerType: TowerTypeId): void;
  chooseMapShape(shape: MapGenerationSettings["shape"]): void;
  changeSetupRadius(delta: number): void;
  chooseSetupMode(mode: SetupMode): void;
  cycleAuthoredMap(delta: number): void;
  chooseEditorTool(tool: EditorTool): void;
  copyCurrentMapJson(): void;
  importMapJson(): void;
  saveCurrentMapToProject(): void;
  deleteSelectedProjectMap(): void;
}

/** Command sections exposed by the hybrid DOM shell. */
export type CommandShellSection = "setup" | "build" | "tower" | "target" | "intel" | "upgrades" | "walls";

/** Complete state needed to redraw the DOM command shell from one render pass. */
export interface CommandShellRenderState {
  snapshot: RunSnapshot;
  paused: boolean;
  selectedTile: BoardTileSnapshot | undefined;
  selectedTower: TowerCatalogEntrySnapshot | undefined;
  placedTower: RunSnapshot["towers"][number] | undefined;
  selectedTowerType: TowerTypeId;
  selectedTargetPriorityEnemyType: EnemyTypeId;
  latestNotice: string;
  setup: SetupViewState;
}

/** Simple label/value pair shown in dense command-shell panels. */
export interface CommandShellStat {
  label: string;
  value: string;
}

/** Presentation-ready button state for command-shell actions. */
export interface CommandShellAction {
  id: string;
  label: string;
  enabled: boolean;
  variant: "primary" | "secondary" | "danger";
}

/** Presentation-ready tower catalog entry for build trays and build dialogs. */
export interface CommandShellTowerCard {
  towerType: TowerTypeId;
  label: string;
  cost: string;
  selected: boolean;
  canAfford: boolean;
  stats: CommandShellStat[];
}

/** Presentation-ready target-mode row for selected attacking towers. */
export interface CommandShellTargetModeRow {
  mode: TowerTargetMode;
  label: string;
  selected: boolean;
  enabled: boolean;
}

/** Presentation-ready enemy-priority row for selected attacking towers. */
export interface CommandShellPriorityRow {
  enemyType: EnemyTypeId;
  label: string;
  rank: number;
  selected: boolean;
  enabled: boolean;
}

/** Presentation-ready setup state for generated, authored, and editor controls. */
export interface CommandShellSetupModel {
  unlocked: boolean;
  activeMode: SetupMode;
  summary: string;
  shapeLabel: string;
  radiusLabel: string;
  authoredLabel: string;
  authoredSourceLabel: string;
  projectWriteAvailable: boolean;
  activeEditorTool: EditorTool;
  validationMessage: string | null;
}

/** Presentation-ready model consumed by the DOM renderer. */
export interface CommandShellViewModel {
  status: {
    runStatus: string;
    pausedLabel: string;
    money: string;
    lives: string;
    wave: string;
    waveProgress: string;
    nextWave: string;
    notice: string;
    pauseEnabled: boolean;
  };
  selected: {
    kind: "none" | "tile" | "tower";
    eyebrow: string;
    title: string;
    meta: string;
    stats: CommandShellStat[];
    actions: CommandShellAction[];
    tileBuildLabel: string;
    tileBuildEnabled: boolean;
  };
  towerCards: CommandShellTowerCard[];
  targetModes: CommandShellTargetModeRow[];
  priorityRows: CommandShellPriorityRow[];
  setup: CommandShellSetupModel;
}

/** Complete state needed to redraw board, path, selection, and active entities. */
export interface BoardRenderState {
  snapshot: RunSnapshot;
  selectedTile: BoardTileSnapshot | undefined;
  selectedTower: TowerCatalogEntrySnapshot | undefined;
  placedTower: RunSnapshot["towers"][number] | undefined;
  setupUnlocked: boolean;
}

/** The selected tile id value stored by frontend pointer interactions. */
export type SelectedTileId = TileId | null;
