/**
 * Frontend setup-action bridge for generated, authored, and editor controls.
 *
 * `SetupController` owns setup state transitions. This bridge adapts those
 * transitions to app-level effects such as notices, preview rebuilds, and
 * redraws so `FrontendGameApp` can stay focused on run coordination.
 */

import type { RunSnapshot, Vec2 } from "../index.js";
import { findNearestHexCoordAtPoint, type BoardLayout } from "./lib.js";
import type { SetupController } from "./setupController.js";
import type { EditorTool, SetupMode } from "./types.js";

interface SetupAppActionsDependencies {
  setupController: SetupController;
  getSnapshot(): RunSnapshot;
  getLayout(): BoardLayout;
  setNotice(notice: string): void;
  rebuildSetupPreview(): void;
  render(): void;
}

/** Applies setup-controller results to the app coordinator. */
export class SetupAppActions {
  constructor(private readonly dependencies: SetupAppActionsDependencies) {}

  chooseMapShape(shape: Parameters<SetupController["chooseMapShape"]>[0]): void {
    if (this.dependencies.setupController.chooseMapShape(shape, this.dependencies.getSnapshot())) {
      this.dependencies.rebuildSetupPreview();
    }
  }

  changeSetupRadius(delta: number): void {
    if (this.dependencies.setupController.changeSetupRadius(delta, this.dependencies.getSnapshot())) {
      this.dependencies.rebuildSetupPreview();
    }
  }

  chooseSetupMode(mode: SetupMode): void {
    if (this.dependencies.setupController.chooseSetupMode(mode, this.dependencies.getSnapshot())) {
      this.dependencies.rebuildSetupPreview();
    }
  }

  cycleAuthoredMap(delta: number): void {
    if (this.dependencies.setupController.cycleAuthoredMap(delta, this.dependencies.getSnapshot())) {
      this.dependencies.rebuildSetupPreview();
    }
  }

  chooseEditorTool(tool: EditorTool): void {
    this.applySetupActionResult(this.dependencies.setupController.chooseEditorTool(tool, this.dependencies.getSnapshot()));
  }

  async copyCurrentMapJson(): Promise<void> {
    this.applySetupActionResult(await this.dependencies.setupController.copyCurrentMapJson(this.dependencies.getSnapshot()));
  }

  importMapJson(): void {
    this.applySetupActionResult(this.dependencies.setupController.importMapJson(this.dependencies.getSnapshot()));
  }

  async saveCurrentMapToProject(): Promise<void> {
    this.applySetupActionResult(await this.dependencies.setupController.saveCurrentMapToProject(this.dependencies.getSnapshot()));
  }

  async deleteSelectedProjectMap(): Promise<void> {
    this.applySetupActionResult(await this.dependencies.setupController.deleteSelectedProjectMap(this.dependencies.getSnapshot()));
  }

  /** Applies the active custom-map editor tool to the nearest hex under the pointer. */
  applyEditorToolAtPoint(point: Vec2): void {
    const snapshot = this.dependencies.getSnapshot();
    const coord = findNearestHexCoordAtPoint(point, this.dependencies.getLayout(), snapshot.board.tileRadius);
    this.applySetupActionResult(this.dependencies.setupController.applyEditorTool(coord));
  }

  private applySetupActionResult(result: { notice: string | null; shouldRebuild: boolean }): void {
    if (result.shouldRebuild) {
      this.dependencies.rebuildSetupPreview();

      if (result.notice) {
        this.dependencies.setNotice(result.notice);
        this.dependencies.render();
      }

      return;
    }

    if (result.notice) {
      this.dependencies.setNotice(result.notice);
    }

    this.dependencies.render();
  }
}
