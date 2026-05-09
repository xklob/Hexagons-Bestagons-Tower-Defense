# CSS Maintainability Refactor

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md` from the repository root. It is saved at `plans/30-css-maintainability-refactor.md`; the numeric prefix appears only in the filename. The plan artifact directory is `plans/30-css-maintainability-refactor/`.

## Purpose / Big Picture

GitHub issue #83 asks whether EDHB's frontend CSS can be simplified before it crosses the repository's 2000-line stylesheet preference. After this work, the browser UI should look and behave the same, while the CSS is easier to navigate by durable surface: shared tokens and shell layout, setup screens, Campaign level select, gameplay command shell, and responsive overrides.

This is a maintainability refactor, not a design change. A contributor should be able to find the right stylesheet for a future setup, campaign, or gameplay edit without scanning one 1800-line file, and the visible Pixi/DOM frontend should remain visually equivalent across desktop, narrow, and mobile layouts.

## Progress

- [x] (2026-05-09T00:14:00Z) Inspected GitHub issue #83, repo control docs, `src/frontend/styles.css`, `index.html`, frontend DOM renderers, and CSS selector usage.
- [x] (2026-05-09T00:14:00Z) Confirmed `src/frontend/styles.css` is the pressure point at 1872 lines; `index.html` is only 31 lines and is not a refactor target.
- [x] (2026-05-09T00:14:00Z) Created this ExecPlan on disk before source implementation.
- [x] (2026-05-09T00:15:55Z) Ran `npm run coverage` before implementation: 15 files and 172 tests passed; statements 95.29%, branches 90.75%, functions 98.47%, lines 95.20%.
- [x] (2026-05-09T00:21:00Z) Captured before screenshots and `before-main-flow.webm` under `plans/30-css-maintainability-refactor/`.
- [x] (2026-05-09T00:22:00Z) Split stylesheet ownership, removed confirmed dead selectors, and updated `ARCHITECTURE.md`.
- [x] (2026-05-09T00:25:00Z) Captured after screenshots and video, inspected before/after artifacts, and saved `plans/30-css-maintainability-refactor/screenshot-ux-review.md`.
- [x] (2026-05-09T00:27:00Z) Ran final `npm run coverage`, `npm run coverage:check`, `npm run validate`, `git diff --check`, and line-count review.
- [x] (2026-05-09T00:29:00Z) Published branch `codex/css-maintainability-refactor` and opened draft PR #84 at `https://github.com/xklob/EDHB/pull/84`.

## Surprises & Discoveries

- Observation: Exact duplicate declaration blocks in `src/frontend/styles.css` are rare.
  Evidence: A `css-tree` scan found 273 rules and 918 declarations, but only one repeated block with three or more declarations. The refactor should prefer ownership splitting and a small amount of semantic consolidation over a utility-class rewrite.
- Observation: Some CSS selectors look obsolete.
  Evidence: `.enemy-a`, `.enemy-b`, `.core-node`, and `.tab-icon*` appear in the stylesheet but are not referenced by `index.html`, `src/frontend`, or tests. Dynamic state selectors such as `.is-locked`, `.is-completed`, and `.is-settings` are valid and must remain.
- Observation: `index.html` is not bloated.
  Evidence: `wc -l index.html src/frontend/styles.css` reported 31 lines for `index.html` and 1872 lines for `src/frontend/styles.css`.
- Observation: The first mechanical split dropped the closing brace for the `max-width: 760px` media block when dead responsive selectors were removed.
  Evidence: `npm run build:frontend` failed with `CssSyntaxError: [postcss] postcss-import: ... src/frontend/styles/responsive.css:81:1: Unclosed block`. Adding the missing brace made `npm run build:frontend` pass.

## Decision Log

- Decision: Keep `src/frontend/styles.css` as the browser stylesheet entrypoint and move real rules into `src/frontend/styles/*.css`.
  Rationale: This preserves the current `index.html` contract and Vite CSS loading while letting each durable style surface stay small and named by ownership.
  Date/Author: 2026-05-09 / Codex.
