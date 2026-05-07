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

  it("routes run, setup, tower picker, build, and route-only project-map actions", () => {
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

    click("button[data-action='start']");
    click("button[data-action='reset']");
    click("button[data-action='tower'][data-tower-type='laser']");
    click("button[data-action='setup-mode'][data-setup-mode='authored']");
    click("button[data-action='setup-mode'][data-setup-mode='edit']");
    click("button[data-action='shape'][data-shape='square']");
    click("button[data-action='radius-minus']");
    click("button[data-action='radius-plus']");
    click("button[data-action='authored-prev']");
    click("button[data-action='authored-next']");
    click("button[data-action='editor-tool'][data-editor-tool='goal']");
    click("button[data-action='copy-json']");
    click("button[data-action='import-json']");
    click("button[data-action='save-map']");
    click("button[data-action='delete-map']");
    click("button[data-action='section'][data-section='build']");
    click("button[data-action='build']");

    expect(callbacks.startRun).toHaveBeenCalledTimes(1);
    expect(callbacks.resetRun).toHaveBeenCalledTimes(1);
    expect(callbacks.chooseTowerType).toHaveBeenCalledWith("laser");
    expect(callbacks.buildSelectedTower).toHaveBeenCalledTimes(1);
    expect(callbacks.chooseSetupMode).toHaveBeenCalledWith("authored");
    expect(callbacks.chooseSetupMode).toHaveBeenCalledWith("edit");
    expect(callbacks.chooseMapShape).toHaveBeenCalledWith("square");
    expect(callbacks.changeSetupRadius).toHaveBeenCalledWith(-1);
    expect(callbacks.changeSetupRadius).toHaveBeenCalledWith(1);
    expect(callbacks.cycleAuthoredMap).toHaveBeenCalledWith(-1);
    expect(callbacks.cycleAuthoredMap).toHaveBeenCalledWith(1);
    expect(callbacks.chooseEditorTool).toHaveBeenCalledWith("goal");
    expect(callbacks.copyCurrentMapJson).toHaveBeenCalledTimes(1);
    expect(callbacks.importMapJson).toHaveBeenCalledTimes(1);
    expect(callbacks.saveCurrentMapToProject).toHaveBeenCalledTimes(1);
    expect(callbacks.deleteSelectedProjectMap).toHaveBeenCalledTimes(1);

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
    const lockedSetupTab = document.querySelector<HTMLButtonElement>("button[data-action='section'][data-section='setup']");
    expect(lockedSetupTab?.disabled).toBe(true);
    lockedSetupTab?.click();
    expect(activeDesktopSection()).toBe("build");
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
    expect(activeDesktopSection()).toBe("setup");
    expect(document.getElementById("mobile-command-panel")?.textContent).toContain("Setup");

    click("button[data-action='section'][data-section='build']");
    expect(activeDesktopSection()).toBe("build");
    expect(document.getElementById("mobile-command-panel")?.textContent).toContain("Construct Tower");
    expect(document.querySelector("button[data-action='section'][data-section='tower']")).toBeNull();

    click("button[data-action='section'][data-section='target']");
    expect(activeDesktopSection()).toBe("target");
    expect(document.getElementById("mobile-command-panel")?.textContent).toContain("Modes");
    expect(document.getElementById("detail-rail")?.textContent).toContain("No Tower");

    click("button[data-action='section'][data-section='intel']");
    expect(activeDesktopSection()).toBe("intel");
    expect(document.getElementById("mobile-command-panel")?.textContent).toContain("Intel");
    expect(document.getElementById("detail-rail")?.textContent).toContain("Progress");

    click("button[data-action='section'][data-section='setup']");
    expect(activeDesktopSection()).toBe("setup");
    expect(document.getElementById("mobile-command-panel")?.textContent).toContain("Setup");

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
    clickLoose(root, "tower", { towerType: "bad" });
    clickLoose(root, "target-mode", { targetMode: "bad" });
    clickLoose(root, "setup-mode", { setupMode: "bad" });
    clickLoose(root, "shape", { shape: "bad" });
    clickLoose(root, "editor-tool", { editorTool: "bad" });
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
        "authored-next",
        "authored-prev",
        "build",
        "convert-wall",
        "copy-json",
        "delete-map",
        "editor-tool",
        "import-json",
        "pause",
        "radius-minus",
        "radius-plus",
        "reset",
        "save-map",
        "section",
        "sell",
        "setup-mode",
        "shape",
        "start",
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
    startRun: vi.fn(),
    togglePause: vi.fn(),
    resetRun: vi.fn(),
    buildSelectedTower: vi.fn(),
    upgradeSelectedTower: vi.fn(),
    sellSelectedTower: vi.fn(),
    convertSelectedWall: vi.fn(),
    chooseTowerTargetMode: vi.fn(),
    chooseTowerType: vi.fn(),
    chooseMapShape: vi.fn(),
    changeSetupRadius: vi.fn(),
    chooseSetupMode: vi.fn(),
    cycleAuthoredMap: vi.fn(),
    chooseEditorTool: vi.fn(),
    copyCurrentMapJson: vi.fn(),
    importMapJson: vi.fn(),
    saveCurrentMapToProject: vi.fn(),
    deleteSelectedProjectMap: vi.fn()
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
