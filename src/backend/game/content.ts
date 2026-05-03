/**
 * Typed content definitions for EDHB's current default run.
 *
 * These records are the source of truth for starter board dimensions, player
 * resources, wave setup, tower stats, and enemy stats. Simulation code consumes
 * the definitions, and render-relevant values are later exposed through
 * snapshots instead of being copied into frontend constants.
 */

import type { EnemyTypeId, HexCoord, TowerTypeId } from "./types.js";

/** Inclusive numeric range for one stored axial board axis. */
export interface InclusiveRange {
  min: number;
  max: number;
}

/** Static board content used to construct the first default map. */
export interface BoardContentDefinition {
  tileRadius: number;
  qRange: InclusiveRange;
  rRange: InclusiveRange;
  entranceCoord: HexCoord;
  goalCoord: HexCoord;
}

/** Static player resources for a fresh run. */
export interface PlayerContentDefinition {
  health: number;
  money: number;
}

/** Static wave setup for the current single-wave simulation slice. */
export interface WaveContentDefinition {
  enemyType: EnemyTypeId;
  totalEnemies: number;
  spawnInterval: number;
}

/** Static stats for one supported tower type. */
export interface TowerContentDefinition {
  towerType: TowerTypeId;
  cost: number;
  range: number;
  fireRate: number;
  damage: number;
  projectileSpeed: number;
  projectileRadius: number;
  projectileMaxAge: number;
}

/** Static stats for one supported enemy type. */
export interface EnemyContentDefinition {
  enemyType: EnemyTypeId;
  maxHp: number;
  speed: number;
  radius: number;
  reward: number;
  leakDamage: number;
}

/** All static content needed to build and run the current default scenario. */
export interface GameContentDefinition {
  board: BoardContentDefinition;
  player: PlayerContentDefinition;
  wave: WaveContentDefinition;
  towers: Record<TowerTypeId, TowerContentDefinition>;
  enemies: Record<EnemyTypeId, EnemyContentDefinition>;
}

/** Default content for EDHB's first board, starter tower, drone enemy, and wave. */
export const DEFAULT_GAME_CONTENT = {
  board: {
    tileRadius: 32,
    qRange: { min: 0, max: 4 },
    rRange: { min: 0, max: 2 },
    entranceCoord: { q: 0, r: 1 },
    goalCoord: { q: 4, r: 1 }
  },
  player: {
    health: 10,
    money: 100
  },
  wave: {
    enemyType: "drone",
    totalEnemies: 3,
    spawnInterval: 0.75
  },
  towers: {
    starter: {
      towerType: "starter",
      cost: 10,
      range: 125,
      fireRate: 1.5,
      damage: 12,
      projectileSpeed: 260,
      projectileRadius: 4,
      projectileMaxAge: 2.5
    }
  },
  enemies: {
    drone: {
      enemyType: "drone",
      maxHp: 18,
      speed: 42,
      radius: 10,
      reward: 5,
      leakDamage: 1
    }
  }
} as const satisfies GameContentDefinition;

/** Returns the static stats for one tower type. */
export function getTowerDefinition(towerType: TowerTypeId): TowerContentDefinition {
  return DEFAULT_GAME_CONTENT.towers[towerType];
}

/** Returns the static stats for one enemy type. */
export function getEnemyDefinition(enemyType: EnemyTypeId): EnemyContentDefinition {
  return DEFAULT_GAME_CONTENT.enemies[enemyType];
}
