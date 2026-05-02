/**
 * Hex-grid coordinate helpers for the current axial board representation.
 *
 * The simulation stores hexes as axial `{ q, r }` coordinates, converts them
 * to stable string tile IDs for maps, and projects them into world-space
 * points for enemy movement and projectile targeting.
 */

import type { HexCoord, TileId, Vec2 } from "../game/types.js";

/** Six neighbor offsets for pointy-top axial hex coordinates. */
export const HEX_DIRECTIONS: HexCoord[] = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 }
];

/** Encodes an axial coordinate into the string key used by board tile maps. */
export function toTileId(coord: HexCoord): TileId {
  return `${coord.q},${coord.r}`;
}

/** Converts axial hex coordinates into pointy-top world-space center coordinates. */
export function axialToWorld(coord: HexCoord, tileSize: number): Vec2 {
  return {
    x: tileSize * Math.sqrt(3) * (coord.q + coord.r / 2),
    y: tileSize * 1.5 * coord.r
  };
}

/** Returns the six axial coordinates adjacent to the given hex. */
export function neighborCoords(coord: HexCoord): HexCoord[] {
  return HEX_DIRECTIONS.map((direction) => ({
    q: coord.q + direction.q,
    r: coord.r + direction.r
  }));
}
