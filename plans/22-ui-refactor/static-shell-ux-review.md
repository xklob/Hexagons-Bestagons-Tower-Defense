# Static Shell Screenshot UX Review

## Intent

This review covers the Plan 22 static approval checkpoint. The screen uses placeholder text and static board markers only. It intentionally does not initialize Pixi, read backend snapshots, enqueue commands, or attach button/input handlers.

## Artifacts Reviewed

- `plans/22-ui-refactor/screenshots/static-shell-review/desktop.png`, 1365 by 768, desktop board-first shell with selected tower rail and bottom build tray.
- `plans/22-ui-refactor/screenshots/static-shell-review/narrow.png`, 900 by 720, narrow desktop shell with compressed right rail and build tray.
- `plans/22-ui-refactor/screenshots/static-shell-review/mobile.png`, 390 by 844, mobile board plus focused build panel and bottom tabs.
- `plans/22-ui-refactor/screenshots/static-shell-review/mobile-320.png`, 320 by 700, small-phone edge case for header and tab text fit.

## Findings And Fixes

- Finding: In the first narrow capture, the bottom resource strip wrapped `Next Fast x6` awkwardly and made the tray feel less deliberate.
  Fix: Increased the narrow resource-strip column, forced compact resource chips to stay on one line, and added overflow handling for long values.

- Finding: The first 320px mobile capture clipped the `EDHB Command Shell` title against the Pause button.
  Fix: Added a fixed small-phone breakpoint that tightens the header spacing and uses smaller fixed title and Pause-button text at widths up to 360px.

- Finding: The native right-rail scrollbar was visually heavier than the selected mockups' restrained panel language.
  Fix: Styled the rail scrollbar with a thin, muted treatment.

## Final Review

The final desktop, narrow, mobile, and 320px mobile captures have no visible text overlap, clipping, or incoherent control collisions. The battlefield remains top-down and visually dominant, the desktop layout follows the selected option-03 board-first structure with option-02 style density in the right rail, and the mobile layout follows the selected option-02 tab model with a focused option-04-like build panel.

Deferred issues: None for the static approval checkpoint. Dynamic state, command enablement, Pixi board rendering, and real event handlers remain intentionally deferred until Caleb approves this rendered direction.
