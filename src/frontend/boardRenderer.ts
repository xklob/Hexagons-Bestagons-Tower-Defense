/**
 * Board and entity renderer for EDHB's Pixi battlefield.
 *
 * `BoardRenderer` owns the tactical Pixi layers: board cells, route line,
 * tower ranges, selection highlights, towers, enemies, projectiles, and combat
 * effects. It redraws from `RunSnapshot` values and never mutates gameplay
 * state.
 */

import { Container, Graphics } from "pixi.js";
import type { BoardTileSnapshot, RunSnapshot, Vec2 } from "../index.js";
import {
  BOARD_LAYOUT_MIN_SCALE,
  BOARD_RENDER_TILE_RADIUS_SCALE,
  BOARD_VIEWPORT_COMPACT_PADDING,
  BOARD_VIEWPORT_PADDING,
  COLORS
} from "./constants.js";
import { drawHex, toScreen, type BoardLayout } from "./lib.js";
import { ParticleEffectRenderer } from "./particleEffectRenderer.js";
import type { BoardRenderState, Renderer } from "./types.js";

/** Enemy snapshot shape used by local drawing helpers. */
type EnemyRenderSnapshot = RunSnapshot["enemies"][number];

const TOWER_BODY_TILE_RADIUS_RATIO = 0.9;
const TOWER_GHOST_TILE_RADIUS_RATIO = 0.9;
const TOWER_DETAIL_TILE_RADIUS_RATIO = 0.34;

/** Draws the tactical board layers and returns the latest board layout. */
export class BoardRenderer implements Renderer<BoardRenderState> {
  private readonly boardLayer = new Graphics();
  private readonly pathLayer = new Graphics();
  private readonly rangeLayer = new Graphics();
  private readonly selectionLayer = new Graphics();
  private readonly entityLayer = new Graphics();
  private readonly particleRenderer: ParticleEffectRenderer;

  /** Creates board layers inside the Pixi battlefield canvas. */
  constructor(
    stage: Container,
    private readonly screen: { width: number; height: number }
  ) {
    stage.addChild(this.boardLayer, this.pathLayer, this.rangeLayer, this.selectionLayer, this.entityLayer);
    this.particleRenderer = new ParticleEffectRenderer(stage);
  }

  /** Redraws all board-owned layers from the latest snapshot and selection state. */
  render(state: BoardRenderState): BoardLayout {
    const layout = buildBoardLayout(
      state.snapshot,
      this.screen.width,
      this.screen.height
    );
    this.drawBoard(state.snapshot, layout);
    this.drawPath(state.snapshot, layout);
    this.drawSelection(state, layout);
    this.drawEntities(state.snapshot, layout);
    this.particleRenderer.render(state.snapshot, layout);

    return layout;
  }

  /** Destroys Pixi graphics objects owned by this renderer. */
  destroy(): void {
    this.boardLayer.destroy();
    this.pathLayer.destroy();
    this.rangeLayer.destroy();
    this.selectionLayer.destroy();
    this.entityLayer.destroy();
    this.particleRenderer.destroy();
  }

  /** Draws board cells and path-aware tile outlines. */
  private drawBoard(currentSnapshot: RunSnapshot, layout: BoardLayout): void {
    const pathTiles = new Set(currentSnapshot.board.currentPath);

    this.boardLayer.clear();

    for (const tile of currentSnapshot.board.tiles) {
      const center = toScreen(tile.center, layout);
      const isEntrance = tile.id === currentSnapshot.board.entranceTileId;
      const isGoal = tile.id === currentSnapshot.board.goalTileId;
      const isPath = pathTiles.has(tile.id);
      const fillColor = chooseTileFill(tile, isEntrance, isGoal);
      const strokeColor = isPath ? COLORS.path : COLORS.grid;

      drawHex(this.boardLayer, center, layout.tileRadius, fillColor, strokeColor, isPath ? 0.96 : 0.78);
    }
  }

