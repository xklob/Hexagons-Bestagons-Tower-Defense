/**
 * Browser starter for EDHB's first Pixi.js surface.
 *
 * Rendering is snapshot-driven: this file uses the public `RunController`
 * boundary, enqueues commands from UI input, and never mutates backend state
 * directly.
 *
 * Read this file as browser glue rather than gameplay logic. The rough flow is:
 *
 * 1. Grab the HTML controls from `index.html`.
 * 2. Create one Pixi `Application`, which owns the canvas and render loop.
 * 3. Keep a `RunController` as the only mutable simulation object.
 * 4. On clicks, enqueue public commands such as `startRun` or `buildTower`.
 * 5. On each animation frame, advance fixed simulation ticks and redraw from
 *    the latest read-only snapshot.
 *
 * A few frontend terms used below:
 *
 * - "world space" means backend simulation coordinates from snapshots.
 * - "screen space" means pixel coordinates inside the browser canvas.
 * - Pixi's "stage" is the root container for everything drawn on the canvas.
 * - `Graphics` is Pixi's immediate-shape drawing helper for circles, lines,
 *   polygons, and rectangles.
 */

import { Application, Graphics } from "pixi.js";
import { FIXED_DT, RunController } from "../index.js";
import type {
  BoardTileSnapshot,
  RunSnapshot,
  SimulationNotice,
  SimulationNoticeCode,
  TileId,
  Vec2
} from "../index.js";
import { drawHex, findTileAtPoint, squaredDistance, toScreen, type BoardLayout } from "./lib.js";

// Pixi colors are plain numeric RGB hex values. Keeping them together makes it
// easier to tune the starter's visual language without hunting through drawing
// code.
const COLORS = {
  field: 0x11140f,
  panel: 0x1a2018,
  grid: 0x586251,
  gridMuted: 0x343d34,
  path: 0x60a5fa,
  command: 0x2dd4bf,
  threat: 0xf43f5e,
  projectile: 0xf59e0b,
  text: 0xf8fafc,
  tile: 0x222a20,
  tileBuildable: 0x263226,
  tileBlocked: 0x43513f,
  entrance: 0x2dd4bf,
  goal: 0xf59e0b
} as const;

// The backend emits machine-readable notice codes so core simulation state does
// not contain UI copy. This frontend layer translates those codes into text.
const NOTICE_TEXT: Record<SimulationNoticeCode, string> = {
  buildRejectedNoPath: "Build rejected: path would be blocked.",
  buildRejectedOccupiedTile: "Build rejected: enemy occupies that tile.",
  buildRejectedInvalidTile: "Build rejected: tile does not exist.",
  buildRejectedTileUnavailable: "Build rejected: tile is unavailable.",
  buildRejectedInsufficientMoney: "Build rejected: not enough money.",
  runAlreadyStarted: "Run has already started."
};

// Frame catch-up is purely a browser loop concern. Gameplay scale, range, and
// health values come from snapshots so rendering follows the current run state.
const MAX_FRAME_CATCHUP_SECONDS = 0.25;

// `index.html` owns these elements. Fetching them once at startup keeps the rest
// of the file strongly typed and lets the app fail loudly if the markup changes.
const stageHost = getRequiredElement<HTMLDivElement>("stage-host");
const statusValue = getRequiredElement<HTMLElement>("status-value");
const tickValue = getRequiredElement<HTMLElement>("tick-value");
const healthValue = getRequiredElement<HTMLElement>("health-value");
const moneyValue = getRequiredElement<HTMLElement>("money-value");
const towerCount = getRequiredElement<HTMLElement>("tower-count");
const enemyCount = getRequiredElement<HTMLElement>("enemy-count");
const projectileCount = getRequiredElement<HTMLElement>("projectile-count");
const pathVersion = getRequiredElement<HTMLElement>("path-version");
const waveProgress = getRequiredElement<HTMLElement>("wave-progress");
const waveState = getRequiredElement<HTMLElement>("wave-state");
const waveRemaining = getRequiredElement<HTMLElement>("wave-remaining");
const waveCountdown = getRequiredElement<HTMLElement>("wave-countdown");
const noticeValue = getRequiredElement<HTMLElement>("notice-value");
const waveButton = getRequiredElement<HTMLButtonElement>("wave-button");
const pauseButton = getRequiredElement<HTMLButtonElement>("pause-button");
const resetButton = getRequiredElement<HTMLButtonElement>("reset-button");

const app = new Application();

