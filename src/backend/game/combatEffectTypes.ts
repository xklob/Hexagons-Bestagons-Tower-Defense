/**
 * Shared combat-effect state and snapshot types.
 *
 * Combat effects are short-lived visual records emitted by the authoritative
 * simulation and copied into snapshots for renderers. They never apply damage
 * or change game rules; they only describe where and how the frontend should
 * draw transient combat feedback such as laser beams, missile explosions,
 * enemy death bursts, and shield-break bursts.
 */

import type { EnemyTypeId, EntityId, Vec2 } from "./types.js";

/** Short-lived combat visual categories exposed to renderers. */
export type CombatEffectKind = "laser" | "explosion" | "enemyDeath" | "shieldBreak";

/** Shield pool that was depleted by a damage packet. */
export type ShieldBreakKind = "base" | "support";

/** Short-lived line effect produced by a laser attack. */
export interface LaserCombatEffectState {
  id: EntityId;
  effectType: "laser";
  sourceTowerId: EntityId;
  start: Vec2;
  end: Vec2;
  width: number;
  age: number;
  maxAge: number;
}

/** Short-lived radial effect produced by a missile explosion. */
export interface ExplosionCombatEffectState {
  id: EntityId;
  effectType: "explosion";
  sourceTowerId: EntityId;
  position: Vec2;
  radius: number;
  age: number;
  maxAge: number;
}

/** Short-lived burst effect produced when damage kills an enemy. */
export interface EnemyDeathCombatEffectState {
  id: EntityId;
  effectType: "enemyDeath";
  sourceId: EntityId;
  enemyType: EnemyTypeId;
  position: Vec2;
  radius: number;
  age: number;
  maxAge: number;
}

/** Short-lived burst effect produced when damage depletes a shield pool. */
export interface ShieldBreakCombatEffectState {
  id: EntityId;
  effectType: "shieldBreak";
  sourceId: EntityId;
  shieldKind: ShieldBreakKind;
  enemyType: EnemyTypeId;
  position: Vec2;
  radius: number;
  age: number;
  maxAge: number;
}

/** All transient combat effects that renderers may draw for feedback. */
export type CombatEffectState =
  | LaserCombatEffectState
  | ExplosionCombatEffectState
  | EnemyDeathCombatEffectState
  | ShieldBreakCombatEffectState;

/** Copy-safe line effect view exposed for rendering laser attacks. */
export interface LaserCombatEffectSnapshot {
  id: EntityId;
  effectType: "laser";
  sourceTowerId: EntityId;
  start: Vec2;
  end: Vec2;
  width: number;
  progressRatio: number;
}

/** Copy-safe radial effect view exposed for rendering missile explosions. */
export interface ExplosionCombatEffectSnapshot {
  id: EntityId;
  effectType: "explosion";
  sourceTowerId: EntityId;
  position: Vec2;
  radius: number;
  progressRatio: number;
}

/** Copy-safe burst effect view exposed for rendering enemy deaths. */
export interface EnemyDeathCombatEffectSnapshot {
  id: EntityId;
  effectType: "enemyDeath";
  sourceId: EntityId;
  enemyType: EnemyTypeId;
  position: Vec2;
  radius: number;
  progressRatio: number;
}

/** Copy-safe burst effect view exposed for rendering depleted shields. */
export interface ShieldBreakCombatEffectSnapshot {
  id: EntityId;
  effectType: "shieldBreak";
  sourceId: EntityId;
  shieldKind: ShieldBreakKind;
  enemyType: EnemyTypeId;
  position: Vec2;
  radius: number;
  progressRatio: number;
}

/** All transient combat effect snapshots available to renderers. */
export type CombatEffectSnapshot =
  | LaserCombatEffectSnapshot
  | ExplosionCombatEffectSnapshot
  | EnemyDeathCombatEffectSnapshot
  | ShieldBreakCombatEffectSnapshot;
