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
  createFutureSection,
  createIconButton,
  createMobileHeader,
  createNoticeStrip,
  createPriorityList,
  createPriorityStepRow,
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
  parseEnemyType,
  parseMapShape,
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
    if (!viewModel.setup.unlocked && this.activeSection === "setup") {
      this.activeSection = "build";
    }

    this.latestViewModel = viewModel;
    this.renderTopRail(viewModel);
    this.renderMobileStatus(viewModel);
    this.renderDetailRail(viewModel);
    this.renderBuildTray(viewModel);
    this.renderMobilePanel(viewModel);
    this.renderMobileTabs();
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

    if (action === "priority") {
      const enemyType = parseEnemyType(button.dataset.enemyType);

      if (enemyType) {
        this.callbacks.chooseTargetPriorityEnemy(enemyType);
      }

      return;
    }

    if (action === "priority-up" || action === "priority-down") {
      this.callbacks.moveTargetPriorityEnemy(action === "priority-up" ? -1 : 1);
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

  /** Renders the desktop header and section tabs. */
  private renderTopRail(viewModel: CommandShellViewModel): void {
    this.topRail.replaceChildren(
      createBrandLockup(),
      createSectionTabs(this.activeSection, "desktop-tabs"),
      element("div", "top-actions", [
        createStatusChip("Status", viewModel.status.runStatus),
        createButton("pause-button", viewModel.status.pausedLabel, "pause", viewModel.status.pauseEnabled)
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
    if (viewModel.setup.unlocked) {
      this.detailRail.replaceChildren(
        createSetupSection(viewModel),
        createNoticeStrip(viewModel),
        createSelectedSection(viewModel),
        createTargetSection(viewModel),
        createFutureSection(viewModel)
      );
      return;
    }

    this.detailRail.replaceChildren(
      createNoticeStrip(viewModel),
      createSelectedSection(viewModel),
      createTargetSection(viewModel),
      createSetupSection(viewModel),
      createFutureSection(viewModel)
    );
  }

  /** Renders desktop run controls, status chips, and tower picker. */
  private renderBuildTray(viewModel: CommandShellViewModel): void {
    this.buildTray.replaceChildren(
      element("div", "run-cluster", [
        createIconButton("Start", "start", "icon-play", viewModel.status.runStatus === "Ready"),
        createIconButton(
          viewModel.status.pausedLabel,
          "pause",
          "icon-pause",
          viewModel.status.pauseEnabled,
          viewModel.status.pausedLabel === "Resume"
        ),
        createIconButton("Reset", "reset", "icon-reset", true)
      ]),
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
        createMobileRunControls(viewModel),
        createSetupSection(viewModel, true)
      );
      return;
    }

    if (this.activeSection === "build") {
      this.mobilePanel.replaceChildren(
        createMobileHeader("Build", "Construct Tower", viewModel.selected.title),
        createNoticeStrip(viewModel, true),
        createMobileRunControls(viewModel),
        element("div", "mobile-tower-grid", viewModel.towerCards.map((tower) => createTowerCard(tower, "mobile-tower-card"))),
        element("div", "mobile-focus-row", [
          createButton("primary-action", viewModel.selected.tileBuildLabel, "build", viewModel.selected.tileBuildEnabled),
          createButton("secondary-action", "Details", "section", true, false, { section: "tower" })
        ])
      );
      return;
    }

    if (this.activeSection === "tower" || this.activeSection === "upgrades") {
      this.mobilePanel.replaceChildren(
        createMobileHeader("Tower", viewModel.selected.title, viewModel.selected.meta),
        createNoticeStrip(viewModel, true),
        createMobileRunControls(viewModel),
        element("div", "mobile-focus-row", viewModel.selected.actions.map((action) => createActionButton(action))),
        createStatsGrid(viewModel.selected.stats),
        createFutureSection(viewModel, true)
      );
      return;
    }

    if (this.activeSection === "target") {
      this.mobilePanel.replaceChildren(
        createMobileHeader("Target", viewModel.selected.title, "Priority order"),
        createNoticeStrip(viewModel, true),
        createMobileRunControls(viewModel),
        createTargetModeGrid(viewModel.targetModes),
        createPriorityList(viewModel.priorityRows),
        createPriorityStepRow()
      );
      return;
    }

    if (this.activeSection === "intel") {
      this.mobilePanel.replaceChildren(
        createMobileHeader("Intel", viewModel.status.wave, viewModel.status.nextWave),
        createNoticeStrip(viewModel, true),
        createMobileRunControls(viewModel),
        createStatusGrid(viewModel)
      );
      return;
    }

    this.mobilePanel.replaceChildren(
      createMobileHeader("Walls", "Wall tools", "Planned tab"),
      createNoticeStrip(viewModel, true),
      createMobileRunControls(viewModel),
      createPlaceholder("Buildable wall controls will use this tab after Plan 20 lands.")
    );
  }

  /** Renders persistent mobile section tabs. */
  private renderMobileTabs(): void {
    this.mobileTabs.replaceChildren(
      ...COMMAND_SHELL_SECTIONS.map((section) =>
        createButton(section === this.activeSection ? "is-active" : "", labelSection(section), "section", true, false, { section })
      )
    );
  }

  /** Re-renders local section state after tab clicks. */
  private renderActiveSectionState(): void {
    if (this.latestViewModel) {
      this.renderTopRail(this.latestViewModel);
      this.renderMobilePanel(this.latestViewModel);
      this.renderMobileTabs();
    }
  }
}

function labelSection(section: CommandShellSection): string {
  return section.charAt(0).toUpperCase() + section.slice(1);
}

function createMobileRunControls(viewModel: CommandShellViewModel): HTMLElement {
  return element("div", "mobile-run-controls", [
    createButton("primary-action", "Start", "start", viewModel.status.runStatus === "Ready"),
    createButton("secondary-action", viewModel.status.pausedLabel, "pause", viewModel.status.pauseEnabled),
    createButton("secondary-action", "Reset", "reset")
  ]);
}
