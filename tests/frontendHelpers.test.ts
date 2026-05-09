/**
 * Focused tests for pure helpers extracted from the Pixi frontend.
 *
 * Browser rendering and Pixi widget behavior are validated with screenshots and
 * video evidence. These tests cover deterministic helper logic that should not
 * require a canvas, DOM, or backend simulation tick.
 */

import { describe, expect, it } from "vitest";
import { FIXED_DT, RunController } from "../src/index.js";
import type { AuthoredMapDefinition } from "../src/index.js";
import { buildBoardLayout } from "../src/frontend/boardRenderer.js";
import { buildCommandShellViewModel } from "../src/frontend/commandShellState.js";
import {
  getAuthoredCatalog,
  getAuthoredMapSourceLabel,
  getSelectedAuthoredMap,
  isProjectAuthoredMap,
  makeSessionMapIdUnique,
  selectFirstAvailableAuthoredMapId,
  upsertAuthoredMap
} from "../src/frontend/authoredCatalog.js";
import {
  applyEditorToolToDraft,
  createEditableMapDraft,
  createFallbackAuthoredMap,
  formatCoordId,
  isEditorEndpoint,
  toggleEditorTileBuildable,
  upsertEditorTile
} from "../src/frontend/editorDraft.js";
import {
  formatBoardDistance,
  formatBoostUpgrade,
  formatFireRate,
  formatOptionalTurnRate,
  formatTargetMode,
  formatUpgradeNumber,
  formatWaveComposition
} from "../src/frontend/commandShellFormatters.js";
import { toScreen } from "../src/frontend/lib.js";
import {
  ProjectMapClient,
  parseProjectAuthoredMapDeleteResponse,
  parseProjectAuthoredMapIndex,
  parseProjectAuthoredMapSaveResponse
} from "../src/frontend/projectMapClient.js";
import { SetupController } from "../src/frontend/setupController.js";
import type { CommandShellRenderState } from "../src/frontend/types.js";
import {
  PROJECT_AUTHORED_MAPS_API_BASE,
  PROJECT_AUTHORED_MAPS_INDEX_URL,
  PROJECT_AUTHORED_MAPS_ROUTE
} from "../src/projectAuthoredMapRoutes.js";

describe("frontend board layout", () => {
  it("fits generated boards inside the Pixi canvas across desktop, narrow, and mobile sizes", () => {
    const snapshot = new RunController().getSnapshot();
    const viewports = [
      { width: 1440, height: 900 },
      { width: 900, height: 760 },
      { width: 390, height: 844 },
      { width: 320, height: 720 }
    ];

    for (const viewport of viewports) {
      const layout = buildBoardLayout(snapshot, viewport.width, viewport.height);
      const centers = snapshot.board.tiles.map((tile) => toScreen(tile.center, layout));
      const minX = Math.min(...centers.map((center) => center.x)) - layout.tileRadius;
      const maxX = Math.max(...centers.map((center) => center.x)) + layout.tileRadius;
      const minY = Math.min(...centers.map((center) => center.y)) - layout.tileRadius;
      const maxY = Math.max(...centers.map((center) => center.y)) + layout.tileRadius;

      expect(layout.scale).toBeGreaterThan(0);
      expect(minX).toBeGreaterThanOrEqual(0);
      expect(maxX).toBeLessThanOrEqual(viewport.width);
      expect(minY).toBeGreaterThanOrEqual(0);
      expect(maxY).toBeLessThanOrEqual(viewport.height);
    }
  });
});

describe("frontend stat formatting", () => {
  it("formats numeric, support, and upgrade values compactly", () => {
    expect(formatFireRate(1.5)).toBe("1.5/s");
    expect(formatFireRate(0)).toBe("support");
    expect(formatUpgradeNumber(10, 12.5, false)).toBe("10 > 12.5");
    expect(formatUpgradeNumber(10, 10, true)).toBe("10");
    expect(formatBoostUpgrade(1.25, 1.5, true)).toBe("+25%>+50%");
    expect(formatBoostUpgrade(null, 1.5, false)).toBe("-");
    expect(formatBoardDistance(128, 32)).toBe("20");
    expect(formatOptionalTurnRate(4)).toBe("229 deg/s");
    expect(formatOptionalTurnRate(null)).toBe("-");
    expect(formatTargetMode("strongest")).toBe("Strongest");
    expect(formatWaveComposition([
      { enemyType: "support", enemyCount: 2 },
      { enemyType: "boss", enemyCount: 1 }
    ])).toBe("Support x2 + Boss x1");
    expect(formatWaveComposition([])).toBe("None");
  });
});

