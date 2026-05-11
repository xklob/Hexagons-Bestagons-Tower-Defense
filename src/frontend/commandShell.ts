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
  createSpeedControl,
  createStatsGrid,
  createStatusChip,
  createStatusGrid,
  createText,
  createTargetModeGrid,
  createTargetSection,
  createTowerCard,
  element,
  parseRegularTowerType,
  parseSection,
  parseGameSpeed,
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
  private readonly endRunOverlay = element("section", "end-run-overlay");
  private activeSection: CommandShellSection = "build";
  private renderedEndRunOverlayKey: string | null = null;
  private latestViewModel: CommandShellViewModel | null = null;
  private readonly handleClickBound = (event: MouseEvent) => this.handleClick(event);
  private readonly handleEndRunClickBound = (event: MouseEvent) => this.handleEndRunClick(event);
  private readonly handleEndRunPointerOutBound = (event: PointerEvent) => this.handleEndRunPointerHover(event, false);
  private readonly handleEndRunPointerOverBound = (event: PointerEvent) => this.handleEndRunPointerHover(event, true);
  private readonly handleEndRunPointerUpBound = (event: PointerEvent) => this.handleEndRunPointerUp(event);

  /** Creates a shell renderer inside the existing application root. */
  constructor(
    private readonly root: HTMLElement,
    private readonly callbacks: CommandShellCallbacks
  ) {
    this.endRunOverlay.hidden = true;
    this.endRunOverlay.setAttribute("aria-modal", "true");
    this.endRunOverlay.setAttribute("role", "dialog");
    this.endRunOverlay.addEventListener("click", this.handleEndRunClickBound);
    this.endRunOverlay.addEventListener("pointerout", this.handleEndRunPointerOutBound);
    this.endRunOverlay.addEventListener("pointerover", this.handleEndRunPointerOverBound);
    this.endRunOverlay.addEventListener("pointerup", this.handleEndRunPointerUpBound);
    this.root.append(this.endRunOverlay);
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
    this.renderEndRunOverlay(viewModel);
  }

  /** Removes the delegated click listener. */
  destroy(): void {
    this.root.removeEventListener("click", this.handleClickBound);
    this.endRunOverlay.removeEventListener("click", this.handleEndRunClickBound);
    this.endRunOverlay.removeEventListener("pointerout", this.handleEndRunPointerOutBound);
    this.endRunOverlay.removeEventListener("pointerover", this.handleEndRunPointerOverBound);
    this.endRunOverlay.removeEventListener("pointerup", this.handleEndRunPointerUpBound);
    this.endRunOverlay.remove();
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

    if (action === "pause") {
      this.callbacks.togglePause();
      return;
    }

    if (action === "speed") {
      const speed = parseGameSpeed(button.dataset.speed);

      if (speed) {
        this.callbacks.chooseGameSpeed(speed);
      }

      return;
    }

    if (action === "sound") {
      this.callbacks.toggleSound();
      return;
    }

    if (action === "reset") {
      this.hideEndRunOverlay();
      this.callbacks.resetRun();
      return;
    }

    if (this.routeEndRunAction(action)) {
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
  }

  /** Routes modal pointer activation when a browser path does not synthesize click. */
  private handleEndRunPointerUp(event: PointerEvent): void {
    const action = this.findEndRunAction(event.target);

    if (this.routeEndRunAction(action)) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  private handleEndRunPointerHover(event: PointerEvent, hovered: boolean): void {
    this.findEndRunButton(event.target)?.classList.toggle("is-hovered", hovered);
  }

  /** Keeps terminal-run actions keyboard accessible through normal click activation. */
  private handleEndRunClick(event: MouseEvent): void {
    const action = this.findEndRunAction(event.target);

    if (this.routeEndRunAction(action)) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  private findEndRunButton(target: EventTarget | null): HTMLButtonElement | null {
    const button = target instanceof Element ? target.closest<HTMLButtonElement>(".end-run-overlay button[data-action]") : null;

    return button && !button.disabled ? button : null;
  }

  private findEndRunAction(target: EventTarget | null): string | undefined {
    return this.findEndRunButton(target)?.dataset.action;
  }

  private routeEndRunAction(action: string | undefined): boolean {
    if (action === "end-run-next-level") {
      this.hideEndRunOverlay();
      this.callbacks.startNextCampaignLevel();
      return true;
    }

    if (action === "end-run-try-again") {
      this.hideEndRunOverlay();
      this.callbacks.retryRun();
      return true;
    }

    if (action === "end-run-level-select") {
      this.hideEndRunOverlay();
      this.callbacks.returnToCampaignLevelSelect();
      return true;
    }

    if (action === "end-run-main-menu") {
      this.hideEndRunOverlay();
      this.callbacks.returnToMainMenu();
      return true;
    }

    return false;
  }

  /** Renders the win/loss overlay above the board and command panels. */
  private renderEndRunOverlay(viewModel: CommandShellViewModel): void {
    if (!viewModel.endRunOverlay) {
      this.hideEndRunOverlay();
      return;
    }

    const overlayKey = this.getEndRunOverlayKey(viewModel.endRunOverlay);

    if (this.renderedEndRunOverlayKey === overlayKey && !this.endRunOverlay.hidden) {
      return;
    }

    this.renderedEndRunOverlayKey = overlayKey;
    this.endRunOverlay.hidden = false;
    this.endRunOverlay.setAttribute("aria-hidden", "false");
    this.endRunOverlay.replaceChildren(
      element("div", "end-run-dialog", [
        createText("span", "Run Finished", "end-run-kicker"),
        createText("h1", viewModel.endRunOverlay.title),
        createText("p", viewModel.endRunOverlay.message, "end-run-message"),
        element(
          "div",
          "end-run-actions",
          viewModel.endRunOverlay.actions.map((action) =>
            createButton(`${action.variant}-action`, action.label, `end-run-${action.id}`)
          )
        )
      ])
    );
  }

  /** Hides stale terminal-run UI before another screen owns the shell. */
  private hideEndRunOverlay(): void {
    this.renderedEndRunOverlayKey = null;
    this.endRunOverlay.hidden = true;
    this.endRunOverlay.setAttribute("aria-hidden", "true");
    this.endRunOverlay.replaceChildren();
  }

  private getEndRunOverlayKey(overlay: NonNullable<CommandShellViewModel["endRunOverlay"]>): string {
    return JSON.stringify({
      title: overlay.title,
      message: overlay.message,
      actions: overlay.actions.map((action) => [action.id, action.label, action.variant])
    });
  }

  /** Renders the desktop header and run controls. */
  private renderTopRail(viewModel: CommandShellViewModel): void {
    this.topRail.replaceChildren(
      createBrandLockup(),
      element("div", "top-actions", [
        createStatusChip("Status", viewModel.status.runStatus),
        createSpeedControl(viewModel.status.gameSpeed),
        createIconButton(
          viewModel.status.pausedLabel,
          "pause",
          "icon-pause",
          viewModel.status.pauseEnabled,
          viewModel.status.pausedLabel === "Resume"
        ),
        createIconButton(
          viewModel.status.soundLabel,
          "sound",
          "icon-sound",
          true,
          viewModel.status.soundMuted
        ),
        createIconButton("Reset", "reset", "icon-reset", true)
      ])
    );
  }

  /** Renders compact mobile status chips. */
  private renderMobileStatus(viewModel: CommandShellViewModel): void {
    this.mobileStatus.replaceChildren(
      createText("span", formatMobileWaveStatus(viewModel.status.campaignLevel, viewModel.status.wave)),
      createText("span", `Money ${viewModel.status.money}`),
      createText("span", `Lives ${viewModel.status.lives}`)
    );
  }

  /** Renders the desktop selected details, targeting, and intel sections. */
  private renderDetailRail(viewModel: CommandShellViewModel): void {
    const sectionTabs = createSectionTabs(this.activeSection, "sidebar-tabs");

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
          ...(viewModel.status.campaignLevel ? [createResource("Level", viewModel.status.campaignLevel)] : []),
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
        createButton(section === this.activeSection ? "is-active" : "", labelSection(section), "section", true, false, { section })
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

  /** Keeps the active section valid after section definitions change. */
  private normalizeActiveSection(viewModel: CommandShellViewModel): void {
    void viewModel;

    if (!COMMAND_SHELL_SECTIONS.includes(this.activeSection)) {
      this.activeSection = "build";
    }
  }
}

function labelSection(section: CommandShellSection): string {
  return section.charAt(0).toUpperCase() + section.slice(1);
}

function formatMobileWaveStatus(campaignLevel: string | null, wave: string): string {
  if (!campaignLevel) {
    return wave;
  }

  return `${campaignLevel.replace(/^Level\s+/i, "L")} ${wave.replace(/^Wave\s+/i, "W")}`;
}
