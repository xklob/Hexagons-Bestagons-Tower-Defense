/**
 * Wave sequencing helpers for EDHB's ordered simulation tick.
 *
 * The functions in this module mutate `GameState`, but they do not own state
 * outside the run. `Simulation` still decides when commands, wave spawning,
 * movement, combat, cleanup, and terminal status updates occur.
 */

import { getEnemyDefinition, getWaveDefinition, type WaveDefinition } from "../game/content.js";
import type { EnemyState, EntityId, GameState, SimulationNotice } from "../game/types.js";

/** Allocates one deterministic entity id for a spawned enemy. */
export type EntityAllocator = (prefix: string) => EntityId;

/** Starts the authored wave sequence unless the run has already left setup. */
export function startRun(state: GameState, commandId: string | undefined): void {
  if (state.status !== "ready" || state.wave.status !== "idle") {
    const notice: SimulationNotice = {
      code: "runAlreadyStarted",
      tick: state.tick
    };

    if (commandId !== undefined) {
      notice.commandId = commandId;
    }

    state.notices.push(notice);
    return;
  }

  state.status = "running";
  scheduleWave(state, 0);
}

/** Advances waiting/spawning timers and creates enemies for the current wave. */
export function advanceWaveSpawning(state: GameState, dt: number, allocateEntityId: EntityAllocator): void {
  let spawnDt = dt;

  if (state.wave.status === "waiting") {
    const remainingDelay = state.wave.nextWaveTimer - dt;
    state.wave.nextWaveTimer = Math.max(0, remainingDelay);

    if (remainingDelay > 0) {
      return;
    }

    state.wave.status = "spawning";
    state.wave.nextSpawnTimer = 0;
    spawnDt = Math.max(0, -remainingDelay);
  }

  if (state.wave.status !== "spawning" || state.wave.remainingEnemies === 0) {
    return;
  }

  const wave = getCurrentWaveOrThrow(state);
  state.wave.nextSpawnTimer -= spawnDt;

  while (state.wave.remainingEnemies > 0 && state.wave.nextSpawnTimer <= 0) {
    spawnEnemy(state, wave, allocateEntityId);
    state.wave.remainingEnemies -= 1;
    state.wave.nextSpawnTimer += wave.spawnInterval;
  }

  if (state.wave.remainingEnemies === 0) {
    state.wave.nextSpawnTimer = 0;
  }
}

/** Moves the wave cursor forward after a fully spawned wave has cleared. */
export function advanceClearedWaves(state: GameState): void {
  if (
    state.wave.status !== "spawning" ||
    state.wave.remainingEnemies > 0 ||
    state.enemies.some(isActiveEnemy)
  ) {
    return;
  }

  const currentWaveIndex = state.wave.currentWaveIndex;

  if (currentWaveIndex === null) {
    return;
  }

  const nextWaveIndex = currentWaveIndex + 1;

  if (nextWaveIndex >= state.wave.totalWaves) {
    state.wave.status = "complete";
    state.wave.nextSpawnTimer = 0;
    state.wave.nextWaveTimer = 0;
    return;
  }

  scheduleWave(state, nextWaveIndex);
}

/** Returns whether every authored wave has spawned and cleared. */
export function areAllWavesComplete(state: GameState): boolean {
  return state.wave.status === "complete";
}

/** Initializes state for one wave without spawning enemies immediately. */
function scheduleWave(state: GameState, waveIndex: number): void {
  const wave = getWaveDefinition(waveIndex);

  if (!wave) {
    throw new Error(`Missing wave definition at index ${waveIndex}.`);
  }

  state.wave.currentWaveIndex = waveIndex;
  state.wave.remainingEnemies = wave.enemyCount;
  state.wave.nextSpawnTimer = 0;
  state.wave.nextWaveTimer = wave.startDelay;
  state.wave.status = wave.startDelay > 0 ? "waiting" : "spawning";
}

/** Returns the currently scheduled wave definition or fails loudly for broken state. */
function getCurrentWaveOrThrow(state: GameState): WaveDefinition {
  if (state.wave.currentWaveIndex === null) {
    throw new Error("Cannot spawn enemies without a current wave.");
  }

  const wave = getWaveDefinition(state.wave.currentWaveIndex);

  if (!wave) {
    throw new Error(`Missing wave definition at index ${state.wave.currentWaveIndex}.`);
  }

  return wave;
}

/** Creates one enemy at the entrance using the board path current at spawn time. */
function spawnEnemy(state: GameState, wave: WaveDefinition, allocateEntityId: EntityAllocator): void {
  const route = [...state.board.currentPath];
  const entrance = state.board.tiles[state.board.entranceTileId];
  const enemyDefinition = getEnemyDefinition(wave.enemyType);

  if (!entrance || route.length === 0) {
    return;
  }

  state.enemies.push({
    id: allocateEntityId("enemy"),
    enemyType: enemyDefinition.enemyType,
    position: { ...entrance.center },
    currentTileId: state.board.entranceTileId,
    route,
    routeIndex: 1,
    hp: enemyDefinition.maxHp,
    maxHp: enemyDefinition.maxHp,
    speed: enemyDefinition.speed,
    radius: enemyDefinition.radius,
    reward: enemyDefinition.reward,
    leakDamage: enemyDefinition.leakDamage,
    dead: false,
    reachedGoal: false
  });
}

/** Returns whether an enemy still participates in movement, targeting, and collision. */
function isActiveEnemy(enemy: EnemyState): boolean {
  return !enemy.dead && !enemy.reachedGoal;
}