- Decision: Use a small `src/frontend/styles/overlays.css` file for terminal win/loss modal styling instead of folding it into gameplay CSS.
  Rationale: Keeping terminal overlays separate leaves every split stylesheet below issue #83's approximate 500-line target while preserving a clear gameplay-surface relationship.
  Date/Author: 2026-05-09 / Codex.
- Decision: Skip the UI mockup workflow for this plan.
  Rationale: The requested change is visual-equivalence maintainability work with an already-approved design direction, not a substantial new UI addition, responsive redesign, or design-direction choice.
  Date/Author: 2026-05-09 / Codex.
- Decision: Avoid adding a CSS framework, CSS modules, Tailwind, or another frontend styling dependency.
  Rationale: The issue is accumulated stylesheet ownership, not missing styling primitives. Adding a framework would widen architecture and testing scope without improving the current Pixi/DOM boundary.
  Date/Author: 2026-05-09 / Codex.

## Outcomes & Retrospective

Implemented the CSS maintainability refactor for issue #83. `src/frontend/styles.css` is now a 12-line entrypoint that imports focused stylesheets from `src/frontend/styles/`. The split files are `base.css`, `setup.css`, `campaign.css`, `gameplay.css`, `overlays.css`, and `responsive.css`; each has a top-level comment and each stays below the issue-specific 500-line target. The largest split file is `src/frontend/styles/setup.css` at 453 lines.

Only confirmed dead responsive demo selectors were removed: `.enemy-a`, `.enemy-b`, `.core-node`, and `.tab-icon*`. Runtime state selectors and existing TypeScript DOM class names were preserved, so `index.html` and frontend renderers keep the same public structure.

`ARCHITECTURE.md` now describes `src/frontend/styles.css` as the CSS entrypoint and `src/frontend/styles/` as the split stylesheet directory. `PRODUCT.md`, `ROADMAP.md`, `DESIGN.md`, and `CODESTYLE.md` did not need behavior or policy updates because this refactor intentionally preserves the current user-visible product and design language.

Visual evidence and screenshot review found no blocking or obvious visual regressions. Final validation passed. Baseline and final coverage are identical on headline metrics: statements 95.29%, branches 90.75%, functions 98.47%, lines 95.20%. `npm run coverage:check` passed the 90% grouped frontend/backend/source gates, `npm run validate` passed typecheck, unit/tooling tests, Playwright E2E, package build, and frontend build, and `git diff --check` passed.

The final line-count review found no changed non-test file over its threshold. The split CSS files are all under 500 lines for this issue, and the existing near-threshold TypeScript files remain under the repository's 600-line preference.

The branch `codex/css-maintainability-refactor` was pushed to origin and published as draft PR #84: `https://github.com/xklob/EDHB/pull/84`.

## Context and Orientation

EDHB is a TypeScript 2D hex tower-defense prototype. Pixi.js renders the battlefield canvas in `src/frontend/boardRenderer.ts`, while TypeScript DOM renderers create setup and command controls. `src/frontend/setupHub.ts` owns the pre-run main menu, generated settings, authored-map panel, editor panel, and Campaign entry. `src/frontend/campaignLevelSelect.ts` owns repeated Campaign level cards. `src/frontend/commandShell.ts` owns active-run DOM controls: top rail, right detail rail, bottom build tray, mobile command panel, mobile tabs, and terminal run overlay. `src/frontend/commandShellElements.ts` provides reusable DOM helpers and button factories.

The current stylesheet is `src/frontend/styles.css`. It styles all of those surfaces in one file. `index.html` links that file directly. The stylesheet is 1872 lines, which is below the 2000-line hand-written CSS preference in `CODESTYLE.md`, but close enough that normal frontend work will likely push it over soon.

Root docs constrain this work. `CODESTYLE.md` says CSS needs a top-level comment, code files should stay under their size preference, and over-limit or near-limit files should be split by clear ownership only with explicit approval. `ARCHITECTURE.md` maps the frontend files and must be updated because this plan changes durable stylesheet ownership. `DESIGN.md` requires UI work to preserve board-first layout, compact controls, intentional spacing, readable text, and responsive quality across desktop, narrow, and mobile captures. `PLANS.md` requires coverage baselines, visual evidence for frontend-visible work, a final line-count review, and a kept-current plan.

