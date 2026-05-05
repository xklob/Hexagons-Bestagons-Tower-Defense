/**
 * Local filesystem helpers for the Vite-only authored-map project catalog.
 *
 * These functions are deliberately outside `src/` because they support local
 * contributor tooling, not the simulation package or browser runtime. The
 * frontend reaches them only through the dev-server API mounted by
 * `vite.config.ts`.
 */

import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import {
  parseAuthoredMapJson,
  stringifyAuthoredMapDefinition,
  validateAuthoredMapCatalog,
  validateAuthoredMapDefinition
} from "../src/backend/game/authoredMaps.js";
import { PROJECT_AUTHORED_MAPS_API_BASE } from "../src/projectAuthoredMapRoutes.js";
import type { AuthoredMapDefinition } from "../src/backend/game/types.js";

export const PROJECT_AUTHORED_MAPS_DIRECTORY = new URL("../assets/authored-maps/", import.meta.url);

const PROJECT_AUTHORED_MAP_INDEX_FILE = "index.json";
const SAFE_PROJECT_MAP_ID = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;
const SAFE_PROJECT_MAP_FILE = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.json$/;

export interface ProjectAuthoredMapIndexEntry {
  id: string;
  label: string;
  file: string;
}

export interface ProjectAuthoredMapIndex {
  maps: ProjectAuthoredMapIndexEntry[];
}

export interface ProjectAuthoredMapSaveRequest {
  name: string;
  definition: AuthoredMapDefinition;
  overwrite?: boolean;
}

export interface ProjectAuthoredMapSaveResult {
  map: AuthoredMapDefinition;
  entry: ProjectAuthoredMapIndexEntry;
  maps: ProjectAuthoredMapIndexEntry[];
}

export interface ProjectAuthoredMapDeleteResult {
  deletedId: string;
  maps: ProjectAuthoredMapIndexEntry[];
}

/** Error shape used by the dev-server API to choose an HTTP status code. */
export class ProjectAuthoredMapFileError extends Error {
  constructor(
    message: string,
    readonly statusCode: number
  ) {
    super(message);
  }
}

/** Converts a human map name into the repo filename/id-safe slug. */
export function slugifyProjectAuthoredMapName(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)
    .replace(/-+$/g, "");

  if (!slug) {
    throw new ProjectAuthoredMapFileError("Project map name must contain at least one letter or number.", 400);
  }

  return slug;
}

/** Creates a validated map definition whose id and label come from the save prompt. */
export function createProjectAuthoredMapDefinition(
  name: string,
  definition: AuthoredMapDefinition
): AuthoredMapDefinition {
  const label = name.trim();

  if (!label) {
    throw new ProjectAuthoredMapFileError("Project map name must not be empty.", 400);
  }

  return validateAuthoredMapDefinition({
    ...definition,
    id: slugifyProjectAuthoredMapName(label),
    label
  });
}

/** Reads the project map index, returning an empty catalog when it does not exist yet. */
export async function readProjectAuthoredMapIndex(
  directory = PROJECT_AUTHORED_MAPS_DIRECTORY
): Promise<ProjectAuthoredMapIndex> {
  try {
    return parseProjectAuthoredMapIndex(JSON.parse(await readFile(resolveProjectMapFile(directory, PROJECT_AUTHORED_MAP_INDEX_FILE), "utf8")));
  } catch (error) {
    if (isNodeErrorCode(error, "ENOENT")) {
      return { maps: [] };
    }

    throw error;
  }
}

/** Reads and validates all map files referenced by the current project index. */
export async function readProjectAuthoredMapCatalog(
  directory = PROJECT_AUTHORED_MAPS_DIRECTORY
): Promise<readonly AuthoredMapDefinition[]> {
  const index = await readProjectAuthoredMapIndex(directory);
  const definitions: AuthoredMapDefinition[] = [];

  for (const entry of index.maps) {
    const definition = parseAuthoredMapJson(await readFile(resolveProjectMapFile(directory, entry.file), "utf8"));

    if (definition.id !== entry.id) {
      throw new ProjectAuthoredMapFileError(
        `Project map file "${entry.file}" contains id "${definition.id}" but the index expects "${entry.id}".`,
        500
      );
    }

    definitions.push(definition);
  }

  return validateAuthoredMapCatalog(definitions);
}

/** Saves or overwrites one project map file and keeps the checked-in index in sync. */
export async function saveProjectAuthoredMap(
  request: ProjectAuthoredMapSaveRequest,
  directory = PROJECT_AUTHORED_MAPS_DIRECTORY
): Promise<ProjectAuthoredMapSaveResult> {
  const map = createProjectAuthoredMapDefinition(request.name, request.definition);
  const entry = createProjectAuthoredMapIndexEntry(map);
  const index = await readProjectAuthoredMapIndex(directory);
  const existingEntry = index.maps.find((candidate) => candidate.id === entry.id || candidate.file === entry.file);

  if (existingEntry && request.overwrite !== true) {
    throw new ProjectAuthoredMapFileError(`Project map "${entry.label}" already exists.`, 409);
  }

  const maps = sortProjectAuthoredMapIndexEntries([...index.maps.filter((candidate) => candidate.id !== entry.id), entry]);

  await mkdir(directory, { recursive: true });
  await writeFile(resolveProjectMapFile(directory, entry.file), `${stringifyAuthoredMapDefinition(map)}\n`, "utf8");
  await writeProjectAuthoredMapIndex({ maps }, directory);

  return {
    map,
    entry,
    maps
  };
}

