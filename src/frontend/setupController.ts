/**
 * Frontend setup-state controller for generated, authored, and edit modes.
 *
 * This class owns browser-only setup state that exists before a run starts:
 * generated map settings, project and session authored maps, the editor draft,
 * the active editor tool, validation messages, and the map selection locked for
 * resets. It creates game state only through public backend factories.
 */

import {
  DEFAULT_MAP_GENERATION_SETTINGS,
  MAP_RADIUS_LIMITS,
  createGameState,
  createGameStateFromAuthoredMap,
  parseAuthoredMapJson,
  stringifyAuthoredMapDefinition,
  validateAuthoredMapDefinition,
  type AuthoredMapDefinition,
  type GameState,
  type HexCoord,
  type MapGenerationSettings,
  type MapShape,
  type RunSnapshot
} from "../index.js";
import {
  getAuthoredCatalog,
  getAuthoredMapSourceLabel,
  getSelectedAuthoredMap,
  isProjectAuthoredMap,
  makeSessionMapIdUnique,
  selectFirstAvailableAuthoredMapId,
  upsertAuthoredMap
} from "./authoredCatalog.js";
import {
  applyEditorToolToDraft,
  createEditableMapDraft,
  createFallbackAuthoredMap
} from "./editorDraft.js";
import { formatEditorTool, formatSetupError } from "./commandShellFormatters.js";
import { ProjectMapClient } from "./projectMapClient.js";
import type { EditorTool, SetupMode, SetupSelection, SetupViewState } from "./types.js";

/** Source that supplied the current editor draft. */
type EditorDraftSource =
  | {
      kind: "session";
      label: string;
    }
  | {
      kind: "campaign";
      levelId: string;
      label: string;
      writeAvailable: boolean;
    };

/** Campaign map data passed in from the Campaign controller when editing starts. */
export interface CampaignMapEditorSource {
  levelId: string;
  label: string;
  map: AuthoredMapDefinition;
  writeAvailable: boolean;
}

/** Result returned by setup actions that may require preview controller rebuilds. */
export interface SetupActionResult {
  notice: string | null;
  shouldRebuild: boolean;
}

/** Owns pre-run setup state and JSON/project map workflows for the frontend. */
export class SetupController {
  private setupMode: SetupMode = "generated";
  private setupSettings: MapGenerationSettings = { ...DEFAULT_MAP_GENERATION_SETTINGS };
  private projectAuthoredMaps: readonly AuthoredMapDefinition[] | null = null;
  private projectMapWriteAvailable = false;
  private sessionAuthoredMaps: AuthoredMapDefinition[] = [];
  private selectedAuthoredMapId = "";
  private editorDraft = createEditableMapDraft(createFallbackAuthoredMap());
  private editorDraftSource: EditorDraftSource = { kind: "session", label: "Edited Session Map" };
  private editorTool: EditorTool = "add";
  private lockedSelection: SetupSelection = { kind: "generated", settings: { ...DEFAULT_MAP_GENERATION_SETTINGS } };
  private settingsLocked = false;
  private setupValidationMessage: string | null = null;

  /** Creates a setup controller around the browser project-map client. */
  constructor(private readonly projectMapClient = new ProjectMapClient()) {}

  /** Returns the setup state needed by command-shell rendering and button synchronization. */
  getViewState(currentSnapshot: RunSnapshot): SetupViewState {
    const catalog = this.getAuthoredCatalog();
    const selectedAuthoredMap = this.getSelectedAuthoredMap();
    const selectedAuthoredMapSourceLabel = selectedAuthoredMap
      ? getAuthoredMapSourceLabel(
          this.projectAuthoredMaps,
          this.sessionAuthoredMaps,
          this.projectMapWriteAvailable,
          selectedAuthoredMap
        )
      : "";

    return {
      setupMode: this.setupMode,
      setupSettings: this.setupSettings,
      projectMapWriteAvailable: this.projectMapWriteAvailable,
      campaignMapWriteAvailable: this.editorDraftSource.kind === "campaign" && this.editorDraftSource.writeAvailable,
      selectedAuthoredMap,
      selectedAuthoredMapSourceLabel,
      authoredCatalogCount: catalog.length,
      editorSourceLabel: this.getEditorSourceLabel(),
      isEditingCampaignMap: this.editorDraftSource.kind === "campaign",
      editorTool: this.editorTool,
      setupValidationMessage: this.setupValidationMessage,
      isUnlocked: this.isSetupUnlocked(currentSnapshot)
    };
  }

