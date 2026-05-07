/**
 * DOM renderer for the hybrid command shell.
 *
 * `CommandShell` owns browser elements outside the Pixi battlefield canvas. It
 * redraws from presentation-ready view models and routes button intent back to
 * `FrontendGameApp` through typed callbacks. It does not read backend state or
 * build gameplay commands directly.
 */

import { buildCommandShellViewModel } from "./commandShellState.js";
import {
  COMMAND_SHELL_SECTIONS,
  createActionButton,
  createBrandLockup,
  createButton,
  createPlaceholder,
  createIconButton,
  createIntelSection,
  createMobileHeader,
  createNoticeStrip,
  createResource,
  createSectionTabs,
  createSelectedSection,
  createSetupSection,
  createStatsGrid,
  createStatusChip,
  createStatusGrid,
  createText,
  createTargetModeGrid,
  createTargetSection,
  createTowerCard,
  element,
  parseEditorTool,
  parseMapShape,
  parseRegularTowerType,
  parseSection,
  parseSetupMode,
  parseTargetMode,
  parseTowerType
} from "./commandShellElements.js";
import { getRequiredElement } from "./dom.js";
import type {
  CommandShellCallbacks,
  CommandShellRenderState,
  CommandShellSection,
  CommandShellViewModel,
  Renderer
} from "./types.js";

/** Owns DOM command-shell rendering and callback routing. */
export class CommandShell implements Renderer<CommandShellRenderState> {
  private readonly topRail = getRequiredElement<HTMLElement>("top-rail");
  private readonly mobileStatus = getRequiredElement<HTMLElement>("mobile-status-row");
  private readonly detailRail = getRequiredElement<HTMLElement>("detail-rail");
  private readonly buildTray = getRequiredElement<HTMLElement>("build-tray");
  private readonly mobilePanel = getRequiredElement<HTMLElement>("mobile-command-panel");
  private readonly mobileTabs = getRequiredElement<HTMLElement>("mobile-tabs");
  private activeSection: CommandShellSection = "setup";
  private latestViewModel: CommandShellViewModel | null = null;
  private readonly handleClickBound = (event: MouseEvent) => this.handleClick(event);

  /** Creates a shell renderer inside the existing application root. */
  constructor(
    private readonly root: HTMLElement,
    private readonly callbacks: CommandShellCallbacks
  ) {
    this.root.addEventListener("click", this.handleClickBound);
  }

  /** Replaces command-shell contents from the latest snapshot-derived state. */
  render(state: CommandShellRenderState): void {
    const viewModel = buildCommandShellViewModel(state);
    this.normalizeActiveSection(viewModel);

    this.latestViewModel = viewModel;
    this.renderTopRail(viewModel);
    this.renderMobileStatus(viewModel);
    this.renderDetailRail(viewModel);
    this.renderBuildTray(viewModel);
    this.renderMobilePanel(viewModel);
    this.renderMobileTabs(viewModel);
  }

  /** Removes the delegated click listener. */
  destroy(): void {
    this.root.removeEventListener("click", this.handleClickBound);
  }

  /** Routes button clicks to typed callbacks or local tab state. */
  private handleClick(event: MouseEvent): void {
    const button = (event.target as Element | null)?.closest<HTMLButtonElement>("button[data-action]");

    if (!button || button.disabled) {
      return;
    }

    const action = button.dataset.action;

    if (action === "section") {
      const section = parseSection(button.dataset.section);

      if (section) {
        this.activeSection = section;
        this.renderActiveSectionState();
      }

      return;
    }

    if (action === "start") {
      this.callbacks.startRun();
      return;
    }

    if (action === "pause") {
      this.callbacks.togglePause();
      return;
    }

    if (action === "reset") {
      this.callbacks.resetRun();
      return;
    }

    if (action === "build") {
      this.callbacks.buildSelectedTower();
      return;
    }

    if (action === "upgrade") {
      this.callbacks.upgradeSelectedTower();
      return;
    }

    if (action === "convert-wall") {
      const targetTowerType = parseRegularTowerType(button.dataset.targetTowerType);

      if (targetTowerType) {
        this.callbacks.convertSelectedWall(targetTowerType);
      }

      return;
    }

    if (action === "sell") {
      this.callbacks.sellSelectedTower();
      return;
    }

    if (action === "tower") {
      const towerType = parseTowerType(button.dataset.towerType);

      if (towerType) {
        this.callbacks.chooseTowerType(towerType);
      }

      return;
    }

    if (action === "target-mode") {
      const mode = parseTargetMode(button.dataset.targetMode);

      if (mode) {
        this.callbacks.chooseTowerTargetMode(mode);
      }

      return;
    }

    this.handleSetupAction(action, button);
  }

  /** Routes setup and editor controls to setup-controller callbacks. */
  private handleSetupAction(action: string | undefined, button: HTMLButtonElement): void {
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

    if (action === "delete-map") {
      this.callbacks.deleteSelectedProjectMap();
    }
  }

  /** Renders the desktop header and run controls. */
  private renderTopRail(viewModel: CommandShellViewModel): void {
    this.topRail.replaceChildren(
      createBrandLockup(),
      element("div", "top-actions", [
        createStatusChip("Status", viewModel.status.runStatus),
        createIconButton("Start", "start", "icon-play", viewModel.status.runStatus === "Ready"),
        createIconButton(
          viewModel.status.pausedLabel,
          "pause",
          "icon-pause",
          viewModel.status.pauseEnabled,
          viewModel.status.pausedLabel === "Resume"
        ),
        createIconButton("Reset", "reset", "icon-reset", true)
      ])
    );
  }

