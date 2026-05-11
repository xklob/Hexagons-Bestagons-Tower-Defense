// @vitest-environment happy-dom

/**
 * Coverage-focused tests for frontend browser-adjacent helpers.
 *
 * These tests keep behavior at the public helper/controller boundary. They use
 * small fakes for browser APIs so Vitest can cover setup, project-map IO, DOM
 * helpers, selection helpers, geometry helpers, and the read-only test bridge.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";
import { FIXED_DT, RunController, type AuthoredMapDefinition, type HexCoord, type RunSnapshot } from "../src/index.js";
import {
  createActionButton,
  createButton,
  createIconButton,
  parseEditorTool,
  parseMapShape,
  parseRegularTowerType,
  parseSection,
  parseSetupMode,
  parseTargetMode,
  parseTowerType
} from "../src/frontend/commandShellElements.js";
import {
  buildPlacedTowerStatRows,
  buildTowerStatRows,
  formatBoostMultiplier,
  formatBoostUpgrade,
  formatCompactStatLabel,
  formatEditorTool,
  formatEnemyType,
  formatFireRateUpgrade,
  formatMapShape,
  formatNotice,
  formatSetupError,
  formatSetupSummary,
  formatTargetMode,
  formatTileState,
  formatTowerType,
  formatUpgradeNumber,
  formatWaveComposition
} from "../src/frontend/commandShellFormatters.js";
import {
  buildCommandShellViewModel,
  buildTargetModeRows,
  buildTowerCard,
  formatCommandTargetMode,
  formatNextWave,
  formatRunStatus,
  formatWaveLabel
} from "../src/frontend/commandShellState.js";
import { getCanvasPoint, getRequiredElement } from "../src/frontend/dom.js";
import { findNearestHexCoordAtPoint, findTileAtPoint, squaredDistance, toScreen, type BoardLayout } from "../src/frontend/lib.js";
import {
  ProjectMapClient,
  parseProjectAuthoredMapDeleteResponse,
  parseProjectAuthoredMapIndexEntry,
  readIndexString,
  readProjectApiError
} from "../src/frontend/projectMapClient.js";
import {
  canBuildOnTile,
  canConvertPlacedWall,
  canRetargetPlacedTower,
  canSellPlacedTower,
  canUpgradePlacedTower,
  getSelectedPlacedTower,
  getSelectedTile,
  getSelectedTowerCatalogEntry,
  getWallConversionOption,
  shouldAutoAdvance
} from "../src/frontend/selection.js";
import { SetupController } from "../src/frontend/setupController.js";
import { registerFrontendTestBridge } from "../src/frontend/testBridge.js";
import type { CommandShellRenderState } from "../src/frontend/types.js";

describe("frontend DOM and geometry helpers", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("reads required elements and reports missing shell regions clearly", () => {
    document.body.innerHTML = `<main id="stage-host"></main>`;

    expect(getRequiredElement<HTMLElement>("stage-host").tagName).toBe("MAIN");
    expect(() => getRequiredElement("missing")).toThrow("Missing required element #missing.");
  });

  it("converts viewport pointer events into canvas-local coordinates", () => {
    const canvas = document.createElement("canvas");
    canvas.getBoundingClientRect = () => ({ left: 12, top: 18, width: 100, height: 80, right: 112, bottom: 98, x: 12, y: 18, toJSON: () => ({}) });

    expect(getCanvasPoint(canvas, new PointerEvent("pointerdown", { clientX: 42, clientY: 58 }))).toEqual({ x: 30, y: 40 });
  });

  it("hit-tests tiles and rounds editor coordinates through the board layout", () => {
    const snapshot = new RunController().getSnapshot();
    const tile = snapshot.board.tiles.find((candidate) => candidate.id === "-1,0");
    const layout: BoardLayout = { offsetX: 20, offsetY: 30, scale: 1.5, tileRadius: 55 };

    if (!tile) {
      throw new Error("Expected default map to contain -1,0.");
    }

    const screenPoint = toScreen(tile.center, layout);

    expect(findTileAtPoint(screenPoint, snapshot, layout)?.id).toBe(tile.id);
    expect(findTileAtPoint({ x: -500, y: -500 }, snapshot, layout)).toBeUndefined();
    expect(findNearestHexCoordAtPoint(screenPoint, layout, snapshot.board.tileRadius)).toEqual(tile.coord);
    expect(findNearestHexCoordAtPoint({ x: screenPoint.x + 74, y: screenPoint.y + 32 }, layout, snapshot.board.tileRadius)).toEqual(expect.objectContaining({ q: expect.any(Number), r: expect.any(Number) }));
    expect(squaredDistance({ x: 2, y: 3 }, { x: -1, y: 7 })).toBe(25);
  });
});

describe("command-shell formatter and element branches", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("formats every compact label, target mode, setup copy, and notice suffix", () => {
    expect(["Damage", "Fire Rate", "Base Rate", "Radius", "Max Age", "Can Afford", "Other"].map(formatCompactStatLabel)).toEqual([
      "Dmg",
      "Rate",
      "Base",
      "Rad",
      "Age",
      "Afford",
      "Other"
    ]);
    expect(["farthestAlongPath", "earliestAlongPath", "nearestToTower", "farthestFromTower", "weakest", "strongest"].map((mode) => formatTargetMode(mode as never))).toEqual([
      "Goal",
      "Spawn",
      "Near",
      "Far",
      "Weakest",
      "Strongest"
    ]);
    expect(formatCommandTargetMode("weakest")).toBe("Weakest");
    expect(formatTowerType("pulse-emitter")).toBe("Pulse Emitter");
    expect(formatEnemyType("shielded")).toBe("Shielded");
    expect(formatMapShape("hexagon")).toBe("Hexagon");
    expect(formatMapShape("spiral")).toBe("Spiral");
    expect(formatTileState({ blocked: true, buildable: true } as never)).toBe("Blocked by tower");
    expect(formatTileState({ blocked: false, buildable: false } as never)).toBe("Not buildable");
    expect(formatTileState({ blocked: false, buildable: true } as never)).toBe("Buildable");
    expect(formatSetupSummary(new RunController().getSnapshot(), "Fix setup")).toBe("Fix setup");
    expect(formatWaveComposition([])).toBe("None");
    expect(["add", "erase", "entrance", "goal", "buildable"].map((tool) => formatEditorTool(tool as never))).toEqual([
      "Add tile",
      "Erase tile",
      "Set entrance",
      "Set goal",
      "Toggle buildable"
    ]);
    expect(formatSetupError(new Error("bad setup"))).toBe("bad setup");
    expect(formatSetupError("plain failure")).toBe("plain failure");
    expect(formatNotice({ code: "buildRejectedInvalidTile", tileId: "-1,0", tick: 0 })).toContain("(-1,0)");
    expect(formatNotice({ code: "targetingRejectedInvalidTower", towerId: "tower-1", tick: 0 })).toContain("(tower-1)");
    expect(formatNotice({ code: "runAlreadyStarted", tick: 0 })).toBe("Run has already started.");
  });

  it("builds tower and placed-tower stat rows for each attack kind and optional stat branch", () => {
    const controller = new RunController();
    const snapshot = controller.getSnapshot();

    for (const tower of snapshot.towerCatalog) {
      expect(buildTowerStatRows(tower, snapshot.board.tileRadius).map(([label]) => label)).toContain("Can Afford");
    }

    expect(buildTowerStatRows(snapshot.towerCatalog.find((tower) => tower.attackKind === "laser")!, snapshot.board.tileRadius)).toContainEqual([
      "Range",
      "Board"
    ]);
    expect(buildTowerStatRows({ ...snapshot.towerCatalog[0]!, projectileSpeed: null, projectileRadius: null, projectileMaxAge: null }, snapshot.board.tileRadius).map(([, value]) => value)).toContain("-");
    expect(buildTowerStatRows({ ...snapshot.towerCatalog.find((tower) => tower.attackKind === "laser")!, beamWidth: null }, snapshot.board.tileRadius).map(([, value]) => value)).toContain("-");
    expect(buildTowerStatRows({ ...snapshot.towerCatalog.find((tower) => tower.attackKind === "missile")!, projectileSpeed: null, projectileTurnRate: null, splashRadius: null, projectileMaxAge: null, canAfford: false }, snapshot.board.tileRadius).map(([, value]) => value)).toEqual(expect.arrayContaining(["-", "no"]));
    expect(buildTowerStatRows(snapshot.towerCatalog.find((tower) => tower.attackKind === "wall")!, snapshot.board.tileRadius)).toEqual([
      ["Cost", "3"],
      ["Role", "Blocker"],
      ["Can Afford", "yes"]
    ]);
    expect(formatFireRateUpgrade(0, 0, false)).toBe("support");
    expect(formatFireRateUpgrade(0, -1, false)).toBe("support");
    expect(formatFireRateUpgrade(1, 1, false)).toBe("1/s");
    expect(formatFireRateUpgrade(1, 2, true)).toBe("1>2/s");
    expect(formatBoostMultiplier(null)).toBe("-");
    expect(formatBoostUpgrade(1.25, 1.5, false)).toBe("+25% > +50%");
    expect(formatUpgradeNumber(10, 12, false)).toBe("10 > 12");

    const placedTowers: RunSnapshot["towers"] = [
      makePlacedTower("basic", "bullet", { projectileSpeed: null, projectileRadius: null, projectileMaxAge: null }),
      makePlacedTower("basic", "bullet", { effectiveFireRate: 2 }),
      makePlacedTower("laser", "laser", { beamWidth: null }),
      makePlacedTower("missile", "missile", { projectileSpeed: null, projectileTurnRate: null, splashRadius: null, projectileMaxAge: null }),
      makePlacedTower("boost", "boost", { damage: null, fireRate: 0, effectiveFireRate: 1.5, fireRateMultiplier: 1.25, nextUpgradePreview: { fireRateMultiplier: 1.5 } as never }),
      makePlacedTower("wall", "wall", { conversionOptions: [{ targetTowerType: "basic", cost: 7, canAfford: true }] })
    ];

    for (const tower of placedTowers) {
      expect(buildPlacedTowerStatRows(tower, true, snapshot.board.tileRadius).length).toBeGreaterThan(0);
      expect(buildPlacedTowerStatRows({ ...tower, nextUpgradePreview: null }, false, snapshot.board.tileRadius).length).toBeGreaterThan(0);
    }
    expect(buildPlacedTowerStatRows(placedTowers[2]!, true, snapshot.board.tileRadius)).toContainEqual(["Range", "Board"]);
  });

  it("covers command-shell view-model status, fallback, and parser branches", () => {
    const controller = new RunController();
    const snapshot = controller.getSnapshot();
    const renderState = makeCommandShellRenderState(snapshot);

    expect(["ready", "running", "won", "lost"].map((status) => formatRunStatus(status as never))).toEqual(["Ready", "Running", "Won", "Lost"]);
    expect(formatRunStatus("running", true)).toBe("Paused");
    expect(formatWaveLabel(null, 20)).toBe("Wave 0/20");
    expect(formatNextWave(renderState)).not.toBe("None");
    expect(formatNextWave({ ...renderState, snapshot: { ...snapshot, wave: { ...snapshot.wave, nextWaveComposition: [], currentWaveComposition: [{ enemyType: "boss", enemyCount: 1 }] } } })).toBe("Boss x1");
    expect(buildTowerCard(snapshot.towerCatalog[0]!, "basic")).toMatchObject({ selected: true });
    expect(buildTargetModeRows({ ...renderState, placedTower: undefined })).toEqual([]);
    expect(buildCommandShellViewModel({ ...renderState, selectedTower: undefined, selectedTile: snapshot.board.tiles.find((tile) => tile.buildable) }).selected).toMatchObject({
      kind: "tile",
      tileBuildLabel: "Choose Tower",
      tileBuildEnabled: false
    });
    expect(buildCommandShellViewModel({ ...renderState, selectedTower: undefined }).selected.stats).toEqual([
      { label: "Build", value: "None" },
      { label: "Cost", value: "-" }
    ]);
    expect(buildCommandShellViewModel({
      ...renderState,
      placedTower: makePlacedTower("basic", "bullet", { upgradeCost: null, canAffordUpgrade: false })
    }).selected.actions[0]).toMatchObject({ label: "Max Level", enabled: false });
    const lostOverlay = buildCommandShellViewModel({ ...renderState, snapshot: { ...snapshot, status: "lost" } }).endRunOverlay;
    expect(lostOverlay).toMatchObject({ title: "Run Failed" });
    expect(lostOverlay?.actions.map(({ id, variant }) => ({ id, variant }))).toEqual([
      { id: "try-again", variant: "primary" },
      { id: "main-menu", variant: "secondary" }
    ]);
    const campaignOverlay = buildCommandShellViewModel({
      ...renderState,
      snapshot: {
        ...snapshot,
        status: "won",
        campaign: { levelId: "campaign-level-01", levelNumber: 1, levelLabel: "Level 1", totalLevels: 20 }
      },
      campaign: {
        loaded: true,
        notice: null,
        progressLabel: "1/20 complete",
        levels: [
          {
            id: "campaign-level-02",
            levelNumber: 2,
            label: "Level 2",
            status: "unlocked",
            statusLabel: "Unlocked",
            canStart: true,
            preview: null
          }
        ]
      }
    }).endRunOverlay;
    expect(campaignOverlay).toMatchObject({ title: "Level 1 Complete" });
    expect(campaignOverlay?.actions.map(({ id, variant }) => ({ id, variant }))).toEqual([
      { id: "next-level", variant: "primary" },
      { id: "try-again", variant: "secondary" },
      { id: "level-select", variant: "secondary" },
      { id: "main-menu", variant: "secondary" }
    ]);

    expect(createActionButton({ id: "danger-test", label: "Danger", enabled: false, variant: "danger" }).className).toBe("danger-action");
    expect(createActionButton({ id: "primary-test", label: "Primary", enabled: true, variant: "primary" }).className).toBe("primary-action");
    expect(createActionButton({ id: "secondary-test", label: "Secondary", enabled: true, variant: "secondary", targetTowerType: "basic" }).dataset.targetTowerType).toBe("basic");
    expect(createIconButton("Build", "section", "build", true, true).classList.contains("is-active")).toBe(true);
    expect(createButton("classy", "Label", "action", true, true, { towerType: "basic" }, [document.createElement("span")]).dataset.towerType).toBe("basic");
    expect(parseSection("build")).toBe("build");
    expect(parseSection("setup")).toBeNull();
    expect(parseSection("missing")).toBeNull();
    expect(parseSetupMode("edit")).toBe("edit");
    expect(parseSetupMode(undefined)).toBeNull();
    expect(parseMapShape("square")).toBe("square");
    expect(parseMapShape("bad")).toBeNull();
    expect(parseEditorTool("goal")).toBe("goal");
    expect(parseEditorTool("bad")).toBeNull();
    expect(["basic", "laser", "missile", "boost", "wall"].map((tower) => parseTowerType(tower))).toEqual(["basic", "laser", "missile", "boost", "wall"]);
    expect(parseRegularTowerType("basic")).toBe("basic");
    expect(parseRegularTowerType("wall")).toBeNull();
    expect(parseTowerType("bad")).toBeNull();
    expect(parseTargetMode("strongest")).toBe("strongest");
    expect(parseTargetMode("bad")).toBeNull();
  });
});

describe("frontend selection helpers", () => {
  it("selects current snapshot objects and computes command eligibility", () => {
    const controller = new RunController();
    const snapshot = controller.getSnapshot();
    const buildableTile = snapshot.board.tiles.find((tile) => tile.id === "-1,0");
    const unavailableTile = snapshot.board.tiles.find((tile) => !tile.buildable);
    const basicTower = getSelectedTowerCatalogEntry(snapshot, "basic");

    if (!buildableTile || !unavailableTile || !basicTower) {
      throw new Error("Expected default snapshot to expose test fixtures.");
    }

    expect(shouldAutoAdvance(snapshot)).toBe(false);
    expect(getSelectedTile(snapshot, buildableTile.id)).toBe(buildableTile);
    expect(getSelectedTile(snapshot, "missing")).toBeUndefined();
    expect(getSelectedTile(snapshot, null)).toBeUndefined();
    expect(getSelectedTowerCatalogEntry(snapshot, "boost")?.towerType).toBe("boost");
    expect(getSelectedTowerCatalogEntry(snapshot, "missing" as never)?.towerType).toBe("basic");
    expect(getSelectedPlacedTower(snapshot, buildableTile.id)).toBeUndefined();
    expect(getSelectedPlacedTower(snapshot, null)).toBeUndefined();
    expect(canBuildOnTile(buildableTile, basicTower)).toBe(true);
    expect(canBuildOnTile(unavailableTile, basicTower)).toBe(false);
    expect(canBuildOnTile({ ...buildableTile, blocked: true }, basicTower)).toBe(false);
    expect(canBuildOnTile(buildableTile, { ...basicTower, canAfford: false })).toBe(false);
    expect(canBuildOnTile(buildableTile, undefined)).toBe(false);
    expect(canSellPlacedTower(snapshot)).toBe(true);

    controller.enqueueCommand({ type: "buildTower", tileId: buildableTile.id, towerType: "basic", commandId: "build" });
    controller.tick(FIXED_DT);
    const withTower = controller.getSnapshot();
    const placedTower = getSelectedPlacedTower(withTower, buildableTile.id);

    if (!placedTower) {
      throw new Error("Expected built tower.");
    }

    expect(canUpgradePlacedTower(withTower, placedTower)).toBe(true);
    expect(canRetargetPlacedTower(withTower, placedTower)).toBe(true);
    expect(canUpgradePlacedTower(withTower, { ...placedTower, upgradeCost: null })).toBe(false);
    expect(canUpgradePlacedTower(withTower, { ...placedTower, canAffordUpgrade: false })).toBe(false);
    expect(canRetargetPlacedTower(withTower, { ...placedTower, targeting: null })).toBe(false);

    const wall = makePlacedTower("wall", "wall", {
      conversionOptions: [{ targetTowerType: "basic", cost: 7, canAfford: true }]
    });
    expect(getWallConversionOption(wall, "basic")).toMatchObject({ cost: 7 });
    expect(getWallConversionOption(wall, "laser")).toBeUndefined();
    expect(canConvertPlacedWall(withTower, wall, "basic")).toBe(true);
    expect(canConvertPlacedWall(withTower, { ...wall, towerType: "basic" }, "basic")).toBe(false);
    expect(canConvertPlacedWall(withTower, { ...wall, conversionOptions: [{ targetTowerType: "basic", cost: 7, canAfford: false }] }, "basic")).toBe(false);

    controller.enqueueCommand({ type: "startRun", commandId: "start" });
    controller.tick(FIXED_DT);
    expect(shouldAutoAdvance(controller.getSnapshot())).toBe(true);
  });
});

describe("project map client", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("loads static project maps and handles missing or malformed catalogs", async () => {
    const client = new ProjectMapClient();

    mockFetchSequence(responseJson({ maps: [{ id: "line-test", label: "Line Test", file: "line.json" }] }), responseJson(playableLineMap()));
    await expect(client.loadProjectAuthoredMaps()).resolves.toMatchObject([{ id: "line-test", label: "Line Test" }]);

    mockFetchSequence(new Response("missing", { status: 404 }));
    await expect(client.loadProjectAuthoredMaps()).resolves.toBeNull();

    mockFetchSequence(new Response("bad", { status: 500, statusText: "Bad" }));
    await expect(client.loadProjectAuthoredMaps()).rejects.toThrow("Project map index failed with HTTP 500.");

    mockFetchSequence(responseJson({ maps: [{ id: "line-test", label: "Line Test", file: "line.json" }] }), responseJson({ ...playableLineMap(), id: "other" }));
    await expect(client.loadProjectAuthoredMaps()).rejects.toThrow('Project map "line.json" has id "other" but index expects "line-test".');
  });

  it("loads writable capabilities defensively", async () => {
    const client = new ProjectMapClient();

    mockFetchSequence(responseJson({ writable: true }));
    await expect(client.loadProjectAuthoredMapCapabilities()).resolves.toBe(true);

    mockFetchSequence(responseJson({ writable: false }));
    await expect(client.loadProjectAuthoredMapCapabilities()).resolves.toBe(false);

    mockFetchSequence(new Response("nope", { status: 404 }));
    await expect(client.loadProjectAuthoredMapCapabilities()).resolves.toBe(false);

    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new Error("network");
    }));
    await expect(client.loadProjectAuthoredMapCapabilities()).resolves.toBe(false);
  });

  it("saves, reports conflicts, deletes, and parses API errors", async () => {
    const client = new ProjectMapClient();
    const saveBody = {
      map: playableLineMap(),
      entry: { id: "line-test", label: "Line Test", file: "line-test.json" },
      maps: [{ id: "line-test", label: "Line Test", file: "line-test.json" }]
    };

    mockFetchSequence(responseJson({ error: "Duplicate map" }, 409));
    await expect(client.requestProjectAuthoredMapSave("Line Test", playableLineMap(), false)).resolves.toEqual({ kind: "conflict", message: "Duplicate map" });

    mockFetchSequence(responseJson({ error: "Write failed" }, 500));
    await expect(client.requestProjectAuthoredMapSave("Line Test", playableLineMap(), true)).rejects.toThrow("Write failed");

    mockFetchSequence(responseJson(saveBody));
    await expect(client.requestProjectAuthoredMapSave("Line Test", playableLineMap(), true)).resolves.toMatchObject({ kind: "saved", response: { map: { id: "line-test" } } });

    mockFetchSequence(responseJson({ deletedId: "line-test", maps: [] }));
    await expect(client.deleteProjectAuthoredMap("line-test")).resolves.toEqual({ deletedId: "line-test", maps: [] });

    mockFetchSequence(responseJson({}, 500));
    await expect(client.deleteProjectAuthoredMap("line-test")).rejects.toThrow("Project map request failed with HTTP 500.");

    await expect(readProjectApiError(new Response("not-json", { status: 418 }))).resolves.toBe("Project map request failed with HTTP 418.");
    expect(parseProjectAuthoredMapIndexEntry({ id: " id ", label: " Label ", file: " file.json " }, 2)).toEqual({ id: "id", label: "Label", file: "file.json" });
    expect(() => parseProjectAuthoredMapIndexEntry(null, 1)).toThrow("entry 1 must be an object");
    expect(() => parseProjectAuthoredMapDeleteResponse({ deletedId: "line-test", maps: [null] })).toThrow("entry 0 must be an object");
    expect(() => readIndexString("   ", "maps[0].id")).toThrow("must be a non-empty string");
  });
});

describe("setup controller", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = "";
    Object.defineProperty(window, "prompt", { configurable: true, value: vi.fn() });
    Object.defineProperty(window, "confirm", { configurable: true, value: vi.fn() });
  });

  it("loads project maps, reports capabilities, and keeps setup state readable", async () => {
    const controller = new SetupController(new FakeProjectMapClient({ projectMaps: [playableLineMap()], writable: true }));
    const snapshot = new RunController().getSnapshot();

    await expect(controller.loadProjectAuthoredMapData()).resolves.toBe("Loaded project-authored maps.");

    const state = controller.getViewState(snapshot);
    expect(state.authoredCatalogCount).toBe(1);
    expect(state.projectMapWriteAvailable).toBe(true);
    expect(state.selectedAuthoredMap?.id).toBe("line-test");
    expect(state.selectedAuthoredMapSourceLabel).toBe("Project map");
  });

  it("clamps generated settings and refuses setup changes after lock", () => {
    const controller = new SetupController();
    const snapshot = new RunController().getSnapshot();

    expect(controller.chooseMapShape("square", snapshot)).toBe(true);
    for (let index = 0; index < 20; index += 1) {
      controller.changeSetupRadius(-1, snapshot);
    }
    expect(controller.getViewState(snapshot).setupSettings).toEqual({ shape: "square", radius: 2 });
    expect(controller.changeSetupRadius(-1, snapshot)).toBe(false);
    expect(controller.readCurrentSetupSelection()).toEqual({ kind: "generated", settings: { shape: "square", radius: 2 } });

    const selection = controller.readCurrentSetupSelection();
    if (!selection) {
      throw new Error("Expected generated selection.");
    }

    controller.lockSelection(selection);
    expect(controller.isSettingsLocked()).toBe(true);
    expect(controller.chooseMapShape("hexagon", snapshot)).toBe(false);
    expect(controller.changeSetupRadius(1, snapshot)).toBe(false);
    expect(controller.chooseSetupMode("edit", snapshot)).toBe(false);
    expect(controller.chooseEditorTool("goal", snapshot)).toEqual({ notice: null, shouldRebuild: false });
    expect(
      controller.loadCampaignMapIntoEditor(
        {
          levelId: "campaign-level-01",
          label: "Level 1",
          map: playableLineMap(),
          writeAvailable: true
        },
        snapshot
      )
    ).toEqual({ notice: null, shouldRebuild: false });
    expect(controller.readResetSelection()).toEqual(selection);
  });

  it("imports, copies, edits, saves, and deletes authored maps through browser APIs", async () => {
    const projectClient = new FakeProjectMapClient({ projectMaps: [playableLineMap()], writable: true });
    const controller = new SetupController(projectClient);
    const snapshot = new RunController().getSnapshot();

    await controller.loadProjectAuthoredMapData();
    expect(controller.chooseSetupMode("generated", snapshot)).toBe(true);
    await expect(controller.copyCurrentMapJson(snapshot)).resolves.toEqual({ notice: "Choose Authored or Edit mode before copying map JSON.", shouldRebuild: false });

    expect(controller.chooseSetupMode("authored", snapshot)).toBe(true);
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    await expect(controller.copyCurrentMapJson(snapshot)).resolves.toEqual({ notice: "Copied Line Test JSON.", shouldRebuild: false });
    expect(writeText).toHaveBeenCalledOnce();

    writeText.mockRejectedValueOnce(new Error("denied"));
    const promptSpy = vi.spyOn(window, "prompt").mockReturnValueOnce(null);
    await expect(controller.copyCurrentMapJson(snapshot)).resolves.toEqual({ notice: "Copy prompt opened for Line Test.", shouldRebuild: false });
    expect(promptSpy).toHaveBeenCalledWith("Copy authored map JSON", expect.stringContaining('"id": "line-test"'));

    promptSpy.mockReturnValueOnce(null);
    expect(controller.importMapJson(snapshot)).toEqual({ notice: "Import canceled.", shouldRebuild: false });
    promptSpy.mockReturnValueOnce("{ bad json");
    expect(controller.importMapJson(snapshot).notice).toMatch(/could not be parsed/);
    promptSpy.mockReturnValueOnce(JSON.stringify({ ...playableLineMap(), id: "line-test", label: "Imported" }));
    expect(controller.importMapJson(snapshot)).toEqual({ notice: "Imported Imported 1.", shouldRebuild: true });

    expect(controller.chooseEditorTool("goal", snapshot)).toEqual({ notice: "Editor tool: Set goal", shouldRebuild: false });
    expect(controller.applyEditorTool({ q: 0, r: 1 })).toMatchObject({ shouldRebuild: true });

    expect(
      controller.loadCampaignMapIntoEditor(
        {
          levelId: "campaign-level-01",
          label: "Level 1",
          map: playableLineMap(),
          writeAvailable: true
        },
        snapshot
      )
    ).toEqual({ notice: "Editing Level 1 campaign map.", shouldRebuild: true });
    expect(controller.getViewState(snapshot)).toMatchObject({
      setupMode: "edit",
      editorSourceLabel: "Level 1 Campaign map",
      isEditingCampaignMap: true,
      campaignMapWriteAvailable: true
    });
    await expect(controller.saveCurrentCampaignMap(snapshot, async () => playableLineMap("campaign-level-01", "Level 1"))).resolves.toEqual({
      notice: "Saved Level 1 campaign map.",
      shouldRebuild: true
    });

    promptSpy.mockReturnValueOnce("");
    await expect(controller.saveCurrentMapToProject(snapshot)).resolves.toEqual({ notice: "Project save canceled.", shouldRebuild: false });

    promptSpy.mockReturnValueOnce("Conflict Map");
    projectClient.nextSaveConflict = true;
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValueOnce(false);
    await expect(controller.saveCurrentMapToProject(snapshot)).resolves.toEqual({ notice: "Project save canceled.", shouldRebuild: false });
    expect(confirmSpy).toHaveBeenCalledOnce();

    promptSpy.mockReturnValueOnce("Saved Map");
    projectClient.nextSaveConflict = true;
    confirmSpy.mockReturnValueOnce(true);
    await expect(controller.saveCurrentMapToProject(snapshot)).resolves.toEqual({ notice: "Saved Saved Map to project.", shouldRebuild: true });

    confirmSpy.mockReturnValueOnce(false);
    await expect(controller.deleteSelectedProjectMap(snapshot)).resolves.toEqual({ notice: "Project delete canceled.", shouldRebuild: false });
    confirmSpy.mockReturnValueOnce(true);
    await expect(controller.deleteSelectedProjectMap(snapshot)).resolves.toEqual({ notice: "Deleted Saved Map from project.", shouldRebuild: true });
  });

  it("reports unavailable project writes and invalid authored selections", async () => {
    const controller = new SetupController(new FakeProjectMapClient({ projectMaps: [], writable: false }));
    const snapshot = new RunController().getSnapshot();

    await controller.loadProjectAuthoredMapData();
    expect(controller.chooseSetupMode("authored", snapshot)).toBe(true);
    expect(controller.readCurrentSetupSelection()).toBeNull();
    expect(controller.getSetupValidationMessage()).toMatch(/No authored map is selected/);
    await expect(controller.saveCurrentMapToProject(snapshot)).resolves.toEqual({ notice: "Project save is available only through npm run dev.", shouldRebuild: false });
    await expect(controller.deleteSelectedProjectMap(snapshot)).resolves.toEqual({ notice: "Project delete is available only through npm run dev.", shouldRebuild: false });
  });

  it("covers locked setup actions, read-only project loads, and project write edge cases", async () => {
    const snapshot = new RunController().getSnapshot();
    const readOnlyController = new SetupController(new FakeProjectMapClient({ projectMaps: [playableLineMap()], writable: false }));
    await expect(readOnlyController.loadProjectAuthoredMapData()).resolves.toBe("Loaded project-authored maps. Save/delete requires npm run dev.");

    const noCatalogController = new SetupController(new FakeProjectMapClient({ projectMaps: null, writable: false }));
    await expect(noCatalogController.loadProjectAuthoredMapData()).resolves.toBeNull();

    const lockedController = new SetupController(new FakeProjectMapClient({ projectMaps: [playableLineMap()], writable: true }));
    const selection = lockedController.readCurrentSetupSelection();

    if (!selection) {
      throw new Error("Expected generated setup selection.");
    }

    lockedController.lockSelection(selection);
    expect(lockedController.cycleAuthoredMap(1, snapshot)).toBe(false);
    await expect(lockedController.copyCurrentMapJson(snapshot)).resolves.toEqual({ notice: null, shouldRebuild: false });
    expect(lockedController.importMapJson(snapshot)).toEqual({ notice: null, shouldRebuild: false });
    await expect(lockedController.saveCurrentMapToProject(snapshot)).resolves.toEqual({ notice: null, shouldRebuild: false });
    await expect(lockedController.deleteSelectedProjectMap(snapshot)).resolves.toEqual({ notice: null, shouldRebuild: false });
    await expect(lockedController.saveCurrentCampaignMap(snapshot, async () => playableLineMap())).resolves.toEqual({ notice: null, shouldRebuild: false });

    const emptyWritableController = new SetupController(new FakeProjectMapClient({ projectMaps: [], writable: true }));
    await emptyWritableController.loadProjectAuthoredMapData();
    expect(emptyWritableController.chooseSetupMode("authored", snapshot)).toBe(true);
    await expect(emptyWritableController.saveCurrentMapToProject(snapshot)).resolves.toEqual({ notice: "Choose Authored or Edit mode before saving a project map.", shouldRebuild: false });
    await expect(emptyWritableController.deleteSelectedProjectMap(snapshot)).resolves.toEqual({ notice: "Choose a project-authored map before deleting.", shouldRebuild: false });
    await expect(emptyWritableController.saveCurrentCampaignMap(snapshot, async () => playableLineMap())).resolves.toEqual({
      notice: "Choose a Campaign map before saving a Campaign level.",
      shouldRebuild: false
    });

    const conflictController = new SetupController(new AlwaysConflictProjectMapClient());
    await conflictController.loadProjectAuthoredMapData();
    expect(conflictController.chooseSetupMode("authored", snapshot)).toBe(true);
    vi.spyOn(window, "prompt").mockReturnValueOnce("Conflict Map");
    vi.spyOn(window, "confirm").mockReturnValueOnce(true);
    await expect(conflictController.saveCurrentMapToProject(snapshot)).resolves.toEqual({ notice: "Still conflicted.", shouldRebuild: false });

    const deleteController = new SetupController(new FakeProjectMapClient({ projectMaps: [playableLineMap()], writable: true }));
    await deleteController.loadProjectAuthoredMapData();
    expect(deleteController.chooseSetupMode("authored", snapshot)).toBe(true);
    vi.spyOn(window, "confirm").mockReturnValueOnce(true);
    await expect(deleteController.deleteSelectedProjectMap(snapshot)).resolves.toEqual({ notice: "Deleted Line Test from project.", shouldRebuild: true });
    expect(deleteController.getViewState(snapshot).setupMode).toBe("edit");
  });
});

describe("frontend test bridge", () => {
  beforeEach(() => {
    delete window.__EDHB_TEST__;
  });

  it("registers only when the explicit query flag is present", () => {
    const snapshot = new RunController().getSnapshot();
    const app = {
      readTestState: vi.fn(() => ({ snapshot, paused: false, gameSpeed: 1, selectedTileId: null, latestNotice: "Ready", setup: new SetupController().getViewState(snapshot) })),
      getTestTileScreenPoint: vi.fn(() => ({ x: 10, y: 20 }))
    };

    window.history.pushState({}, "", "/");
    registerFrontendTestBridge(app as never);
    expect(window.__EDHB_TEST__).toBeUndefined();

    window.history.pushState({}, "", "/?edhbTest=1");
    registerFrontendTestBridge(app as never);
    expect(window.__EDHB_TEST__?.readState().latestNotice).toBe("Ready");
    expect(window.__EDHB_TEST__?.getSnapshot().status).toBe("ready");
    expect(window.__EDHB_TEST__?.getTileScreenPoint("-1,0")).toEqual({ x: 10, y: 20 });
  });

  it("returns cloned state so page scripts cannot mutate the live test snapshot", () => {
    const snapshot = new RunController().getSnapshot();
    const app = {
      readTestState: vi.fn(() => ({ snapshot, paused: false, gameSpeed: 1, selectedTileId: null, latestNotice: "Ready", setup: new SetupController().getViewState(snapshot) })),
      getTestTileScreenPoint: vi.fn(() => ({ x: 10, y: 20 }))
    };

    window.history.pushState({}, "", "/?edhbTest=1");
    registerFrontendTestBridge(app as never);

    const stateClone = window.__EDHB_TEST__?.readState();
    const snapshotClone = window.__EDHB_TEST__?.getSnapshot();

    if (!stateClone || !snapshotClone) {
      throw new Error("Expected test bridge to be registered.");
    }

    stateClone.snapshot.status = "lost";
    stateClone.snapshot.towers.length = 7;
    snapshotClone.status = "won";

    expect(window.__EDHB_TEST__?.readState().snapshot.status).toBe("ready");
    expect(window.__EDHB_TEST__?.readState().snapshot.towers).toHaveLength(0);
    expect(window.__EDHB_TEST__?.getSnapshot().status).toBe("ready");
    expect(snapshot.status).toBe("ready");
    expect(snapshot.towers).toHaveLength(0);
  });
});

class FakeProjectMapClient extends ProjectMapClient {
  nextSaveConflict = false;
  private maps: AuthoredMapDefinition[];

  constructor(private readonly options: { projectMaps: AuthoredMapDefinition[] | null; writable: boolean }) {
    super();
    this.maps = [...(options.projectMaps ?? [])];
  }

  override async loadProjectAuthoredMaps(): Promise<readonly AuthoredMapDefinition[] | null> {
    return this.options.projectMaps;
  }

  override async loadProjectAuthoredMapCapabilities(): Promise<boolean> {
    return this.options.writable;
  }

  override async requestProjectAuthoredMapSave(name: string, definition: AuthoredMapDefinition, overwrite: boolean) {
    if (this.nextSaveConflict && !overwrite) {
      return { kind: "conflict" as const, message: "Map already exists." };
    }

    this.nextSaveConflict = false;
    const saved = { ...definition, id: name.toLowerCase().replace(/\s+/g, "-"), label: name };
    this.maps = [saved];
    return {
      kind: "saved" as const,
      response: {
        map: saved,
        entry: { id: saved.id, label: saved.label, file: `${saved.id}.json` },
        maps: [{ id: saved.id, label: saved.label, file: `${saved.id}.json` }]
      }
    };
  }

  override async deleteProjectAuthoredMap(id: string) {
    this.maps = this.maps.filter((map) => map.id !== id);
    return {
      deletedId: id,
      maps: this.maps.map((map) => ({ id: map.id, label: map.label, file: `${map.id}.json` }))
    };
  }
}

class AlwaysConflictProjectMapClient extends FakeProjectMapClient {
  constructor() {
    super({ projectMaps: [playableLineMap()], writable: true });
  }

  override async requestProjectAuthoredMapSave() {
    return { kind: "conflict" as const, message: "Still conflicted." };
  }
}

function mockFetchSequence(...responses: Response[]): void {
  vi.stubGlobal("fetch", vi.fn(async () => {
    const response = responses.shift();

    if (!response) {
      throw new Error("Unexpected fetch call.");
    }

    return response;
  }));
}

function responseJson(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

function playableLineMap(id = "line-test", label = "Line Test"): AuthoredMapDefinition {
  return {
    id,
    label,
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

function makePlacedTower(
  towerType: RunSnapshot["towers"][number]["towerType"],
  attackKind: RunSnapshot["towers"][number]["attackKind"],
  overrides: Partial<RunSnapshot["towers"][number]> = {}
): RunSnapshot["towers"][number] {
  return {
    id: `${towerType}-tower`,
    tileId: "-1,0",
    towerType,
    attackKind,
    level: 1,
    maxLevel: attackKind === "wall" ? 1 : 5,
    position: { x: 0, y: 0 },
    range: 120,
    damage: attackKind === "boost" || attackKind === "wall" ? null : 10,
    fireRate: attackKind === "boost" || attackKind === "wall" ? 0 : 1,
    effectiveFireRate: attackKind === "boost" || attackKind === "wall" ? 0 : 1,
    fireRateMultiplier: attackKind === "boost" ? 1.25 : null,
    projectileSpeed: attackKind === "bullet" || attackKind === "missile" ? 20 : null,
    projectileRadius: attackKind === "bullet" ? 2 : null,
    projectileMaxAge: attackKind === "bullet" || attackKind === "missile" ? 4 : null,
    projectileTurnRate: attackKind === "missile" ? 4 : null,
    beamWidth: attackKind === "laser" ? 4 : null,
    splashRadius: attackKind === "missile" ? 32 : null,
    upgradeCost: 15,
    canAffordUpgrade: true,
    sellRefund: 5,
    conversionOptions: [],
    nextUpgradePreview: {
      range: 130,
      damage: attackKind === "boost" ? null : 15,
      fireRate: attackKind === "boost" ? 0 : 1.2,
      effectiveFireRate: attackKind === "boost" ? 0 : 1.2,
      fireRateMultiplier: attackKind === "boost" ? 1.5 : null
    },
    targeting: attackKind === "boost" || attackKind === "wall" ? null : { mode: "farthestAlongPath" },
    ...overrides
  } as RunSnapshot["towers"][number];
}

function makeCommandShellRenderState(snapshot: RunSnapshot): CommandShellRenderState {
  return {
    snapshot,
    paused: false,
    gameSpeed: 1,
    soundMuted: false,
    selectedTile: undefined,
    selectedTower: snapshot.towerCatalog[0],
    placedTower: undefined,
    selectedTowerType: "basic",
    latestNotice: "Ready",
    setup: new SetupController().getViewState(snapshot)
  };
}
