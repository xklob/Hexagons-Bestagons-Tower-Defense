/**
 * Small immutable vector helpers used by movement, targeting, and collision.
 *
 * Each helper returns a new `Vec2` instead of mutating its inputs so simulation
 * systems can compose math operations without sharing accidental references.
 */

import type { Vec2 } from "../game/types.js";

/** Adds two world-space vectors component by component. */
export function add(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y };
}

/** Subtracts `b` from `a`, usually to produce a direction or offset vector. */
export function subtract(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

/** Multiplies both vector components by the same scalar amount. */
export function scale(v: Vec2, amount: number): Vec2 {
  return { x: v.x * amount, y: v.y * amount };
}

/** Computes the dot product used by distance and collision calculations. */
export function dot(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.y * b.y;
}

/** Returns squared length so callers can compare distances without a square root. */
export function lengthSquared(v: Vec2): number {
  return dot(v, v);
}

/** Returns squared distance between two points for cheap range checks. */
export function distanceSquared(a: Vec2, b: Vec2): number {
  return lengthSquared(subtract(a, b));
}

/** Returns Euclidean distance between two world-space points. */
export function distance(a: Vec2, b: Vec2): number {
  return Math.sqrt(distanceSquared(a, b));
}

/** Converts a vector to unit length, returning the zero vector when input has no direction. */
export function normalize(v: Vec2): Vec2 {
  const magnitude = Math.sqrt(lengthSquared(v));

  if (magnitude === 0) {
    return { x: 0, y: 0 };
  }

  return { x: v.x / magnitude, y: v.y / magnitude };
}

/** Creates a shallow coordinate copy for state records that need independent objects. */
export function copyVec2(v: Vec2): Vec2 {
  return { x: v.x, y: v.y };
}
