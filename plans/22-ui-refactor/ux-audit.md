# Current UX Audit For UI Refactor

This audit reviews the current EDHB Pixi UI before any issue #48 implementation code changes. It follows the local `review-ui-screenshots` checklist: inspect each screenshot region by region, compare responsive layouts, and call out issues that affect a professional controls-first tower-defense UI.

## Artifacts Reviewed

Screenshots:

- `plans/22-ui-refactor/screenshots/current/desktop-setup.png` at 1440 by 900, setup state.
- `plans/22-ui-refactor/screenshots/current/desktop-selected-empty-tile.png` at 1440 by 900, running state with an empty buildable tile selected.
- `plans/22-ui-refactor/screenshots/current/desktop-selected-tower.png` at 1440 by 900, running state with a basic tower selected.
- `plans/22-ui-refactor/screenshots/current/desktop-active-wave-projectiles.png` at 1440 by 900, active wave with enemies and projectile motion visible.
- `plans/22-ui-refactor/screenshots/current/desktop-target-mode-open.png` at 1440 by 900, target-mode selector open.
- `plans/22-ui-refactor/screenshots/current/desktop-enemy-priority.png` at 1440 by 900, enemy-type targeting priority controls visible.
- `plans/22-ui-refactor/screenshots/current/narrow-setup.png` at 820 by 700, setup state.
- `plans/22-ui-refactor/screenshots/current/narrow-selected-empty-tile.png` at 820 by 700, running state with a buildable tile selected.
- `plans/22-ui-refactor/screenshots/current/mobile-setup.png` at 390 by 844, setup state.
- `plans/22-ui-refactor/screenshots/current/mobile-selected-empty-tile.png` at 390 by 844, running state with a buildable tile selected.

Video:

- `plans/22-ui-refactor/videos/current/desktop-current-build-targeting-workflow.webm`, desktop workflow showing start, select, build, target-mode menu, and enemy-priority selection.

Capture note: agent-browser low-level mouse commands did not consistently deliver Pixi canvas clicks in this environment. The final interactive desktop captures and video used browser-dispatched pointer events against the same canvas event path the app handles in normal play.

## Findings

### High Severity

1. Mobile battle readability is too small for a controls-first game loop.

   In `mobile-setup.png` and `mobile-selected-empty-tile.png`, the top HUD and lower panels are readable, but the board is reduced to a small cluster between them. The route, enemies, selected tile, range ring, and projectile motion are hard to inspect. This will not scale to walls, sidegrades, homing missiles, or additional tower effects because the battlefield is already near the minimum readable size.

2. The selected-tile and selected-tower areas do not have a scalable information architecture.

   In desktop and narrow selected states, the existing panels work for four tower buttons, one selected tower, and one targeting block. They are not ready for a Wall build option, wall conversion buttons, sidegrade choices, additional towers, or an arsenal/upgrade surface. The current panel model is mostly "show every control in this panel" rather than tabs, modes, or a clear command hierarchy.

3. The current UI is visually serviceable but not yet aligned with the desired minimal sci-fi identity.

   The current color palette is restrained and readable, but it looks like a developer HUD rather than a polished geoDefense Swarm or Colony Defense-inspired command surface. The board uses muted hex fills and blue routes; it lacks the deliberate neon geometry, sharper sci-fi surface language, and top-down battlefield drama requested for issue #48.

### Medium Severity

4. Desktop has unused board space but the composition still feels panel-bound.

   In desktop setup and selected states, the board has generous empty space, while the top HUD, right panel, and notice strip occupy fixed bands. The battlefield is readable, but the composition does not make the route feel like the primary game object. The planned redesign should use the available space more intentionally, especially if a command-console side layout is selected.

5. Targeting controls are dense and hard to contextualize.

   `desktop-target-mode-open.png` shows a long dropdown that visually extends beyond the action panel. `desktop-enemy-priority.png` shows five priority rows plus Up and Down buttons; the controls fit, but they read as raw configuration rather than a polished tactical command. Future sidegrades or enemy intel would make this area crowded without a stronger control grouping model.

6. Notice placement competes with the battlefield on desktop and mobile.

   The notice strip is clear, but it spans the lower desktop view and sits between board and panels on mobile. It works for developer feedback, but a polished game UI should distinguish transient alerts, persistent status, and command feedback without consuming such a large fixed area.

7. Build and tower choice controls are button-label heavy.

   Existing tower choices and commands are readable, but the style depends on text-heavy rectangular buttons. The requested minimal sci-fi direction should shift toward compact icon-plus-label treatments, selected state indicators, and denser but clearer command surfaces.

### Lower Severity

8. The top HUD has weak scan hierarchy for future complexity.

   Health, money, enemies, wave progress, current wave, next wave, and run controls all fit now. Once additional status effects, super towers, wall state, or enemy intel arrive, this horizontal area will need clearer grouping and possibly state-specific compression.

9. The board entities are readable but not distinctive enough for a future polished pass.

   Enemies, projectiles, range rings, and tower bodies are visible. They do not yet have the crisp neon silhouettes, missile-like motion affordances, wall blocker identity, or enemy-class visual language that the future plans imply.

10. Setup and gameplay share the same panel language.

   Setup controls, selected-tile controls, and selected-tower controls all use similar panel blocks. This is consistent, but it does not help a player quickly understand which mode they are in. A redesign should make setup, battle, upgrades, intel, and arsenal modes more distinct without leaving the top-down game surface.

## Direction Implications

The audit supports a controls-first redesign, but not by simply adding more controls to the current right panel. The next direction package should compare:

- A canvas-only command HUD that uses better panel hierarchy, tabs, and data-driven controls inside Pixi.
- A hybrid DOM plus Pixi command shell where Pixi owns the top-down board and combat visuals, while DOM owns dense panels, tabs, intel, arsenal, upgrade, sidegrade, and wall-conversion controls.

The strongest local mockup reference for desktop is `pre-exec-plan-mockups/main_screen_two_versions/tactical_command_dark_mode/screen.png`, because it reserves a large top-down field and uses left/right command surfaces. The strongest mobile references are `stitch_minimalist_hex_defense/enemy_intel/screen.png`, `glitch_wave_upgrade/screen.png`, and `pulse_emitter_upgrade/screen.png`, because they imply secondary screens for dense controls instead of trying to keep every control visible on the battlefield.

## Screenshot UX Review

Artifacts reviewed: all paths listed above.

Viewports and states inspected: desktop 1440 by 900 setup, selected empty tile, selected tower, active wave/projectiles, target-mode menu, enemy-priority controls; narrow 820 by 700 setup and selected empty tile; mobile 390 by 844 setup and selected empty tile.

Findings: high-severity mobile board readability, high-severity control scalability, high-severity visual-identity gap, plus medium and lower-severity composition, targeting, notice, button-density, hierarchy, entity-language, and mode-distinction issues.

Fixes made during this task: none. This task is the current-state audit and direction package before implementation.

Deferred issues: all findings are deferred to the selected UI refactor direction. The plan intentionally stops before code changes until the user selects canvas-only or hybrid DOM plus Pixi.
