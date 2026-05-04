/**
 * Browser starter for EDHB's Pixi-only canvas surface.
 *
 * Rendering and controls are snapshot-driven: this file creates a Pixi
 * `Application`, draws the board from `RunSnapshot` values, and sends user
 * intent back through `RunController.enqueueCommand`. The HUD is also inside
 * Pixi, using `@pixi/ui` buttons and progress components instead of visible DOM
 * controls.
 *
 * Read this file as browser glue rather than gameplay logic. Backend state is
 * never mutated here. Tile clicks only select board cells, HUD buttons enqueue
 * public commands, and every redraw is rebuilt from the latest copy-safe
 * snapshot.
 */

import { FancyButton, ProgressBar } from "@pixi/ui";
import { Application, Container, Graphics, Text } from "pixi.js";
import {
  DEFAULT_AUTHORED_MAPS,
  DEFAULT_MAP_GENERATION_SETTINGS,
  FIXED_DT,
  MAP_RADIUS_LIMITS,
  RunController,
  createGameState,
  createGameStateFromAuthoredMap,
  parseAuthoredMapJson,
  stringifyAuthoredMapDefinition,
  validateAuthoredMapCatalog,
  validateAuthoredMapDefinition
} from "../index.js";
import type {
  AuthoredMapDefinition,
  AuthoredMapTileDefinition,
  BoardTileSnapshot,
  HexCoord,
  MapGenerationSettings,
  MapShape,
  RunSnapshot,
  SimulationNotice,
  SimulationNoticeCode,
  TileId,
  TowerCatalogEntrySnapshot,
  TowerTypeId,
  Vec2
} from "../index.js";
import { drawHex, findNearestHexCoordAtPoint, findTileAtPoint, toScreen, type BoardLayout } from "./lib.js";

// Pixi colors are numeric RGB values. Keeping semantic roles together lets the
// starter evolve its HUD styling without mixing palette edits into gameplay code.
const COLORS = {
  field: 0x11140f,
  panel: 0x18202f,
  panelMuted: 0x101820,
  panelWarm: 0x2b281d,
  grid: 0x586251,
  gridMuted: 0x343d34,
  path: 0x60a5fa,
  command: 0x2dd4bf,
  commandHover: 0x5eead4,
  commandPressed: 0x14b8a6,
  threat: 0xf43f5e,
  projectile: 0xf59e0b,
  text: 0xf8fafc,
  textMuted: 0x94a3b8,
  tile: 0x222a20,
  tileBuildable: 0x263226,
  tileBlocked: 0x43513f,
  entrance: 0x2dd4bf,
  goal: 0xf59e0b,
  disabled: 0x3a4651
} as const;

// The backend emits stable notice codes. Canvas HUD copy belongs here so the
// simulation state remains machine-readable.
const NOTICE_TEXT: Record<SimulationNoticeCode, string> = {
  buildRejectedNoPath: "Build rejected: path would be blocked.",
  buildRejectedOccupiedTile: "Build rejected: enemy occupies that tile.",
  buildRejectedInvalidTile: "Build rejected: tile does not exist.",
  buildRejectedTileUnavailable: "Build rejected: tile is unavailable.",
  buildRejectedInsufficientMoney: "Build rejected: not enough money.",
  runAlreadyStarted: "Run has already started.",
  sellRejectedInvalidTile: "Sell rejected: tile does not exist.",
  sellRejectedNoTower: "Sell rejected: no tower on that tile.",
  sellRejectedRunTerminal: "Sell rejected: run is already complete.",
  upgradeRejectedInvalidTower: "Upgrade rejected: tower does not exist.",
  upgradeRejectedMaxLevel: "Upgrade rejected: tower is already max level.",
  upgradeRejectedInsufficientMoney: "Upgrade rejected: not enough money.",
  upgradeRejectedRunTerminal: "Upgrade rejected: run is already complete."
};

// Frame catch-up is a browser-loop safeguard. The simulation still advances in
// fixed steps so identical commands produce deterministic snapshots.
const MAX_FRAME_CATCHUP_SECONDS = 0.25;
const CONTROL_BUTTON_WIDTH = 92;
const BUILD_BUTTON_WIDTH = 156;
const TOWER_ACTION_BUTTON_WIDTH = 128;
const TOWER_PICKER_BUTTON_WIDTH = 58;
const SETUP_SHAPE_BUTTON_WIDTH = 78;
const SETUP_RADIUS_BUTTON_WIDTH = 42;
const SETUP_MODE_BUTTON_WIDTH = 84;
const SETUP_SMALL_BUTTON_WIDTH = 84;
const EDITOR_TOOL_BUTTON_WIDTH = 82;
const BUTTON_HEIGHT = 36;
const BUTTON_GAP = 8;
const TOWER_PICKER_Y_OFFSET = 104;
const TOWER_STAT_GRID_GAP = 18;
const COMPACT_TOWER_STAT_GRID_GAP = 10;
const COMPACT_TOWER_STAT_GRID_COLUMNS = 2;
const COMPACT_TOWER_STAT_GRID_ROW_GAP = 17;
const HUD_MARGIN = 16;
const HUD_CONTENT_PADDING = 16;
const HUD_PANEL_GAP = 12;
const PANEL_RADIUS = 8;
const PROGRESS_HEIGHT = 14;
const PROJECT_AUTHORED_MAPS_API_BASE = "/__edhb/authored-maps";
const PROJECT_AUTHORED_MAPS_INDEX_URL = "/authored-maps/index.json";
const PROJECT_AUTHORED_MAPS_ROUTE = "/authored-maps/";

/** Rectangular screen-space area that should consume pointer input before board selection. */
interface HudHitArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Responsive HUD measurements shared by layout, drawing, and hit testing. */
interface HudMetrics {
  width: number;
  height: number;
  isCompact: boolean;
  isNarrowDesktop: boolean;
  topPanel: HudHitArea;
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
type SetupMode = "generated" | "authored" | "edit";

/** Core authored-map editing tools available in the Pixi setup panel. */
type EditorTool = "add" | "erase" | "entrance" | "goal" | "buildable";

/** Current setup selection that can be turned into a fresh `GameState`. */
type SetupSelection =
  | {
      kind: "generated";
      settings: MapGenerationSettings;
    }
  | {
      kind: "authored";
      definition: AuthoredMapDefinition;
    };

/** Static index entry for one checked-in project-authored map JSON file. */
interface ProjectAuthoredMapIndexEntry {
  id: string;
  label: string;
  file: string;
}

/** Static project-authored map index served from `assets/authored-maps/`. */
interface ProjectAuthoredMapIndex {
  maps: ProjectAuthoredMapIndexEntry[];
}

/** Response returned by the local Vite API after saving one map file. */
interface ProjectAuthoredMapSaveResponse {
  map: AuthoredMapDefinition;
  entry: ProjectAuthoredMapIndexEntry;
  maps: ProjectAuthoredMapIndexEntry[];
}

/** Response returned by the local Vite API after deleting one map file. */
interface ProjectAuthoredMapDeleteResponse {
  deletedId: string;
  maps: ProjectAuthoredMapIndexEntry[];
}

type ProjectAuthoredMapSaveApiResult =
  | {
      kind: "saved";
      response: ProjectAuthoredMapSaveResponse;
    }
  | {
      kind: "conflict";
      message: string;
    };

const stageHost = getRequiredElement<HTMLDivElement>("stage-host");
const app = new Application();

// Pixi's async initialization owns renderer creation and keeps the canvas sized
// to the single stage host element from `index.html`.
await app.init({
  resizeTo: stageHost,
  backgroundColor: COLORS.field,
  antialias: true,
  autoDensity: true,
  resolution: Math.min(window.devicePixelRatio, 2)
});

stageHost.appendChild(app.canvas);
app.canvas.setAttribute("aria-label", "EDHB canvas game surface");

const boardLayer = new Graphics();
const pathLayer = new Graphics();
const rangeLayer = new Graphics();
const selectionLayer = new Graphics();
const entityLayer = new Graphics();
const hudPanelLayer = new Graphics();
const hudTextLayer = new Container();
const hudControlLayer = new Container();

// Later layers draw over earlier ones. HUD layers are last so controls remain
// visible and can reserve click areas over the tactical board.
app.stage.addChild(boardLayer, pathLayer, rangeLayer, selectionLayer, entityLayer, hudPanelLayer, hudTextLayer, hudControlLayer);

const startButton = createHudButton("Start", CONTROL_BUTTON_WIDTH, startRun);
const pauseButton = createHudButton("Pause", CONTROL_BUTTON_WIDTH, togglePause);
const resetButton = createHudButton("Reset", CONTROL_BUTTON_WIDTH, resetRun);
const buildButton = createHudButton("Build Tower", BUILD_BUTTON_WIDTH, buildSelectedTower);
const upgradeButton = createHudButton("Upgrade", TOWER_ACTION_BUTTON_WIDTH, upgradeSelectedTower);
const sellButton = createHudButton("Sell +0", TOWER_ACTION_BUTTON_WIDTH, sellSelectedTower);
const basicTowerButton = createHudButton("Basic", TOWER_PICKER_BUTTON_WIDTH, () => chooseTowerType("basic"));
const laserTowerButton = createHudButton("Laser", TOWER_PICKER_BUTTON_WIDTH, () => chooseTowerType("laser"));
const missileTowerButton = createHudButton("Missile", TOWER_PICKER_BUTTON_WIDTH, () => chooseTowerType("missile"));
const boostTowerButton = createHudButton("Boost", TOWER_PICKER_BUTTON_WIDTH, () => chooseTowerType("boost"));
const squareMapButton = createHudButton("Square", SETUP_SHAPE_BUTTON_WIDTH, () => chooseMapShape("square"));
const hexagonMapButton = createHudButton("Hex", SETUP_SHAPE_BUTTON_WIDTH, () => chooseMapShape("hexagon"));
const spiralMapButton = createHudButton("Spiral", SETUP_SHAPE_BUTTON_WIDTH, () => chooseMapShape("spiral"));
const radiusDownButton = createHudButton("-", SETUP_RADIUS_BUTTON_WIDTH, () => changeSetupRadius(-1));
const radiusUpButton = createHudButton("+", SETUP_RADIUS_BUTTON_WIDTH, () => changeSetupRadius(1));
const generatedModeButton = createHudButton("Generated", SETUP_MODE_BUTTON_WIDTH, () => chooseSetupMode("generated"));
const authoredModeButton = createHudButton("Authored", SETUP_MODE_BUTTON_WIDTH, () => chooseSetupMode("authored"));
const editModeButton = createHudButton("Edit", SETUP_MODE_BUTTON_WIDTH, () => chooseSetupMode("edit"));
const previousAuthoredMapButton = createHudButton("Prev", SETUP_SMALL_BUTTON_WIDTH, () => cycleAuthoredMap(-1));
const nextAuthoredMapButton = createHudButton("Next", SETUP_SMALL_BUTTON_WIDTH, () => cycleAuthoredMap(1));
const addTileToolButton = createHudButton("Add", EDITOR_TOOL_BUTTON_WIDTH, () => chooseEditorTool("add"));
const eraseTileToolButton = createHudButton("Erase", EDITOR_TOOL_BUTTON_WIDTH, () => chooseEditorTool("erase"));
const entranceToolButton = createHudButton("Entry", EDITOR_TOOL_BUTTON_WIDTH, () => chooseEditorTool("entrance"));
const goalToolButton = createHudButton("Goal", EDITOR_TOOL_BUTTON_WIDTH, () => chooseEditorTool("goal"));
const buildableToolButton = createHudButton("Build", EDITOR_TOOL_BUTTON_WIDTH, () => chooseEditorTool("buildable"));
const copyMapJsonButton = createHudButton("Copy JSON", TOWER_ACTION_BUTTON_WIDTH, copyCurrentMapJson);
const importMapJsonButton = createHudButton("Import", TOWER_ACTION_BUTTON_WIDTH, importMapJson);
const saveProjectMapButton = createHudButton("Save to Project", TOWER_ACTION_BUTTON_WIDTH, saveCurrentMapToProject);
const deleteProjectMapButton = createHudButton("Delete", TOWER_ACTION_BUTTON_WIDTH, deleteSelectedProjectMap);
const waveProgressBar = createProgressBar();

hudControlLayer.addChild(
  startButton,
  pauseButton,
  resetButton,
  buildButton,
  upgradeButton,
  sellButton,
  basicTowerButton,
  laserTowerButton,
  missileTowerButton,
  boostTowerButton,
  squareMapButton,
  hexagonMapButton,
  spiralMapButton,
  radiusDownButton,
  radiusUpButton,
  generatedModeButton,
  authoredModeButton,
  editModeButton,
  previousAuthoredMapButton,
  nextAuthoredMapButton,
  addTileToolButton,
  eraseTileToolButton,
  entranceToolButton,
  goalToolButton,
  buildableToolButton,
  copyMapJsonButton,
  importMapJsonButton,
  saveProjectMapButton,
  deleteProjectMapButton,
  waveProgressBar
);

// The controller is the only mutable gameplay object. Remaining state here is
// presentation state needed to render the latest snapshot and selected tile.
let setupMode: SetupMode = "generated";
let setupSettings: MapGenerationSettings = { ...DEFAULT_MAP_GENERATION_SETTINGS };
let projectAuthoredMaps: readonly AuthoredMapDefinition[] | null = null;
let projectMapWriteAvailable = false;
let sessionAuthoredMaps: AuthoredMapDefinition[] = [];
let selectedAuthoredMapId = DEFAULT_AUTHORED_MAPS[0]?.id ?? "";
let editorDraft = createEditableMapDraft(DEFAULT_AUTHORED_MAPS[0] ?? createFallbackAuthoredMap());
let editorTool: EditorTool = "add";
let lockedSelection: SetupSelection = { kind: "generated", settings: { ...DEFAULT_MAP_GENERATION_SETTINGS } };
let settingsLocked = false;
let controller = new RunController(createGameState(setupSettings));
let snapshot = controller.getSnapshot();
let selectedTileId: TileId | null = null;
let paused = false;
let accumulator = 0;
let latestNotice = "Ready";
let setupValidationMessage: string | null = null;
let latestLayout = buildLayout(snapshot);
let hudHitAreas: HudHitArea[] = [];
let selectedTowerType: TowerTypeId = "basic";

app.canvas.addEventListener("pointerdown", (event) => {
  const point = getCanvasPoint(event);

  if (isPointInsideHud(point)) {
    return;
  }

  if (isSetupUnlocked() && setupMode === "edit") {
    applyEditorToolAtPoint(point);
    return;
  }

  selectTileAtPoint(point);
});

window.addEventListener("resize", () => {
  render();
});

app.ticker.add((ticker) => {
  if (paused || !shouldAutoAdvance(snapshot)) {
    return;
  }

  accumulator = Math.min(accumulator + ticker.deltaMS / 1000, MAX_FRAME_CATCHUP_SECONDS);

  while (accumulator >= FIXED_DT) {
    controller.tick(FIXED_DT);
    accumulator -= FIXED_DT;
  }

  snapshot = controller.getSnapshot();
  render();
});

await loadProjectAuthoredMapData();
render();

/**
 * Returns a required DOM element with a narrower static type.
 *
 * The Pixi surface still needs one host element in the HTML document. This
 * helper keeps startup failure explicit if the entry markup changes.
 */
function getRequiredElement<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);

  if (!element) {
    throw new Error(`Missing required element #${id}.`);
  }

  return element as T;
}

