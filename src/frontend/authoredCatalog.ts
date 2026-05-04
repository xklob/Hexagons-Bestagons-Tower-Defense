/**
 * Pure catalog helpers for project-authored and session-imported maps.
 *
 * The setup controller owns mutable catalog arrays. These helpers keep repeated
 * selection, source-label, and duplicate-id transforms deterministic and easy to
 * test.
 */

import type { AuthoredMapDefinition } from "../index.js";

/** Returns the visible catalog made from project maps followed by session imports. */
export function getAuthoredCatalog(
  projectMaps: readonly AuthoredMapDefinition[] | null,
  sessionMaps: readonly AuthoredMapDefinition[]
): readonly AuthoredMapDefinition[] {
  return [...(projectMaps ?? []), ...sessionMaps];
}

/** Returns the selected authored map, falling back to the first visible map. */
export function getSelectedAuthoredMap(
  catalog: readonly AuthoredMapDefinition[],
  selectedAuthoredMapId: string
): AuthoredMapDefinition | undefined {
  return catalog.find((definition) => definition.id === selectedAuthoredMapId) ?? catalog[0];
}

/** Returns true only for map definitions loaded from the checked-in project catalog. */
export function isProjectAuthoredMap(
  projectMaps: readonly AuthoredMapDefinition[] | null,
  definition: AuthoredMapDefinition
): boolean {
  return projectMaps?.some((map) => map.id === definition.id) ?? false;
}

/** Labels where a visible authored-map catalog entry came from. */
export function getAuthoredMapSourceLabel(
  projectMaps: readonly AuthoredMapDefinition[] | null,
  sessionMaps: readonly AuthoredMapDefinition[],
  projectMapWriteAvailable: boolean,
  definition: AuthoredMapDefinition
): string {
  if (isProjectAuthoredMap(projectMaps, definition)) {
    return projectMapWriteAvailable ? "Project map" : "Project map read-only";
  }

  if (sessionMaps.some((map) => map.id === definition.id)) {
    return "Session import";
  }

  return "Authored map";
}

/** Keeps selection valid after the project catalog loads or a map is deleted. */
export function selectFirstAvailableAuthoredMapId(
  catalog: readonly AuthoredMapDefinition[],
  selectedAuthoredMapId: string
): string {
  if (catalog.some((definition) => definition.id === selectedAuthoredMapId)) {
    return selectedAuthoredMapId;
  }

  return catalog[0]?.id ?? "";
}

/** Renames an imported map id only when it would collide with the visible catalog. */
export function makeSessionMapIdUnique(
  definition: AuthoredMapDefinition,
  catalog: readonly AuthoredMapDefinition[]
): AuthoredMapDefinition {
  const existingIds = new Set(catalog.map((map) => map.id));

  if (!existingIds.has(definition.id)) {
    return definition;
  }

  for (let index = 1; index < 1000; index += 1) {
    const candidateId = `${definition.id}-${index}`;

    if (!existingIds.has(candidateId)) {
      return {
        ...definition,
        id: candidateId,
        label: `${definition.label} ${index}`
      };
    }
  }

  throw new RangeError(`Imported map id "${definition.id}" has too many session duplicates.`);
}

/** Replaces an existing map with the same id or inserts it into label/id order. */
export function upsertAuthoredMap(
  maps: readonly AuthoredMapDefinition[],
  definition: AuthoredMapDefinition
): readonly AuthoredMapDefinition[] {
  return [...maps.filter((map) => map.id !== definition.id), definition].sort(
    (a, b) => a.label.localeCompare(b.label) || a.id.localeCompare(b.id)
  );
}
