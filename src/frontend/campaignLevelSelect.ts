/**
 * Campaign level-select DOM renderer helpers.
 *
 * `SetupHub` owns panel lifecycle and click routing. This module owns only the
 * repeated level-card structure so Campaign UI can grow without making the
 * main setup renderer harder to scan.
 */

import { createButton, createText, element } from "./commandShellElements.js";
import { createMapPreviewSvg } from "./mapPreview.js";
import type { CampaignLevelCardView, CampaignViewState } from "./types.js";

/** Creates the Campaign level-select panel shown from the setup hub. */
export function createCampaignLevelSelectPanel(campaign: CampaignViewState): HTMLElement {
  return element("div", "setup-menu-shell campaign-shell", [
    element("section", "setup-panel campaign-panel", [
      element("div", "campaign-panel-header", [
        element("div", "", [
          createText("span", "Campaign", "setup-panel-kicker"),
          createText("h1", "Campaign"),
          createText("p", campaign.loaded ? "Select an unlocked level to begin." : "Campaign levels are loading.", "setup-menu-subtitle")
        ]),
        element("div", "campaign-header-actions", [
          element("div", "campaign-progress", [createText("span", "Progress"), createText("strong", campaign.progressLabel)]),
          createButton("secondary-action campaign-back-button", "Back", "hub-panel", true, false, { panel: "menu" })
        ])
      ]),
      createCampaignContent(campaign),
      createText("p", campaign.notice ?? "", "setup-menu-notice")
    ])
  ]);
}

/** Creates either the loading state or the level grid. */
function createCampaignContent(campaign: CampaignViewState): HTMLElement {
  if (!campaign.loaded) {
    return element("div", "campaign-empty", [createText("p", "Campaign levels are unavailable.")]);
  }

  return element("div", "campaign-level-grid", campaign.levels.map((level) => createCampaignLevelCard(level)));
}

/** Creates one level card with preview, status, and disabled lock state. */
function createCampaignLevelCard(level: CampaignLevelCardView): HTMLElement {
  const className = `campaign-level-card is-${level.status}`;
  const preview = element("div", "campaign-level-preview", level.preview ? [createMapPreviewSvg(level.preview)] : []);
  const card = element("article", className, [
    element("div", "campaign-level-card-top", [
      createText("span", `Level ${level.levelNumber.toString().padStart(2, "0")}`),
      createText("strong", level.statusLabel)
    ]),
    preview,
    element("div", "campaign-level-card-bottom", [
      createText("strong", level.label),
      createText("span", level.canStart ? "Deploy" : "Complete prior level")
    ]),
    element("div", "campaign-level-actions", [
      createButton("primary-action campaign-level-start", "Start", "campaign-level", level.canStart, false, { levelId: level.id }),
      createButton("secondary-action campaign-level-edit", "Edit Map", "campaign-edit-level", true, false, { levelId: level.id })
    ])
  ]);

  card.setAttribute("aria-label", `${level.label}: ${level.statusLabel}`);
  return card;
}