  /** Draws the current route from tile ids in the public board snapshot. */
  private drawPath(currentSnapshot: RunSnapshot, layout: BoardLayout): void {
    const tilesById = new Map(currentSnapshot.board.tiles.map((tile) => [tile.id, tile]));
    const routePoints: Vec2[] = [];

    this.pathLayer.clear();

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

    this.pathLayer.moveTo(firstPoint.x, firstPoint.y);

    for (const point of routePoints.slice(1)) {
      this.pathLayer.lineTo(point.x, point.y);
    }

    this.pathLayer.stroke({ color: COLORS.path, alpha: 0.7, width: Math.max(3, layout.scale * 3) });
  }

  /** Draws selected-tile feedback and the relevant tower range. */
  private drawSelection(state: BoardRenderState, layout: BoardLayout): void {
    const { selectedTile, selectedTower, placedTower } = state;

    this.selectionLayer.clear();

    if (!selectedTile) {
      return;
    }

    const center = toScreen(selectedTile.center, layout);

    if (placedTower) {
      if (placedTower.attackKind !== "wall") {
        const rangeColor = placedTower.attackKind === "boost" ? COLORS.path : COLORS.command;

        this.selectionLayer
          .circle(center.x, center.y, placedTower.range * layout.scale)
          .stroke({ color: rangeColor, alpha: 0.2, width: Math.max(1, layout.scale * 1.25) });
      }
    } else if (selectedTower && selectedTile.buildable && !selectedTile.blocked) {
      if (selectedTower.attackKind !== "wall") {
        this.selectionLayer
          .circle(center.x, center.y, selectedTower.range * layout.scale)
          .stroke({ color: COLORS.command, alpha: 0.14, width: Math.max(1, layout.scale) });
      }

      drawTowerGhost(this.selectionLayer, selectedTower.attackKind, center, layout.tileRadius);
    }

    drawHex(this.selectionLayer, center, layout.tileRadius * 1.04, COLORS.command, COLORS.text, 0.18);
  }

  /** Draws towers, tower ranges, enemies, projectiles, and health bars. */
  private drawEntities(currentSnapshot: RunSnapshot, layout: BoardLayout): void {
    this.rangeLayer.clear();
    this.entityLayer.clear();

    for (const tower of currentSnapshot.towers) {
      const center = toScreen(tower.position, layout);
      const rangeColor = tower.attackKind === "boost" ? COLORS.path : COLORS.command;

      if (tower.attackKind !== "wall") {
        this.rangeLayer
          .circle(center.x, center.y, tower.range * layout.scale)
          .stroke({ color: rangeColor, alpha: tower.attackKind === "boost" ? 0.24 : 0.18, width: Math.max(1, layout.scale * 1.25) });
      }

      drawTowerBody(this.entityLayer, tower.attackKind, center, layout.tileRadius);
    }

    for (const projectile of currentSnapshot.projectiles) {
      const previous = toScreen(projectile.previousPosition, layout);
      const current = toScreen(projectile.position, layout);
      const projectileColor = projectile.projectileType === "missile" ? COLORS.threat : COLORS.projectile;

      this.entityLayer
        .moveTo(previous.x, previous.y)
        .lineTo(current.x, current.y)
        .stroke({ color: projectileColor, alpha: 0.55, width: Math.max(2, layout.scale * 1.5) });
      this.entityLayer
        .circle(current.x, current.y, Math.max(3, projectile.radius * layout.scale))
        .fill({ color: projectileColor });
    }

    for (const effect of currentSnapshot.combatEffects) {
      drawCombatEffect(this.entityLayer, effect, layout);
    }

    for (const enemy of currentSnapshot.enemies) {
      drawSupportAura(this.entityLayer, enemy, layout);
    }

    for (const enemy of currentSnapshot.enemies) {
      const center = toScreen(enemy.position, layout);
      const radius = Math.max(7, enemy.radius * layout.scale);

      drawEnemyBody(this.entityLayer, enemy, center, radius);
      drawEnemyBars(this.entityLayer, enemy, center, radius, layout);
    }
  }
}

