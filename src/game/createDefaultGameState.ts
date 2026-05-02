import { axialToWorld, toTileId } from "../math/hex.js";
import { findPath } from "../simulation/pathing.js";
import type { BoardState, BoardTile, GameState, HexCoord } from "./types.js";

const TILE_SIZE = 32;

export function createDefaultGameState(): GameState {
  const board = createDefaultBoard();
  const initialPath = findPath(board, board.entranceTileId, board.goalTileId);

  if (initialPath.length === 0) {
    throw new Error("Default board must contain a valid entrance-to-goal path.");
  }

  board.currentPath = initialPath;

  return {
    tick: 0,
    time: 0,
    status: "ready",
    board,
    player: {
      health: 10,
      money: 100
    },
    wave: {
      status: "idle",
      totalEnemies: 3,
      remainingEnemies: 0,
      spawnInterval: 0.75,
      spawnTimer: 0
    },
    enemies: [],
    towers: [],
    projectiles: [],
    damagePackets: [],
    pendingRewards: [],
    notices: [],
    nextEntityNumber: 1
  };
}

function createDefaultBoard(): BoardState {
  const tiles: Record<string, BoardTile> = {};

  for (let q = 0; q <= 4; q += 1) {
    for (let r = 0; r <= 2; r += 1) {
      const coord: HexCoord = { q, r };
      const id = toTileId(coord);

      tiles[id] = {
        id,
        coord,
        center: axialToWorld(coord, TILE_SIZE),
        buildable: true,
        blockedByTowerId: null
      };
    }
  }

  const entranceTileId = toTileId({ q: 0, r: 1 });
  const goalTileId = toTileId({ q: 4, r: 1 });

  const entrance = tiles[entranceTileId];
  const goal = tiles[goalTileId];

  if (!entrance || !goal) {
    throw new Error("Default board is missing entrance or goal tile.");
  }

  entrance.buildable = false;
  goal.buildable = false;

  return {
    tiles,
    entranceTileId,
    goalTileId,
    currentPath: [],
    pathVersion: 1
  };
}