/**
 * Applies one public command and advances a single deterministic tick.
 *
 * Direct user actions call this so buttons visibly affect the board while still
 * using the same command queue as tests and headless callers.
 */
function enqueueAndStep(command: Parameters<RunController["enqueueCommand"]>[0]): void {
  controller.enqueueCommand(command);
  controller.tick(FIXED_DT);
  accumulator = 0;
  snapshot = controller.getSnapshot();
  render();
}

/**
 * Starts the authored wave sequence through the public command boundary.
 *
 * The button is disabled once the run leaves setup, but this guard keeps the
 * handler safe if it is called while disabled by an external event.
 */
function startRun(): void {
  if (snapshot.status !== "ready") {
    return;
  }

  const selection = readCurrentSetupSelection();

  if (!selection) {
    return;
  }

  if (!settingsLocked) {
    lockedSelection = selection;
    settingsLocked = true;
    controller = new RunController(createGameStateForSelection(lockedSelection));
    snapshot = controller.getSnapshot();
  }

  enqueueAndStep({ type: "startRun", commandId: `run-${snapshot.tick}` });
}

/**
 * Toggles browser-side pause without changing backend run status.
 *
 * Pausing stops automatic ticking only. Build, start, and reset actions can
 * still advance or replace the controller explicitly.
 */
function togglePause(): void {
  paused = !paused;
  render();
}

/**
 * Replaces the current run controller with a fresh default run.
 *
 * Resetting this way preserves backend defaults and avoids hand-editing fields
 * that belong to the simulation state.
 */
function resetRun(): void {
  const selection = settingsLocked ? lockedSelection : readCurrentSetupSelection();

  if (!selection) {
    return;
  }

  controller = new RunController(createGameStateForSelection(selection));
  snapshot = controller.getSnapshot();
  selectedTileId = null;
  paused = false;
  accumulator = 0;
  render();
}

/**
 * Selects a generated map shape while the setup controls are still unlocked.
 *
 * Spiral maps require a larger minimum radius, so switching shapes clamps the
 * existing radius to the new shape's supported range before rebuilding preview
 * state.
 */
function chooseMapShape(shape: MapShape): void {
  if (!isSetupUnlocked()) {
    return;
  }

  setupMode = "generated";
  const limits = MAP_RADIUS_LIMITS[shape];
  setupSettings = {
    shape,
    radius: Math.max(limits.min, Math.min(setupSettings.radius, limits.max))
  };
  rebuildSetupPreview();
}

/**
 * Changes the generated map radius during unlocked setup.
 *
 * The limits are shape-specific: square and hexagon start at radius 2, while
 * spiral starts at radius 4 so the generated map has enough room to play.
 */
function changeSetupRadius(delta: number): void {
  if (!isSetupUnlocked()) {
    return;
  }

  const limits = MAP_RADIUS_LIMITS[setupSettings.shape];
  const nextRadius = Math.max(limits.min, Math.min(setupSettings.radius + delta, limits.max));

  if (nextRadius === setupSettings.radius) {
    return;
  }

  setupSettings = {
    ...setupSettings,
    radius: nextRadius
  };
  rebuildSetupPreview();
}

/**
 * Recreates the preview run after setup settings change.
 *
 * Replacing the controller keeps frontend setup on the same public state
 * factories used by tests instead of mutating `GameState` by hand.
 */
function rebuildSetupPreview(): void {
  const selection = readCurrentSetupSelection();

  if (!selection) {
    render();
    return;
  }

  controller = new RunController(createGameStateForSelection(selection));
  snapshot = controller.getSnapshot();
  selectedTileId = null;
  paused = false;
  accumulator = 0;
  latestNotice = "Ready";
  render();
}

/** Switches between generated, catalog-authored, and editor setup panels. */
function chooseSetupMode(mode: SetupMode): void {
  if (!isSetupUnlocked()) {
    return;
  }

  setupMode = mode;
  rebuildSetupPreview();
}

/** Selects the next or previous authored map in the combined built-in/session catalog. */
function cycleAuthoredMap(delta: number): void {
  if (!isSetupUnlocked()) {
    return;
  }

  const catalog = getAuthoredCatalog();
  const currentIndex = Math.max(0, catalog.findIndex((definition) => definition.id === selectedAuthoredMapId));
  const nextIndex = (currentIndex + delta + catalog.length) % catalog.length;
  const nextDefinition = catalog[nextIndex];

  if (!nextDefinition) {
    return;
  }

  setupMode = "authored";
  selectedAuthoredMapId = nextDefinition.id;
  rebuildSetupPreview();
}

/** Chooses which editor command a board click should apply. */
function chooseEditorTool(tool: EditorTool): void {
  if (!isSetupUnlocked()) {
    return;
  }

  setupMode = "edit";
  editorTool = tool;
  latestNotice = `Editor tool: ${formatEditorTool(tool)}`;
  render();
}

/** Copies the selected authored or edited map JSON using clipboard or prompt fallback. */
async function copyCurrentMapJson(): Promise<void> {
  if (!isSetupUnlocked()) {
    return;
  }

  const definition = getCurrentAuthoredDefinitionForJson();

  if (!definition) {
    latestNotice = "Choose Authored or Edit mode before copying map JSON.";
    render();
    return;
  }

  let json: string;

  try {
    json = stringifyAuthoredMapDefinition(definition);
  } catch (error) {
    latestNotice = formatSetupError(error);
    render();
    return;
  }

  try {
    await navigator.clipboard.writeText(json);
    latestNotice = `Copied ${definition.label} JSON.`;
  } catch {
    window.prompt("Copy authored map JSON", json);
    latestNotice = `Copy prompt opened for ${definition.label}.`;
  }

  render();
}

/** Imports pasted authored-map JSON into the current browser session catalog. */
function importMapJson(): void {
  if (!isSetupUnlocked()) {
    return;
  }

  const json = window.prompt("Paste authored map JSON");

  if (!json) {
    latestNotice = "Import canceled.";
    render();
    return;
  }

  try {
    const parsed = parseAuthoredMapJson(json);
    const imported = makeSessionMapIdUnique(parsed);
    sessionAuthoredMaps = [...sessionAuthoredMaps, imported];
    selectedAuthoredMapId = imported.id;
    setupMode = "authored";
    latestNotice = `Imported ${imported.label}.`;
    rebuildSetupPreview();
  } catch (error) {
    latestNotice = formatSetupError(error);
    render();
  }
}

/** Saves the selected or edited authored map into the local repo-backed project catalog. */
async function saveCurrentMapToProject(): Promise<void> {
  if (!isSetupUnlocked()) {
    return;
  }

  if (!projectMapWriteAvailable) {
    latestNotice = "Project save is available only through npm run dev.";
    render();
    return;
  }

  const definition = getCurrentAuthoredDefinitionForJson();

  if (!definition) {
    latestNotice = "Choose Authored or Edit mode before saving a project map.";
    render();
    return;
  }

  let validatedDefinition: AuthoredMapDefinition;

  try {
    validatedDefinition = validateAuthoredMapDefinition(definition);
  } catch (error) {
    latestNotice = formatSetupError(error);
    render();
    return;
  }

  const name = window.prompt("Save to Project map name", validatedDefinition.label);

  if (!name?.trim()) {
    latestNotice = "Project save canceled.";
    render();
    return;
  }

  try {
    let result = await requestProjectAuthoredMapSave(name, validatedDefinition, false);

    if (result.kind === "conflict") {
      const shouldOverwrite = window.confirm(`${result.message} Overwrite it?`);

      if (!shouldOverwrite) {
        latestNotice = "Project save canceled.";
        render();
        return;
      }

      result = await requestProjectAuthoredMapSave(name, validatedDefinition, true);
    }

    if (result.kind === "conflict") {
      throw new Error(result.message);
    }

    projectAuthoredMaps = upsertAuthoredMap(projectAuthoredMaps ?? [], result.response.map);
    sessionAuthoredMaps = sessionAuthoredMaps.filter((map) => map.id !== result.response.map.id);
    selectedAuthoredMapId = result.response.map.id;
    setupMode = "authored";
    latestNotice = `Saved ${result.response.map.label} to project.`;
    rebuildSetupPreview();
  } catch (error) {
    latestNotice = formatSetupError(error);
    render();
  }
}