/** Builds a screen-space transform that keeps the board inside the battlefield viewport. */
export function buildBoardLayout(
  currentSnapshot: RunSnapshot,
  width: number,
  height: number
): BoardLayout {
  const centers = currentSnapshot.board.tiles.map((tile) => tile.center);
  const tileRadius = currentSnapshot.board.tileRadius;
  const minX = Math.min(...centers.map((center) => center.x)) - tileRadius;
  const maxX = Math.max(...centers.map((center) => center.x)) + tileRadius;
  const minY = Math.min(...centers.map((center) => center.y)) - tileRadius;
  const maxY = Math.max(...centers.map((center) => center.y)) + tileRadius;
  const worldWidth = Math.max(maxX - minX, 1);
  const worldHeight = Math.max(maxY - minY, 1);
  const viewport = { x: 0, y: 0, width, height };
  const compactPadding = Math.max(42, Math.min(width, height) * 0.12, BOARD_VIEWPORT_COMPACT_PADDING);
  const padding = width <= 760 ? compactPadding : BOARD_VIEWPORT_PADDING;
  const scale = Math.max(
    BOARD_LAYOUT_MIN_SCALE,
    Math.min((viewport.width - padding * 2) / worldWidth, (viewport.height - padding * 2) / worldHeight)
  );
  const renderedWidth = worldWidth * scale;
  const renderedHeight = worldHeight * scale;

  return {
    offsetX: viewport.x + (viewport.width - renderedWidth) / 2 - minX * scale,
    offsetY: viewport.y + (viewport.height - renderedHeight) / 2 - minY * scale,
    scale,
    tileRadius: tileRadius * scale * BOARD_RENDER_TILE_RADIUS_SCALE
  };
}

/** Draws one placed tower with a simple shape tied to its attack behavior. */
export function drawTowerBody(
  graphics: Graphics,
  attackKind: RunSnapshot["towers"][number]["attackKind"],
  center: Vec2,
  tileRadius: number
): void {
  const bodyRadius = Math.max(10, tileRadius * TOWER_BODY_TILE_RADIUS_RATIO);
  const detailRadius = Math.max(6, tileRadius * TOWER_DETAIL_TILE_RADIUS_RATIO);

  if (attackKind === "wall") {
    drawHex(graphics, center, bodyRadius, COLORS.wall, COLORS.textMuted, 0.96);
    graphics
      .moveTo(center.x - detailRadius, center.y)
      .lineTo(center.x + detailRadius, center.y)
      .moveTo(center.x, center.y - detailRadius)
      .lineTo(center.x, center.y + detailRadius)
      .stroke({ color: COLORS.text, alpha: 0.58, width: 1.2 });
    return;
  }

  const bodyColor = chooseTowerBodyColor(attackKind);

  drawHex(graphics, center, bodyRadius, bodyColor, COLORS.text, 0.96);

  if (attackKind === "laser") {
    graphics
      .poly([center.x, center.y - detailRadius, center.x + detailRadius, center.y, center.x, center.y + detailRadius, center.x - detailRadius, center.y])
      .fill({ color: COLORS.text, alpha: 0.78 });
    graphics.circle(center.x, center.y, detailRadius * 0.28).fill({ color: bodyColor });
    return;
  }

  if (attackKind === "missile") {
    const halfSize = detailRadius * 0.78;

    graphics
      .roundRect(center.x - halfSize, center.y - halfSize, halfSize * 2, halfSize * 2, 4)
      .fill({ color: COLORS.projectile, alpha: 0.9 })
      .stroke({ color: COLORS.text, alpha: 0.78, width: 1.4 });
    return;
  }

  if (attackKind === "boost") {
    graphics.circle(center.x, center.y, detailRadius * 1.08).stroke({ color: COLORS.command, alpha: 0.92, width: 2 });
    graphics
      .moveTo(center.x - detailRadius * 0.78, center.y)
      .lineTo(center.x + detailRadius * 0.78, center.y)
      .moveTo(center.x, center.y - detailRadius * 0.78)
      .lineTo(center.x, center.y + detailRadius * 0.78)
      .stroke({ color: COLORS.text, alpha: 0.82, width: 1.4 });
    return;
  }

  graphics.circle(center.x, center.y, detailRadius * 0.74).fill({ color: COLORS.text, alpha: 0.88 });
  graphics.circle(center.x, center.y, detailRadius * 1.08).stroke({ color: COLORS.text, alpha: 0.82, width: 1.5 });
}

