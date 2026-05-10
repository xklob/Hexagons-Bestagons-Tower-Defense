/**
 * Main-menu setup hub for EDHB's browser frontend.
 *
 * `SetupHub` owns the DOM shown before gameplay starts: the simple centered
 * main menu, generated-map settings with a snapshot-backed map preview,
 * authored-map selection, editor entry, and setup utility actions. It routes
 * button intent back to `FrontendGameApp` and never creates gameplay commands
 * or mutates backend state directly.
 */

import type { BoardSnapshot } from "../index.js";
import { buildCommandShellViewModel } from "./commandShellState.js";
import { createCampaignLevelSelectPanel } from "./campaignLevelSelect.js";
import {
  EDITOR_TOOLS,
  MAP_SHAPES,
  createButton,
  createText,
  element,
  parseEditorTool,
  parseMapShape,
  parseSetupMode
} from "./commandShellElements.js";
import { createMapPreviewSvg, createPreviewLegend, createPreviewStat } from "./mapPreview.js";
import type { CampaignViewState, CommandShellRenderState, CommandShellViewModel, Renderer, SetupHubCallbacks } from "./types.js";

/** Secondary menu panels available from the simple first-screen menu. */
type SetupHubPanel = "menu" | "settings" | "authored" | "editor" | "campaign";

/** Renders the pre-run menu and setup panels outside the gameplay command shell. */
export class SetupHub implements Renderer<CommandShellRenderState> {
  private activePanel: SetupHubPanel = "menu";
  private latestState: CommandShellRenderState | null = null;
  private readonly handleClickBound = (event: MouseEvent) => this.handleClick(event);

  /** Creates the setup hub inside the existing root overlay element. */
  constructor(
    private readonly root: HTMLElement,
    private readonly callbacks: SetupHubCallbacks
  ) {
    this.root.addEventListener("click", this.handleClickBound);
  }

  /** Redraws the setup hub from the same snapshot-derived state as the command shell. */
  render(state: CommandShellRenderState): void {
    this.latestState = state;
    const viewModel = buildCommandShellViewModel(state);

    this.root.className = `setup-hub is-${this.activePanel}`;
    this.root.replaceChildren(this.createPanel(viewModel, state.snapshot.board));
  }

  /** Returns the hub to its first-screen menu before the next render. */
  showMenu(): void {
    this.showPanel("menu");
  }

  /** Shows the campaign level-select panel before the next setup render. */
  showCampaignLevelSelect(): void {
    this.showPanel("campaign");
  }

  /** Shows the editor panel before the next setup render. */
  showEditorPanel(): void {
    this.showPanel("editor");
  }

  /** Removes the delegated click listener. */
  destroy(): void {
    this.root.removeEventListener("click", this.handleClickBound);
  }

  isEditorPanelActive(): boolean {
    return this.activePanel === "editor";
  }

  /** Updates the active setup panel and redraws when setup state is available. */
  private showPanel(panel: SetupHubPanel): void {
    this.activePanel = panel;

    if (this.latestState) {
      this.render(this.latestState);
    }
  }

  /** Routes hub button clicks to local panel state or setup callbacks. */
  private handleClick(event: MouseEvent): void {
    const button = (event.target as Element | null)?.closest<HTMLButtonElement>("button[data-action]");

    if (!button || button.disabled) {
      return;
    }

    const action = button.dataset.action;

    if (action === "hub-panel") {
      this.openPanel(parseSetupHubPanel(button.dataset.panel));
      return;
    }

    if (action === "start") {
      this.callbacks.startRun();
      return;
    }

    if (action === "campaign-level") {
      const levelId = button.dataset.levelId;

      if (levelId) {
        this.callbacks.startCampaignLevel(levelId);
      }

      return;
    }

    if (action === "campaign-edit-level") {
      const levelId = button.dataset.levelId;

      if (levelId) {
        this.callbacks.editCampaignLevel(levelId);
      }

      return;
    }

    if (action === "setup-mode") {
      const mode = parseSetupMode(button.dataset.setupMode);

      if (mode) {
        this.callbacks.chooseSetupMode(mode);
      }

      return;
    }

    if (action === "shape") {
      const shape = parseMapShape(button.dataset.shape);

      if (shape) {
        this.callbacks.chooseMapShape(shape);
      }

      return;
    }

    if (action === "radius-minus" || action === "radius-plus") {
      this.callbacks.changeSetupRadius(action === "radius-minus" ? -1 : 1);
      return;
    }

    if (action === "authored-prev" || action === "authored-next") {
      this.callbacks.cycleAuthoredMap(action === "authored-prev" ? -1 : 1);
      return;
    }

    if (action === "editor-tool") {
      const tool = parseEditorTool(button.dataset.editorTool);

      if (tool) {
        this.callbacks.chooseEditorTool(tool);
      }

      return;
    }

    this.handleUtilityAction(action);
  }

