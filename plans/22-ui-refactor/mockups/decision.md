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

- Selected option:
- Constraints:
- Changes requested before implementation:
- Notes to record in the ExecPlan Decision Log:

## Implementation May Begin?

No. This file is still a decision template. Update `Selected Direction` first, then revise `plans/22-ui-refactor.md` with concrete implementation details before editing `src/frontend/`, `index.html`, or root control documents.
