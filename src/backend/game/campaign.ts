/**
 * Campaign level content for EDHB's sequential browser progression mode.
 *
 * Campaign levels reuse the existing authored-map format for board topology
 * and provide their own per-run wave definitions. The frontend loads the map
 * JSON files from static assets, then asks the backend factory in this module
 * to create a normal command-driven `GameState` for the selected level.
 */

import { createGameStateFromAuthoredMap } from "./createDefaultGameState.js";
import { getWaveEnemyDurabilityMultiplier, spaceEnemySpawnInterval } from "./content.js";
import type { AuthoredMapDefinition, CampaignRunState, EnemyTypeId, GameState } from "./types.js";
import type { WaveDefinition, WaveSpawnGroupDefinition } from "./content.js";

export const CAMPAIGN_LEVEL_COUNT = 20;
export const CAMPAIGN_WAVES_PER_LEVEL = 20;

/** Static campaign level metadata and wave content. */
export interface CampaignLevelDefinition {
  id: string;
  levelNumber: number;
  label: string;
  mapFile: string;
  waves: readonly WaveDefinition[];
}

/** Static Campaign catalog used by frontend level-select and tests. */
export const CAMPAIGN_LEVELS: readonly CampaignLevelDefinition[] = Array.from(
  { length: CAMPAIGN_LEVEL_COUNT },
  (_, index) => buildCampaignLevel(index + 1)
);

/** Creates a fresh campaign run from an already loaded and validated level map. */
export function createGameStateFromCampaignLevel(
  level: CampaignLevelDefinition,
  map: AuthoredMapDefinition
): GameState {
  return createGameStateFromAuthoredMap(map, {
    waves: level.waves,
    campaign: buildCampaignRunState(level)
  });
}

/** Returns the campaign level for a stable id, if it exists. */
export function getCampaignLevelDefinition(levelId: string): CampaignLevelDefinition | undefined {
  return CAMPAIGN_LEVELS.find((level) => level.id === levelId);
}

/** Builds immutable metadata copied onto one campaign run. */
function buildCampaignRunState(level: CampaignLevelDefinition): CampaignRunState {
  return {
    levelId: level.id,
    levelNumber: level.levelNumber,
    levelLabel: level.label,
    totalLevels: CAMPAIGN_LEVEL_COUNT
  };
}

/** Creates one placeholder level entry with ramped wave content. */
function buildCampaignLevel(levelNumber: number): CampaignLevelDefinition {
  const padded = levelNumber.toString().padStart(2, "0");

  return {
    id: `campaign-level-${padded}`,
    levelNumber,
    label: `Level ${levelNumber}`,
    mapFile: `level-${padded}.json`,
    waves: Array.from({ length: CAMPAIGN_WAVES_PER_LEVEL }, (_, index) => buildCampaignWave(levelNumber, index + 1))
  };
}

/** Builds one wave in the simple v1 difficulty ramp. */
function buildCampaignWave(levelNumber: number, waveNumber: number): WaveDefinition {
  return {
    id: `campaign-level-${levelNumber.toString().padStart(2, "0")}-wave-${waveNumber.toString().padStart(2, "0")}`,
    label: `Wave ${waveNumber}`,
    startDelay: waveNumber === 1 ? 0 : 3,
    enemyDurabilityMultiplier: getWaveEnemyDurabilityMultiplier(waveNumber),
    spawnGroups: buildCampaignWaveGroups(levelNumber, waveNumber)
  };
}

/** Splits a target enemy count into mixed enemy groups for one campaign wave. */
function buildCampaignWaveGroups(levelNumber: number, waveNumber: number): readonly WaveSpawnGroupDefinition[] {
  const targetEnemyCount = Math.min(100, Math.max(10, 8 + levelNumber * 2 + waveNumber * 3 + Math.max(0, levelNumber - 10) * 2));
  let remainingEnemies = targetEnemyCount;
  const groups: WaveSpawnGroupDefinition[] = [];

  const bossCount = waveNumber % 5 === 0 ? Math.min(Math.ceil(levelNumber * (waveNumber / 20)), Math.floor(targetEnemyCount * 0.22)) : 0;
  remainingEnemies = pushCampaignGroup(groups, remainingEnemies, "boss", bossCount, 0.72);

  const supportCount =
    levelNumber >= 3 && waveNumber >= 4 ? Math.min(Math.max(1, Math.floor(targetEnemyCount * 0.1)), Math.floor(remainingEnemies * 0.4)) : 0;
  remainingEnemies = pushCampaignGroup(groups, remainingEnemies, "support", supportCount, getCampaignInterval(0.74, levelNumber, waveNumber));

  const shieldedCount =
    levelNumber >= 2 ? Math.min(Math.max(2, Math.floor(targetEnemyCount * 0.28)), Math.floor(remainingEnemies * 0.55)) : 0;
  remainingEnemies = pushCampaignGroup(groups, remainingEnemies, "shielded", shieldedCount, getCampaignInterval(0.66, levelNumber, waveNumber));

  const fastCount = waveNumber >= 2 ? Math.min(Math.max(2, Math.floor(targetEnemyCount * 0.26)), Math.floor(remainingEnemies * 0.6)) : 0;
  remainingEnemies = pushCampaignGroup(groups, remainingEnemies, "fast", fastCount, getCampaignInterval(0.34, levelNumber, waveNumber));

  pushCampaignGroup(groups, remainingEnemies, "drone", remainingEnemies, getCampaignInterval(0.58, levelNumber, waveNumber));

  return groups;
}

/** Adds a non-empty group and returns the unallocated enemy count. */
function pushCampaignGroup(
  groups: WaveSpawnGroupDefinition[],
  remainingEnemies: number,
  enemyType: EnemyTypeId,
  requestedCount: number,
  spawnInterval: number
): number {
  const enemyCount = Math.min(remainingEnemies, Math.max(0, requestedCount));

  if (enemyCount > 0) {
    groups.push({
      enemyType,
      enemyCount,
      spawnInterval: spaceEnemySpawnInterval(spawnInterval)
    });
  }

  return remainingEnemies - enemyCount;
}

/** Keeps later campaign waves brisk without making early waves unreadable. */
function getCampaignInterval(baseInterval: number, levelNumber: number, waveNumber: number): number {
  return Math.max(0.18, Number((baseInterval - levelNumber * 0.008 - waveNumber * 0.006).toFixed(2)));
}
