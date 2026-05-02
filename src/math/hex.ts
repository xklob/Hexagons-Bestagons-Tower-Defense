import type { HexCoord, TileId, Vec2 } from "../game/types.js";

export const HEX_DIRECTIONS: HexCoord[] = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 }
];

export function toTileId(coord: HexCoord): TileId {
  return `${coord.q},${coord.r}`;
}

export function axialToWorld(coord: HexCoord, tileSize: number): Vec2 {
  return {
    x: tileSize * Math.sqrt(3) * (coord.q + coord.r / 2),
    y: tileSize * 1.5 * coord.r
  };
}

export function neighborCoords(coord: HexCoord): HexCoord[] {
  return HEX_DIRECTIONS.map((direction) => ({
    q: coord.q + direction.q,
    r: coord.r + direction.r
  }));
}
