/**
 * Browser client and parsers for project-authored map files.
 *
 * Static builds can read checked-in JSON from `assets/authored-maps/`. Only the
 * local Vite development server exposes the `__edhb` API that can save or delete
 * project map files, so this module keeps that browser IO isolated from setup
 * state and rendering.
 */

import {
  validateAuthoredMapCatalog,
  validateAuthoredMapDefinition,
  type AuthoredMapDefinition
} from "../index.js";
import {
  PROJECT_AUTHORED_MAPS_API_BASE,
  PROJECT_AUTHORED_MAPS_INDEX_URL,
  PROJECT_AUTHORED_MAPS_ROUTE
} from "../projectAuthoredMapRoutes.js";

/** Static project-authored map index entry served from `assets/authored-maps/`. */
export interface ProjectAuthoredMapIndexEntry {
  id: string;
  label: string;
  file: string;
}

/** Static project-authored map index served from `assets/authored-maps/`. */
export interface ProjectAuthoredMapIndex {
  maps: ProjectAuthoredMapIndexEntry[];
}

/** Response returned by the local Vite API after saving one map file. */
export interface ProjectAuthoredMapSaveResponse {
  map: AuthoredMapDefinition;
  entry: ProjectAuthoredMapIndexEntry;
  maps: ProjectAuthoredMapIndexEntry[];
}

/** Response returned by the local Vite API after deleting one map file. */
export interface ProjectAuthoredMapDeleteResponse {
  deletedId: string;
  maps: ProjectAuthoredMapIndexEntry[];
}

/** Save result that separates duplicate-name conflicts from successful writes. */
export type ProjectAuthoredMapSaveApiResult =
  | {
      kind: "saved";
      response: ProjectAuthoredMapSaveResponse;
    }
  | {
      kind: "conflict";
      message: string;
    };

/** Browser-facing client for loading and mutating project-authored maps. */
export class ProjectMapClient {
  /**
   * Loads the static project-authored map JSON catalog served from `assets/`.
   *
   * A missing index returns null so the frontend can continue with session-only
   * editing. Malformed indexes or map files throw clear errors for the command shell.
   */
  async loadProjectAuthoredMaps(): Promise<readonly AuthoredMapDefinition[] | null> {
    const indexResponse = await fetch(PROJECT_AUTHORED_MAPS_INDEX_URL, { cache: "no-store" });

    if (indexResponse.status === 404) {
      return null;
    }

    if (!indexResponse.ok) {
      throw new Error(`Project map index failed with HTTP ${indexResponse.status}.`);
    }

    const index = parseProjectAuthoredMapIndex(await indexResponse.json());
    const definitions: AuthoredMapDefinition[] = [];

    for (const entry of index.maps) {
      const mapResponse = await fetch(`${PROJECT_AUTHORED_MAPS_ROUTE}${entry.file}`, { cache: "no-store" });

      if (!mapResponse.ok) {
        throw new Error(`Project map "${entry.file}" failed with HTTP ${mapResponse.status}.`);
      }

      const definition = validateAuthoredMapDefinition((await mapResponse.json()) as AuthoredMapDefinition);

      if (definition.id !== entry.id) {
        throw new Error(`Project map "${entry.file}" has id "${definition.id}" but index expects "${entry.id}".`);
      }

      definitions.push(definition);
    }

    return validateAuthoredMapCatalog(definitions);
  }

  /** Detects whether the current page was served by the writable local Vite API. */
  async loadProjectAuthoredMapCapabilities(): Promise<boolean> {
    try {
      const response = await fetch(`${PROJECT_AUTHORED_MAPS_API_BASE}/capabilities`, { cache: "no-store" });

      if (!response.ok) {
        return false;
      }

      const capabilities = await response.json();
      return isRecord(capabilities) && capabilities.writable === true;
    } catch {
      return false;
    }
  }

