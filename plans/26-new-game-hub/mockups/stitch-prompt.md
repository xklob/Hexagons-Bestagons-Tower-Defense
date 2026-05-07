Create UI mockup options for the requested EDHB feature.

Use the requested feature for layout, content, workflow, and information architecture.
Use any supplied reference only for visual language: palette, typography, spacing rhythm, corner radius, shadows, density, icon feel, and component treatment.
Do not clone the reference screen's layout or content unless the feature prompt explicitly asks for that.
Favor a tactical, readable, board-first strategy game interface over marketing-page composition.

## Feature Request
# EDHB New Game Hub Mockup Prompt, Round 3

Design a first-screen **main menu** for EDHB, a tactical 2D hex tower-defense browser game. Simplicity is the priority. The player should land on a calm menu with a small amount of text and a few large rectangular actions centered in the screen.

This is not a tactical dashboard, not a command center, and not an in-game sidebar. Do not include sidebars, top bars, bottom status bars, left rails, right rails, tabs, tool rails, dense telemetry strips, or busy data panels on the first screen. The first screen should feel like a clean game start menu.

## Core first-screen layout

Create a main menu with:

- Centered title: `HexagonsBestagons`.
- Optional short subtitle, no more than one concise line.
- A vertical stack or compact grid of large rectangular buttons in the center:
  - `Start Game`
  - `New Game Settings`
  - `Map Editor`
  - `Load Authored Map` or `Authored Maps`
- A small, quiet notice/status line below the buttons for setup validation or project-map availability.
- A subtle background that can hint at the hex battlefield, such as a dim hex grid or blurred board preview, but it must not compete with the buttons.

The large buttons should be the dominant UI. They should be wide enough to read instantly, with clear hover/active/disabled affordance potential. Keep spacing generous and labels centered.

## Required behavior behind the menu

The mockup can show one representative expanded state or a secondary panel/modal for settings, but the first screen must stay simple. Use one of these acceptable patterns:

- `New Game Settings` opens a centered modal/panel with generated settings.
- `Authored Maps` opens a centered modal/panel with the authored map picker.
- `Map Editor` opens editor mode or a modal with editor entry controls.
- `Start Game` starts with the currently selected/default settings.

The implementation must support the existing v1 setup functionality somewhere in this menu flow:

- Generated settings:
  - Shape: Spiral, Hexagon, Square.
  - Radius: plus/minus or numeric stepper.
- Authored maps:
  - Selected map label.
  - Source label such as Project map or Session import.
  - Previous Map and Next Map actions.
- Map editor:
  - Entry to the existing editor workflow.
  - Editor tools can appear after entering editor mode: Add, Erase, Entrance, Goal, Buildable.
- JSON/project utilities can be tucked into the settings/editor surfaces:
  - Copy JSON.
  - Import JSON.
  - Save Project when local-dev write access is available.
  - Delete when a project map is selected and local-dev write access is available.

Do not put all of those secondary controls on the first screen. The first screen should show the main menu; secondary setup details may appear in one focused modal, panel, or expanded state.

## Visual direction

Use EDHB's existing tactical dark game style, but simplify it:

- Dark field background.
- Thin teal or cyan accent borders.
- High-contrast text.
- Rectangular buttons with minimal radius.
- Restrained glow or highlight only around primary actions.
- No decorative orbs, no marketing hero, no scenic landscape, no space-operations language.
- No white empty canvas.
- No placeholder future sections.
- No small dense command labels scattered around the edges.

The screen should be implementable with DOM controls over or beside the existing Pixi canvas, but the mockup should not look like the gameplay command shell.

## Desktop target

At 1440x900, the menu should have a centered composition. The title and buttons should occupy the visual center. Background board/hex detail may be full-screen and subtle. There should be no sidebar, no top nav, and no bottom bar.

## Mobile target

At phone width, the same concept should become a stacked centered menu. Buttons should remain large and readable. Text must not clip or overlap.

## Avoid from prior rounds

- No logo-only splash.
- No blank white page.
- No scenic hero image.
- No rail/sidebar/topbar command shell.
- No "deployment", "sector", "stratcom", "ops", "loadout", "archives", or fake system-navigation labels.
- No settings that EDHB does not currently have.

## Extracted Style Signals
Colors: none detected
Font families: none detected
Corner radius: none detected
Shadows: none detected
Spacing: none detected

Generate polished, high-fidelity alternatives that are materially different from one another while staying consistent with these style signals.
