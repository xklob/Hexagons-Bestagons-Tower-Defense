# Screenshot UX Review

## Artifacts Reviewed

- Desktop 1440x900, gameplay baseline: `plans/32-settings-fps-indicator/screenshots/before-desktop.png`
- Desktop 1440x900, Settings open with FPS enabled: `plans/32-settings-fps-indicator/screenshots/after-desktop.png`
- Tablet/narrow desktop 820x1180, gameplay baseline: `plans/32-settings-fps-indicator/screenshots/before-tablet.png`
- Tablet/narrow desktop 820x1180, paused gameplay with Settings open and FPS enabled: `plans/32-settings-fps-indicator/screenshots/after-tablet.png`
- Mobile 390x844, gameplay baseline: `plans/32-settings-fps-indicator/screenshots/before-mobile.png`
- Mobile 390x844, paused gameplay with Settings open and FPS enabled: `plans/32-settings-fps-indicator/screenshots/after-mobile.png`
- Matching before/after workflow videos in `plans/32-settings-fps-indicator/videos/`.

## Findings

Blocking: None.

Major: None.

Minor findings fixed during implementation:

- The first mobile after-capture truncated the `HexagonsBestagons` title once the FPS badge and third top-rail icon were present. The mobile title font, letter spacing, FPS badge padding, and top-action minimum width were tightened; the final mobile screenshot shows the full title and FPS badge without overlap.
- The first tablet after-capture hit the terminal overlay because the run advanced while browser automation opened Settings. The final tablet and mobile captures pause immediately after the first frame, leaving the settings menu, FPS state, board, command panel, and top rail visible for review.
- The first settings icon read more like a circle/slash than a settings control. It was replaced with a compact sliders-style CSS icon that reads as a settings affordance on desktop and mobile.

## Region Review

Desktop:

- Top rail: `HexagonsBestagons` and `FPS 14` sit together at the left with clear separation. The status, Settings, Resume, and Reset controls align on the right and retain enough internal padding.
- Settings menu: The menu is anchored under the Settings button, uses the same dark panel and cyan border language as other command controls, and does not cover the board. The Show FPS toggle reads as an intentional switch with clear on state.
- Board and command panels: No new overlap or clipping. The menu overlays the right command rail, not the route or tower deck. Existing status chips, tower cards, selected-tile panel, and notice remain readable.

Tablet/narrow desktop:

- Top rail: The title, FPS badge, status chip, Settings icon, Pause/Resume icon, and Reset icon fit without overlap. The FPS badge remains close enough to the title to satisfy the requested placement.
- Settings menu: The popover fits within the right rail and does not obscure the board-first layout. Text and toggle padding are consistent with desktop.
- Board and bottom tray: The board remains visible and centered in the remaining space; the bottom tray remains usable. The paused state is visibly represented in both the status chip and button state.

Mobile:

- Top rail: The final capture shows the full `HexagonsBestagons` title, a compact FPS badge directly beside it, and three icon buttons on the right without clipping.
- Settings menu: The popover fits within the 390px viewport, leaves the board visible behind it, and avoids covering the bottom command panel. The Show FPS text and helper copy remain legible.
- Mobile command surface: The Build panel, notice strip, tower cards, and bottom tabs keep their previous spacing. No new UI covers the selected/action panel or bottom tabs.

Deferred issues:

- None for this feature. `src/frontend/gameApp.ts` is close to the 600-line maintainability preference and should be split before the next coordinator-heavy frontend feature, but that is a code-structure follow-up rather than a visible UI defect.