  /** Sends one save request to the local dev API and handles duplicate-name conflicts. */
  async requestProjectAuthoredMapSave(
    name: string,
    definition: AuthoredMapDefinition,
    overwrite: boolean
  ): Promise<ProjectAuthoredMapSaveApiResult> {
    const response = await fetch(PROJECT_AUTHORED_MAPS_API_BASE, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        name,
        definition,
        overwrite
      })
    });

    if (response.status === 409) {
      return {
        kind: "conflict",
        message: await readProjectApiError(response)
      };
    }

    if (!response.ok) {
      throw new Error(await readProjectApiError(response));
    }

    return {
      kind: "saved",
      response: parseProjectAuthoredMapSaveResponse(await response.json())
    };
  }

  /** Deletes one selected project-authored map through the local dev API. */
  async deleteProjectAuthoredMap(id: string): Promise<ProjectAuthoredMapDeleteResponse> {
    const response = await fetch(`${PROJECT_AUTHORED_MAPS_API_BASE}/${encodeURIComponent(id)}`, {
      method: "DELETE"
    });

    if (!response.ok) {
      throw new Error(await readProjectApiError(response));
    }

    return parseProjectAuthoredMapDeleteResponse(await response.json());
  }
}

/** Validates the static browser-facing project map index shape. */
export function parseProjectAuthoredMapIndex(value: unknown): ProjectAuthoredMapIndex {
  if (!isRecord(value) || !Array.isArray(value.maps)) {
    throw new TypeError("Project authored map index must contain a maps array.");
  }

  return {
    maps: value.maps.map((entry, index) => parseProjectAuthoredMapIndexEntry(entry, index))
  };
}

/** Validates one static browser-facing project map index entry. */
export function parseProjectAuthoredMapIndexEntry(value: unknown, index: number): ProjectAuthoredMapIndexEntry {
  if (!isRecord(value)) {
    throw new TypeError(`Project authored map index entry ${index} must be an object.`);
  }

  return {
    id: readIndexString(value.id, `maps[${index}].id`),
    label: readIndexString(value.label, `maps[${index}].label`),
    file: readIndexString(value.file, `maps[${index}].file`)
  };
}

/** Validates the local Vite API response shape after saving a project map. */
export function parseProjectAuthoredMapSaveResponse(value: unknown): ProjectAuthoredMapSaveResponse {
  if (!isRecord(value) || !isRecord(value.map) || !isRecord(value.entry) || !Array.isArray(value.maps)) {
    throw new TypeError("Project save response has an unexpected shape.");
  }

  return {
    map: validateAuthoredMapDefinition(value.map as unknown as AuthoredMapDefinition),
    entry: parseProjectAuthoredMapIndexEntry(value.entry, 0),
    maps: value.maps.map((entry, index) => parseProjectAuthoredMapIndexEntry(entry, index))
  };
}

/** Validates the local Vite API response shape after deleting a project map. */
export function parseProjectAuthoredMapDeleteResponse(value: unknown): ProjectAuthoredMapDeleteResponse {
  if (!isRecord(value) || typeof value.deletedId !== "string" || !Array.isArray(value.maps)) {
    throw new TypeError("Project delete response has an unexpected shape.");
  }

  return {
    deletedId: value.deletedId,
    maps: value.maps.map((entry, index) => parseProjectAuthoredMapIndexEntry(entry, index))
  };
}

/** Reads the best available error message from a local project-map API response. */
export async function readProjectApiError(response: Response): Promise<string> {
  try {
    const body = await response.json();

    if (isRecord(body) && typeof body.error === "string") {
      return body.error;
    }
  } catch {
    // Fall back to the HTTP status text below when the body is not JSON.
  }

  return `Project map request failed with HTTP ${response.status}.`;
}

/** Reads a required non-empty string field from a project map index-like object. */
export function readIndexString(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new TypeError(`Project authored map index ${fieldName} must be a non-empty string.`);
  }

  return value.trim();
}

/** Narrows unknown JSON values to plain object records. */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