// Vite runs this file as an ES module, so top-level `await` is allowed. Pixi's
// async init creates the renderer, attaches it to `stageHost`, and keeps the
// canvas sized to that element.
await app.init({
  resizeTo: stageHost,
  backgroundColor: COLORS.field,
  antialias: true,
  autoDensity: true,
  resolution: Math.min(window.devicePixelRatio, 2)
});

stageHost.appendChild(app.canvas);
app.canvas.setAttribute("aria-label", "EDHB Pixi simulation canvas");

const boardLayer = new Graphics();
const pathLayer = new Graphics();
const rangeLayer = new Graphics();
const entityLayer = new Graphics();

// Each `Graphics` object is a separate drawing layer inside the same canvas.
// Later layers are painted over earlier layers, so entities appear above the
// board and tower range rings.
app.stage.addChild(boardLayer, pathLayer, rangeLayer, entityLayer);

// `controller` owns the real mutable game state. Everything else here is
// frontend state: the latest copy-safe snapshot, pause flag, time accumulator,
// last notice text, and the latest world-to-screen layout.
let controller = new RunController();
let snapshot = controller.getSnapshot();
let paused = false;
let accumulator = 0;
let latestNotice = "Ready";
let latestLayout = buildLayout(snapshot);

waveButton.addEventListener("click", () => {
  // Commands are applied by `RunController.tick`, so `enqueueAndStep` advances
  // one tick immediately to make button clicks visibly affect the board.
  enqueueAndStep({ type: "startRun", commandId: `run-${snapshot.tick}` });
});

pauseButton.addEventListener("click", () => {
  // Pausing is a frontend concern. It stops this render loop from auto-ticking
  // but does not change the backend run status stored in the snapshot.
  paused = !paused;
  updatePauseButton();
  render();
});

resetButton.addEventListener("click", () => {
  // A reset creates a brand-new controller instead of trying to undo state
  // fields by hand. That keeps the starter aligned with backend defaults.
  controller = new RunController();
  snapshot = controller.getSnapshot();
  paused = false;
  accumulator = 0;
  latestNotice = "Ready";
  updatePauseButton();
  render();
});

app.canvas.addEventListener("pointerdown", (event) => {
  // Browser pointer events report viewport coordinates. Convert them into
  // canvas-local pixels, then find which rendered hex is under the pointer.
  const targetTile = findTileAtPoint(getCanvasPoint(event), snapshot, latestLayout);

  // The backend will reject invalid commands too, but skipping obviously
  // unavailable tiles here avoids sending noisy commands for normal clicks.
  if (!targetTile || !targetTile.buildable || targetTile.blocked) {
    return;
  }

  enqueueAndStep({
    type: "buildTower",
    tileId: targetTile.id,
    commandId: `build-${targetTile.id}-${snapshot.tick}`
  });
});