/** Deletes the selected project-authored map from the repo-backed catalog. */
async function deleteSelectedProjectMap(): Promise<void> {
  if (!isSetupUnlocked()) {
    return;
  }

  if (!projectMapWriteAvailable) {
    latestNotice = "Project delete is available only through npm run dev.";
    render();
    return;
  }

  const selected = getSelectedAuthoredMap();

  if (!selected || !isProjectAuthoredMap(selected)) {
    latestNotice = "Choose a project-authored map before deleting.";
    render();
    return;
  }

  if (!window.confirm(`Delete "${selected.label}" from the project?`)) {
    latestNotice = "Project delete canceled.";
    render();
    return;
  }

  try {
    const response = await fetch(`${PROJECT_AUTHORED_MAPS_API_BASE}/${encodeURIComponent(selected.id)}`, {
      method: "DELETE"
    });

    if (!response.ok) {
      throw new Error(await readProjectApiError(response));
    }

    const deleted = parseProjectAuthoredMapDeleteResponse(await response.json());
    projectAuthoredMaps = (projectAuthoredMaps ?? []).filter((map) => map.id !== deleted.deletedId);

    const nextMap = getAuthoredCatalog()[0];

    if (nextMap) {
      selectedAuthoredMapId = nextMap.id;
      setupMode = "authored";
    } else {
      selectedAuthoredMapId = "";
      editorDraft = createEditableMapDraft(selected);
      setupMode = "edit";
    }

    latestNotice = `Deleted ${selected.label} from project.`;
    rebuildSetupPreview();
  } catch (error) {
    latestNotice = formatSetupError(error);
    render();
  }
}

/** Returns the authored map definition currently eligible for JSON export. */
function getCurrentAuthoredDefinitionForJson(): AuthoredMapDefinition | null {
  if (setupMode === "authored") {
    return getSelectedAuthoredMap() ?? null;
  }

  if (setupMode === "edit") {
    return editorDraft;
  }

  return null;
}

/**
 * Builds the selected tower type on the selected tile when the HUD state allows it.
 *
 * The command still goes through backend validation. If the backend rejects the
 * build, the latest structured notice is rendered in the HUD.
 */
function buildSelectedTower(): void {
  const selectedTile = getSelectedTile();
  const tower = getSelectedTowerCatalogEntry();

  if (!selectedTile || !tower || !canBuildOnTile(selectedTile, tower)) {
    return;
  }

  enqueueAndStep({
    type: "buildTower",
    tileId: selectedTile.id,
    towerType: tower.towerType,
    commandId: `build-${selectedTile.id}-${snapshot.tick}`
  });
}

/**
 * Sells the selected placed tower when the occupied-tile panel allows it.
 *
 * The refund amount is owned by the backend and shown through `TowerSnapshot`;
 * the frontend only submits intent through the public command boundary.
 */
function sellSelectedTower(): void {
  const placedTower = getSelectedPlacedTower();

  if (!placedTower || !canSellPlacedTower()) {
    return;
  }

  enqueueAndStep({
    type: "sellTower",
    tileId: placedTower.tileId,
    commandId: `sell-${placedTower.tileId}-${snapshot.tick}`
  });
}

/**
 * Upgrades the selected placed tower when the occupied-tower panel allows it.
 *
 * Upgrade commands target the stable tower id from `TowerSnapshot`, while tile
 * selection remains only a frontend convenience for finding that tower.
 */
function upgradeSelectedTower(): void {
  const placedTower = getSelectedPlacedTower();

  if (!placedTower || !canUpgradePlacedTower(placedTower)) {
    return;
  }

  enqueueAndStep({
    type: "upgradeTower",
    towerId: placedTower.id,
    commandId: `upgrade-${placedTower.id}-${snapshot.tick}`
  });
}

/**
 * Returns whether the browser loop should advance the backend automatically.
 *
 * Static ready or terminal states do not need to accumulate ticks unless active
 * entities or projectiles still need to clear from the board.
 */
function shouldAutoAdvance(currentSnapshot: RunSnapshot): boolean {
  return (
    currentSnapshot.status === "running" ||
    currentSnapshot.enemies.length > 0 ||
    currentSnapshot.projectiles.length > 0 ||
    currentSnapshot.combatEffects.length > 0
  );
}

/** Selects which tower catalog entry subsequent build commands should request. */
function chooseTowerType(towerType: TowerTypeId): void {
  selectedTowerType = towerType;
  render();
}

/** Converts the active setup panel into a valid run-start selection. */
function readCurrentSetupSelection(): SetupSelection | null {
  try {
    if (setupMode === "generated") {
      setupValidationMessage = null;
      return { kind: "generated", settings: { ...setupSettings } };
    }

    if (setupMode === "authored") {
      const definition = getSelectedAuthoredMap();

      if (!definition) {
        throw new Error("No authored map is selected.");
      }

      setupValidationMessage = null;
      return { kind: "authored", definition: validateAuthoredMapDefinition(definition) };
    }

    const validatedDraft = validateAuthoredMapDefinition(editorDraft);
    setupValidationMessage = null;
    return { kind: "authored", definition: validatedDraft };
  } catch (error) {
    setupValidationMessage = formatSetupError(error);
    latestNotice = setupValidationMessage;
    return null;
  }
}

/** Creates a mutable state from the active setup source without exposing internals. */
function createGameStateForSelection(selection: SetupSelection): ReturnType<typeof createGameState> {
  if (selection.kind === "generated") {
    return createGameState(selection.settings);
  }

  return createGameStateFromAuthoredMap(selection.definition);
}

/** Loads checked-in project maps and local dev save/delete capability before first render. */
async function loadProjectAuthoredMapData(): Promise<void> {
  const loadedProjectCatalog = await loadProjectAuthoredMaps();
  await loadProjectAuthoredMapCapabilities();

  if (loadedProjectCatalog) {
    latestNotice = projectMapWriteAvailable
      ? "Loaded project-authored maps."
      : "Loaded project-authored maps. Save/delete requires npm run dev.";
  }
}

/** Loads the static project-authored map JSON catalog served from `assets/`. */
async function loadProjectAuthoredMaps(): Promise<boolean> {
  try {
    const indexResponse = await fetch(PROJECT_AUTHORED_MAPS_INDEX_URL, { cache: "no-store" });

    if (indexResponse.status === 404) {
      projectAuthoredMaps = null;
      return false;
    }

    if (!indexResponse.ok) {
      throw new Error(`Project map index failed with HTTP ${indexResponse.status}.`);
    }

    const index = parseProjectAuthoredMapIndex(await indexResponse.json());
    const definitions: AuthoredMapDefinition[] = [];

    for (const entry of index.maps) {
      const mapResponse = await fetch(`${PROJECT_AUTHORED_MAPS_ROUTE}${entry.file}`, { cache: "no-store" });

      if (!mapResponse.ok) {
        throw new Error(`Project map "${entry.file}" failed with HTTP ${mapResponse.status}.`);
      }

      const definition = validateAuthoredMapDefinition((await mapResponse.json()) as AuthoredMapDefinition);

      if (definition.id !== entry.id) {
        throw new Error(`Project map "${entry.file}" has id "${definition.id}" but index expects "${entry.id}".`);
      }

      definitions.push(definition);
    }

    projectAuthoredMaps = validateAuthoredMapCatalog(definitions);
    selectFirstAvailableAuthoredMapIfNeeded();
    return true;
  } catch (error) {
    projectAuthoredMaps = null;
    latestNotice = `Project maps unavailable: ${formatSetupError(error)}`;
    return false;
  }
}

/** Detects whether the current page was served by the local writable Vite dev API. */
async function loadProjectAuthoredMapCapabilities(): Promise<void> {
  try {
    const response = await fetch(`${PROJECT_AUTHORED_MAPS_API_BASE}/capabilities`, { cache: "no-store" });

    if (!response.ok) {
      projectMapWriteAvailable = false;
      return;
    }

    const capabilities = await response.json();
    projectMapWriteAvailable = isRecord(capabilities) && capabilities.writable === true;
  } catch {
    projectMapWriteAvailable = false;
  }
}

/** Sends one save request to the local dev API and handles duplicate-name conflicts. */
async function requestProjectAuthoredMapSave(
  name: string,
  definition: AuthoredMapDefinition,
  overwrite: boolean
): Promise<ProjectAuthoredMapSaveApiResult> {
  const response = await fetch(PROJECT_AUTHORED_MAPS_API_BASE, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      name,
      definition,
      overwrite
    })
  });

  if (response.status === 409) {
    return {
      kind: "conflict",
      message: await readProjectApiError(response)
    };
  }

  if (!response.ok) {
    throw new Error(await readProjectApiError(response));
  }

  return {
    kind: "saved",
    response: parseProjectAuthoredMapSaveResponse(await response.json())
  };
}

/** Returns the project maps when available, otherwise the bundled fallback defaults. */
function getBaseAuthoredCatalog(): readonly AuthoredMapDefinition[] {
  return projectAuthoredMaps ?? DEFAULT_AUTHORED_MAPS;
}

/** Returns the project, fallback, and imported authored maps visible in setup. */
function getAuthoredCatalog(): readonly AuthoredMapDefinition[] {
  return [...getBaseAuthoredCatalog(), ...sessionAuthoredMaps];
}

/** Returns the currently selected authored map from the combined catalog. */
function getSelectedAuthoredMap(): AuthoredMapDefinition | undefined {
  return getAuthoredCatalog().find((definition) => definition.id === selectedAuthoredMapId) ?? getAuthoredCatalog()[0];
}

/** Returns true only for map definitions loaded from the checked-in project catalog. */
function isProjectAuthoredMap(definition: AuthoredMapDefinition): boolean {
  return projectAuthoredMaps?.some((map) => map.id === definition.id) ?? false;
}

/** Labels where a visible authored-map catalog entry came from. */
function getAuthoredMapSourceLabel(definition: AuthoredMapDefinition): string {
  if (isProjectAuthoredMap(definition)) {
    return projectMapWriteAvailable ? "Project map" : "Project map read-only";
  }

  if (sessionAuthoredMaps.some((map) => map.id === definition.id)) {
    return "Session import";
  }

  return "Bundled fallback";
}

/** Keeps selection valid after the project catalog loads or a map is deleted. */
function selectFirstAvailableAuthoredMapIfNeeded(): void {
  if (getAuthoredCatalog().some((definition) => definition.id === selectedAuthoredMapId)) {
    return;
  }

  selectedAuthoredMapId = getAuthoredCatalog()[0]?.id ?? "";
}

/** Returns whether the pre-run map setup controls can still change settings. */
function isSetupUnlocked(): boolean {
  return !settingsLocked && snapshot.status === "ready";
}

/**
 * Redraws board, entities, selection, and the Pixi HUD from the latest snapshot.
 *
 * All visual state is derived here from `snapshot`, `selectedTileId`, and
 * `paused`, so no UI object owns authoritative gameplay truth.
 */
function render(): void {
  latestLayout = buildLayout(snapshot);
  drawBoard(snapshot, latestLayout);
  drawPath(snapshot, latestLayout);
  drawSelection(snapshot, latestLayout);
  drawEntities(snapshot, latestLayout);
  drawHud(snapshot);
}

/**
 * Builds a screen-space transform that keeps the board inside the non-HUD viewport.
 *
 * The HUD consumes top, side, and bottom regions. This layout uses the remaining
 * viewport so important tiles are not hidden under canvas controls.
 */
function buildLayout(currentSnapshot: RunSnapshot): BoardLayout {
  const metrics = buildHudMetrics();
  const centers = currentSnapshot.board.tiles.map((tile) => tile.center);
  const tileRadius = currentSnapshot.board.tileRadius;
  const minX = Math.min(...centers.map((center) => center.x)) - tileRadius;
  const maxX = Math.max(...centers.map((center) => center.x)) + tileRadius;
  const minY = Math.min(...centers.map((center) => center.y)) - tileRadius;
  const maxY = Math.max(...centers.map((center) => center.y)) + tileRadius;
  const worldWidth = Math.max(maxX - minX, 1);
  const worldHeight = Math.max(maxY - minY, 1);
  const viewport = metrics.boardViewport;
  const padding = metrics.isCompact ? 18 : 30;
  const scale = Math.max(
    0.1,
    Math.min((viewport.width - padding * 2) / worldWidth, (viewport.height - padding * 2) / worldHeight)
  );
  const renderedWidth = worldWidth * scale;
  const renderedHeight = worldHeight * scale;

  return {
    offsetX: viewport.x + (viewport.width - renderedWidth) / 2 - minX * scale,
    offsetY: viewport.y + (viewport.height - renderedHeight) / 2 - minY * scale,
    scale,
    tileRadius: tileRadius * scale * 0.92
  };
}

