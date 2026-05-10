/**
 * Tests for the setup-action adapter between FrontendGameApp and SetupController.
 *
 * These keep branch coverage on the small adapter honest without reaching into
 * the full browser coordinator.
 */

import { describe, expect, it, vi } from "vitest";
import type { RunSnapshot } from "../src/index.js";
import { RunController } from "../src/index.js";
import { SetupAppActions } from "../src/frontend/setupAppActions.js";
import type { BoardLayout } from "../src/frontend/lib.js";
import type { SetupController } from "../src/frontend/setupController.js";

describe("SetupAppActions", () => {
  it("rebuilds only when setup selectors report a change", () => {
    const harness = createHarness();

    harness.controller.chooseMapShape.mockReturnValueOnce(false).mockReturnValueOnce(true);
    harness.actions.chooseMapShape("square");
    harness.actions.chooseMapShape("hexagon");

    expect(harness.rebuildSetupPreview).toHaveBeenCalledTimes(1);
    expect(harness.render).not.toHaveBeenCalled();
  });

  it("applies setup action results to notices, redraws, and rebuilds", async () => {
    const harness = createHarness();

    harness.controller.chooseEditorTool.mockReturnValueOnce({ notice: "Editor tool: Goal", shouldRebuild: false });
    harness.actions.chooseEditorTool("goal");
    expect(harness.setNotice).toHaveBeenCalledWith("Editor tool: Goal");
    expect(harness.render).toHaveBeenCalledTimes(1);

    harness.controller.importMapJson.mockReturnValueOnce({ notice: null, shouldRebuild: true });
    harness.actions.importMapJson();
    expect(harness.rebuildSetupPreview).toHaveBeenCalledTimes(1);

    harness.controller.copyCurrentMapJson.mockResolvedValueOnce({ notice: "Copied map JSON.", shouldRebuild: false });
    await harness.actions.copyCurrentMapJson();
    expect(harness.setNotice).toHaveBeenCalledWith("Copied map JSON.");

    harness.controller.saveCurrentMapToProject.mockResolvedValueOnce({ notice: "Saved map.", shouldRebuild: true });
    await harness.actions.saveCurrentMapToProject();
    expect(harness.rebuildSetupPreview).toHaveBeenCalledTimes(2);
    expect(harness.setNotice).toHaveBeenCalledWith("Saved map.");
    expect(harness.render).toHaveBeenCalledTimes(3);

    harness.controller.deleteSelectedProjectMap.mockResolvedValueOnce({ notice: null, shouldRebuild: false });
    await harness.actions.deleteSelectedProjectMap();
    expect(harness.render).toHaveBeenCalledTimes(4);
  });

  it("routes radius, mode, authored cycling, and editor pointer tools", () => {
    const harness = createHarness();

    harness.controller.changeSetupRadius.mockReturnValueOnce(true);
    harness.controller.chooseSetupMode.mockReturnValueOnce(true);
    harness.controller.cycleAuthoredMap.mockReturnValueOnce(true);
    harness.controller.applyEditorTool.mockReturnValueOnce({ notice: "Editor tool applied.", shouldRebuild: false });

    harness.actions.changeSetupRadius(1);
    harness.actions.chooseSetupMode("authored");
    harness.actions.cycleAuthoredMap(-1);
    harness.actions.applyEditorToolAtPoint({ x: 0, y: 0 });

    expect(harness.rebuildSetupPreview).toHaveBeenCalledTimes(3);
    expect(harness.controller.applyEditorTool).toHaveBeenCalledWith(expect.objectContaining({ q: expect.any(Number), r: expect.any(Number) }));
    expect(harness.setNotice).toHaveBeenCalledWith("Editor tool applied.");
  });
});

interface SetupAppActionsHarness {
  actions: SetupAppActions;
  controller: MockSetupController;
  setNotice: ReturnType<typeof vi.fn>;
  rebuildSetupPreview: ReturnType<typeof vi.fn>;
  render: ReturnType<typeof vi.fn>;
}

type MockSetupController = {
  chooseMapShape: ReturnType<typeof vi.fn>;
  changeSetupRadius: ReturnType<typeof vi.fn>;
  chooseSetupMode: ReturnType<typeof vi.fn>;
  cycleAuthoredMap: ReturnType<typeof vi.fn>;
  chooseEditorTool: ReturnType<typeof vi.fn>;
  copyCurrentMapJson: ReturnType<typeof vi.fn>;
  importMapJson: ReturnType<typeof vi.fn>;
  saveCurrentMapToProject: ReturnType<typeof vi.fn>;
  deleteSelectedProjectMap: ReturnType<typeof vi.fn>;
  applyEditorTool: ReturnType<typeof vi.fn>;
};

function createHarness(): SetupAppActionsHarness {
  const controller = createMockSetupController();
  const snapshot = new RunController().getSnapshot();
  const layout: BoardLayout = { offsetX: 0, offsetY: 0, scale: 1, tileRadius: snapshot.board.tileRadius };
  const setNotice = vi.fn();
  const rebuildSetupPreview = vi.fn();
  const render = vi.fn();

  return {
    actions: new SetupAppActions({
      setupController: controller as unknown as SetupController,
      getSnapshot: (): RunSnapshot => snapshot,
      getLayout: (): BoardLayout => layout,
      setNotice,
      rebuildSetupPreview,
      render
    }),
    controller,
    setNotice,
    rebuildSetupPreview,
    render
  };
}

function createMockSetupController(): MockSetupController {
  return {
    chooseMapShape: vi.fn(() => false),
    changeSetupRadius: vi.fn(() => false),
    chooseSetupMode: vi.fn(() => false),
    cycleAuthoredMap: vi.fn(() => false),
    chooseEditorTool: vi.fn(() => ({ notice: null, shouldRebuild: false })),
    copyCurrentMapJson: vi.fn(async () => ({ notice: null, shouldRebuild: false })),
    importMapJson: vi.fn(() => ({ notice: null, shouldRebuild: false })),
    saveCurrentMapToProject: vi.fn(async () => ({ notice: null, shouldRebuild: false })),
    deleteSelectedProjectMap: vi.fn(async () => ({ notice: null, shouldRebuild: false })),
    applyEditorTool: vi.fn(() => ({ notice: null, shouldRebuild: false }))
  };
}