app.ticker.add((ticker) => {
  // Pixi calls this callback once per rendered animation frame. Frame timing is
  // variable, but the simulation expects fixed `FIXED_DT` steps for deterministic
  // behavior, so the accumulator below converts frame time into fixed ticks.
  if (paused || !shouldAutoAdvance(snapshot)) {
    return;
  }

  // Clamp catch-up after tab sleeps or long frames. Without this cap, the app
  // could try to simulate many seconds of missed time in one browser frame.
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
 * `document.getElementById` only knows that it returns `HTMLElement | null`.
 * The generic type parameter lets callers say "this one is a button" or "this
 * one is a div" after the required null check has passed.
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
 * This is used for direct user actions. Advancing immediately keeps clicks from
 * feeling delayed while still going through the public command queue.
 */
function enqueueAndStep(command: Parameters<RunController["enqueueCommand"]>[0]): void {
  controller.enqueueCommand(command);
  controller.tick(FIXED_DT);
  accumulator = 0;
  snapshot = controller.getSnapshot();
  render();
}

/**
 * Returns whether the browser loop should advance the backend automatically.
 *
 * The starter idles on static states such as "ready" with no enemies or shots
 * so the tick counter does not climb while the player is just looking around.
 */
function shouldAutoAdvance(currentSnapshot: RunSnapshot): boolean {
  return (
    currentSnapshot.status === "running" ||
    currentSnapshot.enemies.length > 0 ||
    currentSnapshot.projectiles.length > 0
  );
}

/**
 * Redraws all Pixi layers and mirrors snapshot counters into the DOM.
 *
 * Pixi shapes are not patched incrementally here. Each render clears and
 * rebuilds the simple starter scene from the latest snapshot, which is easier
 * to reason about while the game surface is small.
 */
function render(): void {
  latestLayout = buildLayout(snapshot);
  drawBoard(snapshot, latestLayout);
  drawPath(snapshot, latestLayout);
  drawEntities(snapshot, latestLayout);
  updateReadout(snapshot);
}

/**
 * Builds a screen-space transform that keeps the small default board centered.
 *
 * Backend snapshots store positions in stable world units. The browser canvas
 * can have many sizes and device pixel ratios, so rendering first computes a
 * scale plus offsets, then every drawing function calls `toScreen`.
 */
function buildLayout(currentSnapshot: RunSnapshot): BoardLayout {
  // Pixi reports the drawable canvas area through `app.screen`. Guarding with
  // `Math.max(..., 1)` prevents divide-by-zero math during early resize states.
  const width = Math.max(app.screen.width, 1);
  const height = Math.max(app.screen.height, 1);
  const centers = currentSnapshot.board.tiles.map((tile) => tile.center);
  const tileRadius = currentSnapshot.board.tileRadius;

  // Build a world-space bounding box around every tile center, expanded by one
  // tile radius so the edge hexes fit inside the viewport instead of clipping.
  const minX = Math.min(...centers.map((center) => center.x)) - tileRadius;
  const maxX = Math.max(...centers.map((center) => center.x)) + tileRadius;
  const minY = Math.min(...centers.map((center) => center.y)) - tileRadius;
  const maxY = Math.max(...centers.map((center) => center.y)) + tileRadius;
  const worldWidth = Math.max(maxX - minX, 1);
  const worldHeight = Math.max(maxY - minY, 1);
  const padding = 36;

  // Use whichever dimension is more constrained so the full board fits. The
  // minimum scale keeps degenerate or tiny host elements from producing zero
  // sized drawing commands.
  const scale = Math.max(0.1, Math.min((width - padding * 2) / worldWidth, (height - padding * 2) / worldHeight));
  const renderedWidth = worldWidth * scale;
  const renderedHeight = worldHeight * scale;

  return {
    // The offsets center the rendered board and also cancel out any negative
    // world coordinates from the backend board layout.
    offsetX: (width - renderedWidth) / 2 - minX * scale,
    offsetY: (height - renderedHeight) / 2 - minY * scale,
    scale,
    tileRadius: tileRadius * scale * 0.92
  };
}

/**
 * Draws board cells, entrance and goal tinting, and blocked placements.
 *
 * The board snapshot already tells us tile identity, center position, whether a
 * tile is buildable, whether it is blocked, and which path is currently valid.
 */
function drawBoard(currentSnapshot: RunSnapshot, layout: BoardLayout): void {
  // A Set makes repeated "is this tile on the current path?" checks cheap and
  // keeps the drawing loop readable.
  const pathTiles = new Set(currentSnapshot.board.currentPath);

  // `Graphics` instances remember previous drawing commands. Clear first so a
  // new snapshot replaces the old board instead of drawing on top of it.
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
 * Draws the current route from the authoritative snapshot path.
 *
 * The path is stored as tile ids, not as coordinates. This function looks up
 * each tile, converts the center to screen pixels, then draws one connected
 * route line.
 */
function drawPath(currentSnapshot: RunSnapshot, layout: BoardLayout): void {
  const tilesById = new Map(currentSnapshot.board.tiles.map((tile) => [tile.id, tile]));
  const routePoints: Vec2[] = [];

  pathLayer.clear();

  for (const tileId of currentSnapshot.board.currentPath) {
    const tile = tilesById.get(tileId);

    // The guard protects rendering if a future snapshot ever contains a stale
    // path id. The backend should avoid that, but the frontend can still draw
    // the valid portion instead of crashing.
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
 * Draws tower range, towers, enemies, projectiles, and enemy health bars.
 *
 * These shapes are intentionally simple: circles for current positions, lines
 * for projectile travel during the last tick, and small rectangles for health.
 */
function drawEntities(currentSnapshot: RunSnapshot, layout: BoardLayout): void {
  rangeLayer.clear();
  entityLayer.clear();

  for (const tower of currentSnapshot.towers) {
    const center = toScreen(tower.position, layout);

    // Range rings go on their own layer so they can sit below moving entities
    // without being hidden by the board cells.
    rangeLayer
      .circle(center.x, center.y, tower.range * layout.scale)
      .stroke({ color: COLORS.command, alpha: 0.18, width: Math.max(1, layout.scale * 1.25) });

    entityLayer.circle(center.x, center.y, Math.max(6, layout.tileRadius * 0.28)).fill({ color: COLORS.command });
    entityLayer
      .circle(center.x, center.y, Math.max(10, layout.tileRadius * 0.42))
      .stroke({ color: COLORS.text, alpha: 0.82, width: 1.5 });
  }

  for (const projectile of currentSnapshot.projectiles) {
    const previous = toScreen(projectile.previousPosition, layout);
    const current = toScreen(projectile.position, layout);

    // Projectiles expose both previous and current positions so the frontend can
    // show their swept movement instead of a single hard-to-see dot.
    entityLayer
      .moveTo(previous.x, previous.y)
      .lineTo(current.x, current.y)
      .stroke({ color: COLORS.projectile, alpha: 0.55, width: Math.max(2, layout.scale * 1.5) });
    entityLayer
      .circle(current.x, current.y, Math.max(3, projectile.radius * layout.scale))
      .fill({ color: COLORS.projectile });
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

/**
 * Mirrors snapshot fields into the surrounding HTML controls and readout.
 *
 * Canvas is good for shapes, but text in normal HTML is easier to style,
 * select, and announce through accessibility APIs.
 */
function updateReadout(currentSnapshot: RunSnapshot): void {
  const latestSnapshotNotice = currentSnapshot.notices.at(-1);

  // Notices are only emitted when something new happens. Keep displaying the
  // last notice instead of reverting to blank text on every later snapshot.
  if (latestSnapshotNotice) {
    latestNotice = formatNotice(latestSnapshotNotice);
  }

  statusValue.textContent = currentSnapshot.status;
  tickValue.textContent = currentSnapshot.tick.toString();
  healthValue.textContent = currentSnapshot.health.toString();
  moneyValue.textContent = currentSnapshot.money.toString();
  towerCount.textContent = currentSnapshot.towers.length.toString();
  enemyCount.textContent = currentSnapshot.enemies.length.toString();
  projectileCount.textContent = currentSnapshot.projectiles.length.toString();
  pathVersion.textContent = currentSnapshot.board.pathVersion.toString();
  waveProgress.textContent =
    currentSnapshot.wave.currentWaveNumber === null
      ? `-/${currentSnapshot.wave.totalWaves}`
      : `${currentSnapshot.wave.currentWaveNumber}/${currentSnapshot.wave.totalWaves}`;
  waveState.textContent = currentSnapshot.wave.status;
  waveRemaining.textContent = currentSnapshot.wave.remainingEnemies.toString();
  waveCountdown.textContent = formatWaveCountdown(currentSnapshot);
  noticeValue.textContent = latestNotice;
  waveButton.disabled = currentSnapshot.status !== "ready";
}

/** Keeps the pause button label synchronized with the frontend pause flag. */
function updatePauseButton(): void {
  pauseButton.textContent = paused ? "Resume" : "Pause";
}

/** Formats the active wave timer into compact readout text. */
function formatWaveCountdown(currentSnapshot: RunSnapshot): string {
  if (currentSnapshot.wave.status === "waiting") {
    return `${currentSnapshot.wave.nextWaveIn.toFixed(1)}s`;
  }

  if (currentSnapshot.wave.status === "spawning" && currentSnapshot.wave.remainingEnemies > 0) {
    return `${currentSnapshot.wave.nextSpawnIn.toFixed(1)}s`;
  }

  return "-";
}

/**
 * Chooses the semantic tile color used by the current starter renderer.
 *
 * Entrance and goal colors win over regular buildability so those important
 * board landmarks remain visible even if their tile flags change later.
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
 * Converts a pointer event to canvas-local screen coordinates.
 *
 * `clientX` and `clientY` are relative to the browser viewport. Subtracting the
 * canvas bounds moves the origin to the top-left corner of the canvas.
 */
function getCanvasPoint(event: PointerEvent): Vec2 {
  const bounds = app.canvas.getBoundingClientRect();

  return {
    x: event.clientX - bounds.left,
    y: event.clientY - bounds.top
  };
}

/**
 * Formats machine-readable simulation feedback into starter UI copy.
 *
 * Keeping this translation here preserves the rule that backend notices stay
 * structured and UI text stays in frontend code.
 */
function formatNotice(notice: SimulationNotice): string {
  const tileSuffix = notice.tileId ? ` (${notice.tileId})` : "";
  return `${NOTICE_TEXT[notice.code]}${tileSuffix}`;
}