  /** Returns the current setup mode for pointer-routing decisions. */
  getSetupMode(): SetupMode {
    return this.setupMode;
  }

  /** Returns whether the pre-run map setup controls can still change settings. */
  isSetupUnlocked(currentSnapshot: RunSnapshot): boolean {
    return !this.settingsLocked && currentSnapshot.status === "ready";
  }

  /** Returns the latest setup validation message, if a setup read failed. */
  getSetupValidationMessage(): string | null {
    return this.setupValidationMessage;
  }

  /** Returns whether the first run has locked the chosen map selection. */
  isSettingsLocked(): boolean {
    return this.settingsLocked;
  }

  /** Unlocks setup so a new game can be configured from the main menu again. */
  unlockSelection(): void {
    this.settingsLocked = false;
  }

  /** Selects a generated map shape while setup controls are still unlocked. */
  chooseMapShape(shape: MapShape, currentSnapshot: RunSnapshot): boolean {
    if (!this.isSetupUnlocked(currentSnapshot)) {
      return false;
    }

    this.setupMode = "generated";
    const limits = MAP_RADIUS_LIMITS[shape];
    this.setupSettings = {
      shape,
      radius: Math.max(limits.min, Math.min(this.setupSettings.radius, limits.max))
    };

    return true;
  }

  /** Changes the generated map radius during unlocked setup. */
  changeSetupRadius(delta: number, currentSnapshot: RunSnapshot): boolean {
    if (!this.isSetupUnlocked(currentSnapshot)) {
      return false;
    }

    const limits = MAP_RADIUS_LIMITS[this.setupSettings.shape];
    const nextRadius = Math.max(limits.min, Math.min(this.setupSettings.radius + delta, limits.max));

    if (nextRadius === this.setupSettings.radius) {
      return false;
    }

    this.setupSettings = {
      ...this.setupSettings,
      radius: nextRadius
    };

    return true;
  }

  /** Switches between generated, catalog-authored, and editor setup panels. */
  chooseSetupMode(mode: SetupMode, currentSnapshot: RunSnapshot): boolean {
    if (!this.isSetupUnlocked(currentSnapshot)) {
      return false;
    }

    this.setupMode = mode;
    return true;
  }

  /** Loads one Campaign level map into the existing editor draft. */
  loadCampaignMapIntoEditor(source: CampaignMapEditorSource, currentSnapshot: RunSnapshot): SetupActionResult {
    if (!this.isSetupUnlocked(currentSnapshot)) {
      return { notice: null, shouldRebuild: false };
    }

    this.editorDraft = cloneAuthoredMapDefinition(source.map);
    this.editorDraftSource = {
      kind: "campaign",
      levelId: source.levelId,
      label: source.label,
      writeAvailable: source.writeAvailable
    };
    this.setupMode = "edit";
    this.setupValidationMessage = null;

    return {
      notice: `Editing ${source.label} campaign map.`,
      shouldRebuild: true
    };
  }

  /** Selects the next or previous authored map in the combined catalog. */
  cycleAuthoredMap(delta: number, currentSnapshot: RunSnapshot): boolean {
    if (!this.isSetupUnlocked(currentSnapshot)) {
      return false;
    }

    const catalog = this.getAuthoredCatalog();
    const currentIndex = Math.max(0, catalog.findIndex((definition) => definition.id === this.selectedAuthoredMapId));
    const nextIndex = (currentIndex + delta + catalog.length) % catalog.length;
    const nextDefinition = catalog[nextIndex];

    if (!nextDefinition) {
      return false;
    }

    this.setupMode = "authored";
    this.selectedAuthoredMapId = nextDefinition.id;
    return true;
  }

  /** Chooses which editor command a board click should apply. */
  chooseEditorTool(tool: EditorTool, currentSnapshot: RunSnapshot): SetupActionResult {
    if (!this.isSetupUnlocked(currentSnapshot)) {
      return { notice: null, shouldRebuild: false };
    }

    this.setupMode = "edit";
    this.editorTool = tool;
    return { notice: `Editor tool: ${formatEditorTool(tool)}`, shouldRebuild: false };
  }

