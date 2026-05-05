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
  HUD_BOARD_VIEWPORT_MIN_SIZE,
  HUD_COMPACT_BREAKPOINT,
  HUD_COMPACT_CONTROLS_Y,
  HUD_COMPACT_MIN_BOARD_HEIGHT,
  HUD_COMPACT_MIN_SELECTED_HEIGHT,
  HUD_COMPACT_NOTICE_GAP,
  HUD_COMPACT_PREFERRED_SELECTED_HEIGHT,
  HUD_COMPACT_PROGRESS_MIN_WIDTH,
  HUD_COMPACT_PROGRESS_RIGHT_RESERVE,
  HUD_COMPACT_PROGRESS_X_OFFSET,
  HUD_COMPACT_PROGRESS_Y,
  HUD_COMPACT_SELECTED_GAP,
  HUD_COMPACT_TOP_PANEL_HEIGHT,
  HUD_CONTENT_PADDING,
  HUD_DESKTOP_PROGRESS_WIDTH,
  HUD_DESKTOP_PROGRESS_X_OFFSET,
  HUD_DESKTOP_PROGRESS_Y,
  HUD_DESKTOP_TOP_PANEL_HEIGHT,
  HUD_MARGIN,
  HUD_NARROW_DESKTOP_BREAKPOINT,
  HUD_NARROW_DESKTOP_TOP_PANEL_HEIGHT,
  HUD_NOTICE_BOTTOM_OFFSET,
  HUD_NOTICE_HEIGHT,
  HUD_NOTICE_MIN_WIDTH,
  HUD_PANEL_GAP,
  HUD_SELECTED_PANEL_BOTTOM_RESERVE,
  HUD_SELECTED_PANEL_MAX_HEIGHT,
  HUD_SELECTED_PANEL_MIN_HEIGHT,
  HUD_SELECTED_PANEL_WIDTH,
  HUD_TOP_PANEL_HEIGHT_TRIM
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
  const isCompact = safeWidth < HUD_COMPACT_BREAKPOINT;
  const isNarrowDesktop = !isCompact && safeWidth < HUD_NARROW_DESKTOP_BREAKPOINT;
  const topHeight = isCompact
    ? HUD_COMPACT_TOP_PANEL_HEIGHT
    : isNarrowDesktop
      ? HUD_NARROW_DESKTOP_TOP_PANEL_HEIGHT
      : HUD_DESKTOP_TOP_PANEL_HEIGHT;
  const topPanel = {
    x: HUD_MARGIN,
    y: HUD_MARGIN,
    width: Math.max(0, safeWidth - HUD_MARGIN * 2),
    height: topHeight - HUD_TOP_PANEL_HEIGHT_TRIM
  };
  const compactBottomMargin = HUD_MARGIN;
  const compactBoardY = topPanel.y + topPanel.height + HUD_MARGIN;
  const compactAvailableBelowTop =
    safeHeight - compactBoardY - HUD_COMPACT_NOTICE_GAP - HUD_NOTICE_HEIGHT - HUD_COMPACT_SELECTED_GAP - compactBottomMargin;
  const compactSelectedHeight = Math.min(
    HUD_COMPACT_PREFERRED_SELECTED_HEIGHT,
    Math.max(HUD_COMPACT_MIN_SELECTED_HEIGHT, compactAvailableBelowTop - HUD_COMPACT_MIN_BOARD_HEIGHT)
  );
  const nonCompactContentY = topPanel.y + topPanel.height + HUD_PANEL_GAP;
  const selectedHeight = isCompact
    ? compactSelectedHeight
    : Math.min(
        HUD_SELECTED_PANEL_MAX_HEIGHT,
        Math.max(HUD_SELECTED_PANEL_MIN_HEIGHT, safeHeight - nonCompactContentY - HUD_SELECTED_PANEL_BOTTOM_RESERVE)
      );
  const selectedWidth = isCompact ? Math.max(0, safeWidth - HUD_MARGIN * 2) : HUD_SELECTED_PANEL_WIDTH;
  const selectedPanel = isCompact
    ? {
        x: HUD_MARGIN,
        y: Math.max(
          compactBoardY + HUD_COMPACT_MIN_BOARD_HEIGHT + HUD_COMPACT_NOTICE_GAP + HUD_NOTICE_HEIGHT + HUD_COMPACT_SELECTED_GAP,
          safeHeight - selectedHeight - compactBottomMargin
        ),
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
        y: Math.max(
          compactBoardY + HUD_COMPACT_MIN_BOARD_HEIGHT + HUD_COMPACT_NOTICE_GAP,
          selectedPanel.y - HUD_COMPACT_SELECTED_GAP - HUD_NOTICE_HEIGHT
        ),
        width: Math.max(0, safeWidth - HUD_MARGIN * 2),
        height: HUD_NOTICE_HEIGHT
      }
    : {
        x: HUD_MARGIN,
        y: Math.max(topHeight + HUD_MARGIN, safeHeight - HUD_NOTICE_BOTTOM_OFFSET),
        width: Math.max(HUD_NOTICE_MIN_WIDTH, selectedPanel.x - HUD_MARGIN * 2),
        height: HUD_NOTICE_HEIGHT
      };
  const controlGroupWidth = CONTROL_BUTTON_WIDTH * 3 + BUTTON_GAP * 2;
  const boardViewport = isCompact
    ? {
        x: HUD_MARGIN,
        y: compactBoardY,
        width: Math.max(1, safeWidth - HUD_MARGIN * 2),
        height: Math.max(1, noticePanel.y - HUD_COMPACT_NOTICE_GAP - compactBoardY)
      }
    : {
        x: HUD_MARGIN,
        y: nonCompactContentY,
        width: Math.max(HUD_BOARD_VIEWPORT_MIN_SIZE, selectedPanel.x - HUD_MARGIN * 2),
        height: Math.max(HUD_BOARD_VIEWPORT_MIN_SIZE, noticePanel.y - HUD_PANEL_GAP - nonCompactContentY)
      };
  const controlsX = isCompact
    ? topPanel.x + (topPanel.width - controlGroupWidth) / 2
    : topPanel.x + topPanel.width - HUD_CONTENT_PADDING - controlGroupWidth;
  const controlsY = isCompact
    ? HUD_COMPACT_CONTROLS_Y
    : isNarrowDesktop
      ? topPanel.y + topPanel.height - BUTTON_HEIGHT - HUD_CONTENT_PADDING
      : topPanel.y + (topPanel.height - BUTTON_HEIGHT) / 2;
  const progressWidth = isCompact
    ? Math.max(HUD_COMPACT_PROGRESS_MIN_WIDTH, safeWidth - HUD_MARGIN * 2 - HUD_COMPACT_PROGRESS_RIGHT_RESERVE)
    : HUD_DESKTOP_PROGRESS_WIDTH;
  const progressX = isCompact ? HUD_MARGIN + HUD_COMPACT_PROGRESS_X_OFFSET : HUD_MARGIN + HUD_DESKTOP_PROGRESS_X_OFFSET;
  const progressY = isCompact ? HUD_COMPACT_PROGRESS_Y : HUD_DESKTOP_PROGRESS_Y;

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
