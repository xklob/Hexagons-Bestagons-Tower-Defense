/**
 * Typed content definitions for EDHB's current default run.
 *
 * These records are the source of truth for shared board scale, player
 * resources, wave sequence setup, tower stats, and enemy stats. Simulation code
 * consumes the definitions, and render-relevant values are later exposed through
 * snapshots instead of being copied into frontend constants.
 */

import type { EnemyTypeId, TowerAttackDefinition, TowerTypeId, WaveId } from "./types.js";

/** Static board content shared by generated maps. */
export interface BoardContentDefinition {
  tileRadius: number;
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
  attack: TowerAttackDefinition;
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

/** Default content for EDHB's generated boards, tower set, drone enemy, and wave sequence. */
export const DEFAULT_GAME_CONTENT = {
  board: {
    tileRadius: 32
  },
  player: {
    health: 10,
    money: 100
  },
  waves: DEFAULT_WAVES,
  towers: {
    basic: {
      towerType: "basic",
      cost: 10,
      range: 125,
      fireRate: 1.5,
      attack: {
        kind: "bullet",
        damage: 12,
        projectileSpeed: 260,
        projectileRadius: 4,
        projectileMaxAge: 2.5
      }
    },
    laser: {
      towerType: "laser",
      cost: 25,
      range: 145,
      fireRate: 0.9,
      attack: {
        kind: "laser",
        damage: 8,
        beamWidth: 12
      }
    },
    missile: {
      towerType: "missile",
      cost: 35,
      range: 170,
      fireRate: 0.6,
      attack: {
        kind: "missile",
        damage: 16,
        projectileSpeed: 190,
        projectileRadius: 6,
        projectileMaxAge: 3.2,
        splashRadius: 44
      }
    },
    boost: {
      towerType: "boost",
      cost: 30,
      range: 115,
      fireRate: 0,
      attack: {
        kind: "boost",
        fireRateMultiplier: 1.35
      }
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