  /** Applies the active editor tool to one axial coordinate. */
  applyEditorTool(coord: HexCoord): SetupActionResult {
    const result = applyEditorToolToDraft(this.editorDraft, this.editorTool, coord);

    if (result.shouldRebuild) {
      try {
        validateAuthoredMapDefinition(result.draft);
      } catch (error) {
        this.setupValidationMessage = formatSetupError(error);
        return { notice: this.setupValidationMessage, shouldRebuild: false };
      }

      this.setupValidationMessage = null;
    }

    this.editorDraft = result.draft;

    return {
      notice: result.notice,
      shouldRebuild: result.shouldRebuild
    };
  }

  /** Loads checked-in project maps and local dev save/delete capability before first render. */
  async loadProjectAuthoredMapData(): Promise<string | null> {
    let loadedProjectCatalog = false;

    try {
      loadedProjectCatalog = await this.loadProjectAuthoredMaps();
    } finally {
      this.projectMapWriteAvailable = await this.projectMapClient.loadProjectAuthoredMapCapabilities();
    }

    if (loadedProjectCatalog) {
      return this.projectMapWriteAvailable
        ? "Loaded project-authored maps."
        : "Loaded project-authored maps. Save/delete requires npm run dev.";
    }

    return null;
  }

  /** Copies the selected authored or edited map JSON using clipboard or prompt fallback. */
  async copyCurrentMapJson(currentSnapshot: RunSnapshot): Promise<SetupActionResult> {
    if (!this.isSetupUnlocked(currentSnapshot)) {
      return { notice: null, shouldRebuild: false };
    }

    const definition = this.getCurrentAuthoredDefinitionForJson();

    if (!definition) {
      return {
        notice: "Choose Authored or Edit mode before copying map JSON.",
        shouldRebuild: false
      };
    }

    let json: string;

    try {
      json = stringifyAuthoredMapDefinition(definition);
    } catch (error) {
      return { notice: formatSetupError(error), shouldRebuild: false };
    }

    try {
      await navigator.clipboard.writeText(json);
      return { notice: `Copied ${definition.label} JSON.`, shouldRebuild: false };
    } catch {
      window.prompt("Copy authored map JSON", json);
      return { notice: `Copy prompt opened for ${definition.label}.`, shouldRebuild: false };
    }
  }

  /** Imports pasted authored-map JSON into the current browser session catalog. */
  importMapJson(currentSnapshot: RunSnapshot): SetupActionResult {
    if (!this.isSetupUnlocked(currentSnapshot)) {
      return { notice: null, shouldRebuild: false };
    }

    const json = window.prompt("Paste authored map JSON");

    if (!json) {
      return { notice: "Import canceled.", shouldRebuild: false };
    }

    try {
      const parsed = parseAuthoredMapJson(json);
      const imported = makeSessionMapIdUnique(parsed, this.getAuthoredCatalog());
      this.sessionAuthoredMaps = [...this.sessionAuthoredMaps, imported];
      this.selectedAuthoredMapId = imported.id;
      this.setupMode = "authored";
      return { notice: `Imported ${imported.label}.`, shouldRebuild: true };
    } catch (error) {
      return { notice: formatSetupError(error), shouldRebuild: false };
    }
  }

