/**
 * Pixi drawing helpers for tower bodies and tower build ghosts.
 *
 * `BoardRenderer` owns layer ordering and snapshot traversal. This module owns
 * only the tower-specific shapes that appear on those layers, including
 * body-bound level accents drawn from placed-tower snapshot fields.
 */

import type { Graphics } from "pixi.js";
import type { RunSnapshot, Vec2 } from "../index.js";
import { COLORS } from "./constants.js";
import { drawHex } from "./lib.js";

/** Minimal placed-tower fields needed to draw the tower body and level accents. */
type TowerBodyRenderSnapshot = Pick<RunSnapshot["towers"][number], "attackKind" | "level" | "maxLevel">;

interface Point {
  x: number;
  y: number;
}

const TOWER_BODY_TILE_RADIUS_RATIO = 0.9;
const TOWER_GHOST_TILE_RADIUS_RATIO = 0.9;
const TOWER_DETAIL_TILE_RADIUS_RATIO = 0.34;
const REGULAR_TOWER_INTERIOR_COLOR = COLORS.tile;
const MAX_VISIBLE_LEVEL_ACCENT = 5;
const HEX_VERTEX_ROTATION_DEGREES = -30;

/** Draws one placed tower with a simple shape tied to its attack behavior and level. */
export function drawTowerBody(
  graphics: Graphics,
  tower: TowerBodyRenderSnapshot,
  center: Vec2,
  tileRadius: number
): void {
  const bodyRadius = Math.max(10, tileRadius * TOWER_BODY_TILE_RADIUS_RATIO);
  const detailRadius = Math.max(6, tileRadius * TOWER_DETAIL_TILE_RADIUS_RATIO);
  const { attackKind } = tower;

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

  const accentColor = chooseTowerAccentColor(attackKind);

  drawHex(graphics, center, bodyRadius, REGULAR_TOWER_INTERIOR_COLOR, accentColor, 0.96);

  drawRegularTowerDetailHexes(graphics, center, detailRadius, accentColor, 0.86);
  drawTowerLevelAccents(graphics, tower, center, tileRadius);
}

/** Draws the selected placed-tower level accent system for each regular tower type. */
export function drawTowerLevelAccents(
  graphics: Graphics,
  tower: TowerBodyRenderSnapshot,
  center: Vec2,
  tileRadius: number
): void {
  const visibleLevel = getVisibleTowerLevel(tower.level, tower.maxLevel);

  if (visibleLevel <= 0 || tower.attackKind === "wall") {
    return;
  }

  const accentColor = chooseTowerAccentColor(tower.attackKind);

  if (tower.attackKind === "bullet") {
    drawInwardEchoAccents(graphics, center, tileRadius, accentColor, visibleLevel);
    return;
  }

  if (tower.attackKind === "laser") {
    drawArmorFangAccents(graphics, center, tileRadius, accentColor, visibleLevel);
    return;
  }

  const depth = getVisibleLevelAccentDepth(visibleLevel);
  drawNestedCornerShieldAccents(
    graphics,
    center,
    tileRadius,
    accentColor,
    tower.attackKind === "missile" ? visibleLevel : depth
  );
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
  const bodyColor = attackKind === "wall" ? COLORS.wall : REGULAR_TOWER_INTERIOR_COLOR;
  const strokeColor = attackKind === "wall" ? COLORS.textMuted : chooseTowerAccentColor(attackKind);
  const stroke = { color: COLORS.text, alpha: 0.58, width: 1.25 };

  drawHex(graphics, center, bodyRadius, bodyColor, strokeColor, attackKind === "wall" ? 0.3 : 0.24);

  if (attackKind === "wall") {
    graphics
      .moveTo(center.x - detailRadius, center.y)
      .lineTo(center.x + detailRadius, center.y)
      .moveTo(center.x, center.y - detailRadius)
      .lineTo(center.x, center.y + detailRadius)
      .stroke(stroke);
    return;
  }

  drawRegularTowerDetailHexes(graphics, center, detailRadius, strokeColor, 0.46);
}

