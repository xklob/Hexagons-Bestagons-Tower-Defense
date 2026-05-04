/**
 * Responsive HUD geometry for the Pixi canvas starter.
 *
 * The board renderer, HUD renderer, and hit testing must agree on the same panel
 * rectangles, so this pure helper calculates all HUD bounds from canvas size.
 */

import {
  BUTTON_GAP,
  BUTTON_HEIGHT,
  CONTROL_BUTTON_WIDTH,
  HUD_CONTENT_PADDING,
  HUD_MARGIN,
  HUD_PANEL_GAP
} from "./constants.js";
import type { HudMetrics } from "./types.js";

/**
 * Builds responsive HUD geometry for the current canvas size.
 *
 * Width and height are Pixi screen pixels. The returned panel bounds reserve
 * room for top controls, selected-tile or setup controls, the notice strip, and
 * the remaining board viewport.
 */
export function buildHudMetrics(width: number, height: number): HudMetrics {
  const safeWidth = Math.max(width, 1);
  const safeHeight = Math.max(height, 1);
  const isCompact = safeWidth < 760;
  const isNarrowDesktop = !isCompact && safeWidth < 1040;
  const topHeight = isCompact ? 176 : isNarrowDesktop ? 128 : 72;
  const topPanel = { x: HUD_MARGIN, y: HUD_MARGIN, width: Math.max(0, safeWidth - HUD_MARGIN * 2), height: topHeight - 4 };
  const compactBottomMargin = HUD_MARGIN;
  const compactNoticeGap = 10;
  const compactSelectedGap = 10;
  const compactMinBoardHeight = 138;
  const compactPreferredSelectedHeight = 338;
  const compactMinSelectedHeight = 320;
  const compactBoardY = topPanel.y + topPanel.height + HUD_MARGIN;
  const compactAvailableBelowTop =
    safeHeight - compactBoardY - compactNoticeGap - 42 - compactSelectedGap - compactBottomMargin;
  const compactSelectedHeight = Math.min(
    compactPreferredSelectedHeight,
    Math.max(compactMinSelectedHeight, compactAvailableBelowTop - compactMinBoardHeight)
  );
  const nonCompactContentY = topPanel.y + topPanel.height + HUD_PANEL_GAP;
  const selectedHeight = isCompact ? compactSelectedHeight : Math.min(380, Math.max(340, safeHeight - nonCompactContentY - 74));
  const selectedWidth = isCompact ? Math.max(0, safeWidth - HUD_MARGIN * 2) : 300;
  const selectedPanel = isCompact
    ? {
        x: HUD_MARGIN,
        y: Math.max(compactBoardY + compactMinBoardHeight + compactNoticeGap + 42 + compactSelectedGap, safeHeight - selectedHeight - compactBottomMargin),
        width: selectedWidth,
        height: selectedHeight
      }
    : {
        x: Math.max(HUD_MARGIN, safeWidth - selectedWidth - HUD_MARGIN),
        y: nonCompactContentY,
        width: selectedWidth,
        height: selectedHeight
      };
  const noticePanel = isCompact
    ? {
        x: HUD_MARGIN,
        y: Math.max(compactBoardY + compactMinBoardHeight + compactNoticeGap, selectedPanel.y - compactSelectedGap - 42),
        width: Math.max(0, safeWidth - HUD_MARGIN * 2),
        height: 42
      }
    : {
        x: HUD_MARGIN,
        y: Math.max(topHeight + HUD_MARGIN, safeHeight - 58),
        width: Math.max(220, selectedPanel.x - HUD_MARGIN * 2),
        height: 42
      };
  const controlGroupWidth = CONTROL_BUTTON_WIDTH * 3 + BUTTON_GAP * 2;
  const boardViewport = isCompact
    ? {
        x: HUD_MARGIN,
        y: compactBoardY,
        width: Math.max(1, safeWidth - HUD_MARGIN * 2),
        height: Math.max(1, noticePanel.y - compactNoticeGap - compactBoardY)
      }
    : {
        x: HUD_MARGIN,
        y: nonCompactContentY,
        width: Math.max(180, selectedPanel.x - HUD_MARGIN * 2),
        height: Math.max(180, noticePanel.y - HUD_PANEL_GAP - nonCompactContentY)
      };
  const controlsX = isCompact
    ? topPanel.x + (topPanel.width - controlGroupWidth) / 2
    : topPanel.x + topPanel.width - HUD_CONTENT_PADDING - controlGroupWidth;
  const controlsY = isCompact
    ? 82
    : isNarrowDesktop
      ? topPanel.y + topPanel.height - BUTTON_HEIGHT - HUD_CONTENT_PADDING
      : topPanel.y + (topPanel.height - BUTTON_HEIGHT) / 2;
  const progressWidth = isCompact ? Math.max(120, safeWidth - HUD_MARGIN * 2 - 88) : 220;
  const progressX = isCompact ? HUD_MARGIN + 14 : HUD_MARGIN + 390;
  const progressY = isCompact ? 146 : 46;

  return {
    width: safeWidth,
    height: safeHeight,
    isCompact,
    isNarrowDesktop,
    topPanel,
    selectedPanel,
    noticePanel,
    boardViewport,
    controlsX,
    controlsY,
    progressX,
    progressY,
    progressWidth
  };
}