  /** Saves the selected or edited authored map into the local repo-backed project catalog. */
  async saveCurrentMapToProject(currentSnapshot: RunSnapshot): Promise<SetupActionResult> {
    if (!this.isSetupUnlocked(currentSnapshot)) {
      return { notice: null, shouldRebuild: false };
    }

    if (!this.projectMapWriteAvailable) {
      return { notice: "Project save is available only through npm run dev.", shouldRebuild: false };
    }

    const definition = this.getCurrentAuthoredDefinitionForJson();

    if (!definition) {
      return {
        notice: "Choose Authored or Edit mode before saving a project map.",
        shouldRebuild: false
      };
    }

    let validatedDefinition: AuthoredMapDefinition;

    try {
      validatedDefinition = validateAuthoredMapDefinition(definition);
    } catch (error) {
      return { notice: formatSetupError(error), shouldRebuild: false };
    }

    const name = window.prompt("Save to Project map name", validatedDefinition.label);

    if (!name?.trim()) {
      return { notice: "Project save canceled.", shouldRebuild: false };
    }

    try {
      let result = await this.projectMapClient.requestProjectAuthoredMapSave(name, validatedDefinition, false);

      if (result.kind === "conflict") {
        const shouldOverwrite = window.confirm(`${result.message} Overwrite it?`);

        if (!shouldOverwrite) {
          return { notice: "Project save canceled.", shouldRebuild: false };
        }

        result = await this.projectMapClient.requestProjectAuthoredMapSave(name, validatedDefinition, true);
      }

      if (result.kind === "conflict") {
        throw new Error(result.message);
      }

      this.projectAuthoredMaps = upsertAuthoredMap(this.projectAuthoredMaps ?? [], result.response.map);
      this.sessionAuthoredMaps = this.sessionAuthoredMaps.filter((map) => map.id !== result.response.map.id);
      this.selectedAuthoredMapId = result.response.map.id;
      this.setupMode = "authored";
      return { notice: `Saved ${result.response.map.label} to project.`, shouldRebuild: true };
    } catch (error) {
      return { notice: formatSetupError(error), shouldRebuild: false };
    }
  }

  /** Saves the active Campaign editor draft through an injected local-dev writer. */
  async saveCurrentCampaignMap(
    currentSnapshot: RunSnapshot,
    saveCampaignMap: (levelId: string, definition: AuthoredMapDefinition) => Promise<AuthoredMapDefinition>
  ): Promise<SetupActionResult> {
    if (!this.isSetupUnlocked(currentSnapshot)) {
      return { notice: null, shouldRebuild: false };
    }

    if (this.editorDraftSource.kind !== "campaign") {
      return { notice: "Choose a Campaign map before saving a Campaign level.", shouldRebuild: false };
    }

    if (!this.editorDraftSource.writeAvailable) {
      return { notice: "Campaign map save is available only through npm run dev.", shouldRebuild: false };
    }

    let validatedDefinition: AuthoredMapDefinition;

    try {
      validatedDefinition = validateAuthoredMapDefinition(this.editorDraft);
    } catch (error) {
      return { notice: formatSetupError(error), shouldRebuild: false };
    }

    try {
      const savedMap = await saveCampaignMap(this.editorDraftSource.levelId, validatedDefinition);
      this.editorDraft = cloneAuthoredMapDefinition(savedMap);
      return { notice: `Saved ${this.editorDraftSource.label} campaign map.`, shouldRebuild: true };
    } catch (error) {
      return { notice: formatSetupError(error), shouldRebuild: false };
    }
  }

  /** Deletes the selected project-authored map from the repo-backed catalog. */
  async deleteSelectedProjectMap(currentSnapshot: RunSnapshot): Promise<SetupActionResult> {
    if (!this.isSetupUnlocked(currentSnapshot)) {
      return { notice: null, shouldRebuild: false };
    }

    if (!this.projectMapWriteAvailable) {
      return { notice: "Project delete is available only through npm run dev.", shouldRebuild: false };
    }

    const selected = this.getSelectedAuthoredMap();

    if (!selected || !this.isProjectAuthoredMap(selected)) {
      return { notice: "Choose a project-authored map before deleting.", shouldRebuild: false };
    }

    if (!window.confirm(`Delete "${selected.label}" from the project?`)) {
      return { notice: "Project delete canceled.", shouldRebuild: false };
    }

    try {
      const deleted = await this.projectMapClient.deleteProjectAuthoredMap(selected.id);
      this.projectAuthoredMaps = (this.projectAuthoredMaps ?? []).filter((map) => map.id !== deleted.deletedId);

      const nextMap = this.getAuthoredCatalog()[0];

      if (nextMap) {
        this.selectedAuthoredMapId = nextMap.id;
        this.setupMode = "authored";
      } else {
        this.selectedAuthoredMapId = "";
        this.editorDraft = createEditableMapDraft(selected);
        this.setupMode = "edit";
      }

      return { notice: `Deleted ${selected.label} from project.`, shouldRebuild: true };
    } catch (error) {
      return { notice: formatSetupError(error), shouldRebuild: false };
    }
  }

