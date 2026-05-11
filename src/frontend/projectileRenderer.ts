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
const MISSILE_CAPSULE_ARC_SEGMENTS = 5;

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

/** Draws the selected 2A missile glyph as a hollow glowing capsule rotated to the travel segment. */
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
  const bodyStart = -bodyLength * 0.32;
  const bodyEnd = bodyLength * 0.32;
  const finForward = -bodyLength * 0.16;
  const finTail = -bodyLength * 0.44;
  const finWidth = bodyRadius * 1.68;
  const coreOutlineWidth = Math.max(0.6, bodyRadius * 0.17);
  const glowOutlineWidth = coreOutlineWidth + Math.max(0.55, layout.scale * 0.55);
  const finCoreWidth = Math.max(0.4, bodyRadius * 0.11);
  const finGlowWidth = finCoreWidth + Math.max(0.4, layout.scale * 0.4);

  graphics
    .moveTo(previous.x, previous.y)
    .lineTo(current.x, current.y)
    .stroke({ color: COLORS.hackerGreen, alpha: 0.26, width: Math.max(0.7, layout.scale * 0.7) });

  drawCapsuleOutline(graphics, current, direction, bodyStart, bodyEnd, bodyRadius, COLORS.hackerGreen, 0.24, glowOutlineWidth);
  drawOrientedTriangleOutline(graphics, current, direction, [
    { forward: -bodyLength * 0.38, lateral: -bodyRadius * 0.48 },
    { forward: -bodyLength * 0.72, lateral: 0 },
    { forward: -bodyLength * 0.38, lateral: bodyRadius * 0.48 }
  ], COLORS.hackerGreen, 0.18, finGlowWidth);
  drawOrientedTriangleOutline(graphics, current, direction, [
    { forward: finForward, lateral: -bodyRadius * 0.92 },
    { forward: finTail, lateral: -finWidth },
    { forward: -bodyLength * 0.34, lateral: -bodyRadius * 0.48 }
  ], COLORS.hackerGreen, 0.18, finGlowWidth);
  drawOrientedTriangleOutline(graphics, current, direction, [
    { forward: finForward, lateral: bodyRadius * 0.92 },
    { forward: finTail, lateral: finWidth },
    { forward: -bodyLength * 0.34, lateral: bodyRadius * 0.48 }
  ], COLORS.hackerGreen, 0.18, finGlowWidth);

  drawCapsuleOutline(graphics, current, direction, bodyStart, bodyEnd, bodyRadius, COLORS.hackerGreen, 0.96, coreOutlineWidth);
  drawOrientedTriangleOutline(graphics, current, direction, [
    { forward: -bodyLength * 0.38, lateral: -bodyRadius * 0.48 },
    { forward: -bodyLength * 0.72, lateral: 0 },
    { forward: -bodyLength * 0.38, lateral: bodyRadius * 0.48 }
  ], COLORS.hackerGreen, 0.9, finCoreWidth);
  drawOrientedTriangleOutline(graphics, current, direction, [
    { forward: finForward, lateral: -bodyRadius * 0.92 },
    { forward: finTail, lateral: -finWidth },
    { forward: -bodyLength * 0.34, lateral: -bodyRadius * 0.48 }
  ], COLORS.hackerGreen, 0.94, finCoreWidth);
  drawOrientedTriangleOutline(graphics, current, direction, [
    { forward: finForward, lateral: bodyRadius * 0.92 },
    { forward: finTail, lateral: finWidth },
    { forward: -bodyLength * 0.34, lateral: bodyRadius * 0.48 }
  ], COLORS.hackerGreen, 0.94, finCoreWidth);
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

/** Draws the hollow 2A missile capsule outline, leaving its interior transparent. */
function drawCapsuleOutline(
  graphics: Graphics,
  center: Vec2,
  direction: Vec2,
  bodyStart: number,
  bodyEnd: number,
  bodyRadius: number,
  color: number,
  alpha: number,
  width: number
): void {
  const points = buildCapsuleOutlinePoints(center, direction, bodyStart, bodyEnd, bodyRadius);
  const firstPoint = points[0];

  if (!firstPoint) {
    return;
  }

  graphics.moveTo(firstPoint.x, firstPoint.y);

  for (const point of points.slice(1)) {
    graphics.lineTo(point.x, point.y);
  }

  graphics.lineTo(firstPoint.x, firstPoint.y).stroke({ color, alpha, width });
}

/** Builds a screen-space polyline around the 2A missile capsule perimeter. */
function buildCapsuleOutlinePoints(
  center: Vec2,
  direction: Vec2,
  bodyStart: number,
  bodyEnd: number,
  bodyRadius: number
): Vec2[] {
  const points = [
    orientedPoint(center, direction, bodyStart, -bodyRadius),
    orientedPoint(center, direction, bodyEnd, -bodyRadius)
  ];

  for (let index = 1; index <= MISSILE_CAPSULE_ARC_SEGMENTS; index += 1) {
    const theta = -Math.PI / 2 + (Math.PI * index) / MISSILE_CAPSULE_ARC_SEGMENTS;
    points.push(orientedPoint(center, direction, bodyEnd + Math.cos(theta) * bodyRadius, Math.sin(theta) * bodyRadius));
  }

  points.push(orientedPoint(center, direction, bodyStart, bodyRadius));

  for (let index = 1; index <= MISSILE_CAPSULE_ARC_SEGMENTS; index += 1) {
    const theta = Math.PI / 2 + (Math.PI * index) / MISSILE_CAPSULE_ARC_SEGMENTS;
    points.push(orientedPoint(center, direction, bodyStart + Math.cos(theta) * bodyRadius, Math.sin(theta) * bodyRadius));
  }

  return points;
}

/** Draws one hollow oriented triangle for the 2A missile's small fins and exhaust. */
function drawOrientedTriangleOutline(
  graphics: Graphics,
  center: Vec2,
  direction: Vec2,
  points: Array<{ forward: number; lateral: number }>,
  color: number,
  alpha: number,
  width: number
): void {
  graphics
    .poly(points.flatMap((point) => orientedPointToArray(center, direction, point.forward, point.lateral)))
    .stroke({ color, alpha, width });
}
