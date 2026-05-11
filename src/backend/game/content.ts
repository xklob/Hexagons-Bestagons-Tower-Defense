/**
 * Typed content definitions for EDHB's current default run.
 *
 * These records are the source of truth for shared board scale, player
 * resources, wave sequence setup, tower stats, and enemy stats. Simulation code
 * consumes the definitions, and render-relevant values are later exposed through
 * snapshots instead of being copied into frontend constants.
 */

import type {
  EnemySupportShieldState,
  EnemyTypeId,
  RegularTowerTypeId,
  TowerAttackDefinition,
  TowerTypeId,
  WaveId
} from "./types.js";

/** Global pace multiplier for v1 content values that make the run feel less frantic. */
const GAME_SPEED_MULTIPLIER = 0.5;
/** Wave spawn intervals are authored at the old dense cadence, then widened for readability. */
export const ENEMY_SPAWN_SPACING_MULTIPLIER = 3;

/** Static board content shared by generated maps. */
export interface BoardContentDefinition {
  tileRadius: number;
}

/** Static player resources for a fresh run. */
export interface PlayerContentDefinition {
  health: number;
  money: number;
}

/** Static setup for one ordered enemy group inside an authored wave. */
export interface WaveSpawnGroupDefinition {
  enemyType: EnemyTypeId;
  enemyCount: number;
  spawnInterval: number;
}

/** Static setup for one authored wave in the default run sequence. */
export interface WaveDefinition {
  id: WaveId;
  label: string;
  startDelay: number;
  /** Multiplies health, innate shields, and support-shield grants for enemies spawned by this wave. */
  enemyDurabilityMultiplier?: number;
  spawnGroups: readonly WaveSpawnGroupDefinition[];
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
  baseShield: number;
  supportShield: EnemySupportShieldState | null;
}

/** Regular tower ids that walls can convert into, in stable UI order. */
export const REGULAR_TOWER_TYPES = ["basic", "laser", "missile", "boost"] as const satisfies readonly RegularTowerTypeId[];

/** All static content needed to build and run the current default scenario. */
export interface GameContentDefinition {
  board: BoardContentDefinition;
  player: PlayerContentDefinition;
  waves: readonly WaveDefinition[];
  towers: Record<TowerTypeId, TowerContentDefinition>;
  enemies: Record<EnemyTypeId, EnemyContentDefinition>;
}

/** Builds one enemy group for the authored wave sequence. */
function group(
  enemyType: EnemyTypeId,
  enemyCount: number,
  spawnInterval: number
): WaveSpawnGroupDefinition {
  return { enemyType, enemyCount, spawnInterval: spaceEnemySpawnInterval(spawnInterval) };
}

/** Halves per-second gameplay rates while keeping 60 Hz tick timing unchanged. */
function slowPace(value: number): number {
  return value * GAME_SPEED_MULTIPLIER;
}

/** Applies the global enemy spacing multiplier without exposing floating-point noise. */
export function spaceEnemySpawnInterval(spawnInterval: number): number {
  return Number((spawnInterval * ENEMY_SPAWN_SPACING_MULTIPLIER).toFixed(2));
}

/** Returns the first-pass linear durability multiplier for a one-based wave number. */
export function getWaveEnemyDurabilityMultiplier(waveNumber: number): number {
  return waveNumber;
}

/** Builds one authored wave with a standard delay after the first wave. */
function wave(index: number, spawnGroups: readonly WaveSpawnGroupDefinition[]): WaveDefinition {
  return {
    id: `wave-${index}`,
    label: `Wave ${index}`,
    startDelay: index === 1 ? 0 : 3,
    enemyDurabilityMultiplier: getWaveEnemyDurabilityMultiplier(index),
    spawnGroups
  };
}

