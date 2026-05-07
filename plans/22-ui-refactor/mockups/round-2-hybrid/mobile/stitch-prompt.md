Create UI mockup options for the requested EDHB feature.

Use the requested feature for layout, content, workflow, and information architecture.
Use any supplied reference only for visual language: palette, typography, spacing rhythm, corner radius, shadows, density, icon feel, and component treatment.
Do not clone the reference screen's layout or content unless the feature prompt explicitly asks for that.
Favor a tactical, readable, board-first strategy game interface over marketing-page composition.

## Feature Request
# EDHB Hybrid Command Shell Mobile Mockups

Create four mobile mockup options for EDHB's selected hybrid UI direction.

The screen is a playable top-down sci-fi hex tower-defense game on a phone. Pixi renders the battlefield, and DOM renders command tabs or panels. The mockup should solve the current mobile problem: controls remain readable, but the board must not shrink into a tiny preview.

## Core Goal

Design a minimal mobile command shell where the top-down board remains inspectable and the player can switch between compact command surfaces for build, selected tower, targeting, setup, intel, and upgrades.

## Required Mobile States

Show a battle screen with either a selected empty buildable tile or a selected tower:

- Top-down hex board with route, towers, enemies, and selection highlight.
- Compact top status with money, lives, wave progress, and pause/reset access.
- Bottom or side command tabs that can expose Build, Tower, Targeting, Intel, Upgrades, and Setup/Map without covering the whole board by default.
- For selected empty tile: build controls for Basic, Laser, Missile, Boost and clear affordance for invalid/disabled build.
- For selected tower: upgrade, sell, target mode, and enemy-priority controls.
- Notice/status message that is readable but does not steal permanent board space.

## Visual Direction

Use a restrained minimal sci-fi look influenced by geoDefense Swarm and Colony Defense:

- Top-down only. No isometric board, no 3D, no heavy shadows that imply angled tiles.
- Dark battlefield, clean neon geometry, compact command panels.
- Use cyan/teal for primary actions, blue for routes, red/magenta for threats, amber for projectiles/rewards, and muted text for secondary metadata.
- Controls should feel touchable without becoming oversized.
- Tab labels may be icon plus short text, but avoid tutorial copy or visible instructions.

## Layout Exploration

Explore genuinely different mobile compositions:

- Option with persistent board and collapsible bottom command drawer.
- Option with board plus bottom tab bar and a compact selected panel.
- Option with portrait split: board top, focused command surface bottom.
- Option with temporary full-height secondary surfaces for Intel or Upgrades, while preserving a clear path back to the board.

Do not copy fictional names, labels, or gameplay concepts from the reference mockups. Use EDHB's current concepts and keep future surfaces generic.

## Hard Constraints

- No landing page, no marketing hero, no explanatory feature text.
- No board-as-thumbnail layout.
- No card-in-card layouts.
- No one-note purple or blue-purple gradient palette.
- Text must fit within touch controls and panel rows.
- The mockup should look implementable in plain HTML/CSS plus a Pixi canvas, with no extra frontend framework.

## Reference Handling
A local bundle reference was supplied and copied into the plan mockups folder.
If an image was uploaded to Stitch, treat it as the style reference and generate new screens that borrow its design language.

## Extracted Style Signals
Colors: rgba(26,27,58,0.5)
Font families: none detected
Corner radius: none detected
Shadows: none detected
Spacing: none detected

Generate polished, high-fidelity alternatives that are materially different from one another while staying consistent with these style signals.
