/**
 * Pixi UI widget construction helpers for the canvas HUD.
 *
 * These helpers create reusable `@pixi/ui` buttons, progress bars, and text
 * objects from the shared frontend palette. They do not decide where widgets are
 * positioned or whether they are enabled.
 */

import { FancyButton, ProgressBar } from "@pixi/ui";
import { Graphics, Text } from "pixi.js";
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
  const button = new FancyButton({
    defaultView: createButtonView(width, BUTTON_HEIGHT, COLORS.command, COLORS.gridMuted),
    hoverView: createButtonView(width, BUTTON_HEIGHT, COLORS.commandHover, COLORS.textMuted),
    pressedView: createButtonView(width, BUTTON_HEIGHT, COLORS.commandPressed, COLORS.text),
    disabledView: createButtonView(width, BUTTON_HEIGHT, COLORS.disabled, COLORS.gridMuted),
    text: createButtonText(label),
    padding: 8,
    contentFittingMode: "default"
  });

  button.onPress.connect(() => {
    onPress();
  });

  return button;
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
    style: {
      fill: COLORS.text,
      fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
      fontSize: 13,
      fontWeight: "700"
    }
  });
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