/** Default mixed enemy run with milestone boss waves on 5, 10, 15, and 20. */
const DEFAULT_WAVES: readonly WaveDefinition[] = [
  wave(1, [group("drone", 10, 0.75)]),
  wave(2, [group("drone", 8, 0.65), group("fast", 6, 0.35)]),
  wave(3, [group("fast", 10, 0.35)]),
  wave(4, [group("shielded", 8, 0.75), group("drone", 4, 0.6)]),
  wave(5, [group("support", 4, 0.8), group("boss", 3, 0.9), group("drone", 8, 0.55)]),
  wave(6, [group("fast", 10, 0.35), group("drone", 6, 0.55)]),
  wave(7, [group("shielded", 8, 0.7), group("support", 2, 0.8), group("fast", 6, 0.35)]),
  wave(8, [group("fast", 12, 0.32), group("shielded", 6, 0.65)]),
  wave(9, [group("support", 4, 0.75), group("shielded", 10, 0.65), group("drone", 6, 0.5)]),
  wave(10, [group("support", 5, 0.75), group("boss", 5, 0.85), group("shielded", 8, 0.62)]),
  wave(11, [group("fast", 14, 0.3), group("drone", 8, 0.5)]),
  wave(12, [group("support", 4, 0.72), group("shielded", 10, 0.62), group("fast", 8, 0.3)]),
  wave(13, [group("fast", 16, 0.28), group("support", 3, 0.7), group("shielded", 8, 0.6)]),
  wave(14, [group("support", 4, 0.7), group("shielded", 14, 0.58), group("drone", 8, 0.45)]),
  wave(15, [group("support", 6, 0.68), group("boss", 7, 0.8), group("shielded", 10, 0.56)]),
  wave(16, [group("fast", 18, 0.26), group("support", 4, 0.68), group("drone", 10, 0.42)]),
  wave(17, [group("support", 5, 0.65), group("shielded", 14, 0.54), group("fast", 12, 0.26)]),
  wave(18, [group("support", 5, 0.64), group("shielded", 16, 0.52), group("fast", 16, 0.24)]),
  wave(19, [group("support", 6, 0.62), group("shielded", 18, 0.5), group("fast", 12, 0.24)]),
  wave(20, [group("support", 8, 0.6), group("boss", 10, 0.75), group("shielded", 12, 0.48), group("fast", 12, 0.22)])
];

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
      fireRate: slowPace(1.5),
      attack: {
        kind: "bullet",
        damage: 12,
        projectileSpeed: slowPace(260),
        projectileRadius: 4,
        projectileMaxAge: 10
      }
    },
    laser: {
      towerType: "laser",
      cost: 25,
      range: 145,
      fireRate: slowPace(0.9),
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
      fireRate: slowPace(0.6),
      attack: {
        kind: "missile",
        damage: 16,
        projectileSpeed: slowPace(140),
        projectileRadius: 6,
        projectileMaxAge: 10,
        projectileTurnRate: 4,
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
    },
    wall: {
      towerType: "wall",
      cost: 3,
      range: 0,
      fireRate: 0,
      attack: {
        kind: "wall"
      }
    }
  },
  enemies: {
    drone: {
      enemyType: "drone",
      maxHp: 18,
      speed: slowPace(42),
      radius: 10,
      reward: 5,
      leakDamage: 1,
      baseShield: 0,
      supportShield: null
    },
    fast: {
      enemyType: "fast",
      maxHp: 10,
      speed: slowPace(72),
      radius: 8,
      reward: 6,
      leakDamage: 1,
      baseShield: 0,
      supportShield: null
    },
    shielded: {
      enemyType: "shielded",
      maxHp: 28,
      speed: slowPace(32),
      radius: 12,
      reward: 9,
      leakDamage: 2,
      baseShield: 24,
      supportShield: null
    },
    support: {
      enemyType: "support",
      maxHp: 24,
      speed: slowPace(34),
      radius: 11,
      reward: 8,
      leakDamage: 1,
      baseShield: 0,
      supportShield: {
        radius: 92,
        bonusShield: 12
      }
    },
    boss: {
      enemyType: "boss",
      maxHp: 180,
      speed: slowPace(24),
      radius: 18,
      reward: 50,
      leakDamage: 5,
      baseShield: 80,
      supportShield: null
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

/** Returns the total enemy count authored across every group in one wave. */
export function getWaveEnemyCount(wave: WaveDefinition): number {
  return wave.spawnGroups.reduce((total, spawnGroup) => total + spawnGroup.enemyCount, 0);
}