/** Draws a translucent tower body for selected-tile build previews. */
export function drawTowerGhost(
  graphics: Graphics,
  attackKind: RunSnapshot["towerCatalog"][number]["attackKind"],
  center: Vec2,
  tileRadius: number
): void {
  const bodyRadius = Math.max(9, tileRadius * TOWER_GHOST_TILE_RADIUS_RATIO);
  const detailRadius = Math.max(5, tileRadius * TOWER_DETAIL_TILE_RADIUS_RATIO);
  const bodyColor = attackKind === "wall" ? COLORS.wall : chooseTowerBodyColor(attackKind);
  const fill = { color: COLORS.text, alpha: 0.28 };
  const stroke = { color: COLORS.text, alpha: 0.58, width: 1.25 };

  drawHex(graphics, center, bodyRadius, bodyColor, attackKind === "wall" ? COLORS.textMuted : COLORS.text, attackKind === "wall" ? 0.3 : 0.24);

  if (attackKind === "wall") {
    graphics
      .moveTo(center.x - detailRadius, center.y)
      .lineTo(center.x + detailRadius, center.y)
      .moveTo(center.x, center.y - detailRadius)
      .lineTo(center.x, center.y + detailRadius)
      .stroke(stroke);
    return;
  }

  if (attackKind === "laser") {
    graphics
      .poly([center.x, center.y - detailRadius, center.x + detailRadius, center.y, center.x, center.y + detailRadius, center.x - detailRadius, center.y])
      .fill(fill)
      .stroke(stroke);
    return;
  }

  if (attackKind === "missile") {
    const halfSize = detailRadius * 0.78;

    graphics
      .roundRect(center.x - halfSize, center.y - halfSize, halfSize * 2, halfSize * 2, 4)
      .fill(fill)
      .stroke(stroke);
    return;
  }

  if (attackKind === "boost") {
    graphics.circle(center.x, center.y, detailRadius * 1.08).stroke({ color: COLORS.command, alpha: 0.62, width: 1.75 });
    graphics
      .moveTo(center.x - detailRadius, center.y)
      .lineTo(center.x + detailRadius, center.y)
      .moveTo(center.x, center.y - detailRadius)
      .lineTo(center.x, center.y + detailRadius)
      .stroke(stroke);
    return;
  }

  graphics.circle(center.x, center.y, detailRadius * 1.08).fill(fill).stroke(stroke);
}

function chooseTowerBodyColor(attackKind: Exclude<RunSnapshot["towers"][number]["attackKind"], "wall">): number {
  if (attackKind === "laser") {
    return COLORS.path;
  }

  if (attackKind === "missile") {
    return COLORS.threat;
  }

  if (attackKind === "boost") {
    return COLORS.path;
  }

  return COLORS.command;
}

/** Draws transient combat feedback emitted by the backend snapshot. */
export function drawCombatEffect(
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

  if (effect.effectType !== "explosion") {
    return;
  }

  const center = toScreen(effect.position, layout);
  const radius = effect.radius * layout.scale * (0.35 + effect.progressRatio * 0.65);

  graphics
    .circle(center.x, center.y, Math.max(5, radius))
    .stroke({ color: COLORS.projectile, alpha: 0.24 + alpha * 0.58, width: Math.max(2, layout.scale * 2.2) });
}

/** Draws the support shield radius from snapshot data when an enemy grants auras. */
export function drawSupportAura(graphics: Graphics, enemy: EnemyRenderSnapshot, layout: BoardLayout): void {
  if (enemy.supportShieldRadius === null) {
    return;
  }

  const center = toScreen(enemy.position, layout);

  graphics
    .circle(center.x, center.y, enemy.supportShieldRadius * layout.scale)
    .stroke({ color: COLORS.shieldBonus, alpha: 0.16, width: Math.max(1, layout.scale * 1.2) });
}

