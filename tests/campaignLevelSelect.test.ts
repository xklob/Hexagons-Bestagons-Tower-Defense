// @vitest-environment happy-dom

/**
 * DOM coverage for Campaign level-select rendering states.
 */

import { describe, expect, it } from "vitest";
import { createCampaignLevelSelectPanel } from "../src/frontend/campaignLevelSelect.js";
import type { CampaignViewState } from "../src/frontend/types.js";

describe("Campaign level select renderer", () => {
  it("renders the loading/unavailable state when campaign data is absent", () => {
    const panel = createCampaignLevelSelectPanel({
      loaded: false,
      notice: "Campaign unavailable.",
      progressLabel: "0/20 complete",
      levels: []
    });

    expect(panel.textContent).toContain("Campaign levels are loading.");
    expect(panel.textContent).toContain("Campaign levels are unavailable.");
    expect(panel.textContent).toContain("Campaign unavailable.");
  });

  it("renders levels without previews and keeps locked cards disabled", () => {
    const panel = createCampaignLevelSelectPanel(makeCampaignView());
    const levelOne = panel.querySelector<HTMLButtonElement>("button[data-action='campaign-level'][data-level-id='campaign-level-01']");
    const levelTwo = panel.querySelector<HTMLButtonElement>("button[data-action='campaign-level'][data-level-id='campaign-level-02']");
    const levelTwoEdit = panel.querySelector<HTMLButtonElement>("button[data-action='campaign-edit-level'][data-level-id='campaign-level-02']");

    expect(panel.querySelector(".campaign-level-grid")).not.toBeNull();
    expect(panel.querySelector(".setup-preview-map")).toBeNull();
    expect(levelOne?.disabled).toBe(false);
    expect(levelTwo?.disabled).toBe(true);
    expect(levelTwoEdit?.disabled).toBe(false);
    expect(panel.querySelector<HTMLElement>(".campaign-level-card.is-unlocked")?.getAttribute("aria-label")).toBe("Level 1: Unlocked");
    expect(panel.querySelector<HTMLElement>(".campaign-level-card.is-locked")?.getAttribute("aria-label")).toBe("Level 2: Locked");
  });
});

function makeCampaignView(): CampaignViewState {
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
        preview: null
      },
      {
        id: "campaign-level-02",
        levelNumber: 2,
        label: "Level 2",
        status: "locked",
        statusLabel: "Locked",
        canStart: false,
        preview: null
      }
    ]
  };
}
