/**
 * Tests for the Campaign map editor action bridge.
 *
 * The bridge owns the app-level effects around Campaign edit/save actions, so
 * these tests keep notice, render, and preview-rebuild behavior explicit.
 */

import { describe, expect, it, vi } from "vitest";
import { RunController, validateAuthoredMapDefinition, type AuthoredMapDefinition, type RunSnapshot } from "../src/index.js";
import { CampaignMapEditorActions } from "../src/frontend/campaignMapEditorActions.js";
import type { CampaignController } from "../src/frontend/campaignController.js";
import type { SetupController } from "../src/frontend/setupController.js";

describe("CampaignMapEditorActions", () => {
  it("reports blocked Campaign edit requests without touching the editor", () => {
    const harness = createHarness();

    harness.campaignController.getEditableLevelMap.mockReturnValueOnce({ kind: "blocked", notice: "Campaign level is unavailable." });
    harness.actions.editCampaignLevel("missing-level");

    expect(harness.setNotice).toHaveBeenCalledWith("Campaign level is unavailable.");
    expect(harness.render).toHaveBeenCalledTimes(1);
    expect(harness.setupController.loadCampaignMapIntoEditor).not.toHaveBeenCalled();
    expect(harness.rebuildSetupPreview).not.toHaveBeenCalled();
  });

  it("opens editable Campaign maps and preserves the editor panel after preview rebuilds", () => {
    const harness = createHarness();
    const editable = {
      kind: "editable" as const,
      levelId: "campaign-level-01",
      label: "Level 1",
      map: lineMap(),
      writeAvailable: true
    };

    harness.campaignController.getEditableLevelMap.mockReturnValueOnce(editable);
    harness.setupController.loadCampaignMapIntoEditor.mockReturnValueOnce({
      notice: "Editing Level 1 campaign map.",
      shouldRebuild: true
    });

    harness.actions.editCampaignLevel("campaign-level-01");

    expect(harness.setupController.loadCampaignMapIntoEditor).toHaveBeenCalledWith(editable, harness.snapshot);
    expect(harness.showEditorPanel).toHaveBeenCalledTimes(1);
    expect(harness.rebuildSetupPreview).toHaveBeenCalledTimes(1);
    expect(harness.setNotice).toHaveBeenCalledWith("Editing Level 1 campaign map.");
    expect(harness.render).toHaveBeenCalledTimes(1);
  });

  it("saves Campaign drafts through the Campaign controller callback", async () => {
    const harness = createHarness();
    const map = lineMap();

    harness.setupController.saveCurrentCampaignMap.mockImplementationOnce(async (_snapshot, saveCampaignMap) => {
      await saveCampaignMap("campaign-level-01", map);

      return {
        notice: null,
        shouldRebuild: true
      };
    });

    await harness.actions.saveCurrentCampaignMap();

    expect(harness.campaignController.saveCampaignLevelMap).toHaveBeenCalledWith("campaign-level-01", map);
    expect(harness.showEditorPanel).toHaveBeenCalledTimes(1);
    expect(harness.rebuildSetupPreview).toHaveBeenCalledTimes(1);
    expect(harness.render).not.toHaveBeenCalled();
  });

  it("renders non-rebuild save notices", async () => {
    const harness = createHarness();

    harness.setupController.saveCurrentCampaignMap.mockResolvedValueOnce({
      notice: "Campaign map save is available only through npm run dev.",
      shouldRebuild: false
    });

    await harness.actions.saveCurrentCampaignMap();

    expect(harness.setNotice).toHaveBeenCalledWith("Campaign map save is available only through npm run dev.");
    expect(harness.render).toHaveBeenCalledTimes(1);
    expect(harness.showEditorPanel).not.toHaveBeenCalled();
    expect(harness.rebuildSetupPreview).not.toHaveBeenCalled();
  });
});

interface CampaignMapEditorHarness {
  actions: CampaignMapEditorActions;
  campaignController: MockCampaignController;
  setupController: MockSetupController;
  snapshot: RunSnapshot;
  setNotice: ReturnType<typeof vi.fn>;
  showEditorPanel: ReturnType<typeof vi.fn>;
  rebuildSetupPreview: ReturnType<typeof vi.fn>;
  render: ReturnType<typeof vi.fn>;
}

type MockCampaignController = {
  getEditableLevelMap: ReturnType<typeof vi.fn>;
  saveCampaignLevelMap: ReturnType<typeof vi.fn>;
};

type MockSetupController = {
  loadCampaignMapIntoEditor: ReturnType<typeof vi.fn>;
  saveCurrentCampaignMap: ReturnType<typeof vi.fn>;
};

function createHarness(): CampaignMapEditorHarness {
  const snapshot = new RunController().getSnapshot();
  const setupController: MockSetupController = {
    loadCampaignMapIntoEditor: vi.fn(() => ({ notice: null, shouldRebuild: false })),
    saveCurrentCampaignMap: vi.fn(async () => ({ notice: null, shouldRebuild: false }))
  };
  const campaignController: MockCampaignController = {
    getEditableLevelMap: vi.fn(() => ({ kind: "blocked", notice: "blocked" })),
    saveCampaignLevelMap: vi.fn(async (_levelId: string, map: AuthoredMapDefinition) => map)
  };
  const setNotice = vi.fn();
  const showEditorPanel = vi.fn();
  const rebuildSetupPreview = vi.fn();
  const render = vi.fn();

  return {
    actions: new CampaignMapEditorActions({
      setupController: setupController as unknown as SetupController,
      campaignController: campaignController as unknown as CampaignController,
      getSnapshot: () => snapshot,
      setNotice,
      showEditorPanel,
      rebuildSetupPreview,
      render
    }),
    campaignController,
    setupController,
    snapshot,
    setNotice,
    showEditorPanel,
    rebuildSetupPreview,
    render
  };
}

function lineMap(): AuthoredMapDefinition {
  return validateAuthoredMapDefinition({
    id: "campaign-level-01",
    label: "Level 1",
    entrance: { q: -2, r: 0 },
    goal: { q: 2, r: 0 },
    tiles: [{ q: -2, r: 0 }, { q: -1, r: 0 }, { q: 0, r: 0 }, { q: 1, r: 0 }, { q: 2, r: 0 }]
  });
}
