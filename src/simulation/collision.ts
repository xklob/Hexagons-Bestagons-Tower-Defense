/**
 * Swept projectile collision helpers.
 *
 * Projectiles can move far enough in one tick to pass through an enemy between
 * their previous and current positions. This file tests the full movement
 * segment against circular enemy hit areas so fast shots do not tunnel.
 */

import { add, dot, scale, subtract } from "../math/vector.js";
import type { Vec2 } from "../game/types.js";

/** Earliest point where a segment touches a circle, with `t` from 0 to 1 along the segment. */
export interface SegmentCircleIntersection {
  t: number;
  point: Vec2;
}

/**
 * Finds the first intersection between a line segment and a circle.
 *
 * The function solves the quadratic equation for the segment parameter `t`.
 * It returns `null` when both intersections fall outside the segment or the
 * segment misses the circle entirely.
 */
export function findSegmentCircleIntersection(
  start: Vec2,
  end: Vec2,
  center: Vec2,
  radius: number
): SegmentCircleIntersection | null {
  const segment = subtract(end, start);
  const fromCenter = subtract(start, center);
  const a = dot(segment, segment);
  const c = dot(fromCenter, fromCenter) - radius * radius;

  // A zero-length segment can still count as a hit if the point starts inside the circle.
  if (a === 0) {
    return c <= 0 ? { t: 0, point: { ...start } } : null;
  }

  // Starting inside the circle means the earliest hit is the segment start.
  if (c <= 0) {
    return { t: 0, point: { ...start } };
  }

  const b = 2 * dot(fromCenter, segment);
  const discriminant = b * b - 4 * a * c;

  // A negative discriminant means the infinite line never reaches the circle.
  if (discriminant < 0) {
    return null;
  }

  const root = Math.sqrt(discriminant);
  const t1 = (-b - root) / (2 * a);
  const t2 = (-b + root) / (2 * a);

  // Choose the first intersection that lies on the finite segment.
  const t = [t1, t2].find((candidate) => candidate >= 0 && candidate <= 1);

  if (t === undefined) {
    return null;
  }

  return {
    t,
    point: add(start, scale(segment, t))
  };
}
