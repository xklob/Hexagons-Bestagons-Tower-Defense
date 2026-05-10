/**
 * Frontend Campaign state coordinator.
 *
 * This module keeps Campaign loading, local progress, level-card view state,
 * and campaign game-state creation out of `FrontendGameApp`. The app
 * coordinator still decides when to transition screens and enqueue `startRun`.
 */

import {
  CAMPAIGN_LEVELS,
  RunController,
  createGameStateFromAuthoredMap,
  createGameStateFromCampaignLevel,
  type CampaignRunSnapshot,
  type GameState,
  type BoardSnapshot
} from "../index.js";
import { CampaignClient, type CampaignLevelData } from "./campaignClient.js";
import {
  CampaignProgressStore,
  completeCampaignLevel,
  createDefaultCampaignProgress,
  isCampaignLevelCompleted,
  isCampaignLevelUnlocked,
  type CampaignProgressState
} from "./campaignProgress.js";
import type { CampaignLevelCardView, CampaignViewState } from "./types.js";

/** Result of trying to start a level from the level-select screen. */
export type CampaignStartResult =
  | {
      kind: "started";
      state: GameState;
    }
  | {
      kind: "blocked";
      notice: string;
    };

/** Result of trying to load a Campaign level map into the editor. */
export type CampaignEditResult =
  | {
      kind: "editable";
      levelId: string;
      label: string;
      map: CampaignLevelData["map"];
      writeAvailable: boolean;
    }
  | {
      kind: "blocked";
      notice: string;
    };

interface CampaignLevelRuntime extends CampaignLevelData {
  preview: BoardSnapshot;
}

/** Owns browser-local campaign catalog and progress state. */
export class CampaignController {
  private levels: readonly CampaignLevelRuntime[] = [];
  private progress: CampaignProgressState = createDefaultCampaignProgress(CAMPAIGN_LEVELS);
  private notice: string | null = "Loading campaign levels.";
  private mapWriteAvailable = false;

  /** Creates a controller around injectable IO for focused tests. */
  constructor(
    private readonly client = new CampaignClient(),
    private readonly progressStore = new CampaignProgressStore()
  ) {
    this.progress = this.progressStore.load(CAMPAIGN_LEVELS);
  }

  /** Loads static campaign maps and prepares level-select progress state. */
  async loadCampaignData(): Promise<string | null> {
    this.levels = (await this.client.loadCampaignLevels()).map((level) => ({
      ...level,
      preview: new RunController(createGameStateFromAuthoredMap(level.map)).getSnapshot().board
    }));
    this.mapWriteAvailable = await this.client.loadCampaignLevelMapCapabilities();
    this.progress = this.progressStore.save(this.progressStore.load(CAMPAIGN_LEVELS), CAMPAIGN_LEVELS);
    this.notice = "Loaded campaign levels.";
    return this.notice;
  }

  /** Records a failed campaign asset load for the level-select panel. */
  recordLoadFailure(notice: string): void {
    this.levels = [];
    this.mapWriteAvailable = false;
    this.notice = notice;
  }

  /** Builds read-only campaign state for setup-hub rendering and tests. */
  getViewState(): CampaignViewState {
    return {
      levels: this.levels.map((level) => this.toLevelCardView(level)),
      loaded: this.levels.length > 0,
      notice: this.notice,
      progressLabel: `${this.progress.completedLevelIds.length}/${CAMPAIGN_LEVELS.length} complete`
    };
  }

  /** Returns one loaded Campaign level map so the setup editor can edit it. */
  getEditableLevelMap(levelId: string): CampaignEditResult {
    const level = this.levels.find((candidate) => candidate.definition.id === levelId);

    if (!level) {
      return {
        kind: "blocked",
        notice: "Campaign level is unavailable."
      };
    }

    return {
      kind: "editable",
      levelId: level.definition.id,
      label: level.definition.label,
      map: level.map,
      writeAvailable: this.mapWriteAvailable
    };
  }

  /** Saves one edited Campaign map and refreshes the loaded level preview. */
  async saveCampaignLevelMap(levelId: string, map: CampaignLevelData["map"]): Promise<CampaignLevelData["map"]> {
    if (!this.mapWriteAvailable) {
      throw new Error("Campaign map save is available only through npm run dev.");
    }

    const response = await this.client.requestCampaignLevelMapSave(levelId, map);
    this.levels = this.levels.map((level) =>
      level.definition.id === response.level.id
        ? {
            ...level,
            map: response.map,
            preview: new RunController(createGameStateFromAuthoredMap(response.map)).getSnapshot().board
          }
        : level
    );

    return response.map;
  }

  /** Creates a playable campaign run for an unlocked level. */
  createGameStateForLevel(levelId: string): CampaignStartResult {
    const level = this.levels.find((candidate) => candidate.definition.id === levelId);

    if (!level) {
      return {
        kind: "blocked",
        notice: "Campaign level is unavailable."
      };
    }

    if (!isCampaignLevelUnlocked(this.progress, level.definition.id)) {
      return {
        kind: "blocked",
        notice: `${level.definition.label} is locked.`
      };
    }

    return {
      kind: "started",
      state: createGameStateFromCampaignLevel(level.definition, level.map)
    };
  }

  /** Marks a won campaign level complete and persists any newly unlocked level. */
  completeLevel(campaign: CampaignRunSnapshot): string | null {
    const wasCompleted = isCampaignLevelCompleted(this.progress, campaign.levelId);
    this.progress = this.progressStore.save(completeCampaignLevel(this.progress, campaign.levelId, CAMPAIGN_LEVELS), CAMPAIGN_LEVELS);

    if (wasCompleted) {
      return null;
    }

    const nextLevel = CAMPAIGN_LEVELS.find((level) => level.levelNumber === campaign.levelNumber + 1);

    return nextLevel ? `${campaign.levelLabel} complete. ${nextLevel.label} unlocked.` : `${campaign.levelLabel} complete.`;
  }

  /** Returns the next campaign level id when completion has unlocked it. */
  getNextUnlockedLevelId(campaign: CampaignRunSnapshot): string | null {
    const nextLevel = CAMPAIGN_LEVELS.find((level) => level.levelNumber === campaign.levelNumber + 1);

    return nextLevel && isCampaignLevelUnlocked(this.progress, nextLevel.id) ? nextLevel.id : null;
  }

  /** Converts loaded level data into a presentation card. */
  private toLevelCardView(level: CampaignLevelRuntime): CampaignLevelCardView {
    const completed = isCampaignLevelCompleted(this.progress, level.definition.id);
    const unlocked = isCampaignLevelUnlocked(this.progress, level.definition.id);

    return {
      id: level.definition.id,
      levelNumber: level.definition.levelNumber,
      label: level.definition.label,
      status: completed ? "completed" : unlocked ? "unlocked" : "locked",
      statusLabel: completed ? "Completed" : unlocked ? "Unlocked" : "Locked",
      canStart: unlocked,
      preview: level.preview
    };
  }
}
