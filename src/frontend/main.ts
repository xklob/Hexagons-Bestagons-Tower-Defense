/**
 * Browser starter for EDHB's first Pixi.js surface.
 *
 * Rendering is snapshot-driven: this file uses the public `RunController`
 * boundary, enqueues commands from UI input, and never mutates backend state
 * directly.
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

const NOTICE_TEXT: Record<SimulationNoticeCode, string> = {
  buildRejectedNoPath: "Build rejected: path would be blocked.",
  buildRejectedOccupiedTile: "Build rejected: enemy occupies that tile.",
  buildRejectedInvalidTile: "Build rejected: tile does not exist.",
  buildRejectedTileUnavailable: "Build rejected: tile is unavailable.",
  buildRejectedInsufficientMoney: "Build rejected: not enough money.",
  waveAlreadyActive: "Wave is already active."
};

const WORLD_TILE_RADIUS = 32;
const STARTER_TOWER_RANGE = 125;
const DRONE_MAX_HP = 18;
const MAX_FRAME_CATCHUP_SECONDS = 0.25;

interface BoardLayout {
  offsetX: number;
  offsetY: number;
  scale: number;
  tileRadius: number;
}

const stageHost = getRequiredElement<HTMLDivElement>("stage-host");
const statusValue = getRequiredElement<HTMLElement>("status-value");
const tickValue = getRequiredElement<HTMLElement>("tick-value");
const healthValue = getRequiredElement<HTMLElement>("health-value");
const moneyValue = getRequiredElement<HTMLElement>("money-value");
const towerCount = getRequiredElement<HTMLElement>("tower-count");
const enemyCount = getRequiredElement<HTMLElement>("enemy-count");
const projectileCount = getRequiredElement<HTMLElement>("projectile-count");
const pathVersion = getRequiredElement<HTMLElement>("path-version");
const noticeValue = getRequiredElement<HTMLElement>("notice-value");
const waveButton = getRequiredElement<HTMLButtonElement>("wave-button");
const pauseButton = getRequiredElement<HTMLButtonElement>("pause-button");
const resetButton = getRequiredElement<HTMLButtonElement>("reset-button");

const app = new Application();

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

app.stage.addChild(boardLayer, pathLayer, rangeLayer, entityLayer);

let controller = new RunController();
let snapshot = controller.getSnapshot();
let paused = false;
let accumulator = 0;
let latestNotice = "Ready";
let latestLayout = buildLayout(snapshot);

waveButton.addEventListener("click", () => {
  enqueueAndStep({ type: "startWave", commandId: `wave-${snapshot.tick}` });
});

pauseButton.addEventListener("click", () => {
  paused = !paused;
  updatePauseButton();
  render();
});

resetButton.addEventListener("click", () => {
  controller = new RunController();
  snapshot = controller.getSnapshot();
  paused = false;
  accumulator = 0;
  latestNotice = "Ready";
  updatePauseButton();
  render();
});

app.canvas.addEventListener("pointerdown", (event) => {
  const targetTile = findTileAtPoint(getCanvasPoint(event), snapshot, latestLayout);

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

/** Returns a required DOM element with a narrower static type. */
function getRequiredElement<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);

  if (!element) {
    throw new Error(`Missing required element #${id}.`);
  }

  return element as T;
}

/** Applies one public command and advances a single deterministic tick. */
function enqueueAndStep(command: Parameters<RunController["enqueueCommand"]>[0]): void {
  controller.enqueueCommand(command);
  controller.tick(FIXED_DT);
  accumulator = 0;
  snapshot = controller.getSnapshot();
  render();
}

/** The starter only auto-runs while active gameplay is visible. */
function shouldAutoAdvance(currentSnapshot: RunSnapshot): boolean {
  return (
    currentSnapshot.status === "running" ||
    currentSnapshot.enemies.length > 0 ||
    currentSnapshot.projectiles.length > 0
  );
}

/** Redraws all Pixi layers and mirrors snapshot counters into the DOM. */
function render(): void {
  latestLayout = buildLayout(snapshot);
  drawBoard(snapshot, latestLayout);
  drawPath(snapshot, latestLayout);
  drawEntities(snapshot, latestLayout);
  updateReadout(snapshot);
}

/** Builds a screen-space transform that keeps the small default board centered. */
function buildLayout(currentSnapshot: RunSnapshot): BoardLayout {
  const width = Math.max(app.screen.width, 1);
  const height = Math.max(app.screen.height, 1);
  const centers = currentSnapshot.board.tiles.map((tile) => tile.center);
  const minX = Math.min(...centers.map((center) => center.x)) - WORLD_TILE_RADIUS;
  const maxX = Math.max(...centers.map((center) => center.x)) + WORLD_TILE_RADIUS;
  const minY = Math.min(...centers.map((center) => center.y)) - WORLD_TILE_RADIUS;
  const maxY = Math.max(...centers.map((center) => center.y)) + WORLD_TILE_RADIUS;
  const worldWidth = Math.max(maxX - minX, 1);
  const worldHeight = Math.max(maxY - minY, 1);
  const padding = 36;
  const scale = Math.max(0.1, Math.min((width - padding * 2) / worldWidth, (height - padding * 2) / worldHeight));
  const renderedWidth = worldWidth * scale;
  const renderedHeight = worldHeight * scale;

  return {
    offsetX: (width - renderedWidth) / 2 - minX * scale,
    offsetY: (height - renderedHeight) / 2 - minY * scale,
    scale,
    tileRadius: WORLD_TILE_RADIUS * scale * 0.92
  };
}