  /** Renders compact mobile status chips. */
  private renderMobileStatus(viewModel: CommandShellViewModel): void {
    this.mobileStatus.replaceChildren(
      createText("span", viewModel.status.wave),
      createText("span", `Money ${viewModel.status.money}`),
      createText("span", `Lives ${viewModel.status.lives}`)
    );
  }

  /** Renders the desktop selected details, targeting, setup, and placeholders. */
  private renderDetailRail(viewModel: CommandShellViewModel): void {
    const sectionTabs = createSectionTabs(this.activeSection, "sidebar-tabs", viewModel.setup.unlocked);

    if (this.activeSection === "setup" && viewModel.setup.unlocked) {
      this.detailRail.replaceChildren(sectionTabs, createSetupSection(viewModel), createNoticeStrip(viewModel));
      return;
    }

    if (this.activeSection === "target") {
      this.detailRail.replaceChildren(sectionTabs, createNoticeStrip(viewModel), createTargetSection(viewModel));
      return;
    }

    if (this.activeSection === "intel") {
      this.detailRail.replaceChildren(sectionTabs, createNoticeStrip(viewModel), createIntelSection(viewModel));
      return;
    }

    this.detailRail.replaceChildren(sectionTabs, createNoticeStrip(viewModel), createSelectedSection(viewModel));
  }

  /** Renders desktop run controls, status chips, and tower picker. */
  private renderBuildTray(viewModel: CommandShellViewModel): void {
    this.buildTray.replaceChildren(
      element("div", "build-tray-status", [
        element("div", "resource-strip", [
          createResource("Money", viewModel.status.money),
          createResource("Lives", viewModel.status.lives),
          createResource(viewModel.status.wave, viewModel.status.waveProgress),
          createResource("Next", viewModel.status.nextWave)
        ]),
        createNoticeStrip(viewModel, true)
      ]),
      element("div", "tower-deck", viewModel.towerCards.map((tower) => createTowerCard(tower, "tower-card")))
    );
  }

  /** Renders the active mobile command sheet. */
  private renderMobilePanel(viewModel: CommandShellViewModel): void {
    if (this.activeSection === "setup") {
      this.mobilePanel.replaceChildren(
        createMobileHeader("Setup", viewModel.setup.summary, viewModel.setup.activeMode),
        createNoticeStrip(viewModel, true),
        createSetupSection(viewModel, true)
      );
      return;
    }

    if (this.activeSection === "build") {
      const buildHeaderTitle = viewModel.selected.kind === "none" ? "Construct Tower" : viewModel.selected.title;
      const buildHeaderMeta = viewModel.selected.kind === "none" ? "Choose Tile" : viewModel.selected.meta;
      const selectedActions = viewModel.selected.actions.map((action) => createActionButton(action));

      this.mobilePanel.replaceChildren(
        createMobileHeader("Build", buildHeaderTitle, buildHeaderMeta),
        createNoticeStrip(viewModel, true),
        element("div", "mobile-build-actions", selectedActions),
        element("div", "mobile-tower-grid", viewModel.towerCards.map((tower) => createTowerCard(tower, "mobile-tower-card"))),
        createStatsGrid(viewModel.selected.stats)
      );
      return;
    }

    if (this.activeSection === "target") {
      this.mobilePanel.replaceChildren(
        createMobileHeader("Target", viewModel.selected.title, "Modes"),
        createNoticeStrip(viewModel, true),
        viewModel.targetModes.length > 0
          ? createTargetModeGrid(viewModel.targetModes)
          : createPlaceholder("Select an attacking tower to choose how it picks enemies.")
      );
      return;
    }

    if (this.activeSection === "intel") {
      this.mobilePanel.replaceChildren(
        createMobileHeader("Intel", viewModel.status.wave, viewModel.status.nextWave),
        createNoticeStrip(viewModel, true),
        createStatusGrid(viewModel)
      );
      return;
    }
  }

  /** Renders persistent mobile section tabs. */
  private renderMobileTabs(viewModel: CommandShellViewModel): void {
    this.mobileTabs.replaceChildren(
      ...COMMAND_SHELL_SECTIONS.map((section) =>
        createButton(section === this.activeSection ? "is-active" : "", labelSection(section), "section", section !== "setup" || viewModel.setup.unlocked, false, { section })
      )
    );
  }

  /** Re-renders local section state after tab clicks. */
  private renderActiveSectionState(): void {
    if (this.latestViewModel) {
      this.normalizeActiveSection(this.latestViewModel);
      this.renderTopRail(this.latestViewModel);
      this.renderDetailRail(this.latestViewModel);
      this.renderMobilePanel(this.latestViewModel);
      this.renderMobileTabs(this.latestViewModel);
    }
  }

  /** Keeps setup controls unavailable once the selected run has started. */
  private normalizeActiveSection(viewModel: CommandShellViewModel): void {
    if (!viewModel.setup.unlocked && this.activeSection === "setup") {
      this.activeSection = "build";
    }
  }
}

function labelSection(section: CommandShellSection): string {
  return section.charAt(0).toUpperCase() + section.slice(1);
}
