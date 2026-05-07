# Screenshot UX Review: After Hybrid Implementation

## Intended Change

Plan 22 replaces the canvas HUD with a hybrid top-down UI: Pixi renders the board and entities, while DOM regions render the command shell. The approved visual direction was desktop option 03 for the board-first layout and bottom build tray, borrowing detail density from option 02, plus mobile option 02 for persistent bottom navigation, borrowing focused build/tower panels from options 03 and 04.

## Artifacts Reviewed

- `plans/22-ui-refactor/screenshots/after-hybrid/desktop-setup.png` - 1440x900 setup state.
- `plans/22-ui-refactor/screenshots/after-hybrid/desktop-selected-empty-tile.png` - 1440x900 selected buildable tile.
- `plans/22-ui-refactor/screenshots/after-hybrid/desktop-selected-tower.png` - 1440x900 selected placed tower.
- `plans/22-ui-refactor/screenshots/after-hybrid/desktop-enemy-priority.png` - 1440x900 selected tower with enemy-type targeting.
- `plans/22-ui-refactor/screenshots/after-hybrid/desktop-active-wave.png` - 1440x900 running wave with enemies.
- `plans/22-ui-refactor/screenshots/after-hybrid/narrow-setup.png` - 900x760 narrow desktop setup.
- `plans/22-ui-refactor/screenshots/after-hybrid/narrow-selected-empty-tile.png` - 900x760 narrow desktop selected buildable tile.
- `plans/22-ui-refactor/screenshots/after-hybrid/mobile-setup.png` - 390x844 mobile setup.
- `plans/22-ui-refactor/screenshots/after-hybrid/mobile-selected-empty-tile.png` - 390x844 mobile selected buildable tile.
- `plans/22-ui-refactor/screenshots/after-hybrid/mobile-selected-tower.png` - 390x844 mobile selected placed tower.
- `plans/22-ui-refactor/screenshots/after-hybrid/mobile-320-setup.png` - 320x720 narrow mobile setup.
- `plans/22-ui-refactor/videos/after-hybrid/desktop-build-targeting-workflow.webm` - desktop select, build, inspect, and targeting workflow.

## Findings

- Blocking: none remain.
- Major: none remain.
- Minor: the desktop right rail and mobile command panel both scroll in dense setup and targeting states. This is acceptable for the current command density because the primary board, run controls, tower cards, and active selected-tower actions remain visible without horizontal overflow.

## Fixes Made During Review

- Split `src/frontend/commandShell.ts` into a smaller renderer plus `src/frontend/commandShellElements.ts` to keep the new UI maintainable.
- Removed the retired Pixi HUD modules and `@pixi/ui` dependency so the implementation no longer keeps two command surfaces alive.
- Hid redundant compact header status content on mobile to prevent crowding.
- Let the Pixi board fit the DOM-owned battlefield instead of old HUD-reserved metrics.
- Moved mobile selected-tower actions above dense stats so upgrade and sell are immediately visible.
- Removed unused static mockup board CSS once the real Pixi canvas was restored.
- Locked the setup selection when the first pre-run build command succeeds so a tower placed before Start persists into the active wave instead of being cleared by setup preview recreation.

## Verification Notes

- Clean `agent-browser` session page errors: `[]`.
- Clean console output contained only Vite connection debug messages.
- No overlap, clipped button text, unreadable contrast, or incoherent responsive rearrangement was found in the reviewed screenshots.
