Create UI mockup options for the requested EDHB feature.

Use the requested feature for layout, content, workflow, and information architecture.
Use any supplied reference only for visual language: palette, typography, spacing rhythm, corner radius, shadows, density, icon feel, and component treatment.
Do not clone the reference screen's layout or content unless the feature prompt explicitly asks for that.
Favor a tactical, readable, board-first strategy game interface over marketing-page composition.

## Feature Request
# EDHB New Game Hub Mockup Prompt, Round 2

Design a first-screen **New Game Hub** for EDHB, a tactical 2D hex tower-defense browser game. This screen loads first, before gameplay starts, and replaces the current in-game Setup tab.

Use the supplied reference image of the current EDHB desktop game/setup screen for **style only**. Preserve its dark tactical command-shell feel: dense but readable panels, teal command accents, thin borders, compact uppercase metadata, restrained sci-fi styling, grid/field background, and board-first strategy-tool tone. Do **not** copy the reference layout literally, because this feature deliberately moves setup out of the sidebar and into a dedicated first screen.

Avoid the problems from the prior mockup round:

- Do not make a logo-only splash screen.
- Do not use a mostly blank white canvas.
- Do not use a scenic hero image, mountain background, decorative landing page, or marketing composition.
- Do not invent future tabs, deployment/logistics/archive sections, account systems, production map libraries, or settings that do not exist.
- Do not add gameplay options such as starting money, lives, difficulty, or wave configuration.

## Required product behavior

The hub must let the player do these real v1 tasks:

- Start a new game.
- Choose Generated mode and configure only the existing generated settings:
  - Shape: Spiral, Hexagon, Square.
  - Radius: numeric stepper or plus/minus control.
- Choose Authored mode and browse the existing authored-map catalog:
  - Show selected map label.
  - Show source, such as Project map or Session import.
  - Provide Previous Map and Next Map actions.
- Enter Editor mode for the existing authored-map editor workflow:
  - Tools: Add, Erase, Entrance, Goal, Buildable.
  - Make clear that board clicks edit the preview map while editor mode is active.
- Provide current authored-map utility actions:
  - Copy JSON.
  - Import JSON.
  - Save Project when local-dev write access is available.
  - Delete when a project map is selected and local-dev write access is available.
- Show a setup notice/status area for validation messages and project-map capability messages.
- Show a board/map preview connected to the selected setup source.
- Keep a prominent Start Game action visible and clearly primary.

After Start Game, the gameplay screen will have only gameplay sections such as Build, Target, and Intel. The gameplay sidebar and mobile tabs must not include Setup. Reset from gameplay returns to this hub.

## Desired information architecture

Create a dedicated first-screen command center with three clear areas:

1. **Map Source / Mode**
   - A segmented control or compact mode switch for Generated, Authored, Editor.
   - The active mode should be visually obvious.

2. **Settings / Actions**
   - For Generated mode: shape selector and radius control.
   - For Authored mode: selected map, source, Prev/Next.
   - For Editor mode: editor tools and JSON/project actions.
   - This area should use dense command-panel controls rather than large marketing cards.

3. **Preview / Launch**
   - Board preview should be prominent enough to feel like a game setup screen.
   - Start Game should be the dominant final action.
   - Notices should be visible but not louder than Start Game.

It is acceptable to show all three modes' key controls at once if the layout stays readable, but the active mode must be primary. It is also acceptable to use a left command rail plus central preview plus right utility/launch rail if that works better.

## Desktop design target

- 1440x900 desktop should feel like the existing EDHB command shell evolved into a hub.
- The preview board should be central or visually dominant, not hidden in a tiny thumbnail.
- Controls should align to clear rails with consistent padding.
- Start Game should be easy to find without being oversized.
- Editor tools should be visible or one click away.
- JSON/project actions should look secondary and utilitarian.
- No card-in-card nesting.
- No decorative bokeh/orbs.
- No text overlap or clipped labels.

## Mobile design target

- The same design should collapse to a phone-sized flow without losing the preview or Start Game.
- Use stacked panels or a bottom command surface.
- Keep Start Game visible and reachable.
- Keep mode switching clear.
- Avoid tiny dense text that would clip on mobile.

## Tone

This should feel like a tactical pre-run console for HexagonsBestagons: precise, compact, playable, and connected to the current board. The hub should be functional enough that an engineer can implement it with DOM controls around the existing Pixi board preview.

## Reference Handling
A local image reference was supplied and copied into the plan mockups folder.
If an image was uploaded to Stitch, treat it as the style reference and generate new screens that borrow its design language.

## Extracted Style Signals
Colors: none detected
Font families: none detected
Corner radius: none detected
Shadows: none detected
Spacing: none detected

Generate polished, high-fidelity alternatives that are materially different from one another while staying consistent with these style signals.
