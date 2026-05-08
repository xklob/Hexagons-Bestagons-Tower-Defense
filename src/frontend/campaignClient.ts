/**
 * Static asset loader for Campaign level maps.
 *
 * Campaign metadata and wave definitions are compiled TypeScript content, while
 * placeholder maps live as checked-in JSON under `assets/campaign-levels/`.
 * This client loads those static files in the browser and validates them with
 * the same authored-map parser used by normal map setup.
 */

import {
  CAMPAIGN_LEVELS,
  validateAuthoredMapDefinition,
  type AuthoredMapDefinition,
  type CampaignLevelDefinition
} from "../index.js";

const CAMPAIGN_LEVELS_INDEX_URL = "/campaign-levels/index.json";
const CAMPAIGN_LEVELS_ROUTE = "/campaign-levels/";

/** Runtime campaign level data after the static map JSON has been loaded. */
export interface CampaignLevelData {
  definition: CampaignLevelDefinition;
  map: AuthoredMapDefinition;
}

/** Static campaign level index entry served from assets. */
export interface CampaignLevelIndexEntry {
  id: string;
  levelNumber: number;
  label: string;
  file: string;
}

/** Static campaign level index served from assets. */
export interface CampaignLevelIndex {
  levels: CampaignLevelIndexEntry[];
}

/** Browser-facing Campaign asset loader. */
export class CampaignClient {
  /** Loads all campaign level maps and verifies they match compiled metadata. */
  async loadCampaignLevels(): Promise<readonly CampaignLevelData[]> {
    const indexResponse = await fetch(CAMPAIGN_LEVELS_INDEX_URL, { cache: "no-store" });

    if (!indexResponse.ok) {
      throw new Error(`Campaign level index failed with HTTP ${indexResponse.status}.`);
    }

    const index = parseCampaignLevelIndex(await indexResponse.json());
    const entriesById = new Map(index.levels.map((entry) => [entry.id, entry]));
    const levels: CampaignLevelData[] = [];

    for (const definition of CAMPAIGN_LEVELS) {
      const entry = entriesById.get(definition.id);

      if (!entry) {
        throw new Error(`Campaign index is missing ${definition.id}.`);
      }

      assertCampaignIndexEntryMatchesDefinition(entry, definition);
      levels.push({
        definition,
        map: await loadCampaignLevelMap(entry)
      });
    }

    return levels;
  }
}

/** Validates the static browser-facing campaign index shape. */
export function parseCampaignLevelIndex(value: unknown): CampaignLevelIndex {
  if (!isRecord(value) || !Array.isArray(value.levels)) {
    throw new TypeError("Campaign level index must contain a levels array.");
  }

  return {
    levels: value.levels.map((entry, index) => parseCampaignLevelIndexEntry(entry, index))
  };
}

/** Validates one campaign index entry. */
export function parseCampaignLevelIndexEntry(value: unknown, index: number): CampaignLevelIndexEntry {
  if (!isRecord(value)) {
    throw new TypeError(`Campaign level index entry ${index} must be an object.`);
  }

  return {
    id: readIndexString(value.id, `levels[${index}].id`),
    levelNumber: readIndexNumber(value.levelNumber, `levels[${index}].levelNumber`),
    label: readIndexString(value.label, `levels[${index}].label`),
    file: readIndexString(value.file, `levels[${index}].file`)
  };
}

/** Loads and validates one authored map file for a campaign level. */
async function loadCampaignLevelMap(entry: CampaignLevelIndexEntry): Promise<AuthoredMapDefinition> {
  const mapResponse = await fetch(`${CAMPAIGN_LEVELS_ROUTE}${entry.file}`, { cache: "no-store" });

  if (!mapResponse.ok) {
    throw new Error(`Campaign level map "${entry.file}" failed with HTTP ${mapResponse.status}.`);
  }

  const map = validateAuthoredMapDefinition((await mapResponse.json()) as AuthoredMapDefinition);

  if (map.id !== entry.id) {
    throw new Error(`Campaign level map "${entry.file}" has id "${map.id}" but index expects "${entry.id}".`);
  }

  return map;
}

/** Verifies the static JSON index mirrors compiled Campaign metadata. */
function assertCampaignIndexEntryMatchesDefinition(entry: CampaignLevelIndexEntry, definition: CampaignLevelDefinition): void {
  if (entry.levelNumber !== definition.levelNumber || entry.label !== definition.label || entry.file !== definition.mapFile) {
    throw new Error(`Campaign index entry "${entry.id}" does not match compiled campaign metadata.`);
  }
}

/** Reads a required string field from the campaign index. */
function readIndexString(value: unknown, path: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new TypeError(`Campaign level index ${path} must be a non-empty string.`);
  }

  return value;
}

/** Reads a required numeric field from the campaign index. */
function readIndexNumber(value: unknown, path: string): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1) {
    throw new TypeError(`Campaign level index ${path} must be a positive integer.`);
  }

  return value;
}

/** Narrows unknown JSON values before reading index fields. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
