# New Game Settings Map Preview

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md` from the repository root. It is saved at `plans/27-settings-map-preview.md`; the numeric prefix appears only in the filename. The plan artifact directory is `plans/27-settings-map-preview/`.

## Purpose / Big Picture

GitHub issue #70 asks for the New Game Settings menu to show a live preview of the generated map so players can understand what their shape and radius choices create before they press Start Game. After this work, opening New Game Settings should show the existing settings controls on the left and a same-sized preview box on the right. Changing the shape or radius should update that preview immediately.

This matters because the setup hub currently changes the generated map behind a dim overlay, but the settings panel itself does not make the result inspectable. The new preview should make the generated-map controls concrete without moving gameplay authority into the frontend.

## Progress

- [x] (2026-05-07T20:40:02Z) Read issue #70 from `xklob/EDHB`; it is an open feature request for a live generated-map preview in New Game Settings.
- [x] (2026-05-07T20:40:02Z) Read `PLANS.md`, `DESIGN.md`, `PRODUCT.md`, `ARCHITECTURE.md`, `CODESTYLE.md`, `.agents/skills/ui-mockups/SKILL.md`, plan 26, and the setup-hub/frontend test files.
- [x] (2026-05-07T20:40:02Z) Decided an ExecPlan is warranted because this is frontend-visible setup UI work requiring coverage comparison, browser evidence, and documentation updates.
- [x] (2026-05-07T20:40:02Z) Considered `.agents/skills/ui-mockups/SKILL.md` and decided not to run Stitch because issue #70 already gives the approved layout direction: settings panel left, same-sized preview panel right, centered as a pair.
- [x] (2026-05-07T20:41:54Z) Ran `npm run coverage` before implementation source edits: 95.12% statements, 90.9% branches, 99.19% functions, and 95.01% lines.
- [x] (2026-05-07T20:44:00Z) Captured baseline desktop, narrow/tablet, and mobile New Game Settings screenshots plus a short settings-change video before implementation source edits.
- [x] (2026-05-07T20:48:31Z) Implemented the settings preview in `src/frontend/setupHub.ts` and `src/frontend/styles.css` without editing `src/frontend/gameApp.ts`.
- [x] (2026-05-07T20:49:00Z) Added Vitest and Playwright coverage proving the preview renders beside the settings controls and updates when generated settings change.
- [x] (2026-05-07T20:50:00Z) Updated `README.md`, `PRODUCT.md`, `ARCHITECTURE.md`, and `DESIGN.md` for the settings preview behavior and layout rule.
- [x] (2026-05-07T20:54:00Z) Captured after screenshots/video and completed `plans/27-settings-map-preview/screenshot-ux-review.md` with no blocking, major, or minor findings.
- [x] (2026-05-07T20:55:50Z) Reran coverage, passed coverage gates, passed `npm run validate`, passed `git diff --check`, and completed the code-file line-count review.

## Surprises & Discoveries

- Observation: `src/frontend/gameApp.ts` is already effectively at the repository's non-test TypeScript size limit.
  Evidence: `wc -l src/frontend/gameApp.ts` reported `599` lines before implementation. This plan should avoid coordinator edits unless absolutely necessary.
- Observation: The setup hub already receives enough snapshot data to draw a generated-map preview without importing map-generation internals.
  Evidence: `src/frontend/setupHub.ts` renders from `CommandShellRenderState`, and `RunSnapshot.board` already includes tile centers, tile ids, blocked/buildable flags, current path, map source, and generated map settings.
- Observation: The requested design direction is concrete enough to skip pre-implementation Stitch mockups.
  Evidence: Issue #70 asks for a preview box to the right of the New Game Settings menu, for the menu to shift left so the whole pair is centered, for the preview box to stay the same size as the current menu, and for the preview to reflect settings changes immediately.
- Observation: The implementation kept changed non-test files under their thresholds, but `src/frontend/setupHub.ts` is now a file to watch on the next related setup feature.
  Evidence: The final line-count review reported `src/frontend/setupHub.ts` at `531` lines, below the 600-line TypeScript preference. `src/frontend/styles.css` is `1570` lines, below the 2000-line CSS preference. `src/frontend/gameApp.ts` remains `599` lines and was not edited by this plan.

## Decision Log

- Decision: Create a new ExecPlan instead of treating issue #70 as a direct small fix.
  Rationale: The work changes a frontend setup screen, responsive layout, user-visible workflow documentation, and browser evidence requirements.
  Date/Author: 2026-05-07 / Codex.
- Decision: Do not run the `ui-mockups` Stitch workflow for this issue.
  Rationale: The issue supplies the layout direction and there is no unresolved visual choice that needs user selection before code. The plan still requires before/after screenshots and `review-ui-screenshots`.
  Date/Author: 2026-05-07 / Codex.
- Decision: Build a lightweight DOM/SVG preview inside `SetupHub` from the current snapshot rather than adding another Pixi view or changing backend map generation.
  Rationale: The authoritative generated board already exists in the preview `RunController`; drawing the current snapshot keeps the preview immediate and avoids duplicating generated-map rules.
  Date/Author: 2026-05-07 / Codex.
- Decision: Avoid changing `src/frontend/gameApp.ts` unless implementation proves it unavoidable.
  Rationale: The file is at 599 lines before this plan, and this feature can be kept in `SetupHub`, CSS, and tests.
  Date/Author: 2026-05-07 / Codex.
- Decision: Keep the SVG preview helper in `src/frontend/setupHub.ts` for this issue rather than creating a new module immediately.
  Rationale: The helper is setup-hub-specific, the changed file remains under the 600-line preference, and extracting it now would add an extra ownership boundary for one consumer. The next setup-hub feature should reconsider extraction before adding more code here.
  Date/Author: 2026-05-07 / Codex.

## Outcomes & Retrospective

Issue #70 is implemented. New Game Settings now renders generated-map controls beside a same-sized snapshot-backed map preview on desktop, and stacks those panels responsively on narrower viewports. Shape and radius changes update both the authoritative preview snapshot and the DOM/SVG preview immediately. Focused Vitest and Playwright tests cover the behavior, root docs describe it, and visual evidence plus validation are recorded below.

## Context and Orientation

The EDHB browser frontend is a hybrid UI. Pixi.js draws the battlefield canvas through `src/frontend/boardRenderer.ts`, and DOM modules draw the setup hub and gameplay command shell. The backend simulation remains authoritative: frontend code creates or updates a public `RunController`, reads a `RunSnapshot`, and sends public commands instead of mutating gameplay state directly.

`src/frontend/setupHub.ts` owns the pre-run DOM setup hub. It renders the first-screen menu, the generated-map New Game Settings panel, authored-map selection, and the map editor panel. It receives `CommandShellRenderState`, which includes the latest `RunSnapshot` and setup view state. `src/frontend/setupController.ts` owns setup choices and recreates preview state when generated map shape or radius changes. `src/frontend/gameApp.ts` coordinates that setup controller with the Pixi board and DOM renderers, but it should remain a coordinator rather than accumulating this feature's drawing code.

`src/frontend/styles.css` owns the full-viewport browser styling. The current setup screen hides gameplay chrome, dims the Pixi canvas in most setup panels, and centers a single `.setup-menu-shell`. The editor panel is an exception: it docks controls to the right on desktop and to the bottom on mobile so the board remains usable.

The current New Game Settings panel renders only generated map controls: shape buttons, radius buttons, and Back/Start actions. The underlying preview board already updates when settings change, but it is dimmed as a full-screen background and not framed as an inspectable preview beside the panel.

Root control documents constrain the work. `DESIGN.md` requires a tactical, readable, board-first UI with deliberate spacing, professional screenshot review, and no decorative landing-page treatment. `PRODUCT.md` must change because the current browser workflow gains an explicit generated-map preview. `ARCHITECTURE.md` must change because `SetupHub` will own a DOM/SVG map preview derived from snapshots. `README.md` should mention the visible settings preview in the browser frontend instructions. `CODESTYLE.md` does not need a behavior update, but its file-header, method-comment, coverage, and line-count rules apply.

## Plan of Work

First, capture the required baselines before implementation edits. Run `npm run coverage` and record the headline statement, branch, function, and line percentages in this plan. Start the unchanged app with `npm run dev`, use the local `agent-browser` workflow through `npx agent-browser`, and capture desktop, narrow/tablet, and mobile screenshots of the current New Game Settings screen. Record a short video that opens New Game Settings and changes shape or radius so the current missing in-panel preview is clear.

Second, add a generated-map preview surface inside `src/frontend/setupHub.ts`. Keep the existing settings controls, but make `createSettingsPanel` return a two-panel layout for desktop: the left panel is the existing New Game Settings card, and the right panel is a same-sized preview card. The preview card should be drawn from `viewModel.snapshot.board`, not from hard-coded generated-map rules. A helper should compute the snapshot tile bounds, scale the tile centers into an SVG view box, draw each present tile as a hex polygon, distinguish path, blocked, entrance, goal, and normal buildable tiles, and include compact generated-map metadata such as shape, radius, and tile count. If there are no tiles, show an empty-state line rather than failing.

Third, update `src/frontend/styles.css` so `.setup-hub.is-settings` centers the settings and preview cards as one pair on desktop. The pair should use equal-width columns and make the preview box the same visual size as the settings menu. On narrow and mobile viewports, stack the settings panel above the preview so text and controls do not squeeze, clip, or overlap. Keep the main menu, authored-map panel, and editor sidebar behavior intact.

Fourth, add focused tests. Update `tests/setupHub.test.ts` to assert that the settings panel includes the preview panel, generated-map metadata, and snapshot-backed tile elements, and that malformed or empty snapshots do not crash. Update `tests/e2e/frontend-workflows.spec.ts` to verify the desktop settings panel shows both the settings controls and preview panel, then click a shape and radius control and assert the preview metadata changes alongside `RunSnapshot.board.mapSettings`.

Fifth, update root docs. `README.md` should say New Game Settings includes a live generated-map preview. `PRODUCT.md` should describe the current setup hub as including a paired generated-map settings and preview screen. `ARCHITECTURE.md` should mention that `SetupHub` renders a snapshot-backed DOM/SVG generated-map preview. `DESIGN.md` should capture the durable layout rule that generated-map settings use a paired settings-and-preview composition on larger screens and stack responsively on small screens.

Finally, complete validation. Capture matching after screenshots and a video, run `.agents/skills/review-ui-screenshots/SKILL.md` against the before/after artifacts, rerun coverage and compare against the baseline, run `npm run coverage:check`, `npm run validate`, `git diff --check`, and the code-file line-count review. If a changed non-test file crosses or nears its threshold, recommend a split or extraction and pause for user approval before doing that extra structural work.

## Concrete Steps

Run all commands from `/home/caleb/EDHB` unless a step explicitly says otherwise.

1. Capture coverage baseline before implementation source edits:

       npm run coverage

   Record the headline statements, branches, functions, and lines percentages in `Artifacts and Notes`.

2. Start the unchanged browser app:

       npm run dev

   Keep the server running for baseline capture.

3. Use `npx agent-browser` to capture baseline visual evidence. Save at least these files:

       plans/27-settings-map-preview/screenshots/before-desktop-settings.png
       plans/27-settings-map-preview/screenshots/before-narrow-settings.png
       plans/27-settings-map-preview/screenshots/before-mobile-settings.png
       plans/27-settings-map-preview/videos/before-settings-change.webm

   The screenshots should show New Game Settings before this plan adds the right-side preview. The video should open New Game Settings and change at least one generated-map setting.

4. Implement source changes in focused slices. Expected files are:

       src/frontend/setupHub.ts
       src/frontend/styles.css
       tests/setupHub.test.ts
       tests/e2e/frontend-workflows.spec.ts
       README.md
       PRODUCT.md
       ARCHITECTURE.md
       DESIGN.md

   Avoid editing `src/frontend/gameApp.ts` unless implementation proves it unavoidable.

5. Run targeted checks while implementing:

       npm run test:unit -- tests/setupHub.test.ts
       npm run test:e2e
       npm run typecheck

6. Capture after visual evidence at matching viewports and workflow:

       plans/27-settings-map-preview/screenshots/after-desktop-settings.png
       plans/27-settings-map-preview/screenshots/after-narrow-settings.png
       plans/27-settings-map-preview/screenshots/after-mobile-settings.png
       plans/27-settings-map-preview/videos/after-settings-change.webm

   Run the `review-ui-screenshots` skill against the before and after screenshots and record findings in this plan.

7. Run final validation:

       npm run coverage
       npm run coverage:check
       npm run validate
       git diff --check

8. Run the code-file line-count review:

       { rg --files src dev scripts -g '*.ts' -g '*.tsx' -g '*.js' -g '*.jsx' -g '*.mjs' -g '*.css' -g '*.html'; printf '%s\n' index.html vite.config.ts vitest.config.ts; } | sort -u | xargs wc -l | sort -nr

   Record over-limit or near-limit changed non-test files in `Artifacts and Notes`.

## Validation and Acceptance

The implemented feature is accepted when a human can run `npm run dev`, open the Vite URL, click New Game Settings, and see the settings panel on the left plus a same-sized map preview panel on the right on desktop. The pair should be centered as a whole. Changing shape or radius must immediately update the preview panel and the read-only test bridge snapshot. On narrow and mobile viewports, the settings and preview panels may stack, but both must remain readable and free of clipping or overlap.

Automated acceptance requires Vitest coverage for the setup-hub preview rendering and Playwright coverage that opens New Game Settings, changes generated-map settings, and observes both snapshot and preview metadata updates. `npm run validate` must pass. `npm run coverage` must be recorded before and after; if a headline metric drops by 2 percentage points or more, or if changed frontend behavior loses meaningful coverage, add tests before completion. `npm run coverage:check` must pass before completion.

Visual acceptance requires before and after screenshots and videos saved under `plans/27-settings-map-preview/`, plus a `review-ui-screenshots` inspection. The review must check the desktop paired layout, narrow/tablet stacked or paired layout, mobile stacked layout, preview legibility, panel sizing, internal padding, button spacing, text fit, disabled states, and whether the result meets the tactical EDHB quality bar in `DESIGN.md`.

Documentation acceptance requires `README.md`, `PRODUCT.md`, `ARCHITECTURE.md`, and `DESIGN.md` to match the implemented behavior. `ROADMAP.md` should remain untouched because this is current-product UI polish rather than a change in future direction. `CODESTYLE.md` should remain untouched unless implementation changes project-wide style rules.

## Idempotence and Recovery

The coverage, test, build, and validation commands are safe to rerun. Browser screenshot and video files may be overwritten only when repeating the same named capture intentionally; otherwise add a descriptive suffix and record it in this plan. The preview drawing must be derived from the current snapshot, so rerendering after each settings change should be enough to recover from partial UI updates.

If the SVG preview helper becomes large enough to make `src/frontend/setupHub.ts` hard to read, extract it to a focused frontend helper module and cover it with tests. If the CSS changes push `src/frontend/styles.css` close to the 2000-line threshold or make ownership unclear, recommend a stylesheet split during the line-count review and wait for explicit user approval before doing that additional structural work.

## Artifacts and Notes

Issue inspected:

    #70 [feat] "New Game Settings" menu should show a preview of the map so that users can know what they're creating
    URL: https://github.com/xklob/EDHB/issues/70
    Summary: Add a right-side preview box beside New Game Settings, keep it the same size as the current menu, center the combined content, and update the preview immediately as generated-map settings change.

Current line-count context before implementation edits:

    src/frontend/gameApp.ts: 599 lines
    src/frontend/setupHub.ts: 339 lines
    src/frontend/styles.css: 1386 lines
    tests/setupHub.test.ts: 220 lines
    tests/e2e/frontend-workflows.spec.ts: 164 lines

Coverage baseline:

    Command: npm run coverage
    Result: 11 test files passed, 140 tests passed
    Statements: 95.12% (2187/2299)
    Branches: 90.9% (1349/1484)
    Functions: 99.19% (491/495)
    Lines: 95.01% (2117/2228)

Browser baseline artifacts:

    plans/27-settings-map-preview/screenshots/before-desktop-settings.png
    plans/27-settings-map-preview/screenshots/before-narrow-settings.png
    plans/27-settings-map-preview/screenshots/before-mobile-settings.png
    plans/27-settings-map-preview/videos/before-settings-change.webm

Browser after artifacts and screenshot review:

    plans/27-settings-map-preview/screenshots/after-desktop-settings.png
    plans/27-settings-map-preview/screenshots/after-narrow-settings.png
    plans/27-settings-map-preview/screenshots/after-mobile-settings.png
    plans/27-settings-map-preview/screenshots/after-mobile-settings-preview.png
    plans/27-settings-map-preview/videos/after-settings-change.webm
    plans/27-settings-map-preview/screenshot-ux-review.md

Implementation validation:

    npm run typecheck
    Result: passed
    npm run test:unit -- tests/setupHub.test.ts
    Result: 1 test file passed, 5 tests passed
    npm run test:e2e
    Result: 6 tests passed
    npm run coverage
    Result: 11 test files passed, 141 tests passed
    Statements: 95.24% (2263/2376)
    Branches: 90.65% (1368/1509)
    Functions: 99.21% (506/510)
    Lines: 95.13% (2191/2303)
    Coverage comparison: statements +0.12 points, branches -0.25 points, functions +0.02 points, lines +0.12 points versus baseline. No 2-point headline drop and no meaningful changed-area drop.
    npm run coverage:check
    Result: passed; src/frontend, src/backend, and aggregate src all met 90% line, function, and branch gates.
    npm run validate
    Result: passed; typecheck, unit tests, tooling tests, Playwright E2E, package build, and frontend build completed.
    git diff --check
    Result: passed

Code-file line-count review:

    src/frontend/styles.css: 1570 lines, changed, below 2000-line CSS preference.
    src/frontend/setupHub.ts: 531 lines, changed, below 600-line TypeScript preference.
    tests/setupHub.test.ts: 240 lines, changed test file; tests are exempt from the 600-line refactor trigger.
    tests/e2e/frontend-workflows.spec.ts: 178 lines, changed test file; tests are exempt from the 600-line refactor trigger.
    README.md, PRODUCT.md, ARCHITECTURE.md, DESIGN.md, and this plan are documentation files, not code-size targets.
    Pre-existing near-limit files not edited by this plan: src/frontend/gameApp.ts at 599 lines and src/backend/game/types.ts at 595 lines.
    Recommendation: no immediate split is required for the changed files, but avoid adding more setup preview or setup panel behavior to src/frontend/setupHub.ts in a future feature without first considering a helper extraction.
