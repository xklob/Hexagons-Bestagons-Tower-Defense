/**
 * Drawing and pointer helpers shared by the Pixi battlefield.
 *
 * These utilities translate backend snapshot coordinates into screen-space
 * shapes and hit tests without owning simulation state or gameplay rules.
 */

import { Graphics } from "pixi.js";
import type { BoardTileSnapshot, HexCoord, RunSnapshot, Vec2 } from "../index.js";


/// Interfaces

/** Screen transform used to draw backend world coordinates into the Pixi canvas. */
export interface BoardLayout {
  /** Pixel-space X translation applied after scaling a world-space point. */
  offsetX: number;
  /** Pixel-space Y translation applied after scaling a world-space point. */
  offsetY: number;
  /** Multiplier from backend world units to canvas pixels. */
  scale: number;
  /** Rendered hex radius in pixels after scaling and visual spacing. */
  tileRadius: number;
}

/// Functions

/**
 * Finds the nearest tile whose visible hex area contains the pointer.
 *
 * This uses a circular radius around each hex center. That is slightly simpler
 * than exact hex-polygon hit testing and is good enough for the current board.
 */
export function findTileAtPoint(point: Vec2, currentSnapshot: RunSnapshot, layout: BoardLayout): BoardTileSnapshot | undefined {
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

/**
 * Draws one pointy-top hex in screen space.
 *
 * Pixi's `Graphics` API is chainable: first describe the polygon, then fill it,
 * then stroke its outline.
 */
export function drawHex(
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

/** Converts a world-space backend position into Pixi screen coordinates. */
export function toScreen(point: Vec2, layout: BoardLayout): Vec2 {
  return {
    x: point.x * layout.scale + layout.offsetX,
    y: point.y * layout.scale + layout.offsetY
  };
}

/**
 * Converts a screen point to the nearest axial hex coordinate.
 *
 * Editor tools need this inverse transform so users can add tiles where no
 * current board cell exists yet. The math reverses `axialToWorld`, then rounds
 * through cube coordinates so the nearest valid hex is selected.
 */
export function findNearestHexCoordAtPoint(point: Vec2, layout: BoardLayout, tileSize: number): HexCoord {
  const worldX = (point.x - layout.offsetX) / layout.scale;
  const worldY = (point.y - layout.offsetY) / layout.scale;
  const fractionalR = worldY / (tileSize * 1.5);
  const fractionalQ = worldX / (Math.sqrt(3) * tileSize) - fractionalR / 2;

  return roundAxialCoord(fractionalQ, fractionalR);
}

/** Small helper to avoid repeated square roots during hit testing. */
export function squaredDistance(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}


/// Helpers / Non-Exported Functions

/**
 * Returns six vertices for a pointy-top hex as Pixi's flat point array.
 *
 * Pixi accepts polygons as `[x0, y0, x1, y1, ...]`. The `-30` degree offset
 * makes the hex point upward instead of having a flat top.
 */
function hexPoints(center: Vec2, radius: number): number[] {
  const points: number[] = [];

  for (let side = 0; side < 6; side += 1) {
    const angle = (Math.PI / 180) * (60 * side - 30);
    points.push(center.x + radius * Math.cos(angle), center.y + radius * Math.sin(angle));
  }

  return points;
}

/** Rounds fractional axial coordinates by preserving the cube-coordinate sum. */
function roundAxialCoord(q: number, r: number): HexCoord {
  const x = q;
  const z = r;
  const y = -x - z;
  let roundedX = Math.round(x);
  let roundedY = Math.round(y);
  let roundedZ = Math.round(z);
  const xDiff = Math.abs(roundedX - x);
  const yDiff = Math.abs(roundedY - y);
  const zDiff = Math.abs(roundedZ - z);

  if (xDiff > yDiff && xDiff > zDiff) {
    roundedX = -roundedY - roundedZ;
  } else if (yDiff > zDiff) {
    roundedY = -roundedX - roundedZ;
  } else {
    roundedZ = -roundedX - roundedY;
  }

  return {
    q: roundedX,
    r: roundedZ
  };
}
