/**
 * Projectile glyph renderer for the Pixi battlefield.
 *
 * Backend snapshots own projectile position, radius, velocity, and type. This
 * module converts that read-only state into tower-specific Pixi shapes without
 * changing collision, damage, homing, or any other gameplay behavior.
 */

import type { Graphics } from "pixi.js";
import type { RunSnapshot, Vec2 } from "../index.js";
import { COLORS } from "./constants.js";
import { toScreen, type BoardLayout } from "./lib.js";

/** Projectile snapshot shape used by local drawing helpers. */
type ProjectileRenderSnapshot = RunSnapshot["projectiles"][number];

const BASIC_PROJECTILE_VISIBLE_RADIUS_SCALE = 1 / 3;
const MIN_BASIC_PROJECTILE_VISIBLE_RADIUS = 1.25;
const MIN_MISSILE_BODY_RADIUS = 2.4;
const MIN_MISSILE_BODY_LENGTH = 10;

/** Draws one live projectile from snapshot data without changing collision behavior. */
export function drawProjectile(graphics: Graphics, projectile: ProjectileRenderSnapshot, layout: BoardLayout): void {
  const previous = toScreen(projectile.previousPosition, layout);
  const current = toScreen(projectile.position, layout);

  if (projectile.projectileType === "missile") {
    drawMissileProjectile(graphics, projectile, previous, current, layout);
    return;
  }

  drawBasicProjectile(graphics, projectile, previous, current, layout);
}

/** Draws Basic bullets as smaller amber dots while keeping their travel streak readable. */
function drawBasicProjectile(
  graphics: Graphics,
  projectile: ProjectileRenderSnapshot,
  previous: Vec2,
  current: Vec2,
  layout: BoardLayout
): void {
  const visibleRadius = Math.max(
    MIN_BASIC_PROJECTILE_VISIBLE_RADIUS,
    projectile.radius * layout.scale * BASIC_PROJECTILE_VISIBLE_RADIUS_SCALE
  );

  graphics
    .moveTo(previous.x, previous.y)
    .lineTo(current.x, current.y)
    .stroke({ color: COLORS.projectile, alpha: 0.46, width: Math.max(1, layout.scale * 0.85) });
  graphics
    .circle(current.x, current.y, visibleRadius)
    .fill({ color: COLORS.projectile })
    .stroke({ color: COLORS.text, alpha: 0.42, width: Math.max(0.55, layout.scale * 0.35) });
}

/** Draws the selected 2A soft-capsule missile glyph rotated to the travel segment. */
function drawMissileProjectile(
  graphics: Graphics,
  projectile: ProjectileRenderSnapshot,
  previous: Vec2,
  current: Vec2,
  layout: BoardLayout
): void {
  const direction = getProjectileDirection(projectile, previous, current);
  const bodyRadius = Math.max(MIN_MISSILE_BODY_RADIUS, projectile.radius * layout.scale * 0.72);
  const bodyLength = Math.max(MIN_MISSILE_BODY_LENGTH, bodyRadius * 3.35);
  const noseCenter = orientedPoint(current, direction, bodyLength * 0.32, 0);
  const tailCenter = orientedPoint(current, direction, -bodyLength * 0.32, 0);
  const bodyStart = -bodyLength * 0.32;
  const bodyEnd = bodyLength * 0.32;
  const finForward = -bodyLength * 0.16;
  const finTail = -bodyLength * 0.44;
  const finWidth = bodyRadius * 1.68;

  graphics
    .moveTo(previous.x, previous.y)
    .lineTo(current.x, current.y)
    .stroke({ color: COLORS.threat, alpha: 0.38, width: Math.max(1.25, layout.scale * 1.15) });

  drawOrientedTriangle(graphics, current, direction, [
    { forward: -bodyLength * 0.38, lateral: -bodyRadius * 0.48 },
    { forward: -bodyLength * 0.72, lateral: 0 },
    { forward: -bodyLength * 0.38, lateral: bodyRadius * 0.48 }
  ], COLORS.projectile, 0.82);
  drawOrientedTriangle(graphics, current, direction, [
    { forward: finForward, lateral: -bodyRadius * 0.92 },
    { forward: finTail, lateral: -finWidth },
    { forward: -bodyLength * 0.34, lateral: -bodyRadius * 0.48 }
  ], COLORS.projectile, 0.95);
  drawOrientedTriangle(graphics, current, direction, [
    { forward: finForward, lateral: bodyRadius * 0.92 },
    { forward: finTail, lateral: finWidth },
    { forward: -bodyLength * 0.34, lateral: bodyRadius * 0.48 }
  ], COLORS.projectile, 0.95);

  graphics
    .poly([
      ...orientedPointToArray(current, direction, bodyStart, -bodyRadius),
      ...orientedPointToArray(current, direction, bodyEnd, -bodyRadius),
      ...orientedPointToArray(current, direction, bodyEnd, bodyRadius),
      ...orientedPointToArray(current, direction, bodyStart, bodyRadius)
    ])
    .fill({ color: COLORS.threat })
    .stroke({ color: COLORS.text, alpha: 0.32, width: Math.max(0.8, layout.scale * 0.7) });
  graphics.circle(noseCenter.x, noseCenter.y, bodyRadius).fill({ color: COLORS.threat });
  graphics.circle(tailCenter.x, tailCenter.y, bodyRadius).fill({ color: COLORS.threat });
}

/** Finds the projectile's screen-space heading, falling back to velocity for zero-length segments. */
function getProjectileDirection(projectile: ProjectileRenderSnapshot, previous: Vec2, current: Vec2): Vec2 {
  const segmentDirection = normalizeVec2({ x: current.x - previous.x, y: current.y - previous.y });

  if (segmentDirection) {
    return segmentDirection;
  }

  return normalizeVec2(projectile.velocity) ?? { x: 1, y: 0 };
}

/** Normalizes a vector and returns null for near-zero input. */
function normalizeVec2(vector: Vec2): Vec2 | null {
  const length = Math.hypot(vector.x, vector.y);

  if (length <= 0.000001) {
    return null;
  }

  return { x: vector.x / length, y: vector.y / length };
}

/** Converts one local missile point into the current screen-space heading. */
function orientedPoint(center: Vec2, direction: Vec2, forward: number, lateral: number): Vec2 {
  return {
    x: center.x + direction.x * forward - direction.y * lateral,
    y: center.y + direction.y * forward + direction.x * lateral
  };
}

/** Returns a local missile point as a flat Pixi polygon coordinate pair. */
function orientedPointToArray(center: Vec2, direction: Vec2, forward: number, lateral: number): number[] {
  const point = orientedPoint(center, direction, forward, lateral);

  return [point.x, point.y];
}

/** Draws one oriented triangle for the 2A missile's small fins and exhaust. */
function drawOrientedTriangle(
  graphics: Graphics,
  center: Vec2,
  direction: Vec2,
  points: Array<{ forward: number; lateral: number }>,
  color: number,
  alpha: number
): void {
  graphics
    .poly(points.flatMap((point) => orientedPointToArray(center, direction, point.forward, point.lateral)))
    .fill({ color, alpha });
}