For this plan, "visual equivalence" means the same screens, controls, layout breakpoints, labels, and interaction states should remain visible and usable before and after the split. Minor browser-rendering differences caused only by file import order are not acceptable unless they are deliberate fixes recorded here.

## Plan of Work

First, record baselines. Run `npm run coverage` and save the headline statements, branches, functions, and lines in this plan. Start the dev server and use `npx agent-browser` to capture before screenshots for desktop main menu, desktop gameplay, generated settings, Campaign level select, editor panel, and mobile gameplay. Record a short before video that opens the app, starts a normal game, selects a tile, and switches command sections.

Second, split the stylesheet by durable ownership. Keep `src/frontend/styles.css` as a short entrypoint with `@import` statements. Create `src/frontend/styles/base.css` for variables, reset rules, root shell, battlefield, setup-screen shell state, shared icon primitives, and tower glyphs. Create `src/frontend/styles/setup.css` for the setup hub, generated settings, authored/editor panels, and map preview styles. Create `src/frontend/styles/campaign.css` for Campaign level-select styles. Create `src/frontend/styles/gameplay.css` for the active command shell, resource chips, action buttons, status grids, tower deck, and mobile command panels. Create `src/frontend/styles/overlays.css` for terminal win/loss modal styling. Create `src/frontend/styles/responsive.css` for existing media queries. Preserve selector order by importing files in the same broad order as the original stylesheet.

Third, remove confirmed dead selectors only after checking they are not generated dynamically. The dead-selector candidates are `.enemy-a`, `.enemy-b`, `.core-node`, and `.tab-icon*`. Keep dynamic state selectors used through runtime classes, including `.is-locked`, `.is-completed`, `.is-settings`, `.is-editor`, `.is-selected`, `.is-disabled`, `.is-hovered`, and `.is-active`.

Fourth, update root docs. `ARCHITECTURE.md` should describe `src/frontend/styles.css` as the CSS entrypoint and `src/frontend/styles/` as the split frontend stylesheet directory. No `PRODUCT.md`, `ROADMAP.md`, or `DESIGN.md` behavior update is expected because this is a visual-equivalence maintainability refactor.

Fifth, capture after screenshots and run screenshot review. Use the same viewport sizes and interaction states as the baseline. Inspect board state, setup panels, Campaign cards, editor controls, desktop command panels, mobile command panel, terminal overlay, notices, selected tile/tower states, spacing, text clipping, and responsive rearrangements. Save the note at `plans/30-css-maintainability-refactor/screenshot-ux-review.md` and fix any obvious regressions.

Finally, validate and publish. Run final coverage, grouped coverage gates, full validation, whitespace check, and line-count review. Record coverage comparison, line counts for changed files, and validation outcomes here. Commit the intended files on a new `codex/css-maintainability-refactor` branch, push to origin, and open a draft PR against `master`.

## Concrete Steps

Run all commands from `/home/caleb/EDHB`.

1. Capture coverage baseline:

       npm run coverage

2. Start the unchanged browser app:

       npm run dev

3. Load browser workflow help:

       npx agent-browser skills get core

4. Capture baseline artifacts:

       plans/30-css-maintainability-refactor/screenshots/before-desktop-menu.png
       plans/30-css-maintainability-refactor/screenshots/before-desktop-settings.png
       plans/30-css-maintainability-refactor/screenshots/before-desktop-campaign.png
       plans/30-css-maintainability-refactor/screenshots/before-desktop-editor.png
       plans/30-css-maintainability-refactor/screenshots/before-desktop-gameplay.png
       plans/30-css-maintainability-refactor/screenshots/before-mobile-gameplay.png
       plans/30-css-maintainability-refactor/videos/before-main-flow.webm

5. Implement the CSS split and doc update:

       src/frontend/styles.css
       src/frontend/styles/base.css
       src/frontend/styles/setup.css
       src/frontend/styles/campaign.css
       src/frontend/styles/gameplay.css
       src/frontend/styles/overlays.css
       src/frontend/styles/responsive.css
       ARCHITECTURE.md

6. Run focused checks while editing:

       npm run typecheck
       npm run test:e2e

