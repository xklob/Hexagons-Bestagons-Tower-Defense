/**
 * Pixi drawing helpers for tower bodies and tower build ghosts.
 *
 * `BoardRenderer` owns layer ordering and snapshot traversal. This module owns
 * only the tower-specific shapes that appear on those layers, including the
 * body-bound level pips drawn from placed-tower snapshot fields.
 */

import type { Graphics } from "pixi.js";
import type { RunSnapshot, Vec2 } from "../index.js";
import { COLORS } from "./constants.js";
import { drawHex } from "./lib.js";

/** Minimal placed-tower fields needed to draw the tower body and level pips. */
type TowerBodyRenderSnapshot = Pick<RunSnapshot["towers"][number], "attackKind" | "level" | "maxLevel">;

const TOWER_BODY_TILE_RADIUS_RATIO = 0.9;
const TOWER_GHOST_TILE_RADIUS_RATIO = 0.9;
const TOWER_DETAIL_TILE_RADIUS_RATIO = 0.34;
const REGULAR_TOWER_INTERIOR_COLOR = COLORS.tile;
const MAX_VISIBLE_LEVEL_PIPS = 5;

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
    drawTowerLevelPips(graphics, tower, center, tileRadius);
    return;
  }

  const accentColor = chooseTowerAccentColor(attackKind);

  drawHex(graphics, center, bodyRadius, REGULAR_TOWER_INTERIOR_COLOR, accentColor, 0.96);

  drawRegularTowerDetailHexes(graphics, center, detailRadius, accentColor, 0.86);
  drawTowerLevelPips(graphics, tower, center, tileRadius);
}

/** Draws the compact placed-tower level markers inside the lower body. */
export function drawTowerLevelPips(
  graphics: Graphics,
  tower: TowerBodyRenderSnapshot,
  center: Vec2,
  tileRadius: number
): void {
  const pipCount = getVisiblePipCount(tower.level, tower.maxLevel);

  if (pipCount <= 0) {
    return;
  }

  const pipRadius = Math.max(1.8, Math.min(3.8, tileRadius * 0.085));
  const pipSpacing = pipRadius * 2.65;
  const totalWidth = (pipCount - 1) * pipSpacing;
  const startX = center.x - totalWidth / 2;
  const pipY = center.y + Math.max(4, tileRadius * 0.35);
  const isWall = tower.attackKind === "wall";
  const fillColor = isWall ? COLORS.textMuted : COLORS.text;
  const strokeColor = isWall ? COLORS.panelMuted : COLORS.panel;
  const fillAlpha = isWall ? 0.74 : 0.94;
  const strokeAlpha = isWall ? 0.5 : 0.72;

  for (let index = 0; index < pipCount; index += 1) {
    const pipX = startX + index * pipSpacing;

    graphics.circle(pipX, pipY, pipRadius).fill({ color: fillColor, alpha: fillAlpha });
    graphics.circle(pipX, pipY, pipRadius).stroke({ color: strokeColor, alpha: strokeAlpha, width: Math.max(0.8, pipRadius * 0.34) });
  }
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

/** Clamps snapshot level values so renderer mistakes cannot draw unbounded markers. */
function getVisiblePipCount(level: number, maxLevel: number): number {
  const safeMaxLevel = Math.max(1, Math.min(MAX_VISIBLE_LEVEL_PIPS, Math.floor(maxLevel)));

  return Math.max(0, Math.min(Math.floor(level), safeMaxLevel));
}