/** Deletes one project-authored map file and removes it from the checked-in index. */
export async function deleteProjectAuthoredMap(
  id: string,
  directory = PROJECT_AUTHORED_MAPS_DIRECTORY
): Promise<ProjectAuthoredMapDeleteResult> {
  assertSafeProjectMapId(id);

  const index = await readProjectAuthoredMapIndex(directory);
  const entry = index.maps.find((candidate) => candidate.id === id);

  if (!entry) {
    throw new ProjectAuthoredMapFileError(`Project map "${id}" does not exist.`, 404);
  }

  await unlink(resolveProjectMapFile(directory, entry.file)).catch((error: unknown) => {
    if (!isNodeErrorCode(error, "ENOENT")) {
      throw error;
    }
  });

  const maps = index.maps.filter((candidate) => candidate.id !== id);
  await writeProjectAuthoredMapIndex({ maps }, directory);

  return {
    deletedId: id,
    maps
  };
}

/** Validates the JSON shape of the project catalog index. */
export function parseProjectAuthoredMapIndex(value: unknown): ProjectAuthoredMapIndex {
  if (!isRecord(value) || !Array.isArray(value.maps)) {
    throw new ProjectAuthoredMapFileError("Project authored map index must contain a maps array.", 500);
  }

  const ids = new Set<string>();
  const files = new Set<string>();
  const maps = value.maps.map((entry, index) => parseProjectAuthoredMapIndexEntry(entry, index));

  for (const entry of maps) {
    if (ids.has(entry.id)) {
      throw new ProjectAuthoredMapFileError(`Project authored map index contains duplicate id "${entry.id}".`, 500);
    }

    if (files.has(entry.file)) {
      throw new ProjectAuthoredMapFileError(`Project authored map index contains duplicate file "${entry.file}".`, 500);
    }

    ids.add(entry.id);
    files.add(entry.file);
  }

  return { maps: sortProjectAuthoredMapIndexEntries(maps) };
}

function createProjectAuthoredMapIndexEntry(definition: AuthoredMapDefinition): ProjectAuthoredMapIndexEntry {
  assertSafeProjectMapId(definition.id);

  return {
    id: definition.id,
    label: definition.label,
    file: `${definition.id}.json`
  };
}

async function writeProjectAuthoredMapIndex(
  index: ProjectAuthoredMapIndex,
  directory = PROJECT_AUTHORED_MAPS_DIRECTORY
): Promise<void> {
  await mkdir(directory, { recursive: true });
  await writeFile(
    resolveProjectMapFile(directory, PROJECT_AUTHORED_MAP_INDEX_FILE),
    `${JSON.stringify(parseProjectAuthoredMapIndex(index), null, 2)}\n`,
    "utf8"
  );
}

function parseProjectAuthoredMapIndexEntry(value: unknown, index: number): ProjectAuthoredMapIndexEntry {
  if (!isRecord(value)) {
    throw new ProjectAuthoredMapFileError(`Project authored map index entry ${index} must be an object.`, 500);
  }

  const id = readProjectIndexString(value.id, `maps[${index}].id`);
  const label = readProjectIndexString(value.label, `maps[${index}].label`);
  const file = readProjectIndexString(value.file, `maps[${index}].file`);

  assertSafeProjectMapId(id);

  if (!SAFE_PROJECT_MAP_FILE.test(file) || file !== `${id}.json`) {
    throw new ProjectAuthoredMapFileError(`Project authored map index file "${file}" must match "${id}.json".`, 500);
  }

  return { id, label, file };
}

function readProjectIndexString(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new ProjectAuthoredMapFileError(`Project authored map index ${fieldName} must be a non-empty string.`, 500);
  }

  return value.trim();
}

function assertSafeProjectMapId(id: string): void {
  if (!SAFE_PROJECT_MAP_ID.test(id)) {
    throw new ProjectAuthoredMapFileError(`Project map id "${id}" is not safe for project filenames.`, 400);
  }
}

function resolveProjectMapFile(directory: URL, file: string): URL {
  if (file.includes("/") || file.includes("\\") || file === ".." || file.includes("..")) {
    throw new ProjectAuthoredMapFileError(`Project map file "${file}" is not safe.`, 400);
  }

  return new URL(file, directory);
}

function sortProjectAuthoredMapIndexEntries(entries: readonly ProjectAuthoredMapIndexEntry[]): ProjectAuthoredMapIndexEntry[] {
  return [...entries].sort((a, b) => a.label.localeCompare(b.label) || a.id.localeCompare(b.id));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNodeErrorCode(error: unknown, code: string): boolean {
  return isRecord(error) && error.code === code;
}