/** Draws one enemy body using shape and color to identify its gameplay role. */
export function drawEnemyBody(graphics: Graphics, enemy: EnemyRenderSnapshot, center: Vec2, radius: number): void {
  const style = getEnemyVisualStyle(enemy.enemyType);

  if (enemy.enemyType === "fast") {
    graphics
      .poly([center.x, center.y - radius, center.x + radius, center.y, center.x, center.y + radius, center.x - radius, center.y])
      .fill({ color: style.fill })
      .stroke({ color: style.stroke, alpha: 0.82, width: 1 });
    return;
  }

  if (enemy.enemyType === "shielded") {
    graphics
      .roundRect(center.x - radius, center.y - radius, radius * 2, radius * 2, Math.max(3, radius * 0.25))
      .fill({ color: style.fill })
      .stroke({ color: style.stroke, alpha: 0.88, width: 1.4 });
    return;
  }

  if (enemy.enemyType === "support") {
    graphics.circle(center.x, center.y, radius).fill({ color: style.fill });
    graphics.circle(center.x, center.y, radius * 1.28).stroke({ color: COLORS.shieldBonus, alpha: 0.88, width: 1.6 });
    graphics
      .moveTo(center.x - radius * 0.58, center.y)
      .lineTo(center.x + radius * 0.58, center.y)
      .moveTo(center.x, center.y - radius * 0.58)
      .lineTo(center.x, center.y + radius * 0.58)
      .stroke({ color: style.stroke, alpha: 0.86, width: 1.2 });
    return;
  }

  if (enemy.enemyType === "boss") {
    drawHex(graphics, center, radius * 1.05, style.fill, style.stroke, 0.98);
    graphics.circle(center.x, center.y, radius * 0.36).fill({ color: COLORS.text, alpha: 0.82 });
    return;
  }

  graphics.circle(center.x, center.y, radius).fill({ color: style.fill });
  graphics.circle(center.x, center.y, radius).stroke({ color: style.stroke, alpha: 0.7, width: 1 });
}

/** Draws health plus separate innate and support shield rows above one enemy. */
export function drawEnemyBars(
  graphics: Graphics,
  enemy: EnemyRenderSnapshot,
  center: Vec2,
  radius: number,
  layout: BoardLayout
): void {
  const barWidth = Math.max(18, layout.tileRadius * 0.82);
  const barHeight = Math.max(3, layout.scale * 1.7);
  const barGap = 2;
  const rows = buildEnemyMeterRows(enemy);
  const totalHeight = rows.length * barHeight + Math.max(0, rows.length - 1) * barGap;
  const startX = center.x - barWidth / 2;
  let y = center.y - radius - 7 - totalHeight;

  for (const row of rows) {
    drawMeterRow(graphics, startX, y, barWidth, barHeight, row.current, row.max, row.color);
    y += barHeight + barGap;
  }
}

/** Builds ordered meter rows so support shield, innate shield, and health stay visually distinct. */
function buildEnemyMeterRows(enemy: EnemyRenderSnapshot): Array<{ current: number; max: number; color: number }> {
  const rows: Array<{ current: number; max: number; color: number }> = [];

  if (enemy.bonusShieldMax > 0) {
    rows.push({ current: enemy.bonusShieldHp, max: enemy.bonusShieldMax, color: COLORS.shieldBonus });
  }

  if (enemy.baseShieldMax > 0) {
    rows.push({ current: enemy.baseShieldHp, max: enemy.baseShieldMax, color: COLORS.shieldBase });
  }

  rows.push({ current: enemy.hp, max: enemy.maxHp, color: COLORS.threat });

  return rows;
}

/** Draws one compact value bar without letting invalid values overflow the track. */
function drawMeterRow(
  graphics: Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  current: number,
  max: number,
  color: number
): void {
  const ratio = max <= 0 ? 0 : Math.max(0, Math.min(current / max, 1));

  graphics.rect(x, y, width, height).fill({ color: COLORS.gridMuted });
  graphics.rect(x, y, width * ratio, height).fill({ color });
}

/** Returns the body colors used to distinguish one enemy type. */
function getEnemyVisualStyle(enemyType: EnemyRenderSnapshot["enemyType"]): { fill: number; stroke: number } {
  if (enemyType === "fast") {
    return { fill: COLORS.enemyFast, stroke: COLORS.text };
  }

  if (enemyType === "shielded") {
    return { fill: COLORS.enemyShielded, stroke: COLORS.text };
  }

  if (enemyType === "support") {
    return { fill: COLORS.enemySupport, stroke: COLORS.text };
  }

  if (enemyType === "boss") {
    return { fill: COLORS.enemyBoss, stroke: COLORS.text };
  }

  return { fill: COLORS.threat, stroke: COLORS.text };
}

/** Chooses the semantic tile fill color used by the board renderer. */
export function chooseTileFill(tile: BoardTileSnapshot, isEntrance: boolean, isGoal: boolean): number {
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
