// @vitest-environment happy-dom

/**
 * DOM route coverage for the pre-run setup hub.
 *
 * The setup hub is separate from the gameplay command shell. These tests click
 * its rendered buttons and prove setup/editor actions are routed through typed
 * callbacks without bypassing `FrontendGameApp`.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";
import { RunController, createGameState } from "../src/index.js";
import type { AuthoredMapDefinition } from "../src/index.js";
import { SetupHub } from "../src/frontend/setupHub.js";
import { SetupController } from "../src/frontend/setupController.js";
import type { CampaignViewState, CommandShellRenderState, SetupHubCallbacks, SetupViewState } from "../src/frontend/types.js";

describe("setup hub DOM routes", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("renders the approved main-menu buttons and routes panel entry", () => {
    const root = mountSetupHubDom();
    const callbacks = createCallbacks();
    const hub = new SetupHub(root, callbacks);
    const controller = new RunController();

    hub.render(makeRenderState(controller, { projectMapWriteAvailable: true, selectedAuthoredMap: playableLineMap() }));

    expect(hub.isEditorPanelActive()).toBe(false);
    expect(root.textContent).toContain("HexagonsBestagons");
    expect(root.textContent).toContain("Start Game");
    expect(root.textContent).toContain("Campaign");
    expect(root.textContent).toContain("New Game Settings");
    expect(root.textContent).toContain("Map Editor");
    expect(root.textContent).toContain("Authored Maps");

    click("button[data-action='start']");
    click("button[data-action='hub-panel'][data-panel='settings']");
    expect(callbacks.startRun).toHaveBeenCalledTimes(1);
    expect(callbacks.chooseSetupMode).toHaveBeenCalledWith("generated");

    hub.destroy();
  });

  it("renders campaign level select and routes unlocked level starts", () => {
    const root = mountSetupHubDom();
    const callbacks = createCallbacks();
    const hub = new SetupHub(root, callbacks);
    const controller = new RunController();
    const renderState = makeRenderState(controller);

    renderState.campaign = makeCampaignView(controller);
    hub.render(renderState);
    click("button[data-action='hub-panel'][data-panel='campaign']");
    hub.render(renderState);

    expect(root.textContent).toContain("Campaign");
    expect(root.textContent).toContain("Level 1");
    expect(root.textContent).toContain("Level 2");
    expect(root.querySelector(".campaign-panel-header button[data-action='hub-panel'][data-panel='menu']")?.textContent).toBe(
      "Back"
    );
    expect(root.querySelector(".campaign-panel > .setup-panel-footer")).toBeNull();
    expect(root.querySelectorAll("button[data-action='campaign-edit-level']")).toHaveLength(2);

    click("button[data-action='campaign-level'][data-level-id='campaign-level-01']");
    expect(callbacks.startCampaignLevel).toHaveBeenCalledWith("campaign-level-01");
    click("button[data-action='campaign-edit-level'][data-level-id='campaign-level-02']");
    expect(callbacks.editCampaignLevel).toHaveBeenCalledWith("campaign-level-02");

    const lockedButton = root.querySelector<HTMLButtonElement>("button[data-action='campaign-level'][data-level-id='campaign-level-02']");
    expect(lockedButton?.disabled).toBe(true);
    const lockedEditButton = root.querySelector<HTMLButtonElement>("button[data-action='campaign-edit-level'][data-level-id='campaign-level-02']");
    expect(lockedEditButton?.disabled).toBe(false);

    hub.destroy();
  });

  it("routes generated settings controls from the settings panel", () => {
    const root = mountSetupHubDom();
    const callbacks = createCallbacks();
    const hub = new SetupHub(root, callbacks);
    const controller = new RunController();

    hub.render(makeRenderState(controller));
    click("button[data-action='hub-panel'][data-panel='settings']");
    hub.render(makeRenderState(controller));

    const initialStats = root.querySelector(".setup-preview-stats");
    expect(root.textContent).toContain("Map Preview");
    expect(root.querySelector(".setup-map-preview-panel")).not.toBeNull();
    expect(root.querySelectorAll(".setup-preview-tile")).toHaveLength(controller.getSnapshot().board.tiles.length);
    expect(initialStats?.textContent).toContain("Spiral");
    expect(initialStats?.textContent).toContain("4");

    click("button[data-action='shape'][data-shape='square']");
    click("button[data-action='radius-minus']");
    click("button[data-action='radius-plus']");
    hub.render(makeRenderState(new RunController(createGameState({ shape: "square", radius: 2 }))));
    const updatedStats = root.querySelector(".setup-preview-stats");
    expect(updatedStats?.textContent).toContain("Square");
    expect(updatedStats?.textContent).toContain("2");
    click("button[data-action='hub-panel'][data-panel='menu']");

    expect(callbacks.refreshSetupLayout).toHaveBeenCalledTimes(1);
    expect(callbacks.chooseMapShape).toHaveBeenCalledWith("square");
    expect(callbacks.changeSetupRadius).toHaveBeenCalledWith(-1);
    expect(callbacks.changeSetupRadius).toHaveBeenCalledWith(1);
    expect(root.textContent).toContain("Start Game");

    hub.destroy();
  });

  it("renders an empty generated preview without throwing", () => {
    const root = mountSetupHubDom();
    const callbacks = createCallbacks();
    const hub = new SetupHub(root, callbacks);
    const controller = new RunController();
    const renderState = makeRenderState(controller);

    renderState.snapshot.board.tiles = [];
    renderState.snapshot.board.currentPath = [];
    hub.render(renderState);
    click("button[data-action='hub-panel'][data-panel='settings']");
    hub.render(renderState);

    expect(root.textContent).toContain("No map tiles");
    expect(root.querySelectorAll(".setup-preview-tile")).toHaveLength(0);

    hub.destroy();
  });

  it("routes authored-map and editor utility controls", () => {
    const root = mountSetupHubDom();
    const callbacks = createCallbacks();
    const hub = new SetupHub(root, callbacks);
    const controller = new RunController();
    const setupOverrides = {
      projectMapWriteAvailable: true,
      campaignMapWriteAvailable: true,
      selectedAuthoredMap: playableLineMap(),
      selectedAuthoredMapSourceLabel: "Project map",
      authoredCatalogCount: 1,
      editorSourceLabel: "Level 1 Campaign map",
      isEditingCampaignMap: true,
      setupValidationMessage: "Authored map must contain a walkable entrance-to-goal path."
    };

    hub.render(makeRenderState(controller, setupOverrides));
    click("button[data-action='hub-panel'][data-panel='authored']");
    hub.render(makeRenderState(controller, setupOverrides));
    click("button[data-action='authored-prev']");
    click("button[data-action='authored-next']");
    click("button[data-action='copy-json']");
    click("button[data-action='import-json']");
    click("button[data-action='save-map']");
    click("button[data-action='delete-map']");

    click("button[data-action='hub-panel'][data-panel='menu']");
    hub.render(makeRenderState(controller, setupOverrides));
    click("button[data-action='hub-panel'][data-panel='editor']");
    hub.render(makeRenderState(controller, { ...setupOverrides, setupValidationMessage: null }));
    expect(root.textContent).not.toContain("walkable entrance-to-goal path");
    hub.render(makeRenderState(controller, setupOverrides));
    expect(root.querySelector<HTMLButtonElement>("#setup-hub.is-editor button[data-action='delete-map']")?.disabled).toBe(true);
    expect(root.textContent).toContain("walkable entrance-to-goal path");
    click("button[data-action='save-campaign-map']");
    click("button[data-action='editor-tool'][data-editor-tool='goal']");

    expect(hub.isEditorPanelActive()).toBe(true);
    expect(callbacks.chooseSetupMode).toHaveBeenCalledWith("authored");
    expect(callbacks.chooseSetupMode).toHaveBeenCalledWith("edit");
    expect(callbacks.cycleAuthoredMap).toHaveBeenCalledWith(-1);
    expect(callbacks.cycleAuthoredMap).toHaveBeenCalledWith(1);
    expect(callbacks.copyCurrentMapJson).toHaveBeenCalledTimes(1);
    expect(callbacks.importMapJson).toHaveBeenCalledTimes(1);
    expect(callbacks.saveCurrentCampaignMap).toHaveBeenCalledTimes(1);
    expect(callbacks.saveCurrentMapToProject).toHaveBeenCalledTimes(1);
    expect(callbacks.deleteSelectedProjectMap).toHaveBeenCalledTimes(1);
    expect(callbacks.chooseEditorTool).toHaveBeenCalledWith("goal");

    hub.destroy();
  });

  it("ignores malformed delegated action metadata without calling callbacks", () => {
    const root = mountSetupHubDom();
    const callbacks = createCallbacks();
    const hub = new SetupHub(root, callbacks);
    const controller = new RunController();

    hub.render(makeRenderState(controller));
    root.click();
    clickLoose(root, "hub-panel", { panel: "bad" });
    clickLoose(root, "setup-mode", { setupMode: "bad" });
    clickLoose(root, "shape", { shape: "bad" });
    clickLoose(root, "editor-tool", { editorTool: "bad" });
    clickLoose(root, "unknown");

    for (const callback of Object.values(callbacks)) {
      expect(callback).not.toHaveBeenCalled();
    }

    hub.destroy();
  });
});

/** Creates the minimal DOM host used by `SetupHub`. */
function mountSetupHubDom(): HTMLElement {
  document.body.innerHTML = `<section id="setup-hub"></section>`;

  return document.getElementById("setup-hub")!;
}

