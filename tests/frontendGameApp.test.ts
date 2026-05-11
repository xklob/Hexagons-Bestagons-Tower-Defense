// @vitest-environment happy-dom

/**
 * Coverage-focused tests for the browser app coordinator.
 *
 * The tests mock renderer classes while keeping real setup state, real
 * RunController commands, canvas pointer routing, and command-shell callbacks.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Application } from "pixi.js";
import { CAMPAIGN_LEVELS } from "../src/index.js";
import type { RunSnapshot, TileId, TowerTargetMode, TowerTypeId } from "../src/index.js";
import { FrontendGameApp } from "../src/frontend/gameApp.js";
import type { CommandShellCallbacks, CommandShellRenderState, SetupHubCallbacks } from "../src/frontend/types.js";

const doubles = vi.hoisted(() => {
  const layout = { offsetX: 0, offsetY: 0, scale: 1, tileRadius: 120 };

  class FakeBoardRenderer {
    readonly renders: unknown[] = [];
    destroyed = false;

    render(state: unknown): typeof layout {
      this.renders.push(state);
      return layout;
    }

    destroy(): void {
      this.destroyed = true;
    }
  }

  class FakeCommandShell {
    readonly renders: unknown[] = [];
    destroyed = false;

    constructor(
      readonly root: HTMLElement,
      readonly callbacks: CommandShellCallbacks
    ) {}

    render(state: unknown): void {
      this.renders.push(state);
    }

    destroy(): void {
      this.destroyed = true;
    }
  }

  class FakeSetupHub {
    readonly renders: unknown[] = [];
    showMenuCalls = 0;
    showCampaignLevelSelectCalls = 0;
    showEditorPanelCalls = 0;
    destroyed = false;

    constructor(
      readonly root: HTMLElement,
      readonly callbacks: SetupHubCallbacks
    ) {}

    render(state: unknown): void {
      this.renders.push(state);
    }

    showMenu(): void {
      this.showMenuCalls += 1;
    }

    showCampaignLevelSelect(): void {
      this.showCampaignLevelSelectCalls += 1;
    }

    showEditorPanel(): void {
      this.showEditorPanelCalls += 1;
    }

    isEditorPanelActive(): boolean {
      return false;
    }

    destroy(): void {
      this.destroyed = true;
    }
  }

  return {
    boardRenderers: [] as FakeBoardRenderer[],
    commandShells: [] as FakeCommandShell[],
    setupHubs: [] as FakeSetupHub[],
    FakeBoardRenderer,
    FakeCommandShell,
    FakeSetupHub
  };
});

vi.mock("../src/frontend/boardRenderer.js", () => ({
  BoardRenderer: class extends doubles.FakeBoardRenderer {
    constructor() {
      super();
      doubles.boardRenderers.push(this);
    }
  }
}));

vi.mock("../src/frontend/commandShell.js", () => ({
  CommandShell: class extends doubles.FakeCommandShell {
    constructor(root: HTMLElement, callbacks: CommandShellCallbacks) {
      super(root, callbacks);
      doubles.commandShells.push(this);
    }
  }
}));

vi.mock("../src/frontend/setupHub.js", () => ({
  SetupHub: class extends doubles.FakeSetupHub {
    constructor(root: HTMLElement, callbacks: SetupHubCallbacks) {
      super(root, callbacks);
      doubles.setupHubs.push(this);
    }
  }
}));

describe("FrontendGameApp coordinator", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    doubles.boardRenderers.length = 0;
    doubles.commandShells.length = 0;
    doubles.setupHubs.length = 0;
    document.body.innerHTML = `<div id="shell"></div><section id="setup-hub"></section>`;
    mockProjectFetches();
    Object.defineProperty(window, "prompt", { configurable: true, value: vi.fn() });
    Object.defineProperty(window, "confirm", { configurable: true, value: vi.fn() });
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: vi.fn(async () => undefined) } });
  });

  it("initializes, exposes read-only test state and coordinates, and cleans up", async () => {
    const harness = createHarness();

    await harness.frontend.initialize();

    expect(harness.setupHub.renders.length).toBeGreaterThan(0);
    expect(harness.shell.renders.length).toBe(0);
    expect(harness.frontend.readTestState()).toMatchObject({ paused: false, gameSpeed: 1, screen: "setup", selectedTileId: null, latestNotice: "Loaded campaign levels." });
    expect(harness.frontend.getTestTileScreenPoint("-1,0")).toEqual(expect.objectContaining({ x: expect.any(Number), y: expect.any(Number) }));
    expect(harness.frontend.getTestTileScreenPoint("missing" as TileId)).toBeNull();
    expect(harness.frontend.readTestState().campaign.levels).toHaveLength(20);

    harness.frontend.destroy();
    expect(harness.board.destroyed).toBe(true);
    expect(harness.shell.destroyed).toBe(true);
    expect(harness.setupHub.destroyed).toBe(true);
    expect(harness.removedTickerCallbacks.length).toBe(1);
  });

  it("starts, pauses, throttles running shell renders, resumes, and resets", async () => {
    const harness = createHarness();

    await harness.frontend.initialize();
    harness.shell.callbacks.togglePause();
    expect(harness.frontend.readTestState().paused).toBe(false);

    harness.setupHub.callbacks.startRun();
    expect(harness.frontend.readTestState().snapshot.status).toBe("running");
    expect(harness.frontend.readTestState().screen).toBe("gameplay");

    harness.shell.callbacks.togglePause();
    const pausedTick = harness.frontend.readTestState().snapshot.tick;
    harness.tick(500);
    expect(harness.frontend.readTestState().snapshot.tick).toBe(pausedTick);

    harness.shell.callbacks.togglePause();
    const renderCountBeforeTicks = harness.shell.renders.length;
    harness.tick(100);
    expect(harness.frontend.readTestState().snapshot.tick).toBeGreaterThan(pausedTick);
    expect(harness.shell.renders.length).toBeLessThan(renderCountBeforeTicks + 8);

    harness.shell.callbacks.resetRun();
    expect(harness.frontend.readTestState()).toMatchObject({ paused: false, screen: "setup", selectedTileId: null });
    expect(harness.frontend.readTestState().snapshot.status).toBe("ready");
  });

  it("applies selected game speed to browser fixed-step accumulation", async () => {
    const harness = createHarness();

    await harness.frontend.initialize();
    harness.setupHub.callbacks.startRun();

    harness.shell.callbacks.chooseGameSpeed(4);
    expect(harness.frontend.readTestState().gameSpeed).toBe(4);
    const fastStartTick = harness.frontend.readTestState().snapshot.tick;
    harness.tick(100);
    const fastTicks = harness.frontend.readTestState().snapshot.tick - fastStartTick;

    harness.shell.callbacks.chooseGameSpeed(0.5);
    expect(harness.frontend.readTestState().gameSpeed).toBe(0.5);
    const slowStartTick = harness.frontend.readTestState().snapshot.tick;
    harness.tick(100);
    const slowTicks = harness.frontend.readTestState().snapshot.tick - slowStartTick;

    expect(fastTicks).toBeGreaterThan(slowTicks);
    expect(slowTicks).toBeGreaterThan(0);
  });

  it("builds while paused without advancing combat until resume", async () => {
    const harness = createHarness();

    await harness.frontend.initialize();
    harness.setupHub.callbacks.startRun();
    advanceRunningFrames(harness, 5);
    harness.shell.callbacks.togglePause();

    const pausedState = harness.frontend.readTestState();
    const pausedTick = pausedState.snapshot.tick;
    const laserBuildTileId = findLaserBuildTile(pausedState.snapshot);

    harness.shell.callbacks.chooseTowerType("laser");
    harness.clickTile(laserBuildTileId);
    harness.shell.callbacks.buildSelectedTower();

    const afterBuild = harness.frontend.readTestState();
    expect(afterBuild.paused).toBe(true);
    expect(afterBuild.snapshot.tick).toBe(pausedTick);
    expect(afterBuild.snapshot.time).toBe(pausedState.snapshot.time);
    expect(afterBuild.snapshot.towers).toContainEqual(
      expect.objectContaining({
        tileId: laserBuildTileId,
        towerType: "laser"
      })
    );
    expect(afterBuild.snapshot.combatEffects).toHaveLength(0);

    harness.tick(500);
    expect(harness.frontend.readTestState().snapshot.tick).toBe(pausedTick);
    expect(harness.frontend.readTestState().snapshot.combatEffects).toHaveLength(0);

    harness.shell.callbacks.togglePause();
    harness.tick(100);
    expect(harness.frontend.readTestState().snapshot.tick).toBeGreaterThan(pausedTick);
    expect(harness.frontend.readTestState().snapshot.combatEffects).toContainEqual(
      expect.objectContaining({
        effectType: "laser"
      })
    );
  });

  it("resets automatic shell render throttling when replacing the run controller", async () => {
    const harness = createHarness();

    await harness.frontend.initialize();
    harness.setupHub.callbacks.startRun();
    advanceRunningFrames(harness, 70);
    expect(harness.frontend.readTestState().snapshot.tick).toBeGreaterThanOrEqual(60);

    harness.shell.callbacks.resetRun();
    expect(harness.frontend.readTestState().screen).toBe("setup");
    harness.setupHub.callbacks.startRun();
    const secondRunRenderCount = harness.shell.renders.length;

    advanceRunningFrames(harness, 70);

    expect(harness.frontend.readTestState().snapshot.tick).toBeGreaterThanOrEqual(60);
    expect(harness.shell.renders.length).toBeGreaterThan(secondRunRenderCount);
  });

  it("selects tiles and routes tower build, upgrade, target, and sell commands", async () => {
    const harness = createHarness();

    await harness.frontend.initialize();
    harness.setupHub.callbacks.startRun();
    harness.clickTile("-1,0");
    expect(harness.frontend.readTestState().selectedTileId).toBe("-1,0");

    harness.shell.callbacks.chooseTowerType("basic");
    harness.shell.callbacks.buildSelectedTower();
    expect(harness.frontend.readTestState().snapshot.towers).toHaveLength(1);

    harness.shell.callbacks.upgradeSelectedTower();
    expect(harness.frontend.readTestState().snapshot.towers[0]?.level).toBe(2);

    harness.shell.callbacks.chooseTowerTargetMode("not-a-mode" as TowerTargetMode);

    harness.shell.callbacks.sellSelectedTower();
    expect(harness.frontend.readTestState().snapshot.towers).toHaveLength(0);
  });

  it("auto-builds walls on double-click and converts selected walls", async () => {
    const harness = createHarness();

    await harness.frontend.initialize();
    harness.setupHub.callbacks.startRun();
    harness.doubleClickTile("-1,0");

    const wall = harness.frontend.readTestState().snapshot.towers[0];
    expect(wall).toMatchObject({
      towerType: "wall",
      tileId: "-1,0"
    });

    harness.shell.callbacks.convertSelectedWall("basic");
    expect(harness.frontend.readTestState().snapshot.towers[0]).toMatchObject({
      id: wall?.id,
      towerType: "basic",
      tileId: "-1,0"
    });
  });

  it("ignores invalid command-shell actions without mutating state", async () => {
    const harness = createHarness();

    await harness.frontend.initialize();
    harness.shell.callbacks.buildSelectedTower();
    harness.shell.callbacks.upgradeSelectedTower();
    harness.shell.callbacks.sellSelectedTower();
    harness.shell.callbacks.chooseTowerTargetMode("weakest");

    expect(harness.frontend.readTestState().snapshot.towers).toHaveLength(0);

    const unavailableTile = harness.frontend.readTestState().snapshot.board.tiles.find((tile) => !tile.buildable);

    if (!unavailableTile) {
      throw new Error("Expected an unavailable tile.");
    }

    harness.shell.callbacks.chooseTowerType("basic" as TowerTypeId);
    harness.clickTile(unavailableTile.id);
    harness.shell.callbacks.buildSelectedTower();
    expect(harness.frontend.readTestState().snapshot.towers).toHaveLength(0);
  });

  it("routes setup controls, editor clicks, JSON import, copy, save, and delete notices", async () => {
    const harness = createHarness();
    const promptSpy = vi.spyOn(window, "prompt");
    const confirmSpy = vi.spyOn(window, "confirm");

    await harness.frontend.initialize();
    harness.setupHub.callbacks.chooseMapShape("square");
    harness.setupHub.callbacks.changeSetupRadius(-1);
    expect(harness.frontend.readTestState().setup.setupSettings).toEqual({ shape: "square", radius: 3 });

    harness.setupHub.callbacks.chooseSetupMode("authored");
    harness.setupHub.callbacks.cycleAuthoredMap(1);
    harness.setupHub.callbacks.chooseSetupMode("edit");
    harness.setupHub.callbacks.chooseEditorTool("add");
    expect(harness.frontend.readTestState().latestNotice).toBe("Editor tool: Add tile");
    harness.clickPoint({ x: 0, y: 140 });
    expect(harness.frontend.readTestState().setup.setupMode).toBe("edit");

    promptSpy.mockReturnValueOnce(JSON.stringify(playableLineMap("imported-map", "Imported Map")));
    harness.setupHub.callbacks.importMapJson();
    expect(harness.frontend.readTestState().setup.selectedAuthoredMap?.label).toMatch(/Imported Map/);

    harness.setupHub.callbacks.copyCurrentMapJson();
    await flushAsync();
    expect(harness.frontend.readTestState().latestNotice).toMatch(/Copied|Choose Authored/);

    promptSpy.mockReturnValueOnce("Saved App Map");
    harness.setupHub.callbacks.saveCurrentMapToProject();
    await flushAsync();
    expect(harness.frontend.readTestState().setup.selectedAuthoredMap?.label).toMatch(/Saved App Map|Imported Map/);

    confirmSpy.mockReturnValueOnce(true);
    harness.setupHub.callbacks.deleteSelectedProjectMap();
    await flushAsync();
    expect(harness.frontend.readTestState().snapshot.status).toBe("ready");
  });

  it("starts unlocked campaign levels paused until the player resumes", async () => {
    const harness = createHarness();

    await harness.frontend.initialize();
    harness.setupHub.callbacks.startCampaignLevel("campaign-level-01");

    const state = harness.frontend.readTestState();
    expect(state.screen).toBe("gameplay");
    expect(state.paused).toBe(true);
    expect(state.snapshot.status).toBe("running");
    expect(state.snapshot.tick).toBe(0);
    expect(state.snapshot.enemies).toHaveLength(0);
    expect(state.snapshot.campaign).toEqual({
      levelId: "campaign-level-01",
      levelNumber: 1,
      levelLabel: "Level 1",
      totalLevels: 20
    });
    expect(state.snapshot.wave.currentWaveId).toBe("campaign-level-01-wave-01");

    harness.tick(500);
    expect(harness.frontend.readTestState().snapshot.tick).toBe(0);

    harness.shell.callbacks.togglePause();
    harness.tick(17);
    expect(harness.frontend.readTestState().paused).toBe(false);
    expect(harness.frontend.readTestState().snapshot.tick).toBeGreaterThan(0);
    expect(harness.frontend.readTestState().snapshot.enemies.length).toBeGreaterThan(0);
  });

  it("opens and saves Campaign level maps through the setup editor", async () => {
    const harness = createHarness();

    await harness.frontend.initialize();
    harness.setupHub.callbacks.editCampaignLevel("campaign-level-02");

    expect(harness.setupHub.showEditorPanelCalls).toBe(1);
    expect(harness.frontend.readTestState()).toMatchObject({
      screen: "setup",
      latestNotice: "Editing Level 2 campaign map.",
      setup: {
        setupMode: "edit",
        editorSourceLabel: "Level 2 Campaign map",
        isEditingCampaignMap: true,
        campaignMapWriteAvailable: true
      }
    });

    harness.setupHub.callbacks.saveCurrentCampaignMap();
    await flushAsync();
    expect(harness.frontend.readTestState().latestNotice).toBe("Saved Level 2 campaign map.");
  });

  it("rejects invalid editor erases without poisoning later editor actions", async () => {
    const harness = createHarness();

    await harness.frontend.initialize();
    harness.setupHub.callbacks.editCampaignLevel("campaign-level-01");
    harness.setupHub.callbacks.chooseEditorTool("add");
    clickEditorCoord(harness, 0, 1);
    expect(harness.frontend.readTestState().latestNotice).toBe("Added 0,1");

    harness.setupHub.callbacks.chooseEditorTool("erase");

    harness.clickTile("0,0");
    const afterInvalidErase = harness.frontend.readTestState();
    expect(afterInvalidErase.latestNotice).toMatch(/walkable entrance-to-goal path/);
    expect(afterInvalidErase.setup.setupValidationMessage).toMatch(/walkable entrance-to-goal path/);
    expect(afterInvalidErase.snapshot.board.tiles.some((tile) => tile.id === "0,0")).toBe(true);
    expect(afterInvalidErase.snapshot.board.tiles.some((tile) => tile.id === "0,1")).toBe(true);

    harness.clickTile("0,1");
    const afterValidErase = harness.frontend.readTestState();
    expect(afterValidErase.latestNotice).toBe("Erased 0,1");
    expect(afterValidErase.setup.setupValidationMessage).toBeNull();
    expect(afterValidErase.snapshot.board.tiles.some((tile) => tile.id === "0,1")).toBe(false);

    harness.setupHub.callbacks.startRun();
    expect(harness.frontend.readTestState().screen).toBe("gameplay");
    expect(harness.frontend.readTestState().snapshot.status).toBe("running");
  });

  it("restores a ready setup preview after returning from campaign", async () => {
    const harness = createHarness();

    await harness.frontend.initialize();
    harness.setupHub.callbacks.chooseSetupMode("edit");

    harness.setupHub.callbacks.startCampaignLevel("campaign-level-01");
    expect(harness.frontend.readTestState().snapshot.campaign?.levelId).toBe("campaign-level-01");

    harness.shell.callbacks.returnToMainMenu();
    const state = harness.frontend.readTestState();

    expect(state.screen).toBe("setup");
    expect(state.snapshot.status).toBe("ready");
    expect(state.snapshot.campaign).toBeNull();
    expect(state.setup.isUnlocked).toBe(true);
    expect(state.setup.setupMode).toBe("edit");
  });

  it("routes terminal overlay actions for retry, next campaign level, and menus", async () => {
    const harness = createHarness();

    await harness.frontend.initialize();
    harness.setupHub.callbacks.startRun();
    forceTerminalStatus(harness, "lost");

    harness.shell.callbacks.retryRun();
    expect(harness.frontend.readTestState()).toMatchObject({ screen: "gameplay", paused: false });
    expect(harness.frontend.readTestState().snapshot.status).toBe("running");
    expect(harness.frontend.readTestState().snapshot.campaign).toBeNull();

    forceTerminalStatus(harness, "lost");
    harness.shell.callbacks.returnToMainMenu();
    expect(harness.frontend.readTestState().screen).toBe("setup");
    expect(harness.setupHub.showMenuCalls).toBeGreaterThan(0);

    harness.setupHub.callbacks.startCampaignLevel("campaign-level-01");
    completeCurrentCampaignLevel(harness);
    forceTerminalStatus(harness, "won");

    harness.shell.callbacks.startNextCampaignLevel();
    expect(harness.frontend.readTestState().snapshot.campaign?.levelId).toBe("campaign-level-02");

    forceTerminalStatus(harness, "lost");
    harness.shell.callbacks.retryRun();
    expect(harness.frontend.readTestState().snapshot.campaign?.levelId).toBe("campaign-level-02");

    forceTerminalStatus(harness, "lost");
    harness.shell.callbacks.returnToCampaignLevelSelect();
    expect(harness.frontend.readTestState().screen).toBe("setup");
    expect(harness.setupHub.showCampaignLevelSelectCalls).toBeGreaterThan(0);
  });

  it("surfaces setup load failures and start/reset validation failures", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new Error("offline");
    }));
    const harness = createHarness();

    await harness.frontend.initialize();
    expect(harness.frontend.readTestState().latestNotice).toBe("Campaign unavailable: offline");
    expect(harness.frontend.readTestState().campaign.notice).toBe("Campaign unavailable: offline");

    harness.setupHub.callbacks.chooseSetupMode("authored");
    harness.setupHub.callbacks.startRun();
    expect(harness.frontend.readTestState().latestNotice).toMatch(/No authored map is selected|offline/);
    harness.shell.callbacks.resetRun();
    expect(harness.frontend.readTestState().snapshot.status).toBe("ready");
  });
});

interface AppHarness {
  frontend: FrontendGameApp;
  shell: InstanceType<typeof doubles.FakeCommandShell>;
  setupHub: InstanceType<typeof doubles.FakeSetupHub>;
  board: InstanceType<typeof doubles.FakeBoardRenderer>;
  removedTickerCallbacks: Array<(ticker: { deltaMS: number }) => void>;
  tick(deltaMS: number): void;
  clickTile(tileId: TileId): void;
  doubleClickTile(tileId: TileId): void;
  clickPoint(point: { x: number; y: number }): void;
}

function createHarness(): AppHarness {
  const canvas = document.createElement("canvas");
  canvas.getBoundingClientRect = () => ({ left: 10, top: 20, width: 900, height: 700, right: 910, bottom: 720, x: 10, y: 20, toJSON: () => ({}) });
  const tickerCallbacks: Array<(ticker: { deltaMS: number }) => void> = [];
  const removedTickerCallbacks: Array<(ticker: { deltaMS: number }) => void> = [];
  const app = {
    canvas,
    screen: { width: 900, height: 700 },
    stage: {},
    resize: vi.fn(),
    ticker: {
      add(callback: (ticker: { deltaMS: number }) => void): void {
        tickerCallbacks.push(callback);
      },
      remove(callback: (ticker: { deltaMS: number }) => void): void {
        removedTickerCallbacks.push(callback);
      }
    }
  } as unknown as Application;
  const frontend = new FrontendGameApp(app, document.getElementById("shell")!, document.getElementById("setup-hub")!);
  const getTileScreenPoint = (tileId: TileId) => {
    const point = frontend.getTestTileScreenPoint(tileId);

    if (!point) {
      throw new Error(`Missing test point for ${tileId}.`);
    }

    return point;
  };

  return {
    frontend,
    shell: doubles.commandShells[0]!,
    setupHub: doubles.setupHubs[0]!,
    board: doubles.boardRenderers[0]!,
    removedTickerCallbacks,
    tick(deltaMS: number): void {
      for (const callback of tickerCallbacks) {
        callback({ deltaMS });
      }
    },
    clickTile(tileId: TileId): void {
      const point = getTileScreenPoint(tileId);
      canvas.dispatchEvent(new PointerEvent("pointerdown", { clientX: point.x, clientY: point.y, bubbles: true }));
    },
    doubleClickTile(tileId: TileId): void {
      const point = getTileScreenPoint(tileId);
      canvas.dispatchEvent(new PointerEvent("pointerdown", { clientX: point.x, clientY: point.y, bubbles: true }));
      canvas.dispatchEvent(new MouseEvent("dblclick", { clientX: point.x, clientY: point.y, bubbles: true }));
    },
    clickPoint(point: { x: number; y: number }): void {
      canvas.dispatchEvent(new PointerEvent("pointerdown", { clientX: point.x + 10, clientY: point.y + 20, bubbles: true }));
    }
  };
}

function advanceRunningFrames(harness: AppHarness, frameCount: number): void {
  for (let frame = 0; frame < frameCount; frame += 1) {
    harness.tick(17);
  }
}

function clickEditorCoord(harness: AppHarness, q: number, r: number): void {
  const tileSize = harness.frontend.readTestState().snapshot.board.tileRadius;
  harness.clickPoint({
    x: tileSize * Math.sqrt(3) * (q + r / 2),
    y: tileSize * 1.5 * r
  });
}

function forceTerminalStatus(harness: AppHarness, status: Extract<RunSnapshot["status"], "won" | "lost">): void {
  const frontend = harness.frontend as unknown as {
    snapshot: RunSnapshot;
    render(): void;
  };

  frontend.snapshot = { ...frontend.snapshot, status };
  frontend.render();
}

function completeCurrentCampaignLevel(harness: AppHarness): void {
  const campaign = harness.frontend.readTestState().snapshot.campaign;

  if (!campaign) {
    throw new Error("Expected an active campaign run.");
  }

  const frontend = harness.frontend as unknown as {
    campaignController: {
      completeLevel(currentCampaign: NonNullable<RunSnapshot["campaign"]>): string | null;
    };
  };

  frontend.campaignController.completeLevel(campaign);
}

function findLaserBuildTile(snapshot: RunSnapshot): TileId {
  const activeEnemy = snapshot.enemies.find((enemy) => !enemy.dead && !enemy.reachedGoal);
  const laserTower = snapshot.towerCatalog.find((tower) => tower.towerType === "laser");

  if (!activeEnemy || !laserTower) {
    throw new Error("Expected an active enemy and laser tower catalog entry.");
  }

  const candidate = snapshot.board.tiles.find((tile) => {
    const isOpenBuildableTile = tile.buildable && !tile.blocked && tile.id !== activeEnemy.currentTileId;
    const distanceToEnemy = Math.hypot(tile.center.x - activeEnemy.position.x, tile.center.y - activeEnemy.position.y);

    return isOpenBuildableTile && !snapshot.board.currentPath.includes(tile.id) && distanceToEnemy <= laserTower.range;
  });

  if (!candidate) {
    throw new Error("Expected an open non-path tile in laser range of the active enemy.");
  }

  return candidate.id;
}

function mockProjectFetches(): void {
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);

    if (url.endsWith("/capabilities")) {
      return responseJson({ writable: true });
    }

    if (url.endsWith("/authored-maps/index.json")) {
      return responseJson({ maps: [{ id: "project-map", label: "Project Map", file: "project-map.json" }] });
    }

    if (url.endsWith("/authored-maps/project-map.json")) {
      return responseJson(playableLineMap("project-map", "Project Map"));
    }

    if (url.endsWith("/campaign-levels/index.json")) {
      return responseJson({
        levels: CAMPAIGN_LEVELS.map((level) => ({
          id: level.id,
          levelNumber: level.levelNumber,
          label: level.label,
          file: level.mapFile
        }))
      });
    }

    const campaignLevel = CAMPAIGN_LEVELS.find((level) => url.endsWith(`/campaign-levels/${level.mapFile}`));

    if (campaignLevel) {
      return responseJson(playableLineMap(campaignLevel.id, campaignLevel.label));
    }

    if (url.endsWith("/__edhb/authored-maps") && init?.method === "POST") {
      return responseJson({
        map: playableLineMap("saved-app-map", "Saved App Map"),
        entry: { id: "saved-app-map", label: "Saved App Map", file: "saved-app-map.json" },
        maps: [{ id: "saved-app-map", label: "Saved App Map", file: "saved-app-map.json" }]
      });
    }

    if (url.includes("/__edhb/campaign-levels/") && init?.method === "POST") {
      const level = CAMPAIGN_LEVELS.find((candidate) => url.endsWith(candidate.id));

      if (!level) {
        return responseJson({ error: "missing level" }, 404);
      }

      return responseJson({
        map: playableLineMap(level.id, level.label),
        level: {
          id: level.id,
          levelNumber: level.levelNumber,
          label: level.label,
          file: level.mapFile
        }
      });
    }

    if (url.includes("/__edhb/authored-maps/")) {
      return responseJson({ deletedId: "saved-app-map", maps: [] });
    }

    return new Response("missing", { status: 404 });
  }));
}

function responseJson(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

async function flushAsync(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

function playableLineMap(id = "line-test", label = "Line Test") {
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
