/**
 * Shared entity helpers for ordered simulation systems.
 *
 * These helpers keep common entity lifecycle checks and deterministic id
 * allocation out of the main `Simulation` orchestrator. They mutate only the
 * `GameState` id counter when allocating a new entity id.
 */

import type { EnemyState, EntityId, GameState } from "../game/types.js";

/** Allocates one deterministic entity id for a newly created simulation record. */
export type EntityAllocator = (prefix: string) => EntityId;

/** Returns whether an enemy still participates in movement, targeting, and collision. */
export function isActiveEnemy(enemy: EnemyState): boolean {
  return !enemy.dead && !enemy.reachedGoal;
}

/** Allocates deterministic entity IDs from the state's monotonically increasing counter. */
export function nextEntityId(state: GameState, prefix: string): EntityId {
  const id = `${prefix}-${state.nextEntityNumber}`;
  state.nextEntityNumber += 1;
  return id;
}
