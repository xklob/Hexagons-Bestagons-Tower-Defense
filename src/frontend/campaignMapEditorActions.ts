/**
 * Campaign map editor action bridge for the browser frontend.
 *
 * `FrontendGameApp` owns the setup hub and Campaign controller, but this helper
 * keeps the multi-step Campaign edit/save workflow out of the app coordinator:
 * load a level map into the setup editor, save edited drafts through the local
 * dev API, update notices, and request preview rebuilds.
 */

import type { RunSnapshot } from "../index.js";
import type { CampaignController } from "./campaignController.js";
import type { SetupController } from "./setupController.js";

interface CampaignMapEditorActionsDependencies {
  setupController: SetupController;
  campaignController: CampaignController;
  getSnapshot(): RunSnapshot;
  setNotice(notice: string): void;
  showEditorPanel(): void;
  rebuildSetupPreview(): void;
  render(): void;
}

/** Coordinates Campaign level maps with the existing setup editor. */
export class CampaignMapEditorActions {
  constructor(private readonly dependencies: CampaignMapEditorActionsDependencies) {}

  /** Opens one loaded Campaign level map in the normal setup editor. */
  editCampaignLevel(levelId: string): void {
    const editable = this.dependencies.campaignController.getEditableLevelMap(levelId);

    if (editable.kind === "blocked") {
      this.dependencies.setNotice(editable.notice);
      this.dependencies.render();
      return;
    }

    this.applySetupActionResult(
      this.dependencies.setupController.loadCampaignMapIntoEditor(editable, this.dependencies.getSnapshot())
    );
  }

  /** Saves the current Campaign-sourced editor draft through the Campaign controller. */
  async saveCurrentCampaignMap(): Promise<void> {
    this.applySetupActionResult(
      await this.dependencies.setupController.saveCurrentCampaignMap(
        this.dependencies.getSnapshot(),
        (levelId, definition) => this.dependencies.campaignController.saveCampaignLevelMap(levelId, definition)
      )
    );
  }

  /** Applies setup action effects and keeps the editor panel visible after rebuilds. */
  private applySetupActionResult(result: { notice: string | null; shouldRebuild: boolean }): void {
    if (result.shouldRebuild) {
      this.dependencies.showEditorPanel();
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
