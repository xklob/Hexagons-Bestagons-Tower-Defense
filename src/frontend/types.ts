/**
 * Shared frontend-only types for the Pixi browser starter.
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

/** Rectangular screen-space area that should consume pointer input before board selection. */
export interface HudHitArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** HUD geometry mode that decides whether setup or selected gameplay panels reserve compact space. */
export type HudLayoutMode = "setup" | "selected";

/** Responsive HUD measurements shared by layout, drawing, and hit testing. */
export interface HudMetrics {
  width: number;
  height: number;
  isCompact: boolean;
  isNarrowDesktop: boolean;
  topPanel: HudHitArea;
  setupPanel: HudHitArea;
  selectedInfoPanel: HudHitArea;
  selectedActionPanel: HudHitArea;
  selectedPanel: HudHitArea;
  noticePanel: HudHitArea;
  boardViewport: HudHitArea;
  controlsX: number;
  controlsY: number;
  progressX: number;
  progressY: number;
  progressWidth: number;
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

/** Read-only setup state needed by HUD rendering and button state calculation. */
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

/** Button callbacks that let the HUD submit user intent without owning gameplay state. */
export interface HudCallbacks {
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

/** Complete state needed to redraw board, path, selection, and active entities. */
export interface BoardRenderState {
  snapshot: RunSnapshot;
  selectedTile: BoardTileSnapshot | undefined;
  selectedTower: TowerCatalogEntrySnapshot | undefined;
  placedTower: RunSnapshot["towers"][number] | undefined;
  setupUnlocked: boolean;
}

/** Complete state needed to redraw the Pixi HUD and synchronize controls. */
export interface HudRenderState {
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

/** The selected tile id value stored by frontend pointer interactions. */
export type SelectedTileId = TileId | null;
