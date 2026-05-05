/**
 * Board and entity renderer for EDHB's Pixi canvas starter.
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
import { buildHudMetrics } from "./hudMetrics.js";
import { drawHex, toScreen, type BoardLayout } from "./lib.js";
import type { BoardRenderState, Renderer } from "./types.js";

/** Draws the tactical board layers and returns the latest board layout. */
export class BoardRenderer implements Renderer<BoardRenderState> {
  private readonly boardLayer = new Graphics();
  private readonly pathLayer = new Graphics();
  private readonly rangeLayer = new Graphics();
  private readonly selectionLayer = new Graphics();
  private readonly entityLayer = new Graphics();

  /** Creates board layers and adds them behind later HUD layers. */
  constructor(
    stage: Container,
    private readonly screen: { width: number; height: number }
  ) {
    stage.addChild(this.boardLayer, this.pathLayer, this.rangeLayer, this.selectionLayer, this.entityLayer);
  }

  /** Redraws all board-owned layers from the latest snapshot and selection state. */
  render(state: BoardRenderState): BoardLayout {
    const layout = buildBoardLayout(state.snapshot, this.screen.width, this.screen.height);
    this.drawBoard(state.snapshot, layout);
    this.drawPath(state.snapshot, layout);
    this.drawSelection(state, layout);
    this.drawEntities(state.snapshot, layout);

    return layout;
  }

  /** Destroys Pixi graphics objects owned by this renderer. */
  destroy(): void {
    this.boardLayer.destroy();
    this.pathLayer.destroy();
    this.rangeLayer.destroy();
    this.selectionLayer.destroy();
    this.entityLayer.destroy();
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
      const rangeColor = placedTower.attackKind === "boost" ? COLORS.path : COLORS.command;

      this.selectionLayer
        .circle(center.x, center.y, placedTower.range * layout.scale)
        .stroke({ color: rangeColor, alpha: 0.2, width: Math.max(1, layout.scale * 1.25) });
    } else if (selectedTower && selectedTile.buildable && !selectedTile.blocked) {
      this.selectionLayer
        .circle(center.x, center.y, selectedTower.range * layout.scale)
        .stroke({ color: COLORS.command, alpha: 0.14, width: Math.max(1, layout.scale) });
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

      this.rangeLayer
        .circle(center.x, center.y, tower.range * layout.scale)
        .stroke({ color: rangeColor, alpha: tower.attackKind === "boost" ? 0.24 : 0.18, width: Math.max(1, layout.scale * 1.25) });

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
      const center = toScreen(enemy.position, layout);
      const radius = Math.max(7, enemy.radius * layout.scale);
      const healthRatio = Math.max(0, Math.min(enemy.hp / enemy.maxHp, 1));
      const barWidth = Math.max(18, layout.tileRadius * 0.8);
      const barX = center.x - barWidth / 2;
      const barY = center.y - radius - 8;

      this.entityLayer.circle(center.x, center.y, radius).fill({ color: COLORS.threat });
      this.entityLayer.circle(center.x, center.y, radius).stroke({ color: COLORS.text, alpha: 0.7, width: 1 });
      this.entityLayer.rect(barX, barY, barWidth, 3).fill({ color: COLORS.gridMuted });
      this.entityLayer.rect(barX, barY, barWidth * healthRatio, 3).fill({ color: COLORS.threat });
    }
  }
}

/** Builds a screen-space transform that keeps the board inside the non-HUD viewport. */
export function buildBoardLayout(currentSnapshot: RunSnapshot, width: number, height: number): BoardLayout {
  const metrics = buildHudMetrics(width, height);
  const centers = currentSnapshot.board.tiles.map((tile) => tile.center);
  const tileRadius = currentSnapshot.board.tileRadius;
  const minX = Math.min(...centers.map((center) => center.x)) - tileRadius;
  const maxX = Math.max(...centers.map((center) => center.x)) + tileRadius;
  const minY = Math.min(...centers.map((center) => center.y)) - tileRadius;
  const maxY = Math.max(...centers.map((center) => center.y)) + tileRadius;
  const worldWidth = Math.max(maxX - minX, 1);
  const worldHeight = Math.max(maxY - minY, 1);
  const viewport = metrics.boardViewport;
  const padding = metrics.isCompact ? BOARD_VIEWPORT_COMPACT_PADDING : BOARD_VIEWPORT_PADDING;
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

  const center = toScreen(effect.position, layout);
  const radius = effect.radius * layout.scale * (0.35 + effect.progressRatio * 0.65);

  graphics
    .circle(center.x, center.y, Math.max(5, radius))
    .stroke({ color: COLORS.projectile, alpha: 0.24 + alpha * 0.58, width: Math.max(2, layout.scale * 2.2) });
}

/** Chooses the semantic tile fill color used by the starter renderer. */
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
