/**
 * Focused tests for pure helpers extracted from the Pixi frontend.
 *
 * Browser rendering and Pixi widget behavior are validated with screenshots and
 * video evidence. These tests cover deterministic helper logic that should not
 * require a canvas, DOM, or backend simulation tick.
 */

import { describe, expect, it } from "vitest";
import { RunController } from "../src/index.js";
import type { AuthoredMapDefinition } from "../src/index.js";
import { getAuthoredMapSourceLabel, makeSessionMapIdUnique, upsertAuthoredMap } from "../src/frontend/authoredCatalog.js";
import { applyEditorToolToDraft, createEditableMapDraft, formatCoordId } from "../src/frontend/editorDraft.js";
import {
  formatBoostUpgrade,
  formatFireRate,
  formatTargetMode,
  formatUpgradeNumber,
  formatWaveComposition
} from "../src/frontend/hudFormatters.js";
import { buildHudMetrics } from "../src/frontend/hudMetrics.js";
import {
  ProjectMapClient,
  parseProjectAuthoredMapDeleteResponse,
  parseProjectAuthoredMapIndex,
  parseProjectAuthoredMapSaveResponse
} from "../src/frontend/projectMapClient.js";
import { SetupController } from "../src/frontend/setupController.js";
import {
  TARGET_MODE_SELECT_ITEMS,
  getTargetModeBySelectIndex,
  getTargetModeSelectIndex
} from "../src/frontend/targetModeSelect.js";
import {
  PROJECT_AUTHORED_MAPS_API_BASE,
  PROJECT_AUTHORED_MAPS_INDEX_URL,
  PROJECT_AUTHORED_MAPS_ROUTE
} from "../src/projectAuthoredMapRoutes.js";

describe("frontend HUD metrics", () => {
  it("reserves board and HUD regions across desktop, narrow, and compact sizes", () => {
    const desktop = buildHudMetrics(1440, 900, "selected");
    const narrow = buildHudMetrics(900, 760, "selected");
    const compact = buildHudMetrics(390, 844, "selected");

    expect(desktop.isCompact).toBe(false);
    expect(desktop.isNarrowDesktop).toBe(false);
    expect(desktop.boardViewport.x + desktop.boardViewport.width).toBeLessThanOrEqual(desktop.selectedInfoPanel.x);
    expect(desktop.selectedInfoPanel.y + desktop.selectedInfoPanel.height).toBeLessThanOrEqual(desktop.selectedActionPanel.y);
    expect(desktop.selectedActionPanel.y + desktop.selectedActionPanel.height).toBeLessThanOrEqual(desktop.noticePanel.y);
    expect(narrow.isNarrowDesktop).toBe(true);
    expect(narrow.controlsY).toBeGreaterThan(narrow.topPanel.y);
    expect(narrow.selectedInfoPanel.y + narrow.selectedInfoPanel.height).toBeLessThanOrEqual(narrow.selectedActionPanel.y);
    expect(narrow.selectedActionPanel.y + narrow.selectedActionPanel.height).toBeLessThanOrEqual(narrow.noticePanel.y);
    expect(compact.isCompact).toBe(true);
    expect(compact.boardViewport.y).toBeGreaterThan(compact.topPanel.y + compact.topPanel.height);
    expect(compact.noticePanel.y + compact.noticePanel.height).toBeLessThanOrEqual(compact.selectedInfoPanel.y);
    expect(compact.selectedInfoPanel.y + compact.selectedInfoPanel.height).toBeLessThanOrEqual(compact.selectedActionPanel.y);
  });

  it("keeps setup geometry separate from selected gameplay geometry", () => {
    const setupCompact = buildHudMetrics(390, 844, "setup");
    const selectedCompact = buildHudMetrics(390, 844, "selected");

    expect(setupCompact.selectedPanel).toEqual(setupCompact.setupPanel);
    expect(selectedCompact.selectedPanel).toEqual(selectedCompact.selectedInfoPanel);
    expect(setupCompact.noticePanel.y + setupCompact.noticePanel.height).toBeLessThanOrEqual(setupCompact.setupPanel.y);
    expect(setupCompact.boardViewport.height).toBeGreaterThan(selectedCompact.boardViewport.height);
  });
});

describe("frontend target-mode select mapping", () => {
  it("maps dropdown rows to backend target modes safely", () => {
    expect(TARGET_MODE_SELECT_ITEMS.map((item) => item.label)).toEqual([
      "Goal first",
      "Spawn first",
      "Nearest",
      "Farthest",
      "Weakest",
      "Strongest",
      "Enemy type"
    ]);

    TARGET_MODE_SELECT_ITEMS.forEach((item, index) => {
      expect(getTargetModeSelectIndex(item.mode)).toBe(index);
      expect(getTargetModeBySelectIndex(index)).toBe(item.mode);
    });
    expect(getTargetModeBySelectIndex(-1)).toBe(TARGET_MODE_SELECT_ITEMS[0]?.mode);
    expect(getTargetModeBySelectIndex(999)).toBe(TARGET_MODE_SELECT_ITEMS[0]?.mode);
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
    expect(formatTargetMode("enemyTypePriority")).toBe("Type");
    expect(formatWaveComposition([
      { enemyType: "support", enemyCount: 2 },
      { enemyType: "boss", enemyCount: 1 }
    ])).toBe("Support x2 + Boss x1");
    expect(formatWaveComposition([])).toBe("None");
  });
});

describe("frontend editor draft helpers", () => {
  it("adds, protects, moves, and toggles authored-map editor tiles", () => {
    const baseDraft = createEditableMapDraft(playableLineMap());
    const added = applyEditorToolToDraft(baseDraft, "add", { q: 0, r: 1 });
    const protectedErase = applyEditorToolToDraft(added.draft, "erase", added.draft.entrance);
    const movedGoal = applyEditorToolToDraft(added.draft, "goal", { q: 0, r: 1 });
    const toggled = applyEditorToolToDraft(movedGoal.draft, "buildable", { q: -1, r: 0 });

    expect(formatCoordId({ q: 0, r: 1 })).toBe("0,1");
    expect(added.notice).toBe("Added 0,1");
    expect(added.shouldRebuild).toBe(true);
    expect(protectedErase.shouldRebuild).toBe(false);
    expect(protectedErase.notice).toMatch(/move entrance or goal/);
    expect(movedGoal.draft.goal).toEqual({ q: 0, r: 1 });
    expect(movedGoal.draft.tiles.find((tile) => tile.q === 0 && tile.r === 1)?.buildable).toBe(false);
    expect(toggled.draft.tiles.find((tile) => tile.q === -1 && tile.r === 0)?.buildable).toBe(false);
  });
});

describe("frontend authored catalog helpers", () => {
  it("labels sources, makes imported ids unique, and keeps upserts sorted", () => {
    const project = playableLineMap();
    const session = { ...playableLineMap(), id: "session-map", label: "Session Map" };
    const duplicate = makeSessionMapIdUnique(project, [project, session]);
    const sorted = upsertAuthoredMap([session], { ...project, label: "Alpha Map" });

    expect(getAuthoredMapSourceLabel([project], [session], true, project)).toBe("Project map");
    expect(getAuthoredMapSourceLabel([project], [session], false, project)).toBe("Project map read-only");
    expect(getAuthoredMapSourceLabel([project], [session], true, session)).toBe("Session import");
    expect(duplicate).toMatchObject({ id: "line-test-1", label: "Line Test 1" });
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