/**
 * Draws board cells and path-aware tile outlines.
 *
 * The board snapshot already includes tile placement, buildability, occupancy,
 * and the current valid path, so this layer does not inspect backend internals.
 */
function drawBoard(currentSnapshot: RunSnapshot, layout: BoardLayout): void {
  const pathTiles = new Set(currentSnapshot.board.currentPath);

  boardLayer.clear();

  for (const tile of currentSnapshot.board.tiles) {
    const center = toScreen(tile.center, layout);
    const isEntrance = tile.id === currentSnapshot.board.entranceTileId;
    const isGoal = tile.id === currentSnapshot.board.goalTileId;
    const isPath = pathTiles.has(tile.id);
    const fillColor = chooseTileFill(tile, isEntrance, isGoal);
    const strokeColor = isPath ? COLORS.path : COLORS.grid;

    drawHex(boardLayer, center, layout.tileRadius, fillColor, strokeColor, isPath ? 0.96 : 0.78);
  }
}

/**
 * Draws the current route from tile ids in the public board snapshot.
 *
 * Path ids are looked up defensively so a future broken snapshot can still draw
 * the valid route portion instead of crashing the frontend.
 */
function drawPath(currentSnapshot: RunSnapshot, layout: BoardLayout): void {
  const tilesById = new Map(currentSnapshot.board.tiles.map((tile) => [tile.id, tile]));
  const routePoints: Vec2[] = [];

  pathLayer.clear();

  for (const tileId of currentSnapshot.board.currentPath) {
    const tile = tilesById.get(tileId);

    if (tile) {
      routePoints.push(toScreen(tile.center, layout));
    }
  }

  if (routePoints.length < 2) {
    return;
  }

  const firstPoint = routePoints[0];

  if (!firstPoint) {
    return;
  }

  pathLayer.moveTo(firstPoint.x, firstPoint.y);

  for (const point of routePoints.slice(1)) {
    pathLayer.lineTo(point.x, point.y);
  }

  pathLayer.stroke({ color: COLORS.path, alpha: 0.7, width: Math.max(3, layout.scale * 3) });
}

/**
 * Draws selected-tile feedback and the relevant tower range.
 *
 * Empty buildable tiles preview the selected catalog tower. Occupied tiles use
 * the placed tower snapshot so inspection shows the actual tower range.
 */
function drawSelection(currentSnapshot: RunSnapshot, layout: BoardLayout): void {
  const selectedTile = getSelectedTile();
  const tower = getSelectedTowerCatalogEntry();
  const placedTower = getSelectedPlacedTower();

  selectionLayer.clear();

  if (!selectedTile) {
    return;
  }

  const center = toScreen(selectedTile.center, layout);

  if (placedTower) {
    const rangeColor = placedTower.attackKind === "boost" ? COLORS.path : COLORS.command;

    selectionLayer
      .circle(center.x, center.y, placedTower.range * layout.scale)
      .stroke({ color: rangeColor, alpha: 0.2, width: Math.max(1, layout.scale * 1.25) });
  } else if (tower && selectedTile.buildable && !selectedTile.blocked) {
    selectionLayer
      .circle(center.x, center.y, tower.range * layout.scale)
      .stroke({ color: COLORS.command, alpha: 0.14, width: Math.max(1, layout.scale) });
  }

  drawHex(selectionLayer, center, layout.tileRadius * 1.04, COLORS.command, COLORS.text, 0.18);
}

/**
 * Draws towers, tower ranges, enemies, projectiles, and health bars.
 *
 * These shapes remain simple and snapshot-bound so richer art can replace them
 * later without changing simulation systems.
 */
function drawEntities(currentSnapshot: RunSnapshot, layout: BoardLayout): void {
  rangeLayer.clear();
  entityLayer.clear();

  for (const tower of currentSnapshot.towers) {
    const center = toScreen(tower.position, layout);
    const rangeColor = tower.attackKind === "boost" ? COLORS.path : COLORS.command;

    rangeLayer
      .circle(center.x, center.y, tower.range * layout.scale)
      .stroke({ color: rangeColor, alpha: tower.attackKind === "boost" ? 0.24 : 0.18, width: Math.max(1, layout.scale * 1.25) });

    drawTowerBody(entityLayer, tower.attackKind, center, layout.tileRadius);
  }

  for (const projectile of currentSnapshot.projectiles) {
    const previous = toScreen(projectile.previousPosition, layout);
    const current = toScreen(projectile.position, layout);
    const projectileColor = projectile.projectileType === "missile" ? COLORS.threat : COLORS.projectile;

    entityLayer
      .moveTo(previous.x, previous.y)
      .lineTo(current.x, current.y)
      .stroke({ color: projectileColor, alpha: 0.55, width: Math.max(2, layout.scale * 1.5) });
    entityLayer
      .circle(current.x, current.y, Math.max(3, projectile.radius * layout.scale))
      .fill({ color: projectileColor });
  }

  for (const effect of currentSnapshot.combatEffects) {
    drawCombatEffect(entityLayer, effect, layout);
  }

  for (const enemy of currentSnapshot.enemies) {
    const center = toScreen(enemy.position, layout);
    const radius = Math.max(7, enemy.radius * layout.scale);
    const healthRatio = Math.max(0, Math.min(enemy.hp / enemy.maxHp, 1));
    const barWidth = Math.max(18, layout.tileRadius * 0.8);
    const barX = center.x - barWidth / 2;
    const barY = center.y - radius - 8;

    entityLayer.circle(center.x, center.y, radius).fill({ color: COLORS.threat });
    entityLayer.circle(center.x, center.y, radius).stroke({ color: COLORS.text, alpha: 0.7, width: 1 });
    entityLayer.rect(barX, barY, barWidth, 3).fill({ color: COLORS.gridMuted });
    entityLayer.rect(barX, barY, barWidth * healthRatio, 3).fill({ color: COLORS.threat });
  }
}

/** Draws one placed tower with a simple shape tied to its attack behavior. */
function drawTowerBody(
  graphics: Graphics,
  attackKind: RunSnapshot["towers"][number]["attackKind"],
  center: Vec2,
  tileRadius: number
): void {
  const innerRadius = Math.max(6, tileRadius * 0.28);
  const outerRadius = Math.max(10, tileRadius * 0.42);

  if (attackKind === "laser") {
    graphics
      .poly([center.x, center.y - outerRadius, center.x + outerRadius, center.y, center.x, center.y + outerRadius, center.x - outerRadius, center.y])
      .fill({ color: COLORS.path, alpha: 0.96 })
      .stroke({ color: COLORS.text, alpha: 0.82, width: 1.5 });
    graphics.circle(center.x, center.y, innerRadius * 0.48).fill({ color: COLORS.text });
    return;
  }

  if (attackKind === "missile") {
    graphics
      .roundRect(center.x - outerRadius * 0.72, center.y - outerRadius * 0.72, outerRadius * 1.44, outerRadius * 1.44, 4)
      .fill({ color: COLORS.threat, alpha: 0.96 })
      .stroke({ color: COLORS.text, alpha: 0.82, width: 1.5 });
    graphics.circle(center.x, center.y, innerRadius * 0.52).fill({ color: COLORS.projectile });
    return;
  }

  if (attackKind === "boost") {
    graphics.circle(center.x, center.y, innerRadius).fill({ color: COLORS.path, alpha: 0.95 });
    graphics.circle(center.x, center.y, outerRadius).stroke({ color: COLORS.command, alpha: 0.9, width: 2 });
    graphics
      .moveTo(center.x - innerRadius * 0.72, center.y)
      .lineTo(center.x + innerRadius * 0.72, center.y)
      .moveTo(center.x, center.y - innerRadius * 0.72)
      .lineTo(center.x, center.y + innerRadius * 0.72)
      .stroke({ color: COLORS.text, alpha: 0.82, width: 1.4 });
    return;
  }

  graphics.circle(center.x, center.y, innerRadius).fill({ color: COLORS.command });
  graphics.circle(center.x, center.y, outerRadius).stroke({ color: COLORS.text, alpha: 0.82, width: 1.5 });
}

/** Draws transient combat feedback emitted by the backend snapshot. */
function drawCombatEffect(
  graphics: Graphics,
  effect: RunSnapshot["combatEffects"][number],
  layout: BoardLayout
): void {
  const alpha = Math.max(0, 1 - effect.progressRatio);

  if (effect.effectType === "laser") {
    const start = toScreen(effect.start, layout);
    const end = toScreen(effect.end, layout);

    graphics
      .moveTo(start.x, start.y)
      .lineTo(end.x, end.y)
      .stroke({ color: COLORS.path, alpha: 0.28 + alpha * 0.5, width: Math.max(2, effect.width * layout.scale) });
    graphics
      .moveTo(start.x, start.y)
      .lineTo(end.x, end.y)
      .stroke({ color: COLORS.text, alpha: 0.18 + alpha * 0.32, width: Math.max(1, effect.width * layout.scale * 0.34) });
    return;
  }

  const center = toScreen(effect.position, layout);
  const radius = effect.radius * layout.scale * (0.35 + effect.progressRatio * 0.65);

  graphics
    .circle(center.x, center.y, Math.max(5, radius))
    .stroke({ color: COLORS.projectile, alpha: 0.24 + alpha * 0.58, width: Math.max(2, layout.scale * 2.2) });
}

/**
 * Draws the canvas HUD panels, text, buttons, progress bar, and hit areas.
 *
 * Persistent buttons are repositioned here, while text is rebuilt so labels stay
 * synchronized with snapshots without tracking many individual text objects.
 */
function drawHud(currentSnapshot: RunSnapshot): void {
  const metrics = buildHudMetrics();
  const selectedTile = getSelectedTile();
  const tower = getSelectedTowerCatalogEntry();
  const placedTower = getSelectedPlacedTower();
  const latestSnapshotNotice = currentSnapshot.notices.at(-1);

  if (latestSnapshotNotice) {
    latestNotice = formatNotice(latestSnapshotNotice);
  }

  hudHitAreas = [metrics.topPanel, metrics.selectedPanel, metrics.noticePanel];
  hudPanelLayer.clear();
  clearHudText();
  drawHudPanels(metrics);
  drawRunBar(metrics, currentSnapshot);
  if (isSetupUnlocked()) {
    drawSetupPanel(metrics);
  } else {
    drawSelectedTilePanel(metrics, selectedTile, tower, placedTower);
  }
  drawNotice(metrics);
  updateHudControls(metrics, selectedTile, tower, placedTower);
}

/**
 * Draws shared panel backgrounds for the current screen size.
 *
 * The same rectangles are also registered as HUD hit areas so canvas clicks in
 * panels do not select tiles underneath them.
 */
function drawHudPanels(metrics: HudMetrics): void {
  hudPanelLayer
    .roundRect(metrics.topPanel.x, metrics.topPanel.y, metrics.topPanel.width, metrics.topPanel.height, PANEL_RADIUS)
    .fill({ color: COLORS.panel, alpha: 0.92 })
    .stroke({ color: COLORS.grid, alpha: 0.72, width: 1 });
  hudPanelLayer
    .roundRect(
      metrics.selectedPanel.x,
      metrics.selectedPanel.y,
      metrics.selectedPanel.width,
      metrics.selectedPanel.height,
      PANEL_RADIUS
    )
    .fill({ color: COLORS.panel, alpha: 0.9 })
    .stroke({ color: COLORS.grid, alpha: 0.72, width: 1 });
  hudPanelLayer
    .roundRect(metrics.noticePanel.x, metrics.noticePanel.y, metrics.noticePanel.width, metrics.noticePanel.height, PANEL_RADIUS)
    .fill({ color: COLORS.panelWarm, alpha: 0.9 })
    .stroke({ color: COLORS.projectile, alpha: 0.55, width: 1 });
}