/** Chooses the semantic tower accent color used by placed towers and ghosts. */
function chooseTowerAccentColor(attackKind: Exclude<RunSnapshot["towers"][number]["attackKind"], "wall">): number {
  if (attackKind === "laser") {
    return COLORS.path;
  }

  if (attackKind === "missile") {
    return COLORS.threat;
  }

  if (attackKind === "boost") {
    return COLORS.projectile;
  }

  return COLORS.command;
}

/** Draws the shared regular-tower core as nested hexagons in the tower accent color. */
function drawRegularTowerDetailHexes(
  graphics: Graphics,
  center: Vec2,
  detailRadius: number,
  accentColor: number,
  alpha: number
): void {
  drawHex(graphics, center, detailRadius * 1.08, REGULAR_TOWER_INTERIOR_COLOR, accentColor, alpha);
  drawHex(graphics, center, detailRadius * 0.46, accentColor, accentColor, Math.min(0.95, alpha + 0.06));
}

/** Draws the selected Option 1 inward-echo treatment for Basic towers. */
function drawInwardEchoAccents(
  graphics: Graphics,
  center: Vec2,
  tileRadius: number,
  accentColor: number,
  visibleLevel: number
): void {
  const bodyRadius = Math.max(10, tileRadius * TOWER_BODY_TILE_RADIUS_RATIO);
  const primaryRadius = Math.max(2.6, tileRadius * 0.1);
  const echoLayers = Math.max(0, visibleLevel - 1);
  const echoStep = tileRadius * 0.15;
  const firstEchoOffset = tileRadius * 0.2;
  const echoRadius = Math.max(2, tileRadius * 0.085);

  for (const vertex of hexVertices(center, bodyRadius)) {
    const inward = unit(subtract(center, vertex));

    drawMiniHex(graphics, vertex, primaryRadius, accentColor, 0.82, accentColor, 0.88);

    for (let layer = 0; layer < echoLayers; layer += 1) {
      const echoCenter = add(vertex, scale(inward, firstEchoOffset + layer * echoStep));
      const layerRadius = Math.max(2, echoRadius - layer * 0.28);
      const layerAlpha = 0.72 - layer * 0.05;
      drawMiniHex(graphics, echoCenter, layerRadius, accentColor, layerAlpha, accentColor, layerAlpha);
    }
  }
}

/** Draws the Round 2 Option 5 armor-fang treatment for Laser towers. */
function drawArmorFangAccents(
  graphics: Graphics,
  center: Vec2,
  tileRadius: number,
  accentColor: number,
  visibleLevel: number
): void {
  const bodyRadius = Math.max(10, tileRadius * TOWER_BODY_TILE_RADIUS_RATIO);

  for (let layer = 0; layer < visibleLevel; layer += 1) {
    const layerRadius = bodyRadius - tileRadius * (0.02 + layer * 0.045);
    const halfWidth = tileRadius * (0.15 - layer * 0.012);
    const inset = tileRadius * (0.14 + layer * 0.014);
    const extension = tileRadius * (0.04 - layer * 0.004);

    for (const point of hexVertices(center, layerRadius)) {
      const outward = unit(subtract(point, center));
      const tangent = perpendicular(outward);
      const base = add(point, scale(outward, -inset));
      const tip = add(point, scale(outward, extension));
      const inner = add(point, scale(outward, -tileRadius * 0.08));
      const plate = [
        add(base, scale(tangent, -halfWidth)),
        tip,
        add(base, scale(tangent, halfWidth)),
        inner
      ];

      drawPolygon(graphics, plate, accentColor, 0.16 + layer * 0.045, accentColor, 0.64 + layer * 0.05, Math.max(1, tileRadius * 0.034));
    }
  }
}