describe("command shell view model", () => {
  it("describes setup, selected empty tiles, and disabled build states", () => {
    const controller = new RunController();
    const snapshot = controller.getSnapshot();
    const buildableTile = snapshot.board.tiles.find((tile) => tile.buildable && !tile.blocked);
    const unavailableTile = snapshot.board.tiles.find((tile) => !tile.buildable);

    if (!buildableTile || !unavailableTile) {
      throw new Error("Expected default map to expose buildable and unavailable tiles.");
    }

    const buildableModel = buildCommandShellViewModel(makeCommandShellState(controller, buildableTile.id));
    const unavailableModel = buildCommandShellViewModel(makeCommandShellState(controller, unavailableTile.id));

    expect(buildableModel.setup.unlocked).toBe(true);
    expect(buildableModel.setup.activeMode).toBe("generated");
    expect(buildableModel.selected.kind).toBe("tile");
    expect(buildableModel.selected.title).toBe("Open tile");
    expect(buildableModel.selected.tileBuildEnabled).toBe(true);
    expect(buildableModel.selected.tileBuildLabel).toMatch(/Build Basic/);
    expect(unavailableModel.selected.tileBuildEnabled).toBe(false);
    expect(unavailableModel.selected.title).toBe("Unavailable tile");
  });

  it("describes selected tower actions and target modes", () => {
    const controller = new RunController();
    const initialSnapshot = controller.getSnapshot();
    const tile = initialSnapshot.board.tiles.find((candidate) => candidate.buildable && !candidate.blocked);

    if (!tile) {
      throw new Error("Expected default map to expose a buildable tile.");
    }

    controller.enqueueCommand({ type: "buildTower", tileId: tile.id, towerType: "laser", commandId: "test-build-laser" });
    controller.tick(FIXED_DT);

    const model = buildCommandShellViewModel(makeCommandShellState(controller, tile.id, "laser"));

    expect(model.selected.kind).toBe("tower");
    expect(model.selected.title).toBe("Laser Tower");
    expect(model.selected.actions.map((action) => action.id)).toEqual(["upgrade", "sell"]);
    expect(model.targetModes.map((row) => row.label)).toEqual(["Goal", "Spawn", "Near", "Far", "Weakest", "Strongest"]);
    expect(model.targetModes.map((row) => row.label)).not.toContain("Type");
    expect(model.targetModes.some((row) => row.selected && row.label === "Goal")).toBe(true);
  });

  it("describes selected walls with conversion actions and no target modes", () => {
    const controller = new RunController();
    const initialSnapshot = controller.getSnapshot();
    const tile = initialSnapshot.board.tiles.find((candidate) => candidate.buildable && !candidate.blocked);

    if (!tile) {
      throw new Error("Expected default map to expose a buildable tile.");
    }

    controller.enqueueCommand({ type: "buildTower", tileId: tile.id, towerType: "wall", commandId: "test-build-wall" });
    controller.tick(FIXED_DT);

    const model = buildCommandShellViewModel(makeCommandShellState(controller, tile.id, "wall"));

    expect(model.selected.kind).toBe("tower");
    expect(model.selected.title).toBe("Wall");
    expect(model.selected.actions.map((action) => action.id)).toEqual([
      "convert-wall",
      "convert-wall",
      "convert-wall",
      "convert-wall",
      "sell"
    ]);
    expect(model.selected.actions.map((action) => action.label)).toEqual([
      "Basic -7",
      "Laser -22",
      "Missile -32",
      "Boost -27",
      "Sell +1"
    ]);
    expect(model.targetModes).toEqual([]);
  });
});

