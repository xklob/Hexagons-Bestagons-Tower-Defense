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
import { createGameState, DEFAULT_MAP_GENERATION_SETTINGS, FIXED_DT, MAP_RADIUS_LIMITS, RunController } from "../index.js";
import type {
  BoardTileSnapshot,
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
import { drawHex, findTileAtPoint, toScreen, type BoardLayout } from "./lib.js";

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
  waveProgressBar
);

// The controller is the only mutable gameplay object. Remaining state here is
// presentation state needed to render the latest snapshot and selected tile.
let setupSettings: MapGenerationSettings = { ...DEFAULT_MAP_GENERATION_SETTINGS };
let lockedSettings: MapGenerationSettings = { ...DEFAULT_MAP_GENERATION_SETTINGS };
let settingsLocked = false;
let controller = new RunController(createGameState(setupSettings));
let snapshot = controller.getSnapshot();
let selectedTileId: TileId | null = null;
let paused = false;
let accumulator = 0;
let latestNotice = "Ready";
let latestLayout = buildLayout(snapshot);
let hudHitAreas: HudHitArea[] = [];
let selectedTowerType: TowerTypeId = "basic";

app.canvas.addEventListener("pointerdown", (event) => {
  const point = getCanvasPoint(event);

  if (isPointInsideHud(point)) {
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

  if (!settingsLocked) {
    lockedSettings = { ...setupSettings };
    settingsLocked = true;
    controller = new RunController(createGameState(lockedSettings));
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
  controller = new RunController(createGameState(settingsLocked ? lockedSettings : setupSettings));
  snapshot = controller.getSnapshot();
  selectedTileId = null;
  paused = false;
  accumulator = 0;
  latestNotice = "Ready";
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
 * factory used by tests instead of mutating `GameState` by hand.
 */
function rebuildSetupPreview(): void {
  controller = new RunController(createGameState(setupSettings));
  snapshot = controller.getSnapshot();
  selectedTileId = null;
  paused = false;
  accumulator = 0;
  latestNotice = "Ready";
  render();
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
 * Draws pre-run generated-map controls in the selected-tile panel.
 *
 * These controls exist only before the first start. Once a map starts, settings
 * are locked and the panel returns to selected-tile and tower information.
 */
function drawSetupPanel(metrics: HudMetrics): void {
  const panel = metrics.selectedPanel;
  const x = panel.x + HUD_CONTENT_PADDING;
  const y = panel.y + HUD_CONTENT_PADDING;
  const radiusLimits = MAP_RADIUS_LIMITS[setupSettings.shape];
  const routeLength = snapshot.board.currentPath.length;
  const tileCount = snapshot.board.tiles.length;

  addHudText("Map Setup", x, y, "heading");
  addHudText(`${formatMapShape(setupSettings.shape)} radius ${setupSettings.radius}`, x, y + 24, "success");
  addHudText("Shape", x, y + 62, "label");
  addHudText("Radius", x, y + 126, "label");
  addHudText(`${setupSettings.radius}`, x + SETUP_RADIUS_BUTTON_WIDTH + 18, y + 150, "title");
  addHudText(`Range ${radiusLimits.min}-${radiusLimits.max}`, x + 170, y + 156, "label");
  addHudText(`Tiles ${tileCount}`, x, y + 204, "value");
  addHudText(`Route ${routeLength}`, x + 112, y + 204, "value");
  addHudText(`Start ${snapshot.board.entranceTileId}`, x, y + 234, "label");
  addHudText(`Goal ${snapshot.board.goalTileId}`, x + 112, y + 234, "label");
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
  const radiusLimits = MAP_RADIUS_LIMITS[setupSettings.shape];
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
  squareMapButton.position.set(setupX, setupY + 84);
  hexagonMapButton.position.set(setupX + SETUP_SHAPE_BUTTON_WIDTH + BUTTON_GAP, setupY + 84);
  spiralMapButton.position.set(setupX + (SETUP_SHAPE_BUTTON_WIDTH + BUTTON_GAP) * 2, setupY + 84);
  radiusDownButton.position.set(setupX, setupY + 150);
  radiusUpButton.position.set(setupX + SETUP_RADIUS_BUTTON_WIDTH + 56, setupY + 150);

  startButton.enabled = snapshot.status === "ready";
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
  squareMapButton.visible = setupOpen;
  hexagonMapButton.visible = setupOpen;
  spiralMapButton.visible = setupOpen;
  radiusDownButton.visible = setupOpen;
  radiusUpButton.visible = setupOpen;
  squareMapButton.enabled = setupOpen;
  hexagonMapButton.enabled = setupOpen;
  spiralMapButton.enabled = setupOpen;
  radiusDownButton.enabled = setupOpen && setupSettings.radius > radiusLimits.min;
  radiusUpButton.enabled = setupOpen && setupSettings.radius < radiusLimits.max;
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
  const compactPreferredSelectedHeight = 296;
  const compactMinSelectedHeight = 250;
  const compactBoardY = topPanel.y + topPanel.height + HUD_MARGIN;
  const compactAvailableBelowTop =
    height - compactBoardY - compactNoticeGap - 42 - compactSelectedGap - compactBottomMargin;
  const compactSelectedHeight = Math.min(
    compactPreferredSelectedHeight,
    Math.max(compactMinSelectedHeight, compactAvailableBelowTop - compactMinBoardHeight)
  );
  const nonCompactContentY = topPanel.y + topPanel.height + HUD_PANEL_GAP;
  const selectedHeight = isCompact ? compactSelectedHeight : Math.min(362, Math.max(300, height - nonCompactContentY - 74));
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
