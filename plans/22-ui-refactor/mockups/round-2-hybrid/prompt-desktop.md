# EDHB Hybrid Command Shell Desktop Mockups

Create four desktop mockup options for EDHB's selected hybrid UI direction.

The screen is a playable top-down sci-fi hex tower-defense game. Pixi will render the central battlefield, but this mockup should show the full browser experience: a DOM command shell wrapped around a top-down Pixi board.

## Core Goal

Design a minimal sci-fi desktop command shell that makes the battlefield the primary visual object while exposing dense controls cleanly. The player should be able to scan money, lives, wave progress, selected tile state, selected tower state, build choices, upgrade/sell actions, targeting controls, enemy-priority controls, setup controls, and notices without crowding the board.

## Required Desktop State

Show one battle screen where a tower is selected and the wave is in progress:

- Large top-down hex board in the center or left-center.
- Dark field background with clean hex geometry and neon route/tower/enemy signals.
- Four real EDHB tower choices only: Basic, Laser, Missile, Boost.
- Selected tower panel with level, range, damage or support stats, upgrade cost, sell value, and current target mode.
- Targeting area with mode selection and enemy-priority ordering.
- Run controls: start or pause, reset, wave progress, money, lives, tick or compact status if useful.
- Notice/status strip that can display simulation feedback.
- Placeholder affordances for future tabs: Build, Tower, Targeting, Intel, Upgrades, Walls. These should feel real but not dominate the current screen.

## Visual Direction

Use a restrained minimal sci-fi look influenced by geoDefense Swarm and Colony Defense:

- Top-down only. No isometric board, no 3D perspective, no decorative cockpit frame.
- Dark battlefield with high-contrast neon geometry.
- Compact command surfaces with clear rails, section labels, and readable disabled states.
- Prefer sharp or lightly chamfered panels over large rounded cards.
- Use cyan/teal for primary commands, blue for path/route, red/magenta for threat, amber for projectiles/rewards, and muted text for secondary metadata.
- Keep the board readable at a glance. Effects must not obscure route, towers, enemies, ranges, or projectiles.

## Layout Exploration

Explore genuinely different desktop compositions:

- Option with right-side command stack and top status rail.
- Option with left status/intel rail and right selected-action rail.
- Option with bottom command tray for build/actions plus compact side details.
- Option with tabbed command shell that previews future Intel, Upgrades, and Walls surfaces.

Do not copy fictional names, labels, or gameplay concepts from the reference mockups. Use EDHB's current concepts and keep any future surfaces generic.

## Hard Constraints

- No landing page, no marketing hero, no explanatory feature text.
- No card-in-card layouts.
- No oversized decorative panels that shrink the board.
- No one-note purple or blue-purple gradient palette.
- Text must fit within controls and panels at desktop size.
- The mockup should look implementable in plain HTML/CSS plus a Pixi canvas, with no extra frontend framework.