/**
 * Draws status, resources, wave identity, and progress percentage in the run bar.
 *
 * The wave progress bar expects a percentage from 0 to 100, while the snapshot
 * exposes a normalized ratio from 0 to 1.
 */
function drawRunBar(metrics: HudMetrics, currentSnapshot: RunSnapshot): void {
  const waveLabel =
    currentSnapshot.wave.currentWaveNumber === null
      ? `Wave 0/${currentSnapshot.wave.totalWaves}`
      : `Wave ${currentSnapshot.wave.currentWaveNumber}/${currentSnapshot.wave.totalWaves}`;
  const wavePercent = `${Math.round(currentSnapshot.wave.progressRatio * 100)}%`;
  const baseX = metrics.topPanel.x + HUD_CONTENT_PADDING;
  const baseY = metrics.topPanel.y + 10;
  const secondRowY = baseY + 30;
  const waveLabelY = metrics.isCompact ? metrics.progressY - 24 : metrics.progressY - 20;
  const wavePercentY = metrics.progressY - 2;

  addHudText("EDHB", baseX, baseY, "title");
  addHudText(`Status ${currentSnapshot.status}${paused ? " paused" : ""}`, baseX + 90, baseY + 3, "label");
  addHudText(`Health ${currentSnapshot.health}`, baseX, secondRowY, "value");
  addHudText(`Money ${currentSnapshot.money}`, baseX + 106, secondRowY, "value");
  addHudText(`Enemies ${currentSnapshot.enemies.length}`, baseX + 212, secondRowY, "value");
  addHudText(waveLabel, metrics.progressX, waveLabelY, "label");
  addHudText(wavePercent, metrics.progressX + metrics.progressWidth + 10, wavePercentY, "value");

  waveProgressBar.position.set(metrics.progressX, metrics.progressY);
  waveProgressBar.setSize(metrics.progressWidth, PROGRESS_HEIGHT);
  waveProgressBar.progress = currentSnapshot.wave.progressRatio * 100;
}

/**
 * Draws selected tile state, tower catalog stats, or placed tower stats.
 *
 * Occupied tiles are inspection-only. Empty tiles keep the existing build
 * picker and intentionally show every current catalog stat exposed through
 * `TowerCatalogEntrySnapshot`.
 */
function drawSelectedTilePanel(
  metrics: HudMetrics,
  selectedTile: BoardTileSnapshot | undefined,
  tower: TowerCatalogEntrySnapshot | undefined,
  placedTower: RunSnapshot["towers"][number] | undefined
): void {
  const panel = metrics.selectedPanel;
  const x = panel.x + HUD_CONTENT_PADDING;
  const y = panel.y + HUD_CONTENT_PADDING;
  const tileState = selectedTile ? formatTileState(selectedTile) : "Select a tile";

  if (placedTower) {
    drawPlacedTowerPanel(metrics, placedTower);
    return;
  }

  addHudText(selectedTile ? `Tile ${selectedTile.id}` : "No Tile Selected", x, y, "heading");
  addHudText(tileState, x, y + 24, selectedTile && canBuildOnTile(selectedTile, tower) ? "success" : "label");

  if (!tower) {
    addHudText("No tower catalog entry", x, y + 58, "label");
    return;
  }

  addHudText(`${formatTowerType(tower.towerType)} Tower`, x, y + 58, "heading");
  addHudText("Type", x, y + 82, "label");
  const statRows = buildTowerStatRows(tower);
  const statGridGap = metrics.isCompact ? COMPACT_TOWER_STAT_GRID_GAP : TOWER_STAT_GRID_GAP;
  const statGridWidth = panel.width - HUD_CONTENT_PADDING * 2;
  const statGridY = y + TOWER_PICKER_Y_OFFSET + BUTTON_HEIGHT + statGridGap;

  if (metrics.isCompact) {
    addCompactStatGrid(
      x,
      statGridY,
      statGridWidth,
      COMPACT_TOWER_STAT_GRID_ROW_GAP,
      statRows
    );
    return;
  }

  addStatGrid(
    x,
    statGridY,
    statGridWidth,
    30,
    statRows
  );
}

/**
 * Draws the occupied-tile inspection state in the same panel used for builds.
 *
 * A placed tower is not buildable, so this view replaces picker controls with
 * stats copied from `TowerSnapshot`, including boost-adjusted fire rate.
 */
function drawPlacedTowerPanel(metrics: HudMetrics, placedTower: RunSnapshot["towers"][number]): void {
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

  addHudText(`${formatTowerType(placedTower.towerType)} Tower`, x, y, "heading");
  addHudText(`Tile ${placedTower.tileId}`, x, y + 22, "success");
  addHudText(`Level ${placedTower.level}/${placedTower.maxLevel}`, x, y + 42, "value");
  addHudText(upgradeLine, x, y + 62, placedTower.nextUpgradePreview === null ? "success" : "label");
  addHudText(`Refund ${placedTower.sellRefund}`, x, y + 80, "label");

  if (metrics.isCompact) {
    addCompactStatGrid(
      x,
      statGridY,
      statGridWidth,
      COMPACT_TOWER_STAT_GRID_ROW_GAP,
      statRows
    );
    return;
  }

  addStatGrid(
    x,
    statGridY,
    statGridWidth,
    30,
    statRows
  );
}

/** Builds the compact stat rows shown for the currently selected tower type. */
function buildTowerStatRows(tower: TowerCatalogEntrySnapshot): [string, string][] {
  const rows: [string, string][] = [
    ["Cost", tower.cost.toString()],
    ["Range", tower.range.toString()]
  ];

  if (tower.damage !== null) {
    rows.push(["Damage", tower.damage.toString()]);
  }

  rows.push(["Fire Rate", formatFireRate(tower.fireRate)]);

  if (tower.attackKind === "bullet") {
    rows.push(
      ["Speed", tower.projectileSpeed?.toString() ?? "-"],
      ["Radius", tower.projectileRadius?.toString() ?? "-"],
      ["Max Age", `${tower.projectileMaxAge ?? "-"}s`]
    );
  }

  if (tower.attackKind === "laser") {
    rows.push(["Beam", tower.beamWidth?.toString() ?? "-"]);
  }

  if (tower.attackKind === "missile") {
    rows.push(
      ["Speed", tower.projectileSpeed?.toString() ?? "-"],
      ["Splash", tower.splashRadius?.toString() ?? "-"],
      ["Max Age", `${tower.projectileMaxAge ?? "-"}s`]
    );
  }

  if (tower.attackKind === "boost") {
    const boostPercent =
      tower.fireRateMultiplier === null ? "-" : `+${Math.round((tower.fireRateMultiplier - 1) * 100)}%`;
    rows.push(["Boost", boostPercent]);
  }

  rows.push(["Can Afford", tower.canAfford ? "yes" : "no"]);

  return rows;
}

/** Builds stat rows for a placed tower selected on the board. */
function buildPlacedTowerStatRows(tower: RunSnapshot["towers"][number], compact: boolean): [string, string][] {
  const preview = tower.nextUpgradePreview;
  const rows: [string, string][] = [
    ["Range", formatUpgradeNumber(tower.range, preview?.range, compact)],
    ["Fire Rate", formatFireRateUpgrade(tower.effectiveFireRate, preview?.effectiveFireRate, compact)],
    ["Refund", `+${tower.sellRefund}`]
  ];

  if (tower.damage !== null) {
    rows.push(["Damage", formatUpgradeNumber(tower.damage, preview?.damage ?? undefined, compact)]);
  }

  if (tower.effectiveFireRate !== tower.fireRate && tower.fireRate > 0) {
    rows.push(["Base Rate", formatFireRateUpgrade(tower.fireRate, preview?.fireRate, compact)]);
  }

  if (tower.attackKind === "bullet") {
    rows.push(
      ["Speed", tower.projectileSpeed?.toString() ?? "-"],
      ["Radius", tower.projectileRadius?.toString() ?? "-"],
      ["Max Age", `${tower.projectileMaxAge ?? "-"}s`]
    );
  }

  if (tower.attackKind === "laser") {
    rows.push(["Beam", tower.beamWidth?.toString() ?? "-"]);
  }

  if (tower.attackKind === "missile") {
    rows.push(
      ["Speed", tower.projectileSpeed?.toString() ?? "-"],
      ["Splash", tower.splashRadius?.toString() ?? "-"],
      ["Max Age", `${tower.projectileMaxAge ?? "-"}s`]
    );
  }

  if (tower.attackKind === "boost") {
    rows.push(["Boost", formatBoostUpgrade(tower.fireRateMultiplier, preview?.fireRateMultiplier ?? undefined, compact)]);
  }

  return rows;
}

/**
 * Draws pre-run generated, authored catalog, or editor controls.
 *
 * These controls exist only before the first start. Once a map starts, settings
 * are locked and the panel returns to selected-tile and tower information.
 */
function drawSetupPanel(metrics: HudMetrics): void {
  const panel = metrics.selectedPanel;
  const x = panel.x + HUD_CONTENT_PADDING;
  const y = panel.y + HUD_CONTENT_PADDING;
  const routeLength = snapshot.board.currentPath.length;
  const tileCount = snapshot.board.tiles.length;

  addHudText("Map Setup", x, y, "heading");
  addHudText(formatSetupSummary(), x, y + 22, setupValidationMessage ? "label" : "success");
  addHudText("Mode", x, y + 52, "label");

  if (setupMode === "generated") {
    const radiusLimits = MAP_RADIUS_LIMITS[setupSettings.shape];

    addHudText("Shape", x, y + 114, "label");
    addHudText("Radius", x, y + 178, "label");
    addHudText(`${setupSettings.radius}`, x + SETUP_RADIUS_BUTTON_WIDTH + 18, y + 202, "title");
    addHudText(`Range ${radiusLimits.min}-${radiusLimits.max}`, x + 170, y + 208, "label");
  }

  if (setupMode === "authored") {
    const selected = getSelectedAuthoredMap();

    addHudText(selected?.label ?? "No authored maps", x, y + 118, "heading");
    addHudText(selected ? `ID ${selected.id}` : "Import a map to continue", x, y + 140, "label");
    if (selected) {
      addHudText(getAuthoredMapSourceLabel(selected), x, y + 156, "label");
    }
  }

  if (setupMode === "edit") {
    addHudText(`Tool ${formatEditorTool(editorTool)}`, x, y + 116, "heading");
  }

  if (setupMode === "generated") {
    addHudText(`Tiles ${tileCount}`, x, y + 260, "value");
    addHudText(`Route ${routeLength}`, x + 92, y + 260, "value");
    addHudText(`Start ${snapshot.board.entranceTileId}`, x, y + 282, "label");
    addHudText(`Goal ${snapshot.board.goalTileId}`, x + 128, y + 282, "label");
  }

  if (setupMode === "authored" && !metrics.isCompact) {
    addHudText(`Tiles ${tileCount}`, x, y + 314, "value");
    addHudText(`Route ${routeLength}`, x + 92, y + 314, "value");
  }
}

/**
 * Draws the latest simulation notice in a persistent strip.
 *
 * Notices are only emitted when events occur, so the HUD keeps the last one
 * visible until another notice or reset replaces it.
 */
function drawNotice(metrics: HudMetrics): void {
  addHudText("Notice", metrics.noticePanel.x + HUD_CONTENT_PADDING, metrics.noticePanel.y + 11, "label");
  addHudText(latestNotice, metrics.noticePanel.x + 84, metrics.noticePanel.y + 11, "value");
}

/**
 * Positions Pixi UI controls and synchronizes their enabled states.
 *
 * The buttons are persistent `FancyButton` objects from `@pixi/ui`; only their
 * text, position, visibility, and enabled flags change per render.
 */