/** Creates setup-hub callback spies. */
function createCallbacks(): SetupHubCallbacks {
  return {
    startRun: vi.fn(),
    startCampaignLevel: vi.fn(),
    editCampaignLevel: vi.fn(),
    chooseMapShape: vi.fn(),
    changeSetupRadius: vi.fn(),
    chooseSetupMode: vi.fn(),
    cycleAuthoredMap: vi.fn(),
    chooseEditorTool: vi.fn(),
    copyCurrentMapJson: vi.fn(),
    importMapJson: vi.fn(),
    saveCurrentCampaignMap: vi.fn(),
    saveCurrentMapToProject: vi.fn(),
    deleteSelectedProjectMap: vi.fn(),
    refreshSetupLayout: vi.fn()
  };
}

/** Builds a render state from a real snapshot plus optional setup overrides. */
function makeRenderState(controller: RunController, setupOverrides: Partial<SetupViewState> = {}): CommandShellRenderState {
  const snapshot = controller.getSnapshot();
  const selectedTower = snapshot.towerCatalog.find((tower) => tower.towerType === "basic");
  const baseSetup = new SetupController().getViewState(snapshot);

  return {
    snapshot,
    paused: false,
    gameSpeed: 1,
    soundMuted: false,
    selectedTile: undefined,
    selectedTower,
    placedTower: undefined,
    selectedTowerType: "basic",
    latestNotice: "Ready",
    setup: {
      ...baseSetup,
      ...setupOverrides
    }
  };
}

/** Clicks a required button selector. */
function click(selector: string): void {
  const button = document.querySelector<HTMLButtonElement>(selector);

  if (!button) {
    throw new Error(`Missing button for selector ${selector}.`);
  }

  button.click();
}

/** Appends and clicks an ad hoc malformed delegated button. */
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

/** Creates a small valid authored map for setup labels. */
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

/** Creates a small campaign view for setup-hub rendering tests. */
function makeCampaignView(controller: RunController): CampaignViewState {
  const preview = controller.getSnapshot().board;

  return {
    loaded: true,
    notice: "Loaded campaign levels.",
    progressLabel: "0/20 complete",
    levels: [
      {
        id: "campaign-level-01",
        levelNumber: 1,
        label: "Level 1",
        status: "unlocked",
        statusLabel: "Unlocked",
        canStart: true,
        preview
      },
      {
        id: "campaign-level-02",
        levelNumber: 2,
        label: "Level 2",
        status: "locked",
        statusLabel: "Locked",
        canStart: false,
        preview
      }
    ]
  };
}
