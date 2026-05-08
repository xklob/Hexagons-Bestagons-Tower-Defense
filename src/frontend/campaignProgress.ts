/**
 * Browser-local Campaign progress persistence.
 *
 * Campaign v1 stores unlocked and completed level ids in localStorage. This is
 * intentionally frontend-local prototype persistence, not a production account
 * or save-slot system. Malformed stored data resets to Level 1 unlocked so the
 * app remains usable after development reloads.
 */

import type { CampaignLevelDefinition } from "../index.js";

export const CAMPAIGN_PROGRESS_STORAGE_KEY = "edhb.campaignProgress.v1";

/** Sanitized campaign progress state stored in browser localStorage. */
export interface CampaignProgressState {
  unlockedLevelIds: readonly string[];
  completedLevelIds: readonly string[];
}

/** Thin localStorage wrapper used by the campaign controller. */
export class CampaignProgressStore {
  /** Creates a store around browser storage, or an in-memory fallback for tests. */
  constructor(private readonly storage: Pick<Storage, "getItem" | "setItem"> | null = getBrowserLocalStorage()) {}

  /** Loads sanitized progress for the current level catalog. */
  load(levels: readonly CampaignLevelDefinition[]): CampaignProgressState {
    if (!this.storage) {
      return createDefaultCampaignProgress(levels);
    }

    return parseCampaignProgress(this.storage.getItem(CAMPAIGN_PROGRESS_STORAGE_KEY), levels);
  }

  /** Persists sanitized progress when browser storage is available. */
  save(progress: CampaignProgressState, levels: readonly CampaignLevelDefinition[]): CampaignProgressState {
    const normalized = normalizeCampaignProgress(progress, levels);

    if (this.storage) {
      this.storage.setItem(CAMPAIGN_PROGRESS_STORAGE_KEY, JSON.stringify(normalized));
    }

    return normalized;
  }
}

/** Returns default progress with only the first campaign level unlocked. */
export function createDefaultCampaignProgress(levels: readonly CampaignLevelDefinition[]): CampaignProgressState {
  const firstLevelId = levels[0]?.id;

  return {
    unlockedLevelIds: firstLevelId ? [firstLevelId] : [],
    completedLevelIds: []
  };
}

/** Parses localStorage JSON and falls back to default progress on bad data. */
export function parseCampaignProgress(rawValue: string | null, levels: readonly CampaignLevelDefinition[]): CampaignProgressState {
  if (!rawValue) {
    return createDefaultCampaignProgress(levels);
  }

  try {
    const value = JSON.parse(rawValue) as unknown;

    if (!isRecord(value) || !Array.isArray(value.unlockedLevelIds) || !Array.isArray(value.completedLevelIds)) {
      return createDefaultCampaignProgress(levels);
    }

    return normalizeCampaignProgress(
      {
        unlockedLevelIds: value.unlockedLevelIds.filter((id): id is string => typeof id === "string"),
        completedLevelIds: value.completedLevelIds.filter((id): id is string => typeof id === "string")
      },
      levels
    );
  } catch {
    return createDefaultCampaignProgress(levels);
  }
}

/** Marks one level complete and unlocks the next level when it exists. */
export function completeCampaignLevel(
  progress: CampaignProgressState,
  completedLevelId: string,
  levels: readonly CampaignLevelDefinition[]
): CampaignProgressState {
  const completedLevelIndex = levels.findIndex((level) => level.id === completedLevelId);

  if (completedLevelIndex < 0) {
    return normalizeCampaignProgress(progress, levels);
  }

  const unlockedLevelIds = new Set(progress.unlockedLevelIds);
  const completedLevelIds = new Set(progress.completedLevelIds);
  const nextLevel = levels[completedLevelIndex + 1];

  completedLevelIds.add(completedLevelId);

  if (nextLevel) {
    unlockedLevelIds.add(nextLevel.id);
  }

  return normalizeCampaignProgress(
    {
      unlockedLevelIds: [...unlockedLevelIds],
      completedLevelIds: [...completedLevelIds]
    },
    levels
  );
}

/** Returns whether a level can be started from current progress. */
export function isCampaignLevelUnlocked(progress: CampaignProgressState, levelId: string): boolean {
  return progress.unlockedLevelIds.includes(levelId);
}

/** Returns whether a level has already been completed. */
export function isCampaignLevelCompleted(progress: CampaignProgressState, levelId: string): boolean {
  return progress.completedLevelIds.includes(levelId);
}

/** Removes stale ids and guarantees Level 1 remains unlocked when available. */
function normalizeCampaignProgress(
  progress: CampaignProgressState,
  levels: readonly CampaignLevelDefinition[]
): CampaignProgressState {
  const validLevelIds = new Set(levels.map((level) => level.id));
  const unlockedLevelIds = uniqueKnownIds(progress.unlockedLevelIds, validLevelIds);
  const completedLevelIds = uniqueKnownIds(progress.completedLevelIds, validLevelIds);
  const firstLevelId = levels[0]?.id;

  if (firstLevelId && !unlockedLevelIds.includes(firstLevelId)) {
    unlockedLevelIds.unshift(firstLevelId);
  }

  return {
    unlockedLevelIds,
    completedLevelIds
  };
}

/** Keeps ids in catalog order and drops duplicates or unknown values. */
function uniqueKnownIds(ids: readonly string[], validLevelIds: ReadonlySet<string>): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const id of ids) {
    if (validLevelIds.has(id) && !seen.has(id)) {
      seen.add(id);
      result.push(id);
    }
  }

  return result;
}

/** Detects browser storage without breaking server-side test imports. */
function getBrowserLocalStorage(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }

  const storage = window.localStorage;

  return typeof storage.getItem === "function" && typeof storage.setItem === "function" ? storage : null;
}

/** Narrows unknown JSON values before reading progress fields. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