function updateHudControls(
  metrics: HudMetrics,
  selectedTile: BoardTileSnapshot | undefined,
  tower: TowerCatalogEntrySnapshot | undefined,
  placedTower: RunSnapshot["towers"][number] | undefined
): void {
  const setupOpen = isSetupUnlocked();
  const selectedHasPlacedTower = Boolean(placedTower);
  const setupX = metrics.selectedPanel.x + HUD_CONTENT_PADDING;
  const setupY = metrics.selectedPanel.y + HUD_CONTENT_PADDING;
  const setupModeY = setupY + 74;
  const radiusLimits = MAP_RADIUS_LIMITS[setupSettings.shape];
  const selectedAuthoredMap = getSelectedAuthoredMap();
  const towerPickerX = metrics.selectedPanel.x + HUD_CONTENT_PADDING;
  const towerPickerY = metrics.selectedPanel.y + HUD_CONTENT_PADDING + TOWER_PICKER_Y_OFFSET;
  const towerActionGroupWidth = TOWER_ACTION_BUTTON_WIDTH * 2 + BUTTON_GAP;
  const towerActionY = metrics.selectedPanel.y + metrics.selectedPanel.height - BUTTON_HEIGHT - HUD_CONTENT_PADDING;
  const towerActionX = metrics.selectedPanel.x + (metrics.selectedPanel.width - towerActionGroupWidth) / 2;

  startButton.position.set(metrics.controlsX, metrics.controlsY);
  pauseButton.position.set(metrics.controlsX + CONTROL_BUTTON_WIDTH + BUTTON_GAP, metrics.controlsY);
  resetButton.position.set(metrics.controlsX + (CONTROL_BUTTON_WIDTH + BUTTON_GAP) * 2, metrics.controlsY);
  buildButton.position.set(
    metrics.selectedPanel.x + (metrics.selectedPanel.width - BUILD_BUTTON_WIDTH) / 2,
    metrics.selectedPanel.y + metrics.selectedPanel.height - BUTTON_HEIGHT - HUD_CONTENT_PADDING
  );
  upgradeButton.position.set(towerActionX, towerActionY);
  sellButton.position.set(towerActionX + TOWER_ACTION_BUTTON_WIDTH + BUTTON_GAP, towerActionY);
  basicTowerButton.position.set(towerPickerX, towerPickerY);
  laserTowerButton.position.set(towerPickerX + TOWER_PICKER_BUTTON_WIDTH + BUTTON_GAP, towerPickerY);
  missileTowerButton.position.set(towerPickerX + (TOWER_PICKER_BUTTON_WIDTH + BUTTON_GAP) * 2, towerPickerY);
  boostTowerButton.position.set(towerPickerX + (TOWER_PICKER_BUTTON_WIDTH + BUTTON_GAP) * 3, towerPickerY);
  generatedModeButton.position.set(setupX, setupModeY);
  authoredModeButton.position.set(setupX + SETUP_MODE_BUTTON_WIDTH + BUTTON_GAP, setupModeY);
  editModeButton.position.set(setupX + (SETUP_MODE_BUTTON_WIDTH + BUTTON_GAP) * 2, setupModeY);
  squareMapButton.position.set(setupX, setupY + 136);
  hexagonMapButton.position.set(setupX + SETUP_SHAPE_BUTTON_WIDTH + BUTTON_GAP, setupY + 136);
  spiralMapButton.position.set(setupX + (SETUP_SHAPE_BUTTON_WIDTH + BUTTON_GAP) * 2, setupY + 136);
  radiusDownButton.position.set(setupX, setupY + 202);
  radiusUpButton.position.set(setupX + SETUP_RADIUS_BUTTON_WIDTH + 56, setupY + 202);
  previousAuthoredMapButton.position.set(setupX, setupY + 176);
  nextAuthoredMapButton.position.set(setupX + SETUP_SMALL_BUTTON_WIDTH + BUTTON_GAP, setupY + 176);
  addTileToolButton.position.set(setupX, setupY + 142);
  eraseTileToolButton.position.set(setupX + EDITOR_TOOL_BUTTON_WIDTH + BUTTON_GAP, setupY + 142);
  entranceToolButton.position.set(setupX + (EDITOR_TOOL_BUTTON_WIDTH + BUTTON_GAP) * 2, setupY + 142);
  goalToolButton.position.set(setupX, setupY + 184);
  buildableToolButton.position.set(setupX + EDITOR_TOOL_BUTTON_WIDTH + BUTTON_GAP, setupY + 184);
  copyMapJsonButton.position.set(setupX, setupY + 226);
  importMapJsonButton.position.set(setupX + TOWER_ACTION_BUTTON_WIDTH + BUTTON_GAP, setupY + 226);
  saveProjectMapButton.position.set(setupX, setupY + 268);
  deleteProjectMapButton.position.set(setupX + TOWER_ACTION_BUTTON_WIDTH + BUTTON_GAP, setupY + 268);

  startButton.enabled = snapshot.status === "ready" && setupValidationMessage === null;
  pauseButton.text = paused ? "Resume" : "Pause";
  pauseButton.enabled = settingsLocked;
  resetButton.enabled = true;
  buildButton.visible = !setupOpen && !selectedHasPlacedTower;
  buildButton.enabled = !setupOpen && !selectedHasPlacedTower && Boolean(selectedTile && tower && canBuildOnTile(selectedTile, tower));
  upgradeButton.text =
    placedTower?.upgradeCost === null
      ? "Max Level"
      : placedTower?.upgradeCost === undefined
        ? "Upgrade"
        : `Upgrade -${placedTower.upgradeCost}`;
  upgradeButton.visible = !setupOpen && selectedHasPlacedTower;
  upgradeButton.enabled = !setupOpen && selectedHasPlacedTower && placedTower !== undefined && canUpgradePlacedTower(placedTower);
  sellButton.text = placedTower ? `Sell +${placedTower.sellRefund}` : "Sell +0";
  sellButton.visible = !setupOpen && selectedHasPlacedTower;
  sellButton.enabled = !setupOpen && selectedHasPlacedTower && canSellPlacedTower();
  basicTowerButton.visible = !setupOpen && !selectedHasPlacedTower;
  laserTowerButton.visible = !setupOpen && !selectedHasPlacedTower;
  missileTowerButton.visible = !setupOpen && !selectedHasPlacedTower;
  boostTowerButton.visible = !setupOpen && !selectedHasPlacedTower;
  basicTowerButton.enabled = !setupOpen && !selectedHasPlacedTower;
  laserTowerButton.enabled = !setupOpen && !selectedHasPlacedTower;
  missileTowerButton.enabled = !setupOpen && !selectedHasPlacedTower;
  boostTowerButton.enabled = !setupOpen && !selectedHasPlacedTower;
  basicTowerButton.alpha = selectedTowerType === "basic" ? 1 : 0.72;
  laserTowerButton.alpha = selectedTowerType === "laser" ? 1 : 0.72;
  missileTowerButton.alpha = selectedTowerType === "missile" ? 1 : 0.72;
  boostTowerButton.alpha = selectedTowerType === "boost" ? 1 : 0.72;
  generatedModeButton.visible = setupOpen;
  authoredModeButton.visible = setupOpen;
  editModeButton.visible = setupOpen;
  generatedModeButton.enabled = setupOpen;
  authoredModeButton.enabled = setupOpen;
  editModeButton.enabled = setupOpen;
  generatedModeButton.alpha = setupMode === "generated" ? 1 : 0.72;
  authoredModeButton.alpha = setupMode === "authored" ? 1 : 0.72;
  editModeButton.alpha = setupMode === "edit" ? 1 : 0.72;
  squareMapButton.visible = setupOpen && setupMode === "generated";
  hexagonMapButton.visible = setupOpen && setupMode === "generated";
  spiralMapButton.visible = setupOpen && setupMode === "generated";
  radiusDownButton.visible = setupOpen && setupMode === "generated";
  radiusUpButton.visible = setupOpen && setupMode === "generated";
  squareMapButton.enabled = setupOpen && setupMode === "generated";
  hexagonMapButton.enabled = setupOpen && setupMode === "generated";
  spiralMapButton.enabled = setupOpen && setupMode === "generated";
  radiusDownButton.enabled = setupOpen && setupMode === "generated" && setupSettings.radius > radiusLimits.min;
  radiusUpButton.enabled = setupOpen && setupMode === "generated" && setupSettings.radius < radiusLimits.max;
  previousAuthoredMapButton.visible = setupOpen && setupMode === "authored";
  nextAuthoredMapButton.visible = setupOpen && setupMode === "authored";
  previousAuthoredMapButton.enabled = setupOpen && setupMode === "authored" && getAuthoredCatalog().length > 1;
  nextAuthoredMapButton.enabled = setupOpen && setupMode === "authored" && getAuthoredCatalog().length > 1;
  addTileToolButton.visible = setupOpen && setupMode === "edit";
  eraseTileToolButton.visible = setupOpen && setupMode === "edit";
  entranceToolButton.visible = setupOpen && setupMode === "edit";
  goalToolButton.visible = setupOpen && setupMode === "edit";
  buildableToolButton.visible = setupOpen && setupMode === "edit";
  addTileToolButton.enabled = setupOpen && setupMode === "edit";
  eraseTileToolButton.enabled = setupOpen && setupMode === "edit";
  entranceToolButton.enabled = setupOpen && setupMode === "edit";
  goalToolButton.enabled = setupOpen && setupMode === "edit";
  buildableToolButton.enabled = setupOpen && setupMode === "edit";
  addTileToolButton.alpha = editorTool === "add" ? 1 : 0.72;
  eraseTileToolButton.alpha = editorTool === "erase" ? 1 : 0.72;
  entranceToolButton.alpha = editorTool === "entrance" ? 1 : 0.72;
  goalToolButton.alpha = editorTool === "goal" ? 1 : 0.72;
  buildableToolButton.alpha = editorTool === "buildable" ? 1 : 0.72;
  copyMapJsonButton.visible = setupOpen && setupMode !== "generated";
  importMapJsonButton.visible = setupOpen && setupMode !== "generated";
  copyMapJsonButton.enabled = setupOpen && setupMode !== "generated";
  importMapJsonButton.enabled = setupOpen && setupMode !== "generated";
  saveProjectMapButton.visible = setupOpen && setupMode !== "generated";
  saveProjectMapButton.enabled = setupOpen && setupMode !== "generated" && projectMapWriteAvailable;
  deleteProjectMapButton.visible = setupOpen && setupMode === "authored";
  deleteProjectMapButton.enabled =
    setupOpen && setupMode === "authored" && projectMapWriteAvailable && Boolean(selectedAuthoredMap && isProjectAuthoredMap(selectedAuthoredMap));
}

/**
 * Adds the desktop two-column stat grid to the HUD text layer.
 *
 * The grid uses small labels and numeric values so tower stats stay readable
 * inside the fixed canvas panel.
 */
function addStatGrid(
  x: number,
  y: number,
  width: number,
  rowGap: number,
  rows: [string, string][]
): void {
  const columnWidth = Math.max(118, width / 2);

  rows.forEach(([label, value], index) => {
    const column = index % 2;
    const row = Math.floor(index / 2);
    const rowX = x + column * columnWidth;
    const rowY = y + row * rowGap;

    addHudText(label, rowX, rowY, "label");
    addHudText(value, rowX, rowY + 14, "value");
  });
}

/**
 * Adds the compact stat grid as single-line cells.
 *
 * Short phone layouts cannot fit dense two-line stat cells inside the selected
 * panel, so compact mode trades vertical detail for separation.
 */
function addCompactStatGrid(x: number, y: number, width: number, rowGap: number, rows: [string, string][]): void {
  const columnWidth = width / COMPACT_TOWER_STAT_GRID_COLUMNS;

  rows.forEach(([label, value], index) => {
    const column = index % COMPACT_TOWER_STAT_GRID_COLUMNS;
    const row = Math.floor(index / COMPACT_TOWER_STAT_GRID_COLUMNS);
    const rowX = x + column * columnWidth;
    const rowY = y + row * rowGap;

    addHudText(`${formatCompactStatLabel(label)} ${value}`, rowX, rowY, "value");
  });
}

