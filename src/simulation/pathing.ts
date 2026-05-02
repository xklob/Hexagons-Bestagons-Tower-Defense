import { neighborCoords, toTileId } from "../math/hex.js";
import type { BoardState, TileId } from "../game/types.js";

export function findPath(board: BoardState, startTileId: TileId, goalTileId: TileId): TileId[] {
  if (!isWalkable(board, startTileId) || !isWalkable(board, goalTileId)) {
    return [];
  }

  if (startTileId === goalTileId) {
    return [startTileId];
  }

  const queue: TileId[] = [startTileId];
  const visited = new Set<TileId>([startTileId]);
  const cameFrom = new Map<TileId, TileId>();

  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const currentId = queue[cursor];

    if (currentId === undefined) {
      break;
    }

    const current = board.tiles[currentId];

    if (!current) {
      continue;
    }

    for (const neighborCoord of neighborCoords(current.coord)) {
      const neighborId = toTileId(neighborCoord);

      if (visited.has(neighborId) || !isWalkable(board, neighborId)) {
        continue;
      }

      visited.add(neighborId);
      cameFrom.set(neighborId, currentId);

      if (neighborId === goalTileId) {
        return reconstructPath(cameFrom, startTileId, goalTileId);
      }

      queue.push(neighborId);
    }
  }

  return [];
}

export function isWalkable(board: BoardState, tileId: TileId): boolean {
  const tile = board.tiles[tileId];

  return tile !== undefined && tile.blockedByTowerId === null;
}

function reconstructPath(
  cameFrom: Map<TileId, TileId>,
  startTileId: TileId,
  goalTileId: TileId
): TileId[] {
  const path: TileId[] = [goalTileId];
  let current = goalTileId;

  while (current !== startTileId) {
    const previous = cameFrom.get(current);

    if (!previous) {
      return [];
    }

    path.push(previous);
    current = previous;
  }

  return path.reverse();
}
