# UI Refactor Direction Decision

Complete this file before issue #48 implementation code changes begin.

## Options Reviewed

- Hybrid DOM command shell plus Pixi board
- Canvas-only Pixi HUD redesign

Supporting comparison:

- `plans/22-ui-refactor/mockups/round-1/direction-comparison.md`

Current-state audit:

- `plans/22-ui-refactor/ux-audit.md`

Local mockup inputs:

- `plans/22-ui-refactor/pre-exec-plan-mockups/main_screen_two_versions/tactical_command_dark_mode/screen.png`
- `plans/22-ui-refactor/pre-exec-plan-mockups/main_screen_two_versions/main_game_interface/screen.png`
- `plans/22-ui-refactor/pre-exec-plan-mockups/stitch_minimalist_hex_defense/cyberpunk_game_screen/screen.png`
- `plans/22-ui-refactor/pre-exec-plan-mockups/stitch_minimalist_hex_defense/enemy_intel/screen.png`
- `plans/22-ui-refactor/pre-exec-plan-mockups/stitch_minimalist_hex_defense/glitch_wave_upgrade/screen.png`
- `plans/22-ui-refactor/pre-exec-plan-mockups/stitch_minimalist_hex_defense/pulse_emitter_upgrade/screen.png`

## Recommended Direction

Hybrid DOM command shell plus Pixi board.

Rationale: the user selected a controls-first redesign, and the near-term control surface includes walls, wall conversion, additional towers, sidegrades, enemy-type targeting, tower upgrades, enemy intel, setup/editor controls, and missile stat/visual feedback. DOM is better suited to dense responsive command surfaces, while Pixi should remain focused on the top-down battlefield and combat visualization.

## Selected Direction

- Selected option: Hybrid DOM command shell plus Pixi board.
- Constraints:
  - Pixi remains the top-down battlefield renderer for board cells, route, towers, ranges, enemies, projectiles, combat effects, and selection highlights.
  - DOM owns dense command surfaces: top status, run controls, setup controls, selected tile and tower panels, tower picker, targeting controls, enemy-priority controls, notices, and future tabs for walls, upgrades, sidegrades, arsenal, and enemy intel.
  - DOM controls may read snapshot-derived presentation state and call typed frontend callbacks, but they must not mutate backend `GameState` or duplicate gameplay constants that belong in snapshots.
  - No new frontend framework, rendering stack, persistence layer, isometric board, or 3D presentation is part of this selection.
  - The final visual style should stay minimal top-down sci-fi: dark battlefield, restrained command panels, geometric neon accents, compact controls, and strong board readability.
- Changes requested before implementation: complete the round-two hybrid visual mockup gate before source changes.
- Notes to record in the ExecPlan Decision Log: Caleb selected the recommended hybrid direction because it best supports the controls-first redesign and the expected growth in wall, upgrade, sidegrade, targeting, intel, and arsenal workflows. Caleb later completed the round-two visual gate by selecting desktop `option-03` plus `option-02` right-panel density and mobile `option-02` plus `option-04` build dialogs and `option-03` selected-tower detail density.

## Implementation May Begin?

Yes. This file clears the architecture direction, and `plans/22-ui-refactor/mockups/round-2-hybrid/decision.md` clears the concrete desktop/mobile layout direction. Source implementation may begin from `plans/22-ui-refactor.md`.
