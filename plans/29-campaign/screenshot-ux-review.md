# Screenshot UX Review

## Artifact Paths Reviewed

- `plans/29-campaign/screenshots/before-desktop-menu.png` - 1440x900 baseline setup menu.
- `plans/29-campaign/screenshots/before-desktop-gameplay.png` - 1440x900 baseline gameplay shell.
- `plans/29-campaign/screenshots/before-narrow-menu.png` - narrow baseline setup menu.
- `plans/29-campaign/screenshots/before-mobile-menu.png` - mobile baseline setup menu.
- `plans/29-campaign/screenshots/after-desktop-menu.png` - 1440x900 setup menu with Campaign entry.
- `plans/29-campaign/screenshots/after-desktop-level-select.png` - 1440x900 default campaign level select.
- `plans/29-campaign/screenshots/after-desktop-level-select-unlocked-level2.png` - 1440x900 campaign progress state with Level 1 completed and Level 2 unlocked.
- `plans/29-campaign/screenshots/after-desktop-campaign-gameplay.png` - 1440x900 campaign gameplay with current-level readout.
- `plans/29-campaign/screenshots/after-narrow-level-select.png` - 900x820 two-column level select.
- `plans/29-campaign/screenshots/after-mobile-level-select.png` - 390x844 one-column level select.
- `plans/29-campaign/screenshots/fix-issue77-desktop-level-select.png` - 1280x900 level select after moving Back into the header.
- `plans/29-campaign/screenshots/fix-issue77-mobile-level-select.png` - 390x844 mobile level select after moving Back into the header.
- `plans/29-campaign/screenshots/fix-back-button-hover.png` - 1280x900 level select with the header Back button hovered.
- `plans/29-campaign/screenshots/fix-issue82-desktop-normal-loss-overlay.png` - desktop normal-run loss overlay with Try Again and Main Menu.
- `plans/29-campaign/screenshots/fix-issue82-desktop-campaign-win-overlay.png` - desktop Campaign win overlay with Next Level, Try Again, Level Select, and Main Menu.
- `plans/29-campaign/screenshots/fix-issue82-mobile-normal-loss-overlay.png` - 390x844 mobile normal-run loss overlay.
- `plans/29-campaign/screenshots/fix-issue82-overlay-pointer-actions.png` - desktop Campaign loss overlay after adding direct pointer activation and overlay hover affordance.
- `plans/29-campaign/screenshots/fix-issue82-level-select-after-pointer.png` - desktop level select after activating `Level Select` from the terminal overlay with a raw pointer sequence.
- `plans/29-campaign/screenshots/fix-issue82-overlay-primary-hover.png` - desktop Campaign loss overlay with the primary `Try Again` action hovered.
- `plans/29-campaign/screenshots/fix-issue82-overlay-secondary-hover.png` - desktop Campaign loss overlay with the secondary `Level Select` action highlighted.
- `plans/29-campaign/screenshots/fix-issue82-overlay-main-menu-hover.png` - desktop Campaign loss overlay with the secondary `Main Menu` action highlighted.
- `plans/29-campaign/screenshots/fix-issue82-overlay-level-select-hover-agent-browser.png` - live-game Campaign loss overlay with `Level Select` highlighted after stabilizing unchanged overlay renders.
- `plans/29-campaign/screenshots/fix-issue82-overlay-main-menu-hover-agent-browser.png` - live-game Campaign loss overlay with `Main Menu` highlighted after stabilizing unchanged overlay renders.
- `plans/29-campaign/videos/before-menu-start-gameplay.webm` - baseline menu-to-gameplay workflow.
- `plans/29-campaign/videos/after-campaign-level-start-unlock.webm` - campaign menu-to-level-select-to-gameplay workflow; unlock state is additionally covered by the Level 2 screenshot and tests.

## Findings

No blocking or obvious quality-bar findings remain.

- The desktop setup menu keeps the prior centered composition and adds Campaign without crowding the button stack.
- The desktop level-select grid shows four cards per row, clear progress, readable map previews, distinct unlocked/locked/completed states, and enough card padding. The scrollbar is visible but not covering card content.
- The narrow layout steps down to two columns without text clipping, awkward wrapping, or card overlap.
- The mobile layout stacks cards in one column, keeps the header/progress/card content readable, and preserves touch-sized card controls.
- The issue #77 follow-up screenshots show the Back button in the top header beside progress on desktop and mobile, so returning to the setup menu no longer requires scrolling through level cards.
- The Back hover-state screenshot shows the header Back button now gets a clear cyan border, label color, subtle fill, and inset glow matching the Campaign card hover language.
- The issue #82 overlay screenshots show the run-end dialog centered above a dimmed board and command shell on desktop and mobile. Text fits the dialog, primary actions span the full width, secondary actions have consistent padding, and Campaign-only actions appear only in the Campaign win state.
- The issue #82 pointer-action follow-up shows the Campaign loss overlay still centered and readable after the functional fix, with action buttons staying within the dialog bounds and returning to the level-select grid after a pointer activation.
- The overlay hover screenshots show both secondary action buttons now invert to a bright cyan fill with dark text and glow, without resizing or moving the dialog content. The final `agent-browser` captures confirm those highlights hold in the live game while the command shell continues rendering.
- Campaign gameplay shows the new `Level` row in the bottom status strip without overlapping money, lives, wave, next-wave, tower cards, or the right command panel.
- The video evidence confirms the visible Campaign path reaches gameplay with campaign enemies active and the current-level readout present.

## Fixes Made During Review

- Moved the Campaign level-select Back button from the bottom footer into the header action area and shifted the progress box left to make room, addressing GitHub issue #77.
- Added a scoped hover/focus-visible highlight for the Campaign header Back button.
- Added the terminal win/loss overlay for issue #82 and adjusted the action grid after review so normal-run two-action overlays do not leave Main Menu half-width.
- Routed terminal overlay actions from direct pointer activation and added overlay button hover/cursor affordance so the modal controls behave and read like clickable buttons even when a pointer path does not synthesize a click.
- Strengthened the overlay action hover/focus-visible treatment, and added a pointer-driven hover class, so both `Level Select` and `Main Menu` visibly highlight.
- Stabilized unchanged terminal overlay renders so the game loop no longer replaces hovered action buttons every frame.

## Deferred Issues

None.