  /** Converts the active setup panel into a valid run-start selection. */
  readCurrentSetupSelection(): SetupSelection | null {
    try {
      if (this.setupMode === "generated") {
        this.setupValidationMessage = null;
        return { kind: "generated", settings: { ...this.setupSettings } };
      }

      if (this.setupMode === "authored") {
        const definition = this.getSelectedAuthoredMap();

        if (!definition) {
          throw new Error("No authored map is selected.");
        }

        this.setupValidationMessage = null;
        return { kind: "authored", definition: validateAuthoredMapDefinition(definition) };
      }

      const validatedDraft = validateAuthoredMapDefinition(this.editorDraft);
      this.setupValidationMessage = null;
      return { kind: "authored", definition: validatedDraft };
    } catch (error) {
      this.setupValidationMessage = formatSetupError(error);
      return null;
    }
  }

  /** Creates a mutable game state from a setup selection without exposing internals. */
  createGameStateForSelection(selection: SetupSelection): GameState {
    if (selection.kind === "generated") {
      return createGameState(selection.settings);
    }

    return createGameStateFromAuthoredMap(selection.definition);
  }

  /** Locks the current setup selection so resets preserve the started map. */
  lockSelection(selection: SetupSelection): void {
    this.lockedSelection = selection;
    this.settingsLocked = true;
  }

  /** Returns the current reset selection based on whether a run has locked setup. */
  readResetSelection(): SetupSelection | null {
    return this.settingsLocked ? this.lockedSelection : this.readCurrentSetupSelection();
  }

  /** Loads the static project-authored map catalog and updates initial selection state. */
  private async loadProjectAuthoredMaps(): Promise<boolean> {
    try {
      const projectMaps = await this.projectMapClient.loadProjectAuthoredMaps();

      if (!projectMaps) {
        this.projectAuthoredMaps = null;
        return false;
      }

      this.projectAuthoredMaps = projectMaps;
      this.editorDraft = createEditableMapDraft(this.projectAuthoredMaps[0] ?? createFallbackAuthoredMap());
      this.editorDraftSource = { kind: "session", label: this.editorDraft.label };
      this.selectFirstAvailableAuthoredMapIfNeeded();
      return true;
    } catch (error) {
      this.projectAuthoredMaps = null;
      this.setupValidationMessage = null;
      throw new Error(`Project maps unavailable: ${formatSetupError(error)}`);
    }
  }

  /** Returns the project and imported authored maps visible in setup. */
  private getAuthoredCatalog(): readonly AuthoredMapDefinition[] {
    return getAuthoredCatalog(this.projectAuthoredMaps, this.sessionAuthoredMaps);
  }

  /** Returns the currently selected authored map from the combined catalog. */
  private getSelectedAuthoredMap(): AuthoredMapDefinition | undefined {
    return getSelectedAuthoredMap(this.getAuthoredCatalog(), this.selectedAuthoredMapId);
  }

  /** Returns true only for definitions loaded from the checked-in project catalog. */
  private isProjectAuthoredMap(definition: AuthoredMapDefinition): boolean {
    return isProjectAuthoredMap(this.projectAuthoredMaps, definition);
  }

  /** Keeps authored-map selection valid after project catalog changes. */
  private selectFirstAvailableAuthoredMapIfNeeded(): void {
    this.selectedAuthoredMapId = selectFirstAvailableAuthoredMapId(this.getAuthoredCatalog(), this.selectedAuthoredMapId);
  }

  /** Returns the authored map definition currently eligible for JSON export. */
  private getCurrentAuthoredDefinitionForJson(): AuthoredMapDefinition | null {
    if (this.setupMode === "authored") {
      return this.getSelectedAuthoredMap() ?? null;
    }

    if (this.setupMode === "edit") {
      return this.editorDraft;
    }

    return null;
  }

  /** Formats the current editor draft source for setup-panel copy. */
  private getEditorSourceLabel(): string {
    if (this.editorDraftSource.kind === "campaign") {
      return `${this.editorDraftSource.label} Campaign map`;
    }

    return this.editorDraftSource.label;
  }
}

/** Creates a detached authored-map definition without changing its identity. */
function cloneAuthoredMapDefinition(definition: AuthoredMapDefinition): AuthoredMapDefinition {
  return {
    id: definition.id,
    label: definition.label,
    entrance: { ...definition.entrance },
    goal: { ...definition.goal },
    tiles: definition.tiles.map((tile) => ({ ...tile }))
  };
}
