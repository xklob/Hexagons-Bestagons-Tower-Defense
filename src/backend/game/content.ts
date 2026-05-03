/**
 * Typed content definitions for EDHB's current default run.
 *
 * These records are the source of truth for starter board dimensions, player
 * resources, wave sequence setup, tower stats, and enemy stats. Simulation code
 * consumes the definitions, and render-relevant values are later exposed through
 * snapshots instead of being copied into frontend constants.
 */

import type { EnemyTypeId, HexCoord, TowerTypeId, WaveId } from "./types.js";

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

/** Static setup for one authored wave in the default run sequence. */
export interface WaveDefinition {
  id: WaveId;
  label: string;
  enemyType: EnemyTypeId;
  enemyCount: number;
  spawnInterval: number;
  startDelay: number;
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
  waves: readonly WaveDefinition[];
  towers: Record<TowerTypeId, TowerContentDefinition>;
  enemies: Record<EnemyTypeId, EnemyContentDefinition>;
}

const DEFAULT_WAVE_COUNT = 20;

/** Builds the current default wave library with twenty same-shaped drone waves. */
const DEFAULT_WAVES: readonly WaveDefinition[] = Array.from({ length: DEFAULT_WAVE_COUNT }, (_, index) => ({
  id: `wave-${index + 1}`,
  label: `Wave ${index + 1}`,
  enemyType: "drone",
  enemyCount: 10,
  spawnInterval: 0.75,
  startDelay: index === 0 ? 0 : 3
}));

/** Default content for EDHB's first board, starter tower, drone enemy, and wave sequence. */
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
  waves: DEFAULT_WAVES,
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

/** Returns the authored wave at the given zero-based index, if it exists. */
export function getWaveDefinition(waveIndex: number): WaveDefinition | undefined {
  return DEFAULT_GAME_CONTENT.waves[waveIndex];
}
