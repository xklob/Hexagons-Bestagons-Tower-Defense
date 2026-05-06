# Round 1 Direction Comparison

This document compares the two implementation directions for issue #48 before any UI source code changes. It uses the current-state audit in `plans/22-ui-refactor/ux-audit.md`, the user's stated references, and the exported Stitch mockups under `plans/22-ui-refactor/pre-exec-plan-mockups/`.

No live Stitch generation was run for this round. The local environment did not expose `STITCH_API_KEY`, `STITCH_ACCESS_TOKEN`, or `GOOGLE_CLOUD_PROJECT`, and the user already supplied exported mockups for this pre-implementation comparison.

## Design Target

The target is a minimal top-down sci-fi tower-defense interface:

- Inspired by geoDefense Swarm for neon geometry, open hex/grid play, simple tower silhouettes, and readable path pressure.
- Inspired by Colony Defense for minimalist sci-fi restraint and clear battlefield-first tower-defense readability.
- Controls-first by user preference: dense tower, wall, sidegrade, upgrade, targeting, and intel workflows should be first-class rather than squeezed in as afterthoughts.
- Still top-down: no isometric board, no 3D view, no decorative landing-page framing.

## Current UX Pressure

The current UI works for the prototype but is close to its scalability limit:

- Mobile gives readable controls but shrinks the board too far for route, range, enemy, and projectile inspection.
- The selected-tile and selected-tower panels are already dense with four tower types, one target-mode menu, and priority controls.
- Planned walls, wall conversion, sidegrades, additional towers, enemy intel, and homing-missile readouts need more structured control surfaces.
- The current visual language is readable but not yet the requested minimal neon sci-fi style.

## Option A: Canvas-Only Redesign

Canvas-only keeps all visible game UI inside Pixi and `@pixi/ui`. It preserves the current single-surface architecture: `index.html` owns only `#stage-host`, `main.ts` mounts Pixi, `BoardRenderer` draws the top-down game field, and HUD renderers/controls draw panels and buttons in the same canvas.

Implementation shape:

- Refactor `hudMetrics.ts` into a more expressive layout model with battle, setup, selected, targeting, intel, and upgrade regions.
- Refactor `hudControls.ts` from hardcoded buttons into data-driven control groups, tab rows, and command lists.
- Keep `HudRenderer` and `BoardRenderer` as Pixi renderers, but split large panel drawing responsibilities if files approach the 600-line maintainability threshold.
- Use the existing `@pixi/ui` controls for buttons/selectors and build custom Pixi graphics for tabs, neon frames, and icon-like tower choices.

UX fit:

- Strong fit for a unified game-canvas feel.
- Good fit for neon geometry and top-down battle visuals.
- Weaker fit for dense text-heavy secondary screens such as enemy intel, tower details, sidegrades, and upgrade lists.
- Mobile remains risky because every control competes with board space inside the same fixed canvas.

Architecture impact:

- Lowest architectural disruption.
- No new UI ownership layer, no DOM command shell, no new framework.
- Keeps accessibility and text layout limitations of canvas-rendered controls.
- Future complex panels may continue to be harder to implement and test than DOM equivalents.

Best mockup input:

- `pre-exec-plan-mockups/stitch_minimalist_hex_defense/cyberpunk_game_screen/screen.png` for mobile battle layout.
- `pre-exec-plan-mockups/main_screen_two_versions/main_game_interface/screen.png` for compact bottom-nav battle ideas.

Primary risks:

- Rebuilding richer controls in Pixi may increase custom layout code and future maintenance cost.
- Text measurement, wrapping, scrolling, focus, hover, and dense menus remain manual.
- The result may still feel like a polished HUD rather than a scalable game command shell.

## Option B: Hybrid DOM Command Shell Plus Pixi Board

Hybrid keeps Pixi focused on the top-down board, route, towers, ranges, enemies, projectiles, combat effects, and selection highlights. DOM owns dense command surfaces: top status, build/arsenal controls, selected tower details, targeting, upgrades, sidegrades, wall conversion, enemy intel, setup controls, and mobile tabs.

Implementation shape:

- Keep `RunController`, snapshots, and simulation commands unchanged.
- Keep `BoardRenderer` in Pixi for battlefield rendering.
- Add a DOM command shell mounted alongside or over the canvas in `index.html`.
- Add a typed frontend view-model boundary so DOM controls receive read-only snapshot-derived state and call typed handlers that enqueue public backend commands through `FrontendGameApp`.
- Move dense panels into HTML/CSS with no new frontend framework unless a future explicit plan approves one.
- Use CSS for the minimal sci-fi visual system: dark surfaces, sharp or lightly chamfered panels, neon green/magenta/cyan accents, compact tab bars, icon-plus-label controls, and responsive mobile mode screens.

UX fit:

- Strongest fit for controls-first workflows.
- Strongest fit for secondary screens suggested by the exported `enemy_intel`, `glitch_wave_upgrade`, and `pulse_emitter_upgrade` mockups.
- Better fit for mobile because board and command tabs can be composed with normal responsive layout instead of every control consuming canvas space.
- Still supports a top-down battle surface if the Pixi board remains the main visual object.

Architecture impact:

- Meaningful but manageable architecture change.
- Requires updating `index.html`, `styles.css`, `main.ts`, `gameApp.ts`, and root docs to explain the split.
- Requires careful pointer coordination so DOM panels block DOM interaction while Pixi board clicks still select tiles.
- Requires tests for pure view-model helpers and command routing.

Best mockup input:

- `pre-exec-plan-mockups/main_screen_two_versions/tactical_command_dark_mode/screen.png` for desktop battle command shell.
- `pre-exec-plan-mockups/stitch_minimalist_hex_defense/enemy_intel/screen.png` for enemy and wave intel.
- `pre-exec-plan-mockups/stitch_minimalist_hex_defense/glitch_wave_upgrade/screen.png` and `pulse_emitter_upgrade/screen.png` for upgrade and tower-detail surfaces.

Primary risks:

- Adds a second rendering/control surface.
- Requires disciplined boundaries so DOM does not own game rules.
- Requires more root documentation updates because the current docs explicitly describe a Pixi-only visible UI.

## Recommendation

Recommend Option B, the hybrid DOM command shell plus Pixi board, for the next design round.

The reason is not that DOM is inherently better. The reason is that the user selected a controls-first redesign, and the current plus planned control surface is large: walls, wall conversion, additional towers, sidegrades, enemy-type targeting, tower upgrades, enemy intel, setup/editor controls, and missile stat/visual feedback. The supplied mockups also point this way: the most convincing desktop option is a command-shell composition, and the mobile mockups are secondary screens rather than one crowded battle HUD.

The selected implementation must still preserve EDHB's architecture:

- Backend simulation remains authoritative.
- DOM and Pixi both consume snapshots.
- DOM and Pixi both send intent through typed handlers that enqueue public commands.
- No UI layer mutates `GameState`.
- The battlefield remains top-down and readable.

## Direction Gate

Implementation must stop here until `plans/22-ui-refactor/mockups/decision.md` records the user's selected direction.

Valid selections:

- `Hybrid DOM command shell plus Pixi board`
- `Canvas-only Pixi HUD redesign`
- `Hybrid with specific constraints`
- `Canvas-only with specific constraints`
- `Request another mockup round before choosing`

After selection, update `plans/22-ui-refactor.md` with concrete implementation files, interfaces, tests, root-doc updates, before/after artifact paths, and line-count review steps before editing source code.
