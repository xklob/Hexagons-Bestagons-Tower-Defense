/**
 * Builds the starting state used by normal EDHB runs and most tests.
 *
 * This file combines generated board settings, starting resources, authored
 * wave sequence metadata, and the first valid route into a mutable `GameState`.
 * It deliberately contains no tick logic; the simulation systems consume the
 * state after it is created.
 */

import { findPath } from "../simulation/pathing.js";
import { createAuthoredBoard } from "./authoredMaps.js";
import { DEFAULT_GAME_CONTENT } from "./content.js";
import { createGeneratedBoard, DEFAULT_MAP_GENERATION_SETTINGS } from "./mapGeneration.js";
import type { AuthoredMapDefinition, BoardState, GameState, MapGenerationSettings } from "./types.js";

/**
 * Creates a fresh mutable game state with a valid default path.
 *
 * The default is now a generated spiral map. This wrapper preserves the older
 * public function name while routing all normal setup through `createGameState`.
 */
export function createDefaultGameState(): GameState {
  return createGameState(DEFAULT_MAP_GENERATION_SETTINGS);
}

/**
 * Creates a fresh mutable game state for generated map settings.
 *
 * The path is computed instead of hard-coded so generator changes fail loudly
 * if they accidentally remove all entrance-to-goal routes.
 */
export function createGameState(settings: Partial<MapGenerationSettings> = DEFAULT_MAP_GENERATION_SETTINGS): GameState {
  return createGameStateFromBoard(createGeneratedBoard(settings));
}

/** Creates a fresh mutable game state for a validated authored map definition. */
export function createGameStateFromAuthoredMap(definition: AuthoredMapDefinition): GameState {
  return createGameStateFromBoard(createAuthoredBoard(definition));
}

/**
 * Creates a fresh mutable game state around a prepared board.
 *
 * Generated and authored maps share this initialization path so player
 * resources, wave sequence state, entity counters, and path computation cannot
 * drift between map sources.
 */
function createGameStateFromBoard(board: BoardState): GameState {
  const initialPath = findPath(board, board.entranceTileId, board.goalTileId);
  const { player, waves } = DEFAULT_GAME_CONTENT;

  if (initialPath.length === 0) {
    throw new Error("Board must contain a valid entrance-to-goal path before a run can start.");
  }

  board.currentPath = initialPath;

  return {
    tick: 0,
    time: 0,
    status: "ready",
    board,
    player: {
      health: player.health,
      money: player.money
    },
    wave: {
      status: "idle",
      currentWaveIndex: null,
      currentSpawnGroupIndex: 0,
      totalWaves: waves.length,
      remainingEnemies: 0,
      remainingGroupEnemies: 0,
      nextSpawnTimer: 0,
      nextWaveTimer: 0
    },
    enemies: [],
    towers: [],
    projectiles: [],
    combatEffects: [],
    damagePackets: [],
    pendingRewards: [],
    notices: [],
    nextEntityNumber: 1
  };
}