/** Shortens stat labels that otherwise crowd compact stat cells. */
function formatCompactStatLabel(label: string): string {
  if (label === "Damage") {
    return "Dmg";
  }

  if (label === "Fire Rate") {
    return "Rate";
  }

  if (label === "Base Rate") {
    return "Base";
  }

  if (label === "Radius") {
    return "Rad";
  }

  if (label === "Max Age") {
    return "Age";
  }

  if (label === "Can Afford") {
    return "Afford";
  }

  return label;
}

/** Formats shots-per-second values for HUD stat rows. */
function formatFireRate(fireRate: number): string {
  return fireRate > 0 ? `${formatStatNumber(fireRate)}/s` : "support";
}

/** Formats a numeric stat with its next upgrade value when a preview exists. */
function formatUpgradeNumber(current: number, next: number | undefined, compact: boolean): string {
  if (next === undefined || next === current) {
    return formatStatNumber(current);
  }

  const separator = compact ? ">" : " > ";

  return `${formatStatNumber(current)}${separator}${formatStatNumber(next)}`;
}

/** Formats current and next shots-per-second values without duplicating backend upgrade math. */
function formatFireRateUpgrade(current: number, next: number | undefined, compact: boolean): string {
  if (next === undefined || next === current) {
    return formatFireRate(current);
  }

  const separator = compact ? ">" : " > ";

  if (current <= 0 && next <= 0) {
    return "support";
  }

  return `${formatStatNumber(current)}${separator}${formatStatNumber(next)}/s`;
}

/** Formats a boost multiplier as the percentage gain players expect to read. */
function formatBoostMultiplier(multiplier: number | null): string {
  return multiplier === null ? "-" : `+${Math.round((multiplier - 1) * 100)}%`;
}

/** Formats a support-aura multiplier with its next upgraded value when available. */
function formatBoostUpgrade(current: number | null, next: number | undefined, compact: boolean): string {
  if (current === null) {
    return "-";
  }

  if (next === undefined || next === current) {
    return formatBoostMultiplier(current);
  }

  const separator = compact ? ">" : " > ";

  return `${formatBoostMultiplier(current)}${separator}${formatBoostMultiplier(next)}`;
}

/** Keeps fractional stat values compact without hiding meaningful decimals. */
function formatStatNumber(value: number): string {
  return Number.isInteger(value) ? value.toString() : value.toFixed(2).replace(/\.?0+$/, "");
}

/**
 * Builds responsive HUD geometry for the current canvas size.
 *
 * The measurements are intentionally centralized because rendering, board
 * layout, button placement, and hit testing must agree on panel bounds.
 */
function buildHudMetrics(): HudMetrics {
  const width = Math.max(app.screen.width, 1);
  const height = Math.max(app.screen.height, 1);
  const isCompact = width < 760;
  const isNarrowDesktop = !isCompact && width < 1040;
  const topHeight = isCompact ? 176 : isNarrowDesktop ? 128 : 72;
  const topPanel = { x: HUD_MARGIN, y: HUD_MARGIN, width: Math.max(0, width - HUD_MARGIN * 2), height: topHeight - 4 };
  const compactBottomMargin = HUD_MARGIN;
  const compactNoticeGap = 10;
  const compactSelectedGap = 10;
  const compactMinBoardHeight = 138;
  const compactPreferredSelectedHeight = 338;
  const compactMinSelectedHeight = 320;
  const compactBoardY = topPanel.y + topPanel.height + HUD_MARGIN;
  const compactAvailableBelowTop =
    height - compactBoardY - compactNoticeGap - 42 - compactSelectedGap - compactBottomMargin;
  const compactSelectedHeight = Math.min(
    compactPreferredSelectedHeight,
    Math.max(compactMinSelectedHeight, compactAvailableBelowTop - compactMinBoardHeight)
  );
  const nonCompactContentY = topPanel.y + topPanel.height + HUD_PANEL_GAP;
  const selectedHeight = isCompact ? compactSelectedHeight : Math.min(380, Math.max(340, height - nonCompactContentY - 74));
  const selectedWidth = isCompact ? Math.max(0, width - HUD_MARGIN * 2) : 300;
  const selectedPanel = isCompact
    ? {
        x: HUD_MARGIN,
        y: Math.max(compactBoardY + compactMinBoardHeight + compactNoticeGap + 42 + compactSelectedGap, height - selectedHeight - compactBottomMargin),
        width: selectedWidth,
        height: selectedHeight
      }
    : {
        x: Math.max(HUD_MARGIN, width - selectedWidth - HUD_MARGIN),
        y: nonCompactContentY,
        width: selectedWidth,
        height: selectedHeight
      };
  const noticePanel = isCompact
    ? {
        x: HUD_MARGIN,
        y: Math.max(compactBoardY + compactMinBoardHeight + compactNoticeGap, selectedPanel.y - compactSelectedGap - 42),
        width: Math.max(0, width - HUD_MARGIN * 2),
        height: 42
      }
    : {
        x: HUD_MARGIN,
        y: Math.max(topHeight + HUD_MARGIN, height - 58),
        width: Math.max(220, selectedPanel.x - HUD_MARGIN * 2),
        height: 42
      };
  const controlGroupWidth = CONTROL_BUTTON_WIDTH * 3 + BUTTON_GAP * 2;
  const boardViewport = isCompact
    ? {
        x: HUD_MARGIN,
        y: compactBoardY,
        width: Math.max(1, width - HUD_MARGIN * 2),
        height: Math.max(1, noticePanel.y - compactNoticeGap - compactBoardY)
      }
    : {
        x: HUD_MARGIN,
        y: nonCompactContentY,
        width: Math.max(180, selectedPanel.x - HUD_MARGIN * 2),
        height: Math.max(180, noticePanel.y - HUD_PANEL_GAP - nonCompactContentY)
      };
  const controlsX = isCompact
    ? topPanel.x + (topPanel.width - controlGroupWidth) / 2
    : topPanel.x + topPanel.width - HUD_CONTENT_PADDING - controlGroupWidth;
  const controlsY = isCompact
    ? 82
    : isNarrowDesktop
      ? topPanel.y + topPanel.height - BUTTON_HEIGHT - HUD_CONTENT_PADDING
      : topPanel.y + (topPanel.height - BUTTON_HEIGHT) / 2;
  const progressWidth = isCompact ? Math.max(120, width - HUD_MARGIN * 2 - 88) : 220;
  const progressX = isCompact ? HUD_MARGIN + 14 : HUD_MARGIN + 390;
  const progressY = isCompact ? 146 : 46;

  return {
    width,
    height,
    isCompact,
    isNarrowDesktop,
    topPanel,
    selectedPanel,
    noticePanel,
    boardViewport,
    controlsX,
    controlsY,
    progressX,
    progressY,
    progressWidth
  };
}

/**
 * Selects the board tile under a canvas pointer.
 *
 * Any tile can be selected for inspection, but the build button remains disabled
 * unless the tile is buildable, unblocked, and affordable.
 */
function selectTileAtPoint(point: Vec2): void {
  const targetTile = findTileAtPoint(point, snapshot, latestLayout);
  selectedTileId = targetTile?.id ?? null;
  render();
}

/** Applies the selected custom-map editor tool to the nearest hex under the pointer. */
function applyEditorToolAtPoint(point: Vec2): void {
  const coord = findNearestHexCoordAtPoint(point, latestLayout, snapshot.board.tileRadius);
  const tileId = formatCoordId(coord);

  if (editorTool === "add") {
    upsertEditorTile(coord);
    latestNotice = `Added ${tileId}`;
  } else if (editorTool === "erase") {
    if (isEditorEndpoint(coord)) {
      latestNotice = "Editor: move entrance or goal before erasing that tile.";
      render();
      return;
    }

    editorDraft = {
      ...editorDraft,
      tiles: editorDraft.tiles.filter((tile) => formatCoordId(tile) !== tileId)
    };
    latestNotice = `Erased ${tileId}`;
  } else if (editorTool === "entrance") {
    upsertEditorTile(coord, false);
    editorDraft = {
      ...editorDraft,
      entrance: coord
    };
    latestNotice = `Entrance ${tileId}`;
  } else if (editorTool === "goal") {
    upsertEditorTile(coord, false);
    editorDraft = {
      ...editorDraft,
      goal: coord
    };
    latestNotice = `Goal ${tileId}`;
  } else {
    toggleEditorTileBuildable(coord);
    return;
  }

  rebuildSetupPreview();
}

/** Adds a tile to the editable draft, or updates its buildability when present. */
function upsertEditorTile(coord: HexCoord, buildable = true): void {
  const tileId = formatCoordId(coord);
  const existingTiles = editorDraft.tiles.filter((tile) => formatCoordId(tile) !== tileId);

  editorDraft = {
    ...editorDraft,
    tiles: [...existingTiles, { q: coord.q, r: coord.r, ...(buildable ? {} : { buildable: false }) }]
  };
}

/** Toggles tower buildability on an existing non-endpoint editor tile. */
function toggleEditorTileBuildable(coord: HexCoord): void {
  const tileId = formatCoordId(coord);

  if (isEditorEndpoint(coord)) {
    latestNotice = "Editor: entrance and goal are never buildable.";
    render();
    return;
  }

  if (!editorDraft.tiles.some((tile) => formatCoordId(tile) === tileId)) {
    latestNotice = "Editor: add the tile before toggling buildability.";
    render();
    return;
  }

  editorDraft = {
    ...editorDraft,
    tiles: editorDraft.tiles.map((tile) =>
      formatCoordId(tile) === tileId
        ? {
            q: tile.q,
            r: tile.r,
            ...(tile.buildable === false ? {} : { buildable: false })
          }
        : tile
    )
  };
  latestNotice = `Buildable toggled ${tileId}`;
  rebuildSetupPreview();
}

/** Returns true when the coordinate is the current editor entrance or goal. */
function isEditorEndpoint(coord: HexCoord): boolean {
  const tileId = formatCoordId(coord);

  return tileId === formatCoordId(editorDraft.entrance) || tileId === formatCoordId(editorDraft.goal);
}

/**
 * Returns the selected tile from the latest snapshot, if it still exists.
 *
 * Re-reading from the snapshot keeps selection safe after reset or future board
 * changes instead of holding stale tile objects.
 */
function getSelectedTile(): BoardTileSnapshot | undefined {
  return selectedTileId ? snapshot.board.tiles.find((tile) => tile.id === selectedTileId) : undefined;
}

/**
 * Returns the catalog entry selected in the HUD tower picker.
 *
 * Reading from the latest snapshot keeps build commands and stat readouts tied
 * to backend content instead of frontend-owned gameplay constants.
 */
function getSelectedTowerCatalogEntry(): TowerCatalogEntrySnapshot | undefined {
  return snapshot.towerCatalog.find((tower) => tower.towerType === selectedTowerType) ?? snapshot.towerCatalog[0];
}

/**
 * Returns the placed tower occupying the selected tile, if one exists.
 *
 * Tile snapshots only expose a blocked flag, so the frontend joins by `tileId`
 * against `snapshot.towers` to inspect the actual placed tower record.
 */
function getSelectedPlacedTower(): RunSnapshot["towers"][number] | undefined {
  return selectedTileId ? snapshot.towers.find((tower) => tower.tileId === selectedTileId) : undefined;
}

/**
 * Returns whether a selected tile can request a build from the HUD.
 *
 * Backend validation remains final; this only controls obvious button state and
 * prevents intentionally invalid UI submissions.
 */
function canBuildOnTile(
  tile: BoardTileSnapshot,
  tower: TowerCatalogEntrySnapshot | undefined
): tower is TowerCatalogEntrySnapshot {
  return tile.buildable && !tile.blocked && Boolean(tower?.canAfford);
}

/** Returns whether the selected placed tower can be sold in the current run lifecycle. */
function canSellPlacedTower(): boolean {
  return snapshot.status === "ready" || snapshot.status === "running";
}

/** Returns whether the selected placed tower can request its next paid upgrade. */
function canUpgradePlacedTower(tower: RunSnapshot["towers"][number]): boolean {
  return canSellPlacedTower() && tower.upgradeCost !== null && tower.canAffordUpgrade;
}

