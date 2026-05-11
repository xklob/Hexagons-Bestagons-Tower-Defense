/**
 * Wave sequencing helpers for EDHB's ordered simulation tick.
 *
 * The functions in this module mutate `GameState`, but they do not own state
 * outside the run. `Simulation` still decides when commands, wave spawning,
 * movement, combat, cleanup, and terminal status updates occur.
 */

import {
  getEnemyDefinition,
  getWaveEnemyCount,
  type WaveSpawnGroupDefinition
} from "../game/content.js";
import type { EnemySupportShieldState, GameState } from "../game/types.js";
import type { WaveDefinition } from "../game/content.js";
import { isActiveEnemy, type EntityAllocator } from "./entities.js";
import { pushNotice } from "./notices.js";

/** Timing result from wave scheduling that later systems use for this tick. */
export interface WaveAdvanceResult {
  enemyMovementDt: number;
}

/** Starts the authored wave sequence unless the run has already left setup. */
export function startRun(state: GameState, commandId: string | undefined): void {
  if (state.status !== "ready" || state.wave.status !== "idle") {
    pushNotice(state, "runAlreadyStarted", commandId);
    return;
  }

  state.status = "running";
  // The first authored wave has a zero-second delay in default content, so it
  // becomes ready to spawn during this same simulation tick.
  scheduleWave(state, 0);
}

/** Advances waiting/spawning timers and creates enemies for the current wave. */
export function advanceWaveSpawning(
  state: GameState,
  dt: number,
  allocateEntityId: EntityAllocator
): WaveAdvanceResult {
  if (state.status !== "running") {
    return { enemyMovementDt: 0 };
  }

  // `spawnDt` is the amount of this tick that can contribute to spawn cadence.
  // It starts as the full tick, then shrinks to only the leftover time if this
  // tick first finishes an inter-wave delay.
  let spawnDt = dt;
  let enemyMovementDt = dt;

  if (state.wave.status === "waiting") {
    const remainingDelay = state.wave.nextWaveTimer - dt;
    state.wave.nextWaveTimer = Math.max(0, remainingDelay);

    if (remainingDelay > 0) {
      // The wave has not started yet, so no wave-spawned enemies should move
      // during this tick. Projectiles and tower cooldowns are handled elsewhere.
      return { enemyMovementDt: 0 };
    }

    // If a large tick crosses the waiting boundary, preserve the overshoot so
    // spawning is deterministic for both small fixed ticks and larger test ticks.
    state.wave.status = "spawning";
    state.wave.nextSpawnTimer = 0;
    spawnDt = Math.max(0, -remainingDelay);
    // Enemies spawned after an inter-wave delay only exist for the post-delay
    // portion of the tick. The main simulation uses this value for movement.
    enemyMovementDt = spawnDt;
  }

  if (state.wave.status !== "spawning" || state.wave.remainingEnemies === 0) {
    return { enemyMovementDt };
  }

  const wave = getCurrentWaveOrThrow(state);
  // Timers count down to zero. A non-positive value means at least one enemy is
  // due now; the loop handles large ticks that cover several spawn intervals.
  state.wave.nextSpawnTimer -= spawnDt;

  while (state.wave.remainingEnemies > 0 && state.wave.nextSpawnTimer <= 0) {
    const spawnGroup = getCurrentSpawnGroupOrThrow(state, wave);

    spawnEnemy(state, spawnGroup, wave.enemyDurabilityMultiplier ?? 1, allocateEntityId);
    state.wave.remainingEnemies -= 1;
    state.wave.remainingGroupEnemies -= 1;
    advanceSpawnGroupIfNeeded(state, wave);

    const nextSpawnGroup = state.wave.remainingEnemies > 0 ? getCurrentSpawnGroupOrThrow(state, wave) : null;
    state.wave.nextSpawnTimer += nextSpawnGroup?.spawnInterval ?? 0;
  }

  if (state.wave.remainingEnemies === 0) {
    state.wave.nextSpawnTimer = 0;
  }

  return { enemyMovementDt };
}

