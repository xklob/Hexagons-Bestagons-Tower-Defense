// @vitest-environment happy-dom

/**
 * DOM route coverage for the hybrid command shell.
 *
 * These tests instantiate the real command-shell renderer in a browser-like DOM
 * and click rendered buttons. They do not call setup-controller side effects or
 * backend commands through shortcuts; the goal is to prove every feasible
 * `button[data-action]` route is wired to the expected callback.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";
import { FIXED_DT, RunController, TOWER_TARGET_MODES } from "../src/index.js";
import type { AuthoredMapDefinition } from "../src/index.js";
import { CommandShell } from "../src/frontend/commandShell.js";
import { SetupController } from "../src/frontend/setupController.js";
import type { CommandShellCallbacks, CommandShellRenderState, SetupViewState } from "../src/frontend/types.js";

describe("command shell DOM routes", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("routes run controls, tower picker, and build actions", () => {
    const root = mountCommandShellDom();
    const callbacks = createCallbacks();
    const shell = new CommandShell(root, callbacks);
    const controller = new RunController();
    const selectedTile = findTile(controller, "-1,0");

    shell.render(makeRenderState(controller, selectedTile.id, "basic", {
      projectMapWriteAvailable: true,
      selectedAuthoredMap: playableLineMap(),
      selectedAuthoredMapSourceLabel: "Project map",
      authoredCatalogCount: 1
    }));

    click("button[data-action='reset']");
    click("button[data-action='sound']");
    click("button[data-action='speed'][data-speed='2']");
    click("button[data-action='tower'][data-tower-type='laser']");
    click("button[data-action='section'][data-section='build']");
    click("button[data-action='build']");

    expect(callbacks.resetRun).toHaveBeenCalledTimes(1);
    expect(callbacks.toggleSound).toHaveBeenCalledTimes(1);
    expect(callbacks.chooseGameSpeed).toHaveBeenCalledWith(2);
    expect(callbacks.chooseTowerType).toHaveBeenCalledWith("laser");
    expect(callbacks.buildSelectedTower).toHaveBeenCalledTimes(1);
    expect(document.querySelector("button[data-action='speed'][data-speed='1']")?.classList.contains("is-active")).toBe(true);
    expect(document.querySelector("button[data-action='setup-mode']")).toBeNull();

    shell.destroy();
  });

  it("renders tower cards with level-one tower drawings", () => {
    const root = mountCommandShellDom();
    const callbacks = createCallbacks();
    const shell = new CommandShell(root, callbacks);
    const controller = new RunController();

    shell.render(makeRenderState(controller, null, "basic"));

    expect(document.querySelectorAll(".tower-card svg.tower-glyph")).toHaveLength(5);
    expect(document.querySelector(".tower-glyph.basic .tower-glyph-level-node")).not.toBeNull();
    expect(document.querySelector(".tower-glyph.laser .tower-glyph-fang")).not.toBeNull();
    expect(document.querySelector(".tower-glyph.missile .tower-glyph-corner-shield")).not.toBeNull();
    expect(document.querySelector(".tower-glyph.boost .tower-glyph-corner-shield")).not.toBeNull();
    expect(document.querySelector(".tower-glyph.wall .tower-glyph-wall-mark")).not.toBeNull();

    shell.destroy();
  });

  it("renders terminal overlays and routes end-of-run actions", () => {
    const root = mountCommandShellDom();
    const callbacks = createCallbacks();
    const shell = new CommandShell(root, callbacks);
    const controller = new RunController();
    const renderState = makeRenderState(controller, null, "basic");

    shell.render({
      ...renderState,
      snapshot: { ...renderState.snapshot, status: "lost" }
    });
    expect(document.querySelector(".end-run-dialog")?.textContent).toContain("Run Failed");
    click("button[data-action='end-run-try-again']");
    expect(callbacks.retryRun).toHaveBeenCalledTimes(1);
    expect(document.querySelector(".end-run-dialog")).toBeNull();

    shell.render({
      ...renderState,
      snapshot: {
        ...renderState.snapshot,
        status: "won",
        campaign: { levelId: "campaign-level-01", levelNumber: 1, levelLabel: "Level 1", totalLevels: 20 }
      },
      campaign: makeCampaignView()
    });
    expect(document.querySelector(".end-run-dialog")?.textContent).toContain("Level 1 Complete");
    click("button[data-action='end-run-next-level']");
    expect(callbacks.startNextCampaignLevel).toHaveBeenCalledTimes(1);

    shell.render({
      ...renderState,
      snapshot: {
        ...renderState.snapshot,
        status: "lost",
        campaign: { levelId: "campaign-level-01", levelNumber: 1, levelLabel: "Level 1", totalLevels: 20 }
      },
      campaign: makeCampaignView()
    });
    click("button[data-action='end-run-level-select']");
    clickLoose(root, "end-run-main-menu");
    expect(callbacks.returnToCampaignLevelSelect).toHaveBeenCalledTimes(1);
    expect(callbacks.returnToMainMenu).toHaveBeenCalledTimes(1);

    shell.destroy();
  });

  it("routes terminal overlay actions from pointer activation", () => {
    const root = mountCommandShellDom();
    const callbacks = createCallbacks();
    const shell = new CommandShell(root, callbacks);
    const controller = new RunController();
    const renderState = makeRenderState(controller, null, "basic");

    shell.render({
      ...renderState,
      snapshot: { ...renderState.snapshot, status: "lost" }
    });
    pointerUp("button[data-action='end-run-try-again']");
    expect(callbacks.retryRun).toHaveBeenCalledTimes(1);

    shell.render({
      ...renderState,
      snapshot: {
        ...renderState.snapshot,
        status: "won",
        campaign: { levelId: "campaign-level-01", levelNumber: 1, levelLabel: "Level 1", totalLevels: 20 }
      },
      campaign: makeCampaignView()
    });
    pointerUp("button[data-action='end-run-next-level']");
    expect(callbacks.startNextCampaignLevel).toHaveBeenCalledTimes(1);

    shell.render({
      ...renderState,
      snapshot: {
        ...renderState.snapshot,
        status: "lost",
        campaign: { levelId: "campaign-level-02", levelNumber: 2, levelLabel: "Level 2", totalLevels: 20 }
      },
      campaign: makeCampaignView()
    });
    pointerUp("button[data-action='end-run-level-select']");
    expect(callbacks.returnToCampaignLevelSelect).toHaveBeenCalledTimes(1);

    shell.render({
      ...renderState,
      snapshot: {
        ...renderState.snapshot,
        status: "lost",
        campaign: { levelId: "campaign-level-02", levelNumber: 2, levelLabel: "Level 2", totalLevels: 20 }
      },
      campaign: makeCampaignView()
    });
    pointerUp("button[data-action='end-run-main-menu']");
    expect(callbacks.returnToMainMenu).toHaveBeenCalledTimes(1);

    shell.destroy();
  });

  it("ignores non-action terminal overlay pointer and click events", () => {
    const root = mountCommandShellDom();
    const callbacks = createCallbacks();
    const shell = new CommandShell(root, callbacks);
    const controller = new RunController();
    const renderState = makeRenderState(controller, null, "basic");

    shell.render({
      ...renderState,
      snapshot: { ...renderState.snapshot, status: "lost" }
    });
    const tryAgain = document.querySelector<HTMLButtonElement>("button[data-action='end-run-try-again']");

    if (!tryAgain) {
      throw new Error("Expected the terminal overlay to render Try Again.");
    }

    tryAgain.disabled = true;
    pointerUp("button[data-action='end-run-try-again']");
    dispatchOverlayEvent("pointerup");
    dispatchOverlayEvent("click");

    for (const callback of Object.values(callbacks)) {
      expect(callback).not.toHaveBeenCalled();
    }

    shell.destroy();
  });

  it("tracks terminal overlay hover state from pointer movement", () => {
    const root = mountCommandShellDom();
    const callbacks = createCallbacks();
    const shell = new CommandShell(root, callbacks);
    const controller = new RunController();
    const renderState = makeRenderState(controller, null, "basic");

    shell.render({
      ...renderState,
      snapshot: {
        ...renderState.snapshot,
        status: "lost",
        campaign: { levelId: "campaign-level-02", levelNumber: 2, levelLabel: "Level 2", totalLevels: 20 }
      },
      campaign: makeCampaignView()
    });
    pointerHover("button[data-action='end-run-level-select']", true);
    expect(document.querySelector("button[data-action='end-run-level-select']")?.classList.contains("is-hovered")).toBe(true);

    pointerHover("button[data-action='end-run-level-select']", false);
    expect(document.querySelector("button[data-action='end-run-level-select']")?.classList.contains("is-hovered")).toBe(false);

    shell.destroy();
  });

  it("keeps terminal overlay button nodes stable across unchanged renders", () => {
    const root = mountCommandShellDom();
    const callbacks = createCallbacks();
    const shell = new CommandShell(root, callbacks);
    const controller = new RunController();
    const renderState = makeRenderState(controller, null, "basic");
    const lostCampaignState = {
      ...renderState,
      snapshot: {
        ...renderState.snapshot,
        status: "lost" as const,
        campaign: { levelId: "campaign-level-02", levelNumber: 2, levelLabel: "Level 2", totalLevels: 20 }
      },
      campaign: makeCampaignView()
    };

    shell.render(lostCampaignState);
    const levelSelect = document.querySelector<HTMLButtonElement>("button[data-action='end-run-level-select']");
    pointerHover("button[data-action='end-run-level-select']", true);

    shell.render(lostCampaignState);
    const rerenderedLevelSelect = document.querySelector<HTMLButtonElement>("button[data-action='end-run-level-select']");

    expect(rerenderedLevelSelect).toBe(levelSelect);
    expect(rerenderedLevelSelect?.classList.contains("is-hovered")).toBe(true);

    shell.destroy();
  });

  it("routes pause only when enabled and ignores disabled buttons", () => {
    const root = mountCommandShellDom();
    const callbacks = createCallbacks();
    const shell = new CommandShell(root, callbacks);
    const readyRun = new RunController();

    shell.render(makeRenderState(readyRun, null, "basic"));
    const disabledPause = document.querySelector<HTMLButtonElement>("button[data-action='pause']");
    expect(disabledPause?.disabled).toBe(true);
    disabledPause?.click();
    expect(callbacks.togglePause).not.toHaveBeenCalled();

    readyRun.enqueueCommand({ type: "startRun", commandId: "run" });
    readyRun.tick(FIXED_DT);
    shell.render(makeRenderState(readyRun, null, "basic"));
    expect(activeDesktopSection()).toBe("build");
    expect(document.querySelector("button[data-action='section'][data-section='setup']")).toBeNull();
    click("button[data-action='pause']");
    expect(callbacks.togglePause).toHaveBeenCalledTimes(1);

    shell.destroy();
  });

  it("routes selected tower actions and target modes", () => {
    const root = mountCommandShellDom();
    const callbacks = createCallbacks();
    const shell = new CommandShell(root, callbacks);
    const controller = new RunController();
    const selectedTile = findTile(controller, "-1,0");

    controller.enqueueCommand({ type: "buildTower", tileId: selectedTile.id, towerType: "basic", commandId: "build" });
    controller.tick(FIXED_DT);
    shell.render(makeRenderState(controller, selectedTile.id, "basic"));

    click("button[data-action='section'][data-section='build']");
    click("button[data-action='upgrade']");
    click("button[data-action='sell']");
    click("button[data-action='section'][data-section='target']");
    for (const mode of TOWER_TARGET_MODES) {
      click(`button[data-action='target-mode'][data-target-mode='${mode}']`);
    }

    expect(callbacks.upgradeSelectedTower).toHaveBeenCalledTimes(1);
    expect(callbacks.sellSelectedTower).toHaveBeenCalledTimes(1);
    expect(callbacks.chooseTowerTargetMode).toHaveBeenCalledWith("weakest");
    expect(callbacks.chooseTowerTargetMode).toHaveBeenCalledWith("strongest");

    shell.destroy();
  });

  it("routes selected wall conversion actions", () => {
    const root = mountCommandShellDom();
    const callbacks = createCallbacks();
    const shell = new CommandShell(root, callbacks);
    const controller = new RunController();
    const selectedTile = findTile(controller, "-1,0");

    controller.enqueueCommand({ type: "buildTower", tileId: selectedTile.id, towerType: "wall", commandId: "wall" });
    controller.tick(FIXED_DT);
    shell.render(makeRenderState(controller, selectedTile.id, "wall"));

    click("button[data-action='section'][data-section='build']");
    click("button[data-action='convert-wall'][data-target-tower-type='basic']");
    click("button[data-action='convert-wall'][data-target-tower-type='boost']");

    expect(callbacks.convertSelectedWall).toHaveBeenCalledWith("basic");
    expect(callbacks.convertSelectedWall).toHaveBeenCalledWith("boost");

    shell.destroy();
  });

  it("updates mobile command sections through tab buttons", () => {
    const root = mountCommandShellDom();
    const callbacks = createCallbacks();
    const shell = new CommandShell(root, callbacks);
    const controller = new RunController();

    shell.render(makeRenderState(controller, null, "basic"));
    expect(activeDesktopSection()).toBe("build");
    expect(document.getElementById("mobile-command-panel")?.textContent).toContain("Construct Tower");

    (shell as unknown as { activeSection: string }).activeSection = "invalid";
    shell.render(makeRenderState(controller, null, "basic"));
    expect(activeDesktopSection()).toBe("build");

    click("button[data-action='section'][data-section='build']");
    expect(activeDesktopSection()).toBe("build");
    expect(document.getElementById("mobile-command-panel")?.textContent).toContain("Construct Tower");
    expect(document.querySelector("button[data-action='section'][data-section='setup']")).toBeNull();

    click("button[data-action='section'][data-section='target']");
    expect(activeDesktopSection()).toBe("target");
    expect(document.getElementById("mobile-command-panel")?.textContent).toContain("Modes");
    expect(document.getElementById("detail-rail")?.textContent).toContain("No Tower");

    click("button[data-action='section'][data-section='intel']");
    expect(activeDesktopSection()).toBe("intel");
    expect(document.getElementById("mobile-command-panel")?.textContent).toContain("Intel");
    expect(document.getElementById("detail-rail")?.textContent).toContain("Progress");

    shell.destroy();
  });

  it("combines campaign level and wave into the three mobile status chips", () => {
    const root = mountCommandShellDom();
    const callbacks = createCallbacks();
    const shell = new CommandShell(root, callbacks);
    const controller = new RunController();
    const renderState = makeRenderState(controller, null, "basic");

    shell.render({
      ...renderState,
      snapshot: {
        ...renderState.snapshot,
        campaign: { levelId: "campaign-level-01", levelNumber: 1, levelLabel: "Level 1", totalLevels: 20 }
      }
    });

    const chips = Array.from(document.querySelectorAll("#mobile-status-row span"), (chip) => chip.textContent ?? "");

    expect(chips).toHaveLength(3);
    expect(chips[0]).toContain("L1");
    expect(chips[0]).toContain("W");
    expect(chips[1]).toMatch(/^Money /);
    expect(chips[2]).toMatch(/^Lives /);

    shell.destroy();
  });

  it("ignores malformed delegated action metadata without calling callbacks", () => {
    const root = mountCommandShellDom();
    const callbacks = createCallbacks();
    const shell = new CommandShell(root, callbacks);
    const controller = new RunController();

    shell.render(makeRenderState(controller, null, "basic"));
    root.click();
    clickLoose(root, "section", { section: "bad" });
    clickLoose(root, "speed", { speed: "bad" });
    clickLoose(root, "tower", { towerType: "bad" });
    clickLoose(root, "target-mode", { targetMode: "bad" });
    clickLoose(root, "unknown");

    for (const callback of Object.values(callbacks)) {
      expect(callback).not.toHaveBeenCalled();
    }

    shell.destroy();
  });

  it("keeps rendered action coverage explicit", () => {
    const root = mountCommandShellDom();
    const callbacks = createCallbacks();
    const shell = new CommandShell(root, callbacks);
    const readyRun = new RunController();
    const towerRun = new RunController();
    const selectedTile = findTile(towerRun, "-1,0");

    towerRun.enqueueCommand({ type: "buildTower", tileId: selectedTile.id, towerType: "basic", commandId: "build" });
    towerRun.tick(FIXED_DT);
    shell.render(makeRenderState(readyRun, "-1,0", "basic", { projectMapWriteAvailable: true }));
    const readyActions = collectActions();
    click("button[data-action='section'][data-section='build']");
    const buildActions = collectActions();
    shell.render(makeRenderState(towerRun, selectedTile.id, "basic"));
    const towerActions = collectActions();
    click("button[data-action='section'][data-section='target']");
    const targetActions = collectActions();
    const wallRun = new RunController();
    wallRun.enqueueCommand({ type: "buildTower", tileId: selectedTile.id, towerType: "wall", commandId: "wall" });
    wallRun.tick(FIXED_DT);
    shell.render(makeRenderState(wallRun, selectedTile.id, "wall"));
    click("button[data-action='section'][data-section='build']");
    const wallActions = collectActions();

    expect(new Set([...readyActions, ...buildActions, ...towerActions, ...targetActions, ...wallActions])).toEqual(
      new Set([
        "build",
        "convert-wall",
        "pause",
        "reset",
        "section",
        "sell",
        "sound",
        "speed",
        "target-mode",
        "tower",
        "upgrade"
      ])
    );

    shell.destroy();
  });
});

function mountCommandShellDom(): HTMLElement {
  document.body.innerHTML = `
    <div id="edhb-shell">
      <header id="top-rail"></header>
      <div id="mobile-status-row"></div>
      <aside id="detail-rail"></aside>
      <footer id="build-tray"></footer>
      <section id="mobile-command-panel"></section>
      <nav id="mobile-tabs"></nav>
    </div>
  `;

  return document.getElementById("edhb-shell")!;
}

function createCallbacks(): CommandShellCallbacks {
  return {
    togglePause: vi.fn(),
    chooseGameSpeed: vi.fn(),
    toggleSound: vi.fn(),
    resetRun: vi.fn(),
    retryRun: vi.fn(),
    startNextCampaignLevel: vi.fn(),
    returnToCampaignLevelSelect: vi.fn(),
    returnToMainMenu: vi.fn(),
    buildSelectedTower: vi.fn(),
    upgradeSelectedTower: vi.fn(),
    sellSelectedTower: vi.fn(),
    convertSelectedWall: vi.fn(),
    chooseTowerTargetMode: vi.fn(),
    chooseTowerType: vi.fn()
  };
}

function makeCampaignView(): NonNullable<CommandShellRenderState["campaign"]> {
  return {
    loaded: true,
    notice: "Loaded campaign levels.",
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
  };
}

function makeRenderState(
  controller: RunController,
  selectedTileId: string | null,
  selectedTowerType: CommandShellRenderState["selectedTowerType"],
  setupOverrides: Partial<SetupViewState> = {}
): CommandShellRenderState {
  const snapshot = controller.getSnapshot();
  const selectedTile = selectedTileId ? snapshot.board.tiles.find((tile) => tile.id === selectedTileId) : undefined;
  const placedTower = selectedTileId ? snapshot.towers.find((tower) => tower.tileId === selectedTileId) : undefined;
  const selectedTower = snapshot.towerCatalog.find((tower) => tower.towerType === selectedTowerType);
  const baseSetup = new SetupController().getViewState(snapshot);

  return {
    snapshot,
    paused: false,
    gameSpeed: 1,
    soundMuted: false,
    selectedTile,
    selectedTower,
    placedTower,
    selectedTowerType,
    latestNotice: "Ready",
    setup: {
      ...baseSetup,
      ...setupOverrides
    }
  };
}

function findTile(controller: RunController, tileId: string): NonNullable<CommandShellRenderState["selectedTile"]> {
  const tile = controller.getSnapshot().board.tiles.find((candidate) => candidate.id === tileId);

  if (!tile) {
    throw new Error(`Expected default map to include tile ${tileId}.`);
  }

  return tile;
}

function click(selector: string): void {
  const button = document.querySelector<HTMLButtonElement>(selector);

  if (!button) {
    throw new Error(`Missing button for selector ${selector}.`);
  }

  button.click();
}

function pointerUp(selector: string): void {
  const button = document.querySelector<HTMLButtonElement>(selector);

  if (!button) {
    throw new Error(`Missing button for selector ${selector}.`);
  }

  button.dispatchEvent(new Event("pointerup", { bubbles: true, cancelable: true }));
}

function pointerHover(selector: string, hovered: boolean): void {
  const button = document.querySelector<HTMLButtonElement>(selector);

  if (!button) {
    throw new Error(`Missing button for selector ${selector}.`);
  }

  button.dispatchEvent(new Event(hovered ? "pointerover" : "pointerout", { bubbles: true, cancelable: true }));
}

function dispatchOverlayEvent(type: "click" | "pointerup"): void {
  const overlay = document.querySelector<HTMLElement>(".end-run-overlay");

  if (!overlay) {
    throw new Error("Missing terminal overlay.");
  }

  overlay.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }));
}

function clickLoose(root: HTMLElement, action: string, dataset: Record<string, string> = {}): void {
  const button = document.createElement("button");

  button.dataset.action = action;

  for (const [key, value] of Object.entries(dataset)) {
    button.dataset[key] = value;
  }

  root.append(button);
  button.click();
  button.remove();
}

function collectActions(): string[] {
  return [...document.querySelectorAll<HTMLButtonElement>("button[data-action]")]
    .map((button) => button.dataset.action ?? "")
    .filter(Boolean)
    .sort();
}

function activeDesktopSection(): string | undefined {
  return document.querySelector<HTMLButtonElement>("#detail-rail .sidebar-tabs button.is-active")?.dataset.section;
}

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