7. Capture after artifacts:

       plans/30-css-maintainability-refactor/screenshots/after-desktop-menu.png
       plans/30-css-maintainability-refactor/screenshots/after-desktop-settings.png
       plans/30-css-maintainability-refactor/screenshots/after-desktop-campaign.png
       plans/30-css-maintainability-refactor/screenshots/after-desktop-editor.png
       plans/30-css-maintainability-refactor/screenshots/after-desktop-gameplay.png
       plans/30-css-maintainability-refactor/screenshots/after-mobile-gameplay.png
       plans/30-css-maintainability-refactor/videos/after-main-flow.webm
       plans/30-css-maintainability-refactor/screenshot-ux-review.md

8. Run final validation:

       npm run coverage
       npm run coverage:check
       npm run validate
       git diff --check

9. Run final line-count review:

       { rg --files src dev scripts -g '*.ts' -g '*.tsx' -g '*.js' -g '*.jsx' -g '*.mjs' -g '*.css' -g '*.html'; printf '%s\n' index.html vite.config.ts vitest.config.ts; } | sort -u | xargs wc -l | sort -nr | head -30

10. Publish:

       git checkout -b codex/css-maintainability-refactor
       git status -sb
       git add ARCHITECTURE.md src/frontend/styles.css src/frontend/styles plans/30-css-maintainability-refactor.md plans/30-css-maintainability-refactor
       git commit -m "Refactor frontend stylesheets"
       git push -u origin codex/css-maintainability-refactor

## Validation and Acceptance

Acceptance requires visual equivalence and maintainability improvement:

- `src/frontend/styles.css` is no longer the large owner of all frontend CSS; the meaningful rules live in smaller files under `src/frontend/styles/`, each with a top-level comment.
- No changed CSS file exceeds issue #83's approximate 500-line refactor target. The repository-wide 2000-line CSS limit remains unchanged.
- Obsolete selectors are removed only if they are not referenced or dynamically generated.
- `ARCHITECTURE.md` accurately describes the new stylesheet entrypoint and split directory.
- Before and after screenshots cover desktop, narrow or editor-sensitive setup, Campaign, gameplay, and mobile gameplay states. `plans/30-css-maintainability-refactor/screenshot-ux-review.md` records the review and any fixes.
- `npm run coverage` before and after shows no unexplained headline drop of 2 percentage points or more and no meaningful changed-area coverage drop.
- `npm run coverage:check`, `npm run validate`, and `git diff --check` pass.
- The final line-count review reports no over-limit changed non-test files and no changed file close enough to its threshold that this completed refactor needs another split.

## Idempotence and Recovery

The CSS split is safe to retry because the entrypoint remains `src/frontend/styles.css`. If an import-order regression appears, restore the original broad ordering by moving selectors between the split files rather than changing TypeScript DOM class names. If a browser capture fails, rerun the dev server and repeat only the missing artifact capture. If validation fails, fix the stylesheet or doc issue, update this plan, and rerun the failed command before continuing.

If the branch publish step fails after commit, keep the local commit intact, rerun `git status -sb`, verify the branch name, and retry `git push -u origin codex/css-maintainability-refactor`. If draft PR creation fails through the GitHub connector, use `gh pr create --draft` as the fallback described by the repo's GitHub publish workflow.

## Artifacts and Notes

Planned artifact directories:

    plans/30-css-maintainability-refactor/screenshots/
    plans/30-css-maintainability-refactor/videos/
    plans/30-css-maintainability-refactor/screenshot-ux-review.md

Baseline coverage:

    npm run coverage
    Test Files 15 passed (15)
    Tests 172 passed (172)
    Statements 95.29%, branches 90.75%, functions 98.47%, lines 95.20%.

Before visual artifacts:

    plans/30-css-maintainability-refactor/screenshots/before-desktop-menu.png
    plans/30-css-maintainability-refactor/screenshots/before-desktop-settings.png
    plans/30-css-maintainability-refactor/screenshots/before-desktop-campaign.png
    plans/30-css-maintainability-refactor/screenshots/before-desktop-editor.png
    plans/30-css-maintainability-refactor/screenshots/before-desktop-gameplay.png
    plans/30-css-maintainability-refactor/screenshots/before-mobile-gameplay.png
    plans/30-css-maintainability-refactor/videos/before-main-flow.webm

