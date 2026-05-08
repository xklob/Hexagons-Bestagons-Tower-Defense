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
import type { AuthoredMapDefinition, BoardState, CampaignRunState, GameState, MapGenerationSettings } from "./types.js";
import type { WaveDefinition } from "./content.js";

/** Optional run content used by special flows such as Campaign level select. */
export interface GameStateCreationOptions {
  waves?: readonly WaveDefinition[];
  campaign?: CampaignRunState | null;
}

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
export function createGameState(
  settings: Partial<MapGenerationSettings> = DEFAULT_MAP_GENERATION_SETTINGS,
  options: GameStateCreationOptions = {}
): GameState {
  return createGameStateFromBoard(createGeneratedBoard(settings), options);
}

/** Creates a fresh mutable game state for a validated authored map definition. */
export function createGameStateFromAuthoredMap(
  definition: AuthoredMapDefinition,
  options: GameStateCreationOptions = {}
): GameState {
  return createGameStateFromBoard(createAuthoredBoard(definition), options);
}

/**
 * Creates a fresh mutable game state around a prepared board.
 *
 * Generated and authored maps share this initialization path so player
 * resources, wave sequence state, entity counters, and path computation cannot
 * drift between map sources.
 */
function createGameStateFromBoard(board: BoardState, options: GameStateCreationOptions): GameState {
  const initialPath = findPath(board, board.entranceTileId, board.goalTileId);
  const { player } = DEFAULT_GAME_CONTENT;
  const waves = cloneWaveDefinitions(options.waves ?? DEFAULT_GAME_CONTENT.waves);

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
    waves,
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
    campaign: options.campaign ? { ...options.campaign } : null,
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

/** Clones wave definitions so callers cannot mutate live run content after creation. */
function cloneWaveDefinitions(waves: readonly WaveDefinition[]): readonly WaveDefinition[] {
  return waves.map((wave) => ({
    ...wave,
    spawnGroups: wave.spawnGroups.map((spawnGroup) => ({ ...spawnGroup }))
  }));
}
