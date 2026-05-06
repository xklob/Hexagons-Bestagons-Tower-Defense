/**
 * Pixi UI widget construction helpers for the canvas HUD.
 *
 * These helpers create reusable `@pixi/ui` buttons, progress bars, and text
 * objects from the shared frontend palette. They do not decide where widgets are
 * positioned or whether they are enabled.
 */

import { FancyButton, ProgressBar, Select } from "@pixi/ui";
import { Graphics, Text, type TextStyleOptions } from "pixi.js";
import {
  BUTTON_HEIGHT,
  COLORS,
  PROGRESS_HEIGHT
} from "./constants.js";

/** Semantic HUD text roles used by the canvas text layer. */
export type HudTextStyle = "title" | "heading" | "label" | "value" | "success";

/**
 * Creates one reusable Pixi UI button with graphics-backed states.
 *
 * Using generated Graphics views avoids adding image assets while still testing
 * `@pixi/ui` button state, disabled behavior, and press signals.
 */
export function createHudButton(label: string, width: number, onPress: () => void): FancyButton {
  return createHudButtonWithHeight(label, width, BUTTON_HEIGHT, onPress);
}

/**
 * Creates one Pixi UI button with a custom height for dense ranked controls.
 *
 * The selected-tower priority list needs row-sized controls instead of the
 * standard footer button height. Sharing the same state graphics keeps those
 * smaller controls visually consistent with the rest of the HUD.
 */
export function createHudButtonWithHeight(label: string, width: number, height: number, onPress: () => void): FancyButton {
  const button = new FancyButton({
    defaultView: createButtonView(width, height, COLORS.command, COLORS.gridMuted),
    hoverView: createButtonView(width, height, COLORS.commandHover, COLORS.textMuted),
    pressedView: createButtonView(width, height, COLORS.commandPressed, COLORS.text),
    disabledView: createButtonView(width, height, COLORS.disabled, COLORS.gridMuted),
    text: createButtonText(label),
    padding: height < BUTTON_HEIGHT ? 3 : 8,
    contentFittingMode: "default"
  });

  button.onPress.connect(() => {
    onPress();
  });

  return button;
}

/** Creates a graphics-backed dropdown selector from the existing HUD palette. */
export function createHudSelect(
  labels: readonly string[],
  width: number,
  height: number,
  selected: number,
  onSelect: (index: number) => void,
  visibleItems?: number
): Select {
  const select = new Select();

  configureHudSelect(select, labels, width, height, selected, visibleItems);
  select.onSelect.connect((index) => {
    onSelect(index);
  });

  return select;
}

/** Rebuilds the dropdown's views when selected value or responsive width changes. */
export function configureHudSelect(
  select: Select,
  labels: readonly string[],
  width: number,
  height: number,
  selected: number,
  visibleItems = 5
): void {
  const safeLabels = labels.length > 0 ? [...labels] : [""];
  const selectedIndex = Math.min(Math.max(0, selected), safeLabels.length - 1);
  const visibleItemCount = Math.min(Math.max(1, visibleItems), safeLabels.length);

  select.init({
    closedBG: createButtonView(width, height, COLORS.command, COLORS.gridMuted),
    openBG: new Graphics()
      .roundRect(0, 0, width, height * (visibleItemCount + 1), 6)
      .fill({ color: COLORS.panel, alpha: 0.38 })
      .stroke({ color: COLORS.grid, alpha: 0.9, width: 1 }),
    selected: selectedIndex,
    selectedTextOffset: { x: 0, y: 0 },
    textStyle: createButtonTextStyle(),
    visibleItems: visibleItemCount,
    items: {
      items: safeLabels,
      backgroundColor: { color: COLORS.panelMuted, alpha: 0.98 },
      hoverColor: { color: COLORS.commandPressed, alpha: 0.98 },
      width,
      height,
      radius: 0,
      textStyle: createButtonTextStyle()
    },
    scrollBox: {
      width,
      height: height * visibleItemCount,
      radius: 0
    }
  });
  select.close();
}

/** Creates the wave percentage progress bar from graphics views. */
export function createProgressBar(): ProgressBar {
  return new ProgressBar({
    bg: new Graphics().roundRect(0, 0, 220, PROGRESS_HEIGHT, 4).fill({ color: COLORS.panelMuted }),
    fill: new Graphics().roundRect(0, 0, 220, PROGRESS_HEIGHT, 4).fill({ color: COLORS.path }),
    progress: 0
  });
}

/** Creates one HUD text object with a semantic style role. */
export function createHudText(text: string, style: HudTextStyle): Text {
  return new Text({
    text,
    style: {
      fill: getTextFill(style),
      fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
      fontSize: getTextSize(style),
      fontWeight: style === "title" || style === "heading" || style === "value" ? "700" : "500"
    }
  });
}

/** Builds a rectangular Graphics view for one button state. */
export function createButtonView(width: number, height: number, fillColor: number, strokeColor: number): Graphics {
  return new Graphics()
    .roundRect(0, 0, width, height, 6)
    .fill({ color: fillColor, alpha: 0.95 })
    .stroke({ color: strokeColor, alpha: 0.85, width: 1 });
}

/** Creates the text view used inside a Pixi UI button. */
export function createButtonText(label: string): Text {
  return new Text({
    text: label,
    style: createButtonTextStyle()
  });
}

/** Returns the shared Pixi text style used by button and dropdown labels. */
function createButtonTextStyle(): TextStyleOptions {
  return {
    fill: COLORS.text,
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
    fontSize: 13,
    fontWeight: "700"
  };
}

/** Chooses the numeric text fill used by one HUD style role. */
export function getTextFill(style: HudTextStyle): number {
  if (style === "label") {
    return COLORS.textMuted;
  }

  if (style === "success") {
    return COLORS.command;
  }

  return COLORS.text;
}

/** Chooses the compact HUD text size used by one style role. */
export function getTextSize(style: HudTextStyle): number {
  if (style === "title") {
    return 20;
  }

  if (style === "heading") {
    return 15;
  }

  if (style === "label" || style === "success") {
    return 11;
  }

  return 13;
}
