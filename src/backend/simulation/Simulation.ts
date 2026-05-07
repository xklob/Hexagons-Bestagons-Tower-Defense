/**
 * Ordered simulation orchestrator for EDHB's headless tower-defense run.
 *
 * `Simulation` mutates `GameState` in place. Commands enter at the top of a
 * tick, then focused system modules run in a fixed order. Keeping this class
 * small makes the tick order easy to audit while command, movement, combat,
 * cleanup, and status details live beside related helper code.
 */

import {
  ageCombatEffects,
  applyDamage,
  applyRewards,
  cleanupEntities,
  expireProjectiles,
  fireReadyTowers,
  moveProjectiles,
  resolveProjectileCollisions,
  updateTowerCooldowns
} from "./combat.js";
import { nextEntityId } from "./entities.js";
import { moveEnemies } from "./enemyMovement.js";
import { steerHomingProjectiles } from "./projectileSteering.js";
import { updateRunStatus } from "./runStatus.js";
import { pruneExpiredSupportShieldGrants, updateSupportShieldGrants } from "./supportShields.js";
import { applyCommand } from "./towerCommands.js";
import { advanceClearedWaves, advanceWaveSpawning } from "./waves.js";
import type { GameCommand, GameState } from "../game/types.js";

/** Runs one deterministic simulation tick against the mutable game state. */
export class Simulation {
  /**
   * Applies commands without advancing autonomous systems or time.
   *
   * A full tick uses this same command phase before wave, movement, combat, and
   * cleanup systems run. Keeping the command-only path here prevents browser
   * pause handling from duplicating command validation or mutation rules.
   */
  applyCommands(state: GameState, commands: GameCommand[]): void {
    state.notices = [];

    // Commands are the only external input for the tick; each is applied before autonomous systems run.
    for (const command of commands) {
      applyCommand(state, command);
    }
  }

  /**
   * Applies queued commands and advances every ordered system once.
   *
   * The order is gameplay-significant: towers can be built before spawning,
   * enemies move before towers fire, projectiles collide before damage is
   * applied, and rewards are paid before dead entities are removed.
   */
  tick(state: GameState, commands: GameCommand[], dt: number): void {
    this.applyCommands(state, commands);

    const waveAdvance = advanceWaveSpawning(state, dt, (prefix) => nextEntityId(state, prefix));
    moveEnemies(state, waveAdvance.enemyMovementDt);
    updateSupportShieldGrants(state);
    updateTowerCooldowns(state, dt);
    ageCombatEffects(state, dt);
    steerHomingProjectiles(state, dt);
    fireReadyTowers(state);
    moveProjectiles(state, dt);
    resolveProjectileCollisions(state);
    expireProjectiles(state);
    applyDamage(state);
    applyRewards(state);
    cleanupEntities(state);
    pruneExpiredSupportShieldGrants(state);
    advanceClearedWaves(state);
    updateRunStatus(state);

    state.tick += 1;
    state.time += dt;
  }
}