/** Draws the Round 3 Option 12 nested corner-shield treatment. */
function drawNestedCornerShieldAccents(
  graphics: Graphics,
  center: Vec2,
  tileRadius: number,
  accentColor: number,
  depth: number
): void {
  const bodyRadius = Math.max(10, tileRadius * TOWER_BODY_TILE_RADIUS_RATIO);
  const points = hexVertices(center, bodyRadius * 0.98);

  for (let index = 0; index < points.length; index += 1) {
    const point = points[index]!;
    const previous = points[(index + 5) % points.length]!;
    const next = points[(index + 1) % points.length]!;

    for (let layer = 0; layer < depth; layer += 1) {
      const edgeT = 0.16 + layer * 0.11;
      const inwardT = 0.12 + layer * 0.09;
      const corner = lerp(point, center, inwardT);
      const a = lerp(point, previous, edgeT);
      const b = lerp(point, next, edgeT);

      drawLine(graphics, a, corner, accentColor, Math.max(1, tileRadius * (0.04 - layer * 0.002)), 0.78 - layer * 0.06);
      drawLine(graphics, corner, b, accentColor, Math.max(1, tileRadius * (0.04 - layer * 0.002)), 0.78 - layer * 0.06);
    }
  }
}

/** Draws one tiny hex accent with independent body fill and outline opacity. */
function drawMiniHex(
  graphics: Graphics,
  center: Vec2,
  radius: number,
  fillColor: number,
  fillAlpha: number,
  strokeColor: number,
  strokeAlpha: number
): void {
  graphics
    .poly(flattenPoints(hexVertices(center, radius)))
    .fill({ color: fillColor, alpha: fillAlpha })
    .stroke({ color: strokeColor, alpha: strokeAlpha, width: Math.max(0.75, radius * 0.28) });
}

/** Draws a filled accent polygon with a crisp outline. */
function drawPolygon(
  graphics: Graphics,
  points: Vec2[],
  fillColor: number,
  fillAlpha: number,
  strokeColor: number,
  strokeAlpha: number,
  strokeWidth: number
): void {
  graphics
    .poly(flattenPoints(points))
    .fill({ color: fillColor, alpha: fillAlpha })
    .stroke({ color: strokeColor, alpha: strokeAlpha, width: strokeWidth });
}

/** Draws a single stroked accent segment. */
function drawLine(graphics: Graphics, start: Vec2, end: Vec2, color: number, width: number, alpha: number): void {
  graphics
    .moveTo(start.x, start.y)
    .lineTo(end.x, end.y)
    .stroke({ color, alpha, width });
}

/** Returns six pointy-top hex vertices around a center. */
function hexVertices(center: Vec2, radius: number): Point[] {
  const points: Point[] = [];

  for (let side = 0; side < 6; side += 1) {
    points.push(polar(center, radius, HEX_VERTEX_ROTATION_DEGREES + side * 60));
  }

  return points;
}

/** Converts point objects into Pixi's flat polygon coordinate list. */
function flattenPoints(points: Vec2[]): number[] {
  return points.flatMap((point) => [point.x, point.y]);
}

function polar(center: Vec2, radius: number, degrees: number): Point {
  const radians = (Math.PI / 180) * degrees;

  return {
    x: center.x + Math.cos(radians) * radius,
    y: center.y + Math.sin(radians) * radius
  };
}

function add(a: Vec2, b: Vec2): Point {
  return {
    x: a.x + b.x,
    y: a.y + b.y
  };
}

function subtract(a: Vec2, b: Vec2): Point {
  return {
    x: a.x - b.x,
    y: a.y - b.y
  };
}

function scale(point: Vec2, amount: number): Point {
  return {
    x: point.x * amount,
    y: point.y * amount
  };
}

function unit(point: Vec2): Point {
  const length = Math.hypot(point.x, point.y) || 1;

  return {
    x: point.x / length,
    y: point.y / length
  };
}

function perpendicular(point: Vec2): Point {
  return {
    x: -point.y,
    y: point.x
  };
}

function lerp(a: Vec2, b: Vec2, t: number): Point {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t
  };
}

/** Maps a visible level into the three-stage density used by temporary fallback accents. */
function getVisibleLevelAccentDepth(visibleLevel: number): number {
  if (visibleLevel >= 5) {
    return 3;
  }

  if (visibleLevel >= 3) {
    return 2;
  }

  return visibleLevel > 0 ? 1 : 0;
}

/** Clamps snapshot level values into the visible one-through-five tower range. */
function getVisibleTowerLevel(level: number, maxLevel: number): number {
  const safeMaxLevel = Math.max(1, Math.min(MAX_VISIBLE_LEVEL_ACCENT, Math.floor(maxLevel)));
  return Math.max(0, Math.min(Math.floor(level), safeMaxLevel));
}
