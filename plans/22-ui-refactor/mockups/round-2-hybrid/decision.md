# Round Two Hybrid Mockup Decision

Complete this before DOM shell source implementation begins.

## Generation Status

- Stitch desktop generation: Completed on 2026-05-06 after loading credentials from repo-root `.env`. Generated four options under `plans/22-ui-refactor/mockups/round-2-hybrid/desktop/`.
- Stitch mobile generation: Completed on 2026-05-06 after loading credentials from repo-root `.env`. Generated four options under `plans/22-ui-refactor/mockups/round-2-hybrid/mobile/`.
- If generation was skipped, why: not skipped. The earlier missing-credential result was resolved by sourcing `.env`.

## Options Reviewed

- Desktop options:
  - `desktop/option-01.png`: dense right command stack, but the board reads too much like an angled cube/isometric field.
  - `desktop/option-02.png`: strong minimal command shell with top rail, right tower panel, and build deck; board is clean but may be too sparse.
  - `desktop/option-03.png`: strong top-down battlefield, bottom build tray, compact right tower panel, and clear run controls.
  - `desktop/option-04.png`: strong dual side-rail structure and command detail, but the board grid risks feeling less purely top-down.
- Mobile options:
  - `mobile/option-01.png`: compact top status and bottom build panel with decent board presence.
  - `mobile/option-02.png`: strongest app-like bottom tab structure and build deck, with simple status at top.
  - `mobile/option-03.png`: strongest selected-tower detail and upgrade/targeting panel, but the board treatment risks feeling too angled.
  - `mobile/option-04.png`: cleanest board-first mobile build dialog and bottom nav, with the least permanent control clutter.
- Existing local references used:
  - Desktop generation used `plans/22-ui-refactor/pre-exec-plan-mockups/main_screen_two_versions/tactical_command_dark_mode/`.
  - Mobile generation used `plans/22-ui-refactor/pre-exec-plan-mockups/stitch_minimalist_hex_defense/pulse_emitter_upgrade/`.
  - Review also considered the current screenshots under `plans/22-ui-refactor/screenshots/current/`.
- Browser preview:
  - `plans/22-ui-refactor/mockups/round-2-hybrid/index.html`

## Selected Desktop Direction

- Selected option: `desktop/option-03` as the desktop base, borrowing the right-side detail density and restrained panel styling from `desktop/option-02`.
- Board placement: large top-down Pixi battlefield in the main center or left-center region. Keep the route, selected tower range, enemies, projectiles, and buildable/blocked tile state readable at a glance.
- Command shell placement: compact top rail for run/status data, bottom build tray for tower choices and immediate build actions, and one right-side selected-detail rail for selected tile/tower stats, upgrade/sell actions, target mode, and enemy-priority controls.
- Required changes before implementation:
  - Expand the selected-tower and targeting detail area beyond the compressed treatment in `desktop/option-03`.
  - Borrow `desktop/option-02`'s calmer right-panel density, simple section boundaries, and restrained neon styling.
  - Replace generated fictional labels with EDHB's current labels and concepts.
  - Reject angled cube, isometric, 3D, or decorative board treatments.

## Selected Mobile Direction

- Selected option: `mobile/option-02` as the mobile base, borrowing focused build dialogs from `mobile/option-04` and selected-tower detail density from `mobile/option-03`.
- Board placement: persistent top or primary Pixi battlefield that remains inspectable. The board must not collapse into a tiny preview behind controls.
- Command tabs or panels: persistent bottom navigation and tab structure from `mobile/option-02`, focused build dialog behavior from `mobile/option-04`, and dense selected-tower action/detail panels based on `mobile/option-03`.
- Required changes before implementation:
  - Keep bottom tabs compact enough for touch without permanently covering too much board area.
  - Use focused command panels or drawers for Build, Tower, Target, Intel, Upgrades, and Walls rather than stacking every control at once.
  - Replace generated fictional labels with EDHB's current labels and concepts.
  - Reject angled or isometric board styling and avoid modal overload.

## Implementation Notes For Plan 22

- Layout constraints to carry into `index.html` and `styles.css`:
  - Desktop uses a board-first shell with compact top rail, bottom build tray, and right selected-detail rail.
  - Mobile uses a persistent board plus bottom command tabs and focused command panels/drawers.
  - The board host must stay top-down and visually dominant on all breakpoints.
- Command sections to build in the first source pass:
  - Run/status rail with money, lives, wave progress, pause/start, reset, and notices.
  - Build tray/tab with Basic, Laser, Missile, and Boost tower choices.
  - Selected empty-tile build controls with disabled/invalid affordances.
  - Selected tower detail/actions with level, stats, upgrade, sell, target mode, and enemy-priority controls.
  - Setup/generated/authored/editor controls carried forward from the current UI.
- Future tabs to show as placeholders: Build, Tower, Target, Intel, Upgrades, and Walls.
- Visual details to avoid:
  - Isometric, angled cube, or 3D board treatments.
  - Generated fictional names such as `Vector Command`, `Laser Node`, or `Tactical Override`.
  - Permanent panels that shrink the mobile board into a preview.
  - Purple-heavy gradients, oversized decorative frames, and card-in-card composition.
- Notes to add to the ExecPlan Decision Log: Caleb selected the recommended round-two hybrid direction: desktop option 03 as base with option 02 right-panel density; mobile option 02 as base with option 04 build dialogs and option 03 selected-tower detail density.

## Implementation May Begin?

Yes. The round-two hybrid layout direction is selected. Source implementation may begin from Plan 22's selected hybrid path, preserving the constraints and implementation notes above.
