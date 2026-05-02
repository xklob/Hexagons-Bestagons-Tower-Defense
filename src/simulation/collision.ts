import { add, dot, scale, subtract } from "../math/vector.js";
import type { Vec2 } from "../game/types.js";

export interface SegmentCircleIntersection {
  t: number;
  point: Vec2;
}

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

  if (a === 0) {
    return c <= 0 ? { t: 0, point: { ...start } } : null;
  }

  if (c <= 0) {
    return { t: 0, point: { ...start } };
  }

  const b = 2 * dot(fromCenter, segment);
  const discriminant = b * b - 4 * a * c;

  if (discriminant < 0) {
    return null;
  }

  const root = Math.sqrt(discriminant);
  const t1 = (-b - root) / (2 * a);
  const t2 = (-b + root) / (2 * a);
  const t = [t1, t2].find((candidate) => candidate >= 0 && candidate <= 1);

  if (t === undefined) {
    return null;
  }

  return {
    t,
    point: add(start, scale(segment, t))
  };
}