  /** Routes JSON and local project-map utility buttons. */
  private handleUtilityAction(action: string | undefined): void {
    if (action === "copy-json") {
      this.callbacks.copyCurrentMapJson();
      return;
    }

    if (action === "import-json") {
      this.callbacks.importMapJson();
      return;
    }

    if (action === "save-map") {
      this.callbacks.saveCurrentMapToProject();
      return;
    }

    if (action === "save-campaign-map") {
      this.callbacks.saveCurrentCampaignMap();
      return;
    }

    if (action === "delete-map") {
      this.callbacks.deleteSelectedProjectMap();
    }
  }

  /** Changes the visible panel and switches setup mode when the panel implies one. */
  private openPanel(panel: SetupHubPanel | null): void {
    if (!panel) {
      return;
    }

    this.activePanel = panel;

    if (panel === "settings") {
      this.callbacks.chooseSetupMode("generated");
      return;
    }

    if (panel === "authored") {
      this.callbacks.chooseSetupMode("authored");
      return;
    }

    if (panel === "editor") {
      this.callbacks.chooseSetupMode("edit");
      return;
    }

    if (this.latestState) {
      this.render(this.latestState);
    }

    this.callbacks.refreshSetupLayout();
  }

  /** Creates the active menu or secondary setup panel. */
  private createPanel(viewModel: CommandShellViewModel, board: BoardSnapshot): HTMLElement {
    if (this.activePanel === "settings") {
      return this.createSettingsPanel(viewModel, board);
    }

    if (this.activePanel === "authored") {
      return this.createAuthoredPanel(viewModel);
    }

    if (this.activePanel === "editor") {
      return this.createEditorPanel(viewModel);
    }

    if (this.activePanel === "campaign") {
      return createCampaignLevelSelectPanel(this.latestState?.campaign ?? stateFallbackCampaign());
    }

    return this.createMainMenu(viewModel);
  }

  /** Creates the approved centered first-screen menu. */
  private createMainMenu(viewModel: CommandShellViewModel): HTMLElement {
    return element("div", "setup-menu-shell", [
      element("div", "setup-menu", [
        createText("h1", "HexagonsBestagons"),
        createText("p", "Tactical hex defense simulator", "setup-menu-subtitle"),
        element("div", "setup-menu-actions", [
          createMenuButton("Start Game", "start", "icon-play"),
          createMenuButton("Campaign", "hub-panel", "icon-map", { panel: "campaign" }),
          createMenuButton("New Game Settings", "hub-panel", "icon-settings", { panel: "settings" }),
          createMenuButton("Map Editor", "hub-panel", "icon-editor", { panel: "editor" }),
          createMenuButton("Authored Maps", "hub-panel", "icon-map", { panel: "authored" })
        ]),
        createText("p", viewModel.setup.validationMessage ?? viewModel.status.notice, "setup-menu-notice")
      ])
    ]);
  }

  /** Creates generated-map settings behind the main-menu settings button. */
  private createSettingsPanel(viewModel: CommandShellViewModel, board: BoardSnapshot): HTMLElement {
    return element("div", "setup-menu-shell setup-settings-shell", [
      element("section", "setup-panel setup-settings-panel", [
        createText("h1", "New Game Settings"),
        createText("p", "Choose the generated map used by Start Game.", "setup-menu-subtitle"),
        createText("span", "Generated map", "setup-panel-kicker"),
        element(
          "div",
          "segmented-control setup-panel-shapes",
          MAP_SHAPES.map((shape) =>
            createButton(viewModel.setup.shapeLabel.toLowerCase() === shape ? "is-active" : "", labelShape(shape), "shape", viewModel.setup.unlocked, false, {
              shape
            })
          )
        ),
        element("div", "setup-radius-control", [
          createButton("secondary-action", "- Radius", "radius-minus", viewModel.setup.unlocked),
          element("div", "setup-radius-value", [createText("span", "Radius"), createText("strong", viewModel.setup.radiusLabel)]),
          createButton("secondary-action", "+ Radius", "radius-plus", viewModel.setup.unlocked)
        ]),
        this.createPanelFooter("Start Game")
      ]),
      this.createGeneratedMapPreviewPanel(viewModel, board)
    ]);
  }

  /** Creates a same-sized preview card from the latest generated board snapshot. */
  private createGeneratedMapPreviewPanel(viewModel: CommandShellViewModel, board: BoardSnapshot): HTMLElement {
    const settings = board.mapSettings;

    return element("section", "setup-panel setup-map-preview-panel", [
      createText("span", "Live preview", "setup-panel-kicker"),
      createText("h1", "Map Preview"),
      createText("p", "Updates as generated settings change.", "setup-menu-subtitle"),
      element("div", "setup-map-preview-frame", [createMapPreviewSvg(board)]),
      createPreviewLegend(),
      element("div", "setup-preview-stats", [
        createPreviewStat("Shape", settings ? labelShape(settings.shape) : board.mapSource.label),
        createPreviewStat("Radius", settings?.radius.toString() ?? "-"),
        createPreviewStat("Tiles", board.tiles.length.toString()),
        createPreviewStat("Path", board.currentPath.length.toString())
      ])
    ]);
  }