/**
 * Creates one reusable Pixi UI button with graphics-backed states.
 *
 * Using generated Graphics views avoids adding image assets while still testing
 * `@pixi/ui` button state, disabled behavior, and press signals.
 */
function createHudButton(label: string, width: number, onPress: () => void): FancyButton {
  const button = new FancyButton({
    defaultView: createButtonView(width, BUTTON_HEIGHT, COLORS.command, COLORS.gridMuted),
    hoverView: createButtonView(width, BUTTON_HEIGHT, COLORS.commandHover, COLORS.textMuted),
    pressedView: createButtonView(width, BUTTON_HEIGHT, COLORS.commandPressed, COLORS.text),
    disabledView: createButtonView(width, BUTTON_HEIGHT, COLORS.disabled, COLORS.gridMuted),
    text: createButtonText(label),
    padding: 8,
    contentFittingMode: "default"
  });

  button.onPress.connect(() => {
    onPress();
  });

  return button;
}

/**
 * Builds a rectangular Graphics view for one button state.
 *
 * Pixi UI accepts containers or graphics as views, so simple generated shapes
 * are enough for this dependency spike.
 */
function createButtonView(width: number, height: number, fillColor: number, strokeColor: number): Graphics {
  return new Graphics()
    .roundRect(0, 0, width, height, 6)
    .fill({ color: fillColor, alpha: 0.95 })
    .stroke({ color: strokeColor, alpha: 0.85, width: 1 });
}

/**
 * Creates the text view used inside a Pixi UI button.
 *
 * The text is centered by `FancyButton`, while the style keeps button labels
 * compact enough for narrow canvas widths.
 */
function createButtonText(label: string): Text {
  return new Text({
    text: label,
    style: {
      fill: COLORS.text,
      fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
      fontSize: 13,
      fontWeight: "700"
    }
  });
}

/**
 * Creates the wave percentage progress bar from graphics views.
 *
 * The bar is persistent and resized each render to match the current HUD
 * metrics, while progress is updated from `WaveSnapshot.progressRatio`.
 */
function createProgressBar(): ProgressBar {
  return new ProgressBar({
    bg: new Graphics().roundRect(0, 0, 220, PROGRESS_HEIGHT, 4).fill({ color: COLORS.panelMuted }),
    fill: new Graphics().roundRect(0, 0, 220, PROGRESS_HEIGHT, 4).fill({ color: COLORS.path }),
    progress: 0
  });
}

/**
 * Adds one text object to the HUD text layer.
 *
 * HUD text is presentation-only and rebuilt on render, so callers only provide
 * content, placement, and a semantic style key.
 */
function addHudText(text: string, x: number, y: number, style: "title" | "heading" | "label" | "value" | "success"): Text {
  const textObject = new Text({
    text,
    style: {
      fill: getTextFill(style),
      fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
      fontSize: getTextSize(style),
      fontWeight: style === "title" || style === "heading" || style === "value" ? "700" : "500"
    }
  });

  textObject.position.set(x, y);
  hudTextLayer.addChild(textObject);

  return textObject;
}

/**
 * Removes old HUD text objects before writing current snapshot values.
 *
 * Buttons and the progress bar are persistent children of `hudControlLayer`, so
 * only throwaway text objects are destroyed here.
 */
function clearHudText(): void {
  for (const child of hudTextLayer.removeChildren()) {
    child.destroy();
  }
}

/** Chooses the numeric text fill used by one HUD style role. */
function getTextFill(style: "title" | "heading" | "label" | "value" | "success"): number {
  if (style === "label") {
    return COLORS.textMuted;
  }

  if (style === "success") {
    return COLORS.command;
  }

  return COLORS.text;
}

/** Chooses the compact HUD text size used by one style role. */
function getTextSize(style: "title" | "heading" | "label" | "value" | "success"): number {
  if (style === "title") {
    return 20;
  }

  if (style === "heading") {
    return 15;
  }

  if (style === "label" || style === "success") {
    return 11;
  }

  return 13;
}

/**
 * Chooses the semantic tile fill color used by the starter renderer.
 *
 * Entrance and goal colors win over buildability so important route landmarks
 * remain visible even if tile flags change.
 */
function chooseTileFill(tile: BoardTileSnapshot, isEntrance: boolean, isGoal: boolean): number {
  if (isEntrance) {
    return COLORS.entrance;
  }

  if (isGoal) {
    return COLORS.goal;
  }

  if (tile.blocked) {
    return COLORS.tileBlocked;
  }

  return tile.buildable ? COLORS.tileBuildable : COLORS.tile;
}

/**
 * Converts one selected tile into short HUD state copy.
 *
 * This is frontend copy derived from snapshot flags, not a gameplay rule.
 */
function formatTileState(tile: BoardTileSnapshot): string {
  if (tile.blocked) {
    return "Blocked by tower";
  }

  if (!tile.buildable) {
    return "Not buildable";
  }

  return "Buildable";
}

/** Formats a tower type id into compact title case for the HUD. */
function formatTowerType(towerType: string): string {
  return towerType
    .split("-")
    .filter(Boolean)
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join(" ");
}

/** Formats a generated-map shape id into compact HUD copy. */
function formatMapShape(shape: MapShape): string {
  if (shape === "hexagon") {
    return "Hexagon";
  }

  return shape.charAt(0).toUpperCase() + shape.slice(1);
}

/** Summarizes the current setup source for the panel subheading. */
function formatSetupSummary(): string {
  if (setupValidationMessage) {
    return setupValidationMessage;
  }

  if (snapshot.board.mapSource.kind === "generated") {
    return snapshot.board.mapSource.label;
  }

  return snapshot.board.mapSource.label;
}

/** Formats one editor tool id as compact button and panel copy. */
function formatEditorTool(tool: EditorTool): string {
  if (tool === "add") {
    return "Add tile";
  }

  if (tool === "erase") {
    return "Erase tile";
  }

  if (tool === "entrance") {
    return "Set entrance";
  }

  if (tool === "goal") {
    return "Set goal";
  }

  return "Toggle buildable";
}

/** Turns thrown validation or JSON errors into concise frontend notices. */
function formatSetupError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Encodes an axial coordinate into the tile id string used by snapshots. */
function formatCoordId(coord: HexCoord | AuthoredMapTileDefinition): TileId {
  return `${coord.q},${coord.r}`;
}

/** Creates an editable copy of a catalog map with draft-specific identity. */
function createEditableMapDraft(definition: AuthoredMapDefinition): AuthoredMapDefinition {
  return {
    id: "edited-session-map",
    label: "Edited Session Map",
    entrance: { ...definition.entrance },
    goal: { ...definition.goal },
    tiles: definition.tiles.map((tile) => ({ ...tile }))
  };
}

/** Fallback authored map used only if the built-in catalog fails to load. */
function createFallbackAuthoredMap(): AuthoredMapDefinition {
  return {
    id: "fallback-map",
    label: "Fallback Map",
    entrance: { q: -2, r: 0 },
    goal: { q: 2, r: 0 },
    tiles: [
      { q: -2, r: 0, buildable: false },
      { q: -1, r: 0 },
      { q: 0, r: 0 },
      { q: 1, r: 0 },
      { q: 2, r: 0, buildable: false }
    ]
  };
}

/** Renames an imported map id only when it would collide with the visible catalog. */
function makeSessionMapIdUnique(definition: AuthoredMapDefinition): AuthoredMapDefinition {
  const existingIds = new Set(getAuthoredCatalog().map((map) => map.id));

  if (!existingIds.has(definition.id)) {
    return definition;
  }

  for (let index = 1; index < 1000; index += 1) {
    const candidateId = `${definition.id}-${index}`;

    if (!existingIds.has(candidateId)) {
      return {
        ...definition,
        id: candidateId,
        label: `${definition.label} ${index}`
      };
    }
  }

  throw new RangeError(`Imported map id "${definition.id}" has too many session duplicates.`);
}

/** Replaces an existing map with the same id or inserts it into label/id order. */
function upsertAuthoredMap(
  maps: readonly AuthoredMapDefinition[],
  definition: AuthoredMapDefinition
): readonly AuthoredMapDefinition[] {
  return [...maps.filter((map) => map.id !== definition.id), definition].sort(
    (a, b) => a.label.localeCompare(b.label) || a.id.localeCompare(b.id)
  );
}

/** Validates the static browser-facing project map index shape. */
function parseProjectAuthoredMapIndex(value: unknown): ProjectAuthoredMapIndex {
  if (!isRecord(value) || !Array.isArray(value.maps)) {
    throw new TypeError("Project authored map index must contain a maps array.");
  }

  return {
    maps: value.maps.map((entry, index) => parseProjectAuthoredMapIndexEntry(entry, index))
  };
}

function parseProjectAuthoredMapIndexEntry(value: unknown, index: number): ProjectAuthoredMapIndexEntry {
  if (!isRecord(value)) {
    throw new TypeError(`Project authored map index entry ${index} must be an object.`);
  }

  return {
    id: readIndexString(value.id, `maps[${index}].id`),
    label: readIndexString(value.label, `maps[${index}].label`),
    file: readIndexString(value.file, `maps[${index}].file`)
  };
}

function parseProjectAuthoredMapSaveResponse(value: unknown): ProjectAuthoredMapSaveResponse {
  if (!isRecord(value) || !isRecord(value.map) || !isRecord(value.entry) || !Array.isArray(value.maps)) {
    throw new TypeError("Project save response has an unexpected shape.");
  }

  return {
    map: validateAuthoredMapDefinition(value.map as unknown as AuthoredMapDefinition),
    entry: parseProjectAuthoredMapIndexEntry(value.entry, 0),
    maps: value.maps.map((entry, index) => parseProjectAuthoredMapIndexEntry(entry, index))
  };
}

function parseProjectAuthoredMapDeleteResponse(value: unknown): ProjectAuthoredMapDeleteResponse {
  if (!isRecord(value) || typeof value.deletedId !== "string" || !Array.isArray(value.maps)) {
    throw new TypeError("Project delete response has an unexpected shape.");
  }

  return {
    deletedId: value.deletedId,
    maps: value.maps.map((entry, index) => parseProjectAuthoredMapIndexEntry(entry, index))
  };
}

async function readProjectApiError(response: Response): Promise<string> {
  try {
    const body = await response.json();

    if (isRecord(body) && typeof body.error === "string") {
      return body.error;
    }
  } catch {
    // Fall back to the HTTP status text below when the body is not JSON.
  }

  return `Project map request failed with HTTP ${response.status}.`;
}

function readIndexString(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new TypeError(`Project authored map index ${fieldName} must be a non-empty string.`);
  }

  return value.trim();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Converts machine-readable simulation feedback into HUD copy.
 *
 * Tile suffixes help users understand which selected or clicked tile caused a
 * rejected command.
 */
function formatNotice(notice: SimulationNotice): string {
  const targetSuffix = notice.tileId ? ` (${notice.tileId})` : notice.towerId ? ` (${notice.towerId})` : "";
  return `${NOTICE_TEXT[notice.code]}${targetSuffix}`;
}

/**
 * Converts a pointer event to canvas-local screen coordinates.
 *
 * Browser pointer positions are viewport-relative; subtracting the canvas bounds
 * makes them comparable to Pixi screen coordinates and HUD hit areas.
 */
function getCanvasPoint(event: PointerEvent): Vec2 {
  const bounds = app.canvas.getBoundingClientRect();

  return {
    x: event.clientX - bounds.left,
    y: event.clientY - bounds.top
  };
}

/**
 * Returns true when a point falls inside any HUD panel.
 *
 * This keeps native canvas tile selection from firing underneath Pixi UI
 * controls, even though both use the same canvas element.
 */
function isPointInsideHud(point: Vec2): boolean {
  return hudHitAreas.some(
    (area) =>
      point.x >= area.x &&
      point.x <= area.x + area.width &&
      point.y >= area.y &&
      point.y <= area.y + area.height
  );
}