/** Moves the wave cursor forward after a fully spawned wave has cleared. */
export function advanceClearedWaves(state: GameState): void {
  if (
    state.status !== "running" ||
    state.player.health <= 0 ||
    state.wave.status !== "spawning" ||
    state.wave.remainingEnemies > 0 ||
    state.enemies.some(isActiveEnemy)
  ) {
    // A wave is not cleared when it has merely finished spawning. Active enemies
    // must also die or leak so the next wave cannot overlap this v1 sequence.
    return;
  }

  const currentWaveIndex = state.wave.currentWaveIndex;

  if (currentWaveIndex === null) {
    return;
  }

  const nextWaveIndex = currentWaveIndex + 1;

  if (nextWaveIndex >= state.wave.totalWaves) {
    // Keep the final wave selected for snapshots while marking the sequence
    // complete. That lets frontend/debug views report "20/20 complete".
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
  const wave = getRunWaveDefinition(state, waveIndex);

  if (!wave) {
    throw new Error(`Missing wave definition at index ${waveIndex}.`);
  }

  state.wave.currentWaveIndex = waveIndex;
  state.wave.currentSpawnGroupIndex = 0;
  // `remainingEnemies` counts enemies not yet spawned for this wave. Active
  // enemies already on the board live in `state.enemies` and are checked when
  // deciding whether the wave has cleared.
  state.wave.remainingEnemies = getWaveEnemyCount(wave);
  state.wave.remainingGroupEnemies = wave.spawnGroups[0]?.enemyCount ?? 0;
  state.wave.nextSpawnTimer = 0;
  state.wave.nextWaveTimer = wave.startDelay;
  state.wave.status = wave.startDelay > 0 ? "waiting" : "spawning";
}

/** Returns the currently scheduled wave definition or fails loudly for broken state. */
function getCurrentWaveOrThrow(state: GameState): WaveDefinition {
  if (state.wave.currentWaveIndex === null) {
    throw new Error("Cannot spawn enemies without a current wave.");
  }

  const wave = getRunWaveDefinition(state, state.wave.currentWaveIndex);

  if (!wave) {
    throw new Error(`Missing wave definition at index ${state.wave.currentWaveIndex}.`);
  }

  return wave;
}

/** Reads wave definitions from the active run so Campaign can use custom waves. */
function getRunWaveDefinition(state: GameState, waveIndex: number): WaveDefinition | undefined {
  return state.waves[waveIndex];
}

/** Returns the active spawn group or fails loudly for broken wave state. */
function getCurrentSpawnGroupOrThrow(state: GameState, wave: WaveDefinition): WaveSpawnGroupDefinition {
  const spawnGroup = wave.spawnGroups[state.wave.currentSpawnGroupIndex];

  if (!spawnGroup) {
    throw new Error(`Missing spawn group ${state.wave.currentSpawnGroupIndex} for ${wave.id}.`);
  }

  return spawnGroup;
}

/** Moves the per-wave group cursor once the current group has fully spawned. */
function advanceSpawnGroupIfNeeded(state: GameState, wave: WaveDefinition): void {
  while (state.wave.remainingEnemies > 0 && state.wave.remainingGroupEnemies === 0) {
    state.wave.currentSpawnGroupIndex += 1;
    state.wave.remainingGroupEnemies = wave.spawnGroups[state.wave.currentSpawnGroupIndex]?.enemyCount ?? 0;
  }
}

/** Creates one enemy at the entrance using the board path current at spawn time. */
function spawnEnemy(
  state: GameState,
  spawnGroup: WaveSpawnGroupDefinition,
  durabilityMultiplier: number,
  allocateEntityId: EntityAllocator
): void {
  const route = [...state.board.currentPath];
  const entrance = state.board.tiles[state.board.entranceTileId];
  const enemyDefinition = getEnemyDefinition(spawnGroup.enemyType);
  const scaledMaxHp = scaleEnemyDurability(enemyDefinition.maxHp, durabilityMultiplier);
  const scaledBaseShield = scaleEnemyDurability(enemyDefinition.baseShield, durabilityMultiplier);

  if (!entrance || route.length === 0) {
    // The default board should always have both, but focused tests may replace
    // path data. Treat missing spawn prerequisites as "no spawn this tick"
    // instead of crashing unrelated collision or scheduler tests.
    return;
  }

  state.enemies.push({
    id: allocateEntityId("enemy"),
    enemyType: enemyDefinition.enemyType,
    position: { ...entrance.center },
    currentTileId: state.board.entranceTileId,
    route,
    routeIndex: 1,
    hp: scaledMaxHp,
    maxHp: scaledMaxHp,
    speed: enemyDefinition.speed,
    radius: enemyDefinition.radius,
    reward: enemyDefinition.reward,
    leakDamage: enemyDefinition.leakDamage,
    baseShieldHp: scaledBaseShield,
    baseShieldMax: scaledBaseShield,
    supportShieldGrants: [],
    supportShield: scaleSupportShield(enemyDefinition.supportShield, durabilityMultiplier),
    dead: false,
    reachedGoal: false
  });
}

/** Applies the wave durability multiplier to one enemy durability value. */
function scaleEnemyDurability(value: number, durabilityMultiplier: number): number {
  return value * durabilityMultiplier;
}

/** Copies support aura data while scaling only the shield capacity it grants. */
function scaleSupportShield(
  supportShield: EnemySupportShieldState | null,
  durabilityMultiplier: number
): EnemySupportShieldState | null {
  if (supportShield === null) {
    return null;
  }

  return {
    radius: supportShield.radius,
    bonusShield: scaleEnemyDurability(supportShield.bonusShield, durabilityMultiplier)
  };
}