describe("frontend editor draft helpers", () => {
  it("adds, protects, moves, and toggles authored-map editor tiles", () => {
    const baseDraft = createEditableMapDraft(playableLineMap());
    const added = applyEditorToolToDraft(baseDraft, "add", { q: 0, r: 1 });
    const protectedErase = applyEditorToolToDraft(added.draft, "erase", added.draft.entrance);
    const erased = applyEditorToolToDraft(added.draft, "erase", { q: 0, r: 1 });
    const movedEntrance = applyEditorToolToDraft(added.draft, "entrance", { q: -3, r: 0 });
    const movedGoal = applyEditorToolToDraft(added.draft, "goal", { q: 0, r: 1 });
    const toggled = applyEditorToolToDraft(movedGoal.draft, "buildable", { q: -1, r: 0 });
    const toggledBack = toggleEditorTileBuildable(toggled.draft, { q: -1, r: 0 });
    const missingToggle = toggleEditorTileBuildable(baseDraft, { q: 9, r: 9 });
    const endpointToggle = toggleEditorTileBuildable(baseDraft, baseDraft.entrance);
    const upsertedNonBuildable = upsertEditorTile(baseDraft, { q: 4, r: 0 }, false);

    expect(formatCoordId({ q: 0, r: 1 })).toBe("0,1");
    expect(createFallbackAuthoredMap().id).toBe("fallback-map");
    expect(added.notice).toBe("Added 0,1");
    expect(added.shouldRebuild).toBe(true);
    expect(protectedErase.shouldRebuild).toBe(false);
    expect(protectedErase.notice).toMatch(/move entrance or goal/);
    expect(erased.draft.tiles.some((tile) => formatCoordId(tile) === "0,1")).toBe(false);
    expect(movedEntrance.draft.entrance).toEqual({ q: -3, r: 0 });
    expect(movedGoal.draft.goal).toEqual({ q: 0, r: 1 });
    expect(movedGoal.draft.tiles.find((tile) => tile.q === 0 && tile.r === 1)?.buildable).toBe(false);
    expect(toggled.draft.tiles.find((tile) => tile.q === -1 && tile.r === 0)?.buildable).toBe(false);
    expect(toggledBack.draft.tiles.find((tile) => tile.q === -1 && tile.r === 0)?.buildable).toBeUndefined();
    expect(missingToggle.shouldRebuild).toBe(false);
    expect(endpointToggle.shouldRebuild).toBe(false);
    expect(upsertedNonBuildable.tiles.find((tile) => tile.q === 4 && tile.r === 0)?.buildable).toBe(false);
    expect(isEditorEndpoint(baseDraft, baseDraft.goal)).toBe(true);
  });
});

describe("frontend authored catalog helpers", () => {
  it("labels sources, makes imported ids unique, and keeps upserts sorted", () => {
    const project = playableLineMap();
    const session = { ...playableLineMap(), id: "session-map", label: "Session Map" };
    const catalog = getAuthoredCatalog([project], [session]);
    const duplicate = makeSessionMapIdUnique(project, [project, session]);
    const unique = makeSessionMapIdUnique({ ...project, id: "unique-map" }, [project, session]);
    const crowdedCatalog = Array.from({ length: 1000 }, (_, index) => ({
      ...project,
      id: index === 0 ? project.id : `${project.id}-${index}`,
      label: `Map ${index}`
    }));
    const sorted = upsertAuthoredMap([session], { ...project, label: "Alpha Map" });

    expect(catalog.map((map) => map.id)).toEqual(["line-test", "session-map"]);
    expect(getSelectedAuthoredMap(catalog, "session-map")).toBe(session);
    expect(getSelectedAuthoredMap(catalog, "missing")).toBe(project);
    expect(isProjectAuthoredMap(null, project)).toBe(false);
    expect(isProjectAuthoredMap([project], project)).toBe(true);
    expect(getAuthoredMapSourceLabel([project], [session], true, project)).toBe("Project map");
    expect(getAuthoredMapSourceLabel([project], [session], false, project)).toBe("Project map read-only");
    expect(getAuthoredMapSourceLabel([project], [session], true, session)).toBe("Session import");
    expect(getAuthoredMapSourceLabel([project], [], true, { ...project, id: "other" })).toBe("Authored map");
    expect(selectFirstAvailableAuthoredMapId(catalog, "session-map")).toBe("session-map");
    expect(selectFirstAvailableAuthoredMapId([], "missing")).toBe("");
    expect(duplicate).toMatchObject({ id: "line-test-1", label: "Line Test 1" });
    expect(unique.id).toBe("unique-map");
    expect(() => makeSessionMapIdUnique(project, crowdedCatalog)).toThrow("too many session duplicates");
    expect(sorted.map((map) => map.id)).toEqual(["line-test", "session-map"]);
  });
});

