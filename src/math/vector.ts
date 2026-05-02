import type { Vec2 } from "../game/types.js";

export function add(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function subtract(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function scale(v: Vec2, amount: number): Vec2 {
  return { x: v.x * amount, y: v.y * amount };
}

export function dot(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.y * b.y;
}

export function lengthSquared(v: Vec2): number {
  return dot(v, v);
}

export function distanceSquared(a: Vec2, b: Vec2): number {
  return lengthSquared(subtract(a, b));
}

export function distance(a: Vec2, b: Vec2): number {
  return Math.sqrt(distanceSquared(a, b));
}

export function normalize(v: Vec2): Vec2 {
  const magnitude = Math.sqrt(lengthSquared(v));

  if (magnitude === 0) {
    return { x: 0, y: 0 };
  }

  return { x: v.x / magnitude, y: v.y / magnitude };
}

export function copyVec2(v: Vec2): Vec2 {
  return { x: v.x, y: v.y };
}
