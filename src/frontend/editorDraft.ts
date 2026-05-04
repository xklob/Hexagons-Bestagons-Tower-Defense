/**
 * Pure authored-map editor draft transforms.
 *
 * The Pixi editor chooses tools and pointer coordinates, while this module owns
 * deterministic changes to JSON-friendly authored map definitions. Keeping the
 * transforms pure lets tests cover editor behavior without Pixi.
 */

import type { AuthoredMapDefinition, AuthoredMapTileDefinition, HexCoord, TileId } from "../index.js";
import type { EditorTool } from "./types.js";

/** Result returned after applying one editor tool to a draft map. */
export interface EditorDraftResult {
  draft: AuthoredMapDefinition;
  notice: string;
  shouldRebuild: boolean;
}

/** Encodes an axial coordinate into the tile id string used by snapshots. */
export function formatCoordId(coord: HexCoord | AuthoredMapTileDefinition): TileId {
  return `${coord.q},${coord.r}`;
}

/** Creates an editable copy of a catalog map with draft-specific identity. */
export function createEditableMapDraft(definition: AuthoredMapDefinition): AuthoredMapDefinition {
  return {
    id: "edited-session-map",
    label: "Edited Session Map",
    entrance: { ...definition.entrance },
    goal: { ...definition.goal },
    tiles: definition.tiles.map((tile) => ({ ...tile }))
  };
}

/** Minimal editor draft used only if the project JSON catalog cannot be loaded. */
export function createFallbackAuthoredMap(): AuthoredMapDefinition {
  return {
    id: "fallback-map",
    label: "Fallback Map",
    entrance: { q: -2, r: 0 },
    goal: { q: 2, r: 0 },
    tiles: [
      { q: -2, r: 0, buildable: false },
      { q: -1, r: 0 },
      { q: 0, r: 0 },
      { q: 1, r: 0 },
      { q: 2, r: 0, buildable: false }
    ]
  };
}

/** Applies the selected custom-map editor tool to one axial coordinate. */
export function applyEditorToolToDraft(
  draft: AuthoredMapDefinition,
  tool: EditorTool,
  coord: HexCoord
): EditorDraftResult {
  const tileId = formatCoordId(coord);

  if (tool === "add") {
    return {
      draft: upsertEditorTile(draft, coord),
      notice: `Added ${tileId}`,
      shouldRebuild: true
    };
  }

  if (tool === "erase") {
    if (isEditorEndpoint(draft, coord)) {
      return {
        draft,
        notice: "Editor: move entrance or goal before erasing that tile.",
        shouldRebuild: false
      };
    }

    return {
      draft: {
        ...draft,
        tiles: draft.tiles.filter((tile) => formatCoordId(tile) !== tileId)
      },
      notice: `Erased ${tileId}`,
      shouldRebuild: true
    };
  }

  if (tool === "entrance") {
    return {
      draft: {
        ...upsertEditorTile(draft, coord, false),
        entrance: coord
      },
      notice: `Entrance ${tileId}`,
      shouldRebuild: true
    };
  }

  if (tool === "goal") {
    return {
      draft: {
        ...upsertEditorTile(draft, coord, false),
        goal: coord
      },
      notice: `Goal ${tileId}`,
      shouldRebuild: true
    };
  }

  return toggleEditorTileBuildable(draft, coord);
}

/** Adds a tile to the editable draft, or updates its buildability when present. */
export function upsertEditorTile(
  draft: AuthoredMapDefinition,
  coord: HexCoord,
  buildable = true
): AuthoredMapDefinition {
  const tileId = formatCoordId(coord);
  const existingTiles = draft.tiles.filter((tile) => formatCoordId(tile) !== tileId);

  return {
    ...draft,
    tiles: [...existingTiles, { q: coord.q, r: coord.r, ...(buildable ? {} : { buildable: false }) }]
  };
}

/** Toggles tower buildability on an existing non-endpoint editor tile. */
export function toggleEditorTileBuildable(draft: AuthoredMapDefinition, coord: HexCoord): EditorDraftResult {
  const tileId = formatCoordId(coord);

  if (isEditorEndpoint(draft, coord)) {
    return {
      draft,
      notice: "Editor: entrance and goal are never buildable.",
      shouldRebuild: false
    };
  }

  if (!draft.tiles.some((tile) => formatCoordId(tile) === tileId)) {
    return {
      draft,
      notice: "Editor: add the tile before toggling buildability.",
      shouldRebuild: false
    };
  }

  return {
    draft: {
      ...draft,
      tiles: draft.tiles.map((tile) =>
        formatCoordId(tile) === tileId
          ? {
              q: tile.q,
              r: tile.r,
              ...(tile.buildable === false ? {} : { buildable: false })
            }
          : tile
      )
    },
    notice: `Buildable toggled ${tileId}`,
    shouldRebuild: true
  };
}

/** Returns true when the coordinate is the current editor entrance or goal. */
export function isEditorEndpoint(draft: AuthoredMapDefinition, coord: HexCoord): boolean {
  const tileId = formatCoordId(coord);

  return tileId === formatCoordId(draft.entrance) || tileId === formatCoordId(draft.goal);
}
