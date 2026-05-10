/**
 * Local filesystem helpers for checked-in Campaign level map files.
 *
 * These helpers support the Vite-only browser editor save route. They derive
 * filenames from compiled Campaign metadata, validate edited maps through the
 * normal authored-map rules, and never accept arbitrary paths from requests.
 */

import { mkdir, writeFile } from "node:fs/promises";
import {
  getCampaignLevelDefinition,
  stringifyAuthoredMapDefinition,
  validateAuthoredMapDefinition
} from "../src/index.js";
import type { AuthoredMapDefinition } from "../src/index.js";

/** Directory that contains the checked-in Campaign map JSON files. */
export const CAMPAIGN_LEVEL_MAPS_DIRECTORY = new URL("../assets/campaign-levels/", import.meta.url);

/** Response shape returned after saving one Campaign level map file. */
export interface CampaignLevelMapSaveResult {
  map: AuthoredMapDefinition;
  level: {
    id: string;
    levelNumber: number;
    label: string;
    file: string;
  };
}

/** Error shape used by the dev-server API to choose an HTTP status code. */
export class CampaignLevelMapFileError extends Error {
  constructor(
    message: string,
    readonly statusCode: number
  ) {
    super(message);
  }
}

/**
 * Saves one edited Campaign map to its compiled level file.
 *
 * The caller supplies the level id from the route and an edited authored map.
 * This helper looks up the level, forces the durable Campaign id and label to
 * match compiled metadata, validates the final authored-map shape, then writes
 * only that level's known JSON file.
 */
export async function saveCampaignLevelMap(
  levelId: string,
  definition: AuthoredMapDefinition,
  directory = CAMPAIGN_LEVEL_MAPS_DIRECTORY
): Promise<CampaignLevelMapSaveResult> {
  const level = getCampaignLevelDefinition(levelId);

  if (!level) {
    throw new CampaignLevelMapFileError(`Campaign level "${levelId}" does not exist.`, 404);
  }

  const map = validateAuthoredMapDefinition({
    ...definition,
    id: level.id,
    label: level.label
  });

  await mkdir(directory, { recursive: true });
  await writeFile(new URL(level.mapFile, directory), `${stringifyAuthoredMapDefinition(map)}\n`, "utf8");

  return {
    map,
    level: {
      id: level.id,
      levelNumber: level.levelNumber,
      label: level.label,
      file: level.mapFile
    }
  };
}