After visual artifacts and review:

    plans/30-css-maintainability-refactor/screenshots/after-desktop-menu.png
    plans/30-css-maintainability-refactor/screenshots/after-desktop-settings.png
    plans/30-css-maintainability-refactor/screenshots/after-desktop-campaign.png
    plans/30-css-maintainability-refactor/screenshots/after-desktop-editor.png
    plans/30-css-maintainability-refactor/screenshots/after-desktop-gameplay.png
    plans/30-css-maintainability-refactor/screenshots/after-mobile-gameplay.png
    plans/30-css-maintainability-refactor/videos/after-main-flow.webm
    plans/30-css-maintainability-refactor/screenshot-ux-review.md

Focused check results:

    npm run typecheck
    Passed.

    npm run build:frontend
    Initially failed on an unclosed responsive media block after the split.
    Passed after adding the missing closing brace.

    npm run test:e2e
    7 passed.

Final validation:

    npm run coverage
    Test Files 15 passed (15)
    Tests 172 passed (172)
    Statements 95.29%, branches 90.75%, functions 98.47%, lines 95.20%.

    npm run coverage:check
    src/frontend: lines 95.18%, functions 98.64%, branches 90.26%.
    src/backend: lines 95.25%, functions 98.11%, branches 91.56%.
    src: lines 95.21%, functions 98.47%, branches 90.75%.

    npm run validate
    Passed typecheck, 172 Vitest tests, 10 tooling tests, 7 Playwright tests, package build, and frontend build.

    git diff --check
    Passed.

Final line-count review:

    453 src/frontend/styles/setup.css
    414 src/frontend/styles/gameplay.css
    395 src/frontend/styles/responsive.css
    314 src/frontend/styles/base.css
    168 src/frontend/styles/campaign.css
    107 src/frontend/styles/overlays.css
     12 src/frontend/styles.css

    Existing high non-test TypeScript files remain below threshold:
    578 src/backend/game/types.ts
    576 src/frontend/gameApp.ts
    554 src/frontend/boardRenderer.ts

Initial issue research:

    Issue #83 is open, labeled QoL, and has no comments.
    It requests CSS simplification if feasible, otherwise splitting CSS files to around 500 lines each for this refactor goal.
    It says the project-wide CSS line limit remains 2000 lines.

## Interfaces and Dependencies

No runtime gameplay interfaces change. `index.html` continues to load `/src/frontend/styles.css`. Vite resolves CSS `@import` statements from that entrypoint. Frontend TypeScript renderers keep their existing class names and `data-action` attributes.

The new stylesheet files must exist at:

    src/frontend/styles/base.css
    src/frontend/styles/setup.css
    src/frontend/styles/campaign.css
    src/frontend/styles/gameplay.css
    src/frontend/styles/overlays.css
    src/frontend/styles/responsive.css

`src/frontend/styles.css` must import those files in the order listed above. No new npm dependency, frontend framework, rendering stack, or persistence layer is part of this plan.

## Revision Notes

- 2026-05-09T00:14:00Z: Created the initial ExecPlan after issue research and before source implementation. The plan records why this is a visual-equivalence stylesheet ownership split rather than a design or framework change.
- 2026-05-09T00:15:55Z: Recorded the pre-implementation `npm run coverage` baseline so final validation can compare headline coverage percentages.
- 2026-05-09T00:21:00Z: Recorded before-state browser screenshots and video before editing frontend CSS.
- 2026-05-09T00:22:00Z: Recorded the completed stylesheet split and architecture-doc update. Added `overlays.css` as a separate split file so `gameplay.css` stays comfortably under the issue-specific size target.
- 2026-05-09T00:25:00Z: Recorded after-state visual evidence and the screenshot UX review. The review found no blocking or obvious visual regressions.
- 2026-05-09T00:27:00Z: Recorded final validation, coverage comparison, and line-count review. The plan is complete locally and ready for PR publication.
- 2026-05-09T00:29:00Z: Recorded draft PR #84 publication details after pushing `codex/css-maintainability-refactor`.
