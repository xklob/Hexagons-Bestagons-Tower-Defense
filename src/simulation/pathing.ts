/**
 * Breadth-first pathfinding over the current axial-hex board.
 *
 * The board is small and unweighted, so a simple queue-based search is enough
 * to find the shortest walkable tile sequence from an entrance or enemy tile
 * to the goal. Tower placement uses this file to reject true no-path builds
 * and to reroute active enemies after valid builds.
 */

import { neighborCoords, toTileId } from "../math/hex.js";
import type { BoardState, TileId } from "../game/types.js";

/**
 * Finds a shortest walkable route between two tile IDs.
 *
 * The route includes both start and goal. An empty array means either endpoint
 * is blocked/missing or no connected route exists through unblocked tiles.
 */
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

  // `cursor` advances through the queue without shifting, avoiding repeated array reindexing.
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

      // Missing tiles are treated as non-walkable, so off-board neighbors are skipped here.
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

/** Returns whether a tile exists and is not occupied by a tower. */
export function isWalkable(board: BoardState, tileId: TileId): boolean {
  const tile = board.tiles[tileId];

  return tile !== undefined && tile.blockedByTowerId === null;
}

/**
 * Reconstructs a forward path from the predecessor map created by BFS.
 *
 * `cameFrom` stores child-to-parent links. Walking backward from the goal to
 * the start and reversing the result produces the route enemies can follow.
 */
function reconstructPath(
  cameFrom: Map<TileId, TileId>,
  startTileId: TileId,
  goalTileId: TileId
): TileId[] {
  const path: TileId[] = [goalTileId];
  let current = goalTileId;

  while (current !== startTileId) {
    // A missing predecessor means the caller asked for an unreachable goal.
    const previous = cameFrom.get(current);

    if (!previous) {
      return [];
    }

    path.push(previous);
    current = previous;
  }

  return path.reverse();
}