/** Draws board cells, entrance and goal tinting, and blocked placements. */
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

/** Draws the current route from the authoritative snapshot path. */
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

/** Draws tower range, towers, enemies, projectiles, and enemy health bars. */
function drawEntities(currentSnapshot: RunSnapshot, layout: BoardLayout): void {
  rangeLayer.clear();
  entityLayer.clear();

  for (const tower of currentSnapshot.towers) {
    const center = toScreen(tower.position, layout);

    rangeLayer
      .circle(center.x, center.y, STARTER_TOWER_RANGE * layout.scale)
      .stroke({ color: COLORS.command, alpha: 0.18, width: Math.max(1, layout.scale * 1.25) });

    entityLayer.circle(center.x, center.y, Math.max(6, layout.tileRadius * 0.28)).fill({ color: COLORS.command });
    entityLayer
      .circle(center.x, center.y, Math.max(10, layout.tileRadius * 0.42))
      .stroke({ color: COLORS.text, alpha: 0.82, width: 1.5 });
  }

  for (const projectile of currentSnapshot.projectiles) {
    const previous = toScreen(projectile.previousPosition, layout);
    const current = toScreen(projectile.position, layout);

    entityLayer
      .moveTo(previous.x, previous.y)
      .lineTo(current.x, current.y)
      .stroke({ color: COLORS.projectile, alpha: 0.55, width: Math.max(2, layout.scale * 1.5) });
    entityLayer.circle(current.x, current.y, Math.max(3, layout.scale * 4)).fill({ color: COLORS.projectile });
  }

  for (const enemy of currentSnapshot.enemies) {
    const center = toScreen(enemy.position, layout);
    const radius = Math.max(7, layout.tileRadius * 0.27);
    const healthRatio = Math.max(0, Math.min(enemy.hp / DRONE_MAX_HP, 1));
    const barWidth = Math.max(18, layout.tileRadius * 0.8);
    const barX = center.x - barWidth / 2;
    const barY = center.y - radius - 8;

    entityLayer.circle(center.x, center.y, radius).fill({ color: COLORS.threat });
    entityLayer.circle(center.x, center.y, radius).stroke({ color: COLORS.text, alpha: 0.7, width: 1 });
    entityLayer.rect(barX, barY, barWidth, 3).fill({ color: COLORS.gridMuted });
    entityLayer.rect(barX, barY, barWidth * healthRatio, 3).fill({ color: COLORS.threat });
  }
}

/** Mirrors snapshot fields into the surrounding HTML controls and readout. */
function updateReadout(currentSnapshot: RunSnapshot): void {
  const latestSnapshotNotice = currentSnapshot.notices.at(-1);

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
  noticeValue.textContent = latestNotice;
}

/** Keeps the pause button label synchronized with the current running state. */
function updatePauseButton(): void {
  pauseButton.textContent = paused ? "Resume" : "Pause";
}

/** Chooses the semantic tile color used by the current starter renderer. */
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

/** Draws one pointy-top hex in screen space. */
function drawHex(
  graphics: Graphics,
  center: Vec2,
  radius: number,
  fillColor: number,
  strokeColor: number,
  alpha: number
): void {
  graphics
    .poly(hexPoints(center, radius))
    .fill({ color: fillColor, alpha })
    .stroke({ color: strokeColor, alpha: 0.86, width: Math.max(1, radius * 0.04) });
}

/** Returns six vertices for a pointy-top hex as Pixi's flat point array. */
function hexPoints(center: Vec2, radius: number): number[] {
  const points: number[] = [];

  for (let side = 0; side < 6; side += 1) {
    const angle = (Math.PI / 180) * (60 * side - 30);
    points.push(center.x + radius * Math.cos(angle), center.y + radius * Math.sin(angle));
  }

  return points;
}

/** Converts a world-space backend position into Pixi screen coordinates. */
function toScreen(point: Vec2, layout: BoardLayout): Vec2 {
  return {
    x: point.x * layout.scale + layout.offsetX,
    y: point.y * layout.scale + layout.offsetY
  };
}

/** Converts a pointer event to canvas-local screen coordinates. */
function getCanvasPoint(event: PointerEvent): Vec2 {
  const bounds = app.canvas.getBoundingClientRect();

  return {
    x: event.clientX - bounds.left,
    y: event.clientY - bounds.top
  };
}

/** Finds the nearest tile whose visible hex area contains the pointer. */
function findTileAtPoint(point: Vec2, currentSnapshot: RunSnapshot, layout: BoardLayout): BoardTileSnapshot | undefined {
  let bestTile: BoardTileSnapshot | undefined;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const tile of currentSnapshot.board.tiles) {
    const center = toScreen(tile.center, layout);
    const distanceSquared = squaredDistance(point, center);

    if (distanceSquared < bestDistance && distanceSquared <= layout.tileRadius * layout.tileRadius) {
      bestDistance = distanceSquared;
      bestTile = tile;
    }
  }

  return bestTile;
}

/** Formats machine-readable simulation feedback into starter UI copy. */
function formatNotice(notice: SimulationNotice): string {
  const tileSuffix = notice.tileId ? ` (${notice.tileId})` : "";
  return `${NOTICE_TEXT[notice.code]}${tileSuffix}`;
}

/** Small local helper to avoid repeated square roots during hit testing. */
function squaredDistance(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}
