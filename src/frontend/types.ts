/**
 * Shared frontend-only types for the hybrid browser frontend.
 *
 * Backend types describe authoritative game state and snapshots. The types in
 * this file describe frontend presentation state, renderer contracts, setup
 * controls, and authored-map editor modes used only inside `src/frontend/`.
 */

import type {
  AuthoredMapDefinition,
  BoardSnapshot,
  BoardTileSnapshot,
  MapGenerationSettings,
  RegularTowerTypeId,
  RunSnapshot,
  TileId,
  TowerCatalogEntrySnapshot,
  TowerTargetMode,
  TowerTypeId
} from "../index.js";
import type { GameSpeedMultiplier } from "./gameSpeed.js";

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
  campaignMapWriteAvailable: boolean;
  selectedAuthoredMap: AuthoredMapDefinition | undefined;
  selectedAuthoredMapSourceLabel: string;
  authoredCatalogCount: number;
  editorSourceLabel: string;
  isEditingCampaignMap: boolean;
  editorTool: EditorTool;
  setupValidationMessage: string | null;
  isUnlocked: boolean;
}

/** Read-only state for one campaign level card in the setup hub. */
export interface CampaignLevelCardView {
  id: string;
  levelNumber: number;
  label: string;
  status: "locked" | "unlocked" | "completed";
  statusLabel: string;
  canStart: boolean;
  preview: BoardSnapshot | null;
}

/** Campaign level-select state rendered by the setup hub. */
export interface CampaignViewState {
  levels: readonly CampaignLevelCardView[];
  loaded: boolean;
  notice: string | null;
  progressLabel: string;
}

/** DOM command-shell callbacks that submit user intent back to `FrontendGameApp`. */
export interface CommandShellCallbacks {
  togglePause(): void;
  chooseGameSpeed(speed: GameSpeedMultiplier): void;
  toggleSound(): void;
  resetRun(): void;
  retryRun(): void;
  startNextCampaignLevel(): void;
  returnToCampaignLevelSelect(): void;
  returnToMainMenu(): void;
  buildSelectedTower(): void;
  upgradeSelectedTower(): void;
  sellSelectedTower(): void;
  convertSelectedWall(targetTowerType: RegularTowerTypeId): void;
  chooseTowerTargetMode(mode: TowerTargetMode): void;
  chooseTowerType(towerType: TowerTypeId): void;
}

/** DOM setup-hub callbacks that submit pre-run intent back to `FrontendGameApp`. */
export interface SetupHubCallbacks {
  startRun(): void;
  startCampaignLevel(levelId: string): void;
  editCampaignLevel(levelId: string): void;
  chooseMapShape(shape: MapGenerationSettings["shape"]): void;
  changeSetupRadius(delta: number): void;
  chooseSetupMode(mode: SetupMode): void;
  cycleAuthoredMap(delta: number): void;
  chooseEditorTool(tool: EditorTool): void;
  copyCurrentMapJson(): void;
  importMapJson(): void;
  saveCurrentCampaignMap(): void;
  saveCurrentMapToProject(): void;
  deleteSelectedProjectMap(): void;
  refreshSetupLayout(): void;
}

/** Command sections exposed by the gameplay DOM shell. */
export type CommandShellSection = "build" | "target" | "intel";

/** Coarse frontend screen used to separate pre-run setup from gameplay UI. */
export type FrontendScreen = "setup" | "gameplay";

/** Source that created the active run controller. */
export type ActiveRunSource = "setup" | "campaign";

/** Read-only browser state exposed through the test bridge during Playwright runs. */
export interface FrontendGameAppTestState {
  snapshot: RunSnapshot;
  paused: boolean;
  gameSpeed: GameSpeedMultiplier;
  soundMuted: boolean;
  screen: FrontendScreen;
  selectedTileId: TileId | null;
  latestNotice: string;
  setup: SetupViewState;
  campaign: CampaignViewState;
}

/** Complete state needed to redraw the DOM command shell from one render pass. */
export interface CommandShellRenderState {
  snapshot: RunSnapshot;
  paused: boolean;
  gameSpeed: GameSpeedMultiplier;
  soundMuted: boolean;
  selectedTile: BoardTileSnapshot | undefined;
  selectedTower: TowerCatalogEntrySnapshot | undefined;
  placedTower: RunSnapshot["towers"][number] | undefined;
  selectedTowerType: TowerTypeId;
  latestNotice: string;
  setup: SetupViewState;
  campaign?: CampaignViewState;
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
  targetTowerType?: RegularTowerTypeId;
}

/** Presentation-ready tower catalog entry for build trays and build dialogs. */
export interface CommandShellTowerCard {
  towerType: TowerTypeId;
  attackKind: TowerCatalogEntrySnapshot["attackKind"];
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
  campaignMapWriteAvailable: boolean;
  editorSourceLabel: string;
  isEditingCampaignMap: boolean;
  activeEditorTool: EditorTool;
  validationMessage: string | null;
}

/** End-of-run action ids exposed by the terminal run overlay. */
export type EndRunActionId = "next-level" | "try-again" | "level-select" | "main-menu";

/** Presentation state for one terminal-run overlay action. */
export interface EndRunActionView {
  id: EndRunActionId;
  label: string;
  variant: "primary" | "secondary";
}

/** Presentation state for the win/loss overlay menu. */
export interface EndRunOverlayView {
  title: string;
  message: string;
  actions: readonly EndRunActionView[];
}

/** Presentation-ready model consumed by the DOM renderer. */
export interface CommandShellViewModel {
  status: {
    runStatus: string;
    pausedLabel: string;
    gameSpeed: GameSpeedMultiplier;
    money: string;
    lives: string;
    wave: string;
    waveProgress: string;
    nextWave: string;
    campaignLevel: string | null;
    notice: string;
    pauseEnabled: boolean;
    soundMuted: boolean;
    soundLabel: string;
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
  setup: CommandShellSetupModel;
  endRunOverlay: EndRunOverlayView | null;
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