describe("frontend setup project-map loading", () => {
  it("keeps write capabilities enabled when the static catalog fails", async () => {
    const projectMapClient = new CatalogFailureProjectMapClient(true);
    const controller = new SetupController(projectMapClient);

    await expect(controller.loadProjectAuthoredMapData()).rejects.toThrow("Project maps unavailable: Broken catalog");

    expect(projectMapClient.loadedCapabilities).toBe(true);
    expect(controller.getViewState(new RunController().getSnapshot()).projectMapWriteAvailable).toBe(true);
  });
});

describe("frontend project map response parsers", () => {
  it("keeps project-authored map browser and dev routes centralized", () => {
    expect(PROJECT_AUTHORED_MAPS_API_BASE).toBe("/__edhb/authored-maps");
    expect(PROJECT_AUTHORED_MAPS_INDEX_URL).toBe("/authored-maps/index.json");
    expect(PROJECT_AUTHORED_MAPS_ROUTE).toBe("/authored-maps/");
  });

  it("validates static index, save response, and delete response shapes", () => {
    expect(parseProjectAuthoredMapIndex({ maps: [{ id: "line-test", label: "Line Test", file: "line-test.json" }] })).toEqual({
      maps: [{ id: "line-test", label: "Line Test", file: "line-test.json" }]
    });
    expect(parseProjectAuthoredMapSaveResponse({
      map: playableLineMap(),
      entry: { id: "line-test", label: "Line Test", file: "line-test.json" },
      maps: [{ id: "line-test", label: "Line Test", file: "line-test.json" }]
    }).map.id).toBe("line-test");
    expect(parseProjectAuthoredMapDeleteResponse({
      deletedId: "line-test",
      maps: []
    })).toEqual({ deletedId: "line-test", maps: [] });
    expect(() => parseProjectAuthoredMapIndex({ maps: [{ id: "", label: "Bad", file: "bad.json" }] })).toThrow(/non-empty string/);
    expect(() => parseProjectAuthoredMapDeleteResponse({ deletedId: 12, maps: [] })).toThrow(/unexpected shape/);
  });
});

/** Test double that reproduces a malformed static catalog while Vite writes remain available. */
class CatalogFailureProjectMapClient extends ProjectMapClient {
  loadedCapabilities = false;

  constructor(private readonly writable: boolean) {
    super();
  }

  override async loadProjectAuthoredMaps(): Promise<readonly AuthoredMapDefinition[] | null> {
    throw new Error("Broken catalog");
  }

  override async loadProjectAuthoredMapCapabilities(): Promise<boolean> {
    this.loadedCapabilities = true;
    return this.writable;
  }
}

function makeCommandShellState(
  controller: RunController,
  selectedTileId: string | null,
  selectedTowerType: CommandShellRenderState["selectedTowerType"] = "basic"
): CommandShellRenderState {
  const snapshot = controller.getSnapshot();
  const setupController = new SetupController();
  const selectedTile = selectedTileId ? snapshot.board.tiles.find((tile) => tile.id === selectedTileId) : undefined;
  const placedTower = selectedTileId ? snapshot.towers.find((tower) => tower.tileId === selectedTileId) : undefined;
  const selectedTower = snapshot.towerCatalog.find((tower) => tower.towerType === selectedTowerType);

  return {
    snapshot,
    paused: false,
    selectedTile,
    selectedTower,
    placedTower,
    selectedTowerType,
    latestNotice: "Ready",
    settings: { menuOpen: false, showFps: false, fpsLabel: "FPS --" },
    setup: setupController.getViewState(snapshot)
  };
}

/** Small valid custom map whose middle tiles form the only entrance-to-goal route. */
function playableLineMap(): AuthoredMapDefinition {
  return {
    id: "line-test",
    label: "Line Test",
    entrance: { q: -2, r: 0 },
    goal: { q: 2, r: 0 },
    tiles: [
      { q: -2, r: 0 },
      { q: -1, r: 0 },
      { q: 0, r: 0 },
      { q: 1, r: 0 },
      { q: 2, r: 0 }
    ]
  };
}