  /** Creates authored-map selection and project/session JSON utilities. */
  private createAuthoredPanel(viewModel: CommandShellViewModel): HTMLElement {
    const setup = viewModel.setup;

    return this.createSecondaryPanel("Authored Maps", "Browse project maps or import a session map before starting.", [
      element("div", "setup-map-summary", [
        createText("span", "Selected map"),
        createText("strong", setup.authoredLabel),
        createText("span", "Source"),
        createText("strong", setup.authoredSourceLabel)
      ]),
      element("div", "setup-action-row", [
        createButton("secondary-action", "Prev Map", "authored-prev", setup.unlocked),
        createButton("secondary-action", "Next Map", "authored-next", setup.unlocked)
      ]),
      this.createJsonUtilityGrid(setup.projectWriteAvailable, setup.unlocked),
      this.createPanelFooter("Start Game")
    ]);
  }

  /** Creates the editor entry panel while keeping the Pixi board available for clicks. */
  private createEditorPanel(viewModel: CommandShellViewModel): HTMLElement {
    const setup = viewModel.setup;

    return this.createSecondaryPanel("Map Editor", "Choose a tool, then click the board preview to edit the map.", [
      element("div", "setup-map-summary", [
        createText("span", "Editor source"),
        createText("strong", setup.editorSourceLabel),
        createText("span", "Campaign save"),
        createText("strong", setup.isEditingCampaignMap ? (setup.campaignMapWriteAvailable ? "Local dev writable" : "Read only") : "Not a Campaign map")
      ]),
      element(
        "div",
        "segmented-control setup-editor-tools",
        EDITOR_TOOLS.map((tool) =>
          createButton(setup.activeEditorTool === tool ? "is-active" : "", labelEditorTool(tool), "editor-tool", setup.unlocked, false, { editorTool: tool })
        )
      ),
      ...(setup.validationMessage ? [createText("p", setup.validationMessage, "setup-menu-notice")] : []),
      this.createJsonUtilityGrid(
        setup.projectWriteAvailable,
        setup.unlocked,
        setup.isEditingCampaignMap,
        setup.campaignMapWriteAvailable,
        setup.projectWriteAvailable && !setup.isEditingCampaignMap
      ),
      this.createPanelFooter("Start Edited Map")
    ]);
  }

  /** Wraps secondary content in the same centered panel shell. */
  private createSecondaryPanel(title: string, description: string, children: Node[]): HTMLElement {
    return element("div", "setup-menu-shell", [
      element("section", "setup-panel", [
        createText("h1", title),
        createText("p", description, "setup-menu-subtitle"),
        ...children
      ])
    ]);
  }

  /** Creates utility actions shared by authored-map and editor panels. */
  private createJsonUtilityGrid(
    projectWriteAvailable: boolean,
    unlocked: boolean,
    includeCampaignSave = false,
    campaignMapWriteAvailable = false,
    projectDeleteAvailable = projectWriteAvailable
  ): HTMLElement {
    return element("div", "setup-utility-grid", [
      createButton("secondary-action", "Copy JSON", "copy-json", unlocked),
      createButton("secondary-action", "Import JSON", "import-json", unlocked),
      ...(includeCampaignSave ? [createButton("secondary-action", "Save Campaign", "save-campaign-map", unlocked && campaignMapWriteAvailable)] : []),
      createButton("secondary-action", "Save Project", "save-map", unlocked && projectWriteAvailable),
      createButton("danger-action", "Delete", "delete-map", unlocked && projectDeleteAvailable)
    ]);
  }

  /** Creates consistent secondary-panel footer actions. */
  private createPanelFooter(startLabel: string): HTMLElement {
    return element("div", "setup-panel-footer", [
      createButton("secondary-action", "Back", "hub-panel", true, false, { panel: "menu" }),
      createButton("primary-action", startLabel, "start")
    ]);
  }
}

/** Creates one of the large rectangular first-screen menu buttons. */
function createMenuButton(label: string, action: string, iconClass: string, data: Record<string, string> = {}): HTMLButtonElement {
  return createButton("setup-menu-button", label, action, true, false, data, [
    element("span", `setup-menu-icon ${iconClass}`),
    createText("strong", label)
  ]);
}

/** Parses a setup-hub panel id from delegated button metadata. */
function parseSetupHubPanel(value: string | undefined): SetupHubPanel | null {
  return value === "menu" || value === "settings" || value === "authored" || value === "editor" || value === "campaign" ? value : null;
}

/** Provides a defensive empty campaign state for unexpected early panel rendering. */
function stateFallbackCampaign(): CampaignViewState {
  return {
    levels: [],
    loaded: false,
    notice: "Campaign levels are unavailable.",
    progressLabel: "0/20 complete"
  };
}

/** Formats generated map shape labels. */
function labelShape(shape: string): string {
  return shape.charAt(0).toUpperCase() + shape.slice(1);
}

/** Formats editor tool labels for compact buttons. */
function labelEditorTool(tool: string): string {
  if (tool === "add") {
    return "Add";
  }
  if (tool === "erase") {
    return "Erase";
  }
  if (tool === "entrance") {
    return "Entrance";
  }
  if (tool === "goal") {
    return "Goal";
  }

  return "Buildable";
}
