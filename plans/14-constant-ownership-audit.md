# Audit constant ownership for issue #33

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md` in the repository root. Save this file at `plans/14-constant-ownership-audit.md`.

## Purpose / Big Picture

GitHub issue #33 asks for hardcoded constants in both frontend and backend code to be checked and moved to appropriate files when more than a few constants live in one place. EDHB already has good gameplay constant ownership in backend content, map-generation, tower-economy, and tower-stat modules. This plan finishes the remaining cleanup by removing duplicated route constants between the frontend and Vite-only dev tooling, and by naming clustered frontend presentation values that are currently embedded in HUD and board layout code.

This is an internal maintainability refactor. The visible Pixi starter should look and behave the same before and after the change. A contributor should be able to find shared browser/dev route strings in one small module, find frontend-only layout and rendering constants in frontend-owned constants, and still run the full validation suite without gameplay or UI behavior changes.

## Progress

- [x] (2026-05-05T21:35Z) Created this ExecPlan after reviewing issue #33, `PLANS.md`, `CODESTYLE.md`, `ARCHITECTURE.md`, the current constants layout, and the local `agent-browser` workflow.
- [x] (2026-05-05T21:38Z) Captured initial baseline desktop, narrow/tablet, and mobile screenshots before frontend-visible source edits.
- [x] (2026-05-05T21:40Z) Refactored shared authored-map route constants and clustered frontend presentation literals.
- [x] (2026-05-05T21:40Z) Ran `npm test`; Vitest passed with 5 test files and 68 tests.
- [x] (2026-05-05T21:41Z) Ran `npm run validate`; typecheck, tests, package build, and frontend build passed.
- [x] (2026-05-05T21:41Z) Refreshed baseline screenshots from a clean detached worktree because the first narrow/mobile baseline capture was not loaded at the intended viewport sizes.
- [x] (2026-05-05T21:42Z) Captured matching after screenshots and confirmed before/after PNG hashes are identical for all three viewport captures.
- [x] (2026-05-05T21:42Z) Ran the code-file line-count review; no hand-written non-test file is over 600 lines, and no changed non-test file is near the limit.

## Surprises & Discoveries

- Observation: The first baseline narrow and mobile captures were misleading because the page was not reloaded after each viewport change.
  Evidence: The first baseline artifacts were overwritten by clean captures from a detached worktree with each viewport set before loading the page.

- Observation: Loading the page before changing the viewport can initialize the Pixi app at the previous screen size, which makes screenshot comparisons misleading.
  Evidence: The first after desktop screenshot showed the compact layout because the page was opened while the browser still had a mobile viewport. Recapturing with `set viewport`, then `open`, then `screenshot` produced matching before/after images.

- Observation: The refactor made the screenshots pixel-identical after the baseline was recaptured correctly.
  Evidence: `sha256sum plans/14-constant-ownership-audit/screenshots/before-implementation-*.png plans/14-constant-ownership-audit/screenshots/after-implementation-*.png` reported matching hashes for before/after pairs 1, 2, and 3.

## Decision Log

- Decision: Treat issue #33 as a behavior-preserving ownership audit, not a broad extraction of every numeric or string literal.
  Rationale: EDHB has many local algorithmic literals, such as hex math, array indexes, and clamp bounds, that become less readable if moved away from the code they explain. The issue is best satisfied by moving shared or clustered values that can drift.
  Date/Author: 2026-05-05 / Codex.

- Decision: Keep gameplay constants in their existing backend modules unless duplication is found.
  Rationale: `src/backend/game/content.ts`, `src/backend/game/mapGeneration.ts`, `src/backend/game/towerEconomy.ts`, and `src/backend/game/towerStats.ts` already match the architecture guidance that gameplay values belong behind backend-owned content, derived-stat, and map-setting boundaries.
  Date/Author: 2026-05-05 / Codex.

- Decision: Put project-authored map route strings in `src/projectAuthoredMapRoutes.ts` instead of `src/frontend/constants.ts` or `dev/projectAuthoredMapFiles.ts`.
  Rationale: The strings are shared by the browser project-map client and the Vite-only dev API, but they do not depend on Pixi, browser globals, Vite, Node filesystem APIs, or simulation code. A tiny dependency-free module is the cleanest shared ownership point.
  Date/Author: 2026-05-05 / Codex.

- Decision: Name clustered HUD metric and board-fitting values, but leave local renderer geometry and alpha ratios inline.
  Rationale: Breakpoints, panel heights, progress offsets, board padding, and minimum viewport values are shared layout policy. Small drawing ratios inside tower/effect glyph rendering are easier to understand next to the shapes they draw.
  Date/Author: 2026-05-05 / Codex.

## Outcomes & Retrospective

Completed. The shared project-authored map URL strings now live in one route module used by both frontend and Vite dev-server code. Frontend constants now own the HUD breakpoint, panel sizing, progress placement, and board-fitting values that were previously embedded in layout functions. Gameplay constants were left in their backend content/economy/stat/map modules. `ARCHITECTURE.md` now records the new route-constant ownership boundary.

Validation passed with `npm run validate`, and the before/after browser screenshots are pixel-identical across desktop, narrow/tablet, and mobile captures. The line-count review found no hand-written non-test file over 600 lines and no changed non-test file close enough to the limit to require a refactor recommendation.

## Context and Orientation

EDHB is a TypeScript prototype for a 2D hex tower-defense game. The backend simulation is authoritative: callers enqueue commands through `RunController.enqueueCommand`, advance time with `RunController.tick`, and read `RunSnapshot` values. Frontend code renders snapshots and sends commands. It must not copy gameplay constants that snapshots already expose.

`src/backend/game/content.ts` owns default board scale, player resources, tower stats, enemy stats, projectile stats, and the default wave sequence. `src/backend/game/mapGeneration.ts` owns generated-map defaults and radius limits. `src/backend/game/towerEconomy.ts` owns derived sell-refund and upgrade-cost rules. `src/backend/game/towerStats.ts` owns derived upgraded tower stats and boost-adjusted fire rate. These backend files are not the main refactor target unless a duplicated constant is discovered.

`src/frontend/constants.ts` owns frontend presentation constants such as Pixi colors, button sizes, HUD gaps, and project-authored map URLs. `src/frontend/hudMetrics.ts` calculates responsive HUD panel rectangles from the current screen size. `src/frontend/boardRenderer.ts` draws board and entity graphics. `src/frontend/hudRenderer.ts` draws and positions HUD controls. These frontend files contain the main clusters of presentation literals that issue #33 should make easier to reason about without changing the design.

`dev/projectAuthoredMapFiles.ts` owns local filesystem operations for the Vite-only project-authored map API. `vite.config.ts` mounts that API during local development. The frontend reaches the API through `src/frontend/projectMapClient.ts`. The API route string is currently duplicated between `dev/projectAuthoredMapFiles.ts` and `src/frontend/constants.ts`, so the route should move into a shared module that has no filesystem dependency.

Root control documents constrain this work. `CODESTYLE.md` requires TypeScript ESM imports, clear module responsibility, explicit public boundary types, file headers, comments for every class/interface/function/method, and inline comments for non-obvious math or state changes. It strongly prefers hand-written non-test code files below 600 lines and requires a final line-count review for code changes. `ARCHITECTURE.md` already documents that frontend render-relevant gameplay values should come from snapshots and that frontend code should not duplicate gameplay constants. This work should not update `PRODUCT.md`, `ROADMAP.md`, or `DESIGN.md` because it should not change current product behavior, future direction, or stable design language.

## Plan of Work

First capture baseline frontend evidence before editing frontend-visible source. Start the Vite dev server, use `agent-browser`, and save representative generated setup screenshots at desktop, narrow desktop or tablet, and mobile viewport sizes under `plans/14-constant-ownership-audit/screenshots/`. This refactor should not change workflows or animations, so screenshots are sufficient unless browser inspection reveals a changed multi-step workflow.

Then add a small shared authored-map route constants module under `src/` that can be imported safely by both browser code and Vite dev tooling. Move the authored-map API base path, static index URL, and static route prefix into that module. Update `src/frontend/projectMapClient.ts`, `src/frontend/constants.ts`, `dev/projectAuthoredMapFiles.ts`, and `vite.config.ts` so they import from the new shared module instead of owning duplicate route strings. Keep `PROJECT_AUTHORED_MAPS_DIRECTORY` in `dev/projectAuthoredMapFiles.ts` because it is a local filesystem URL and should not enter browser code.

Next, refine frontend presentation constants. Keep colors, button sizes, HUD margins, panel gaps, and frame catch-up values in `src/frontend/constants.ts`. Add named constants for clustered HUD metric values such as compact/narrow breakpoints, top-panel heights, notice height, compact board minimum height, selected-panel heights, non-compact selected-panel width, non-compact notice minimum width, compact progress sizing, and board viewport padding. Update `src/frontend/hudMetrics.ts` and `src/frontend/boardRenderer.ts` to use the named values. Only extract renderer alpha/scale literals from `src/frontend/boardRenderer.ts` or `src/frontend/hudRenderer.ts` when the name clarifies presentation intent; leave local geometry ratios inline when moving them would obscure the drawing code.

Update tests only where behavior is actually moved behind shared constants or helper behavior. Existing `tests/frontendHelpers.test.ts` already covers HUD metrics and project-map parsing, so it should continue to pass. If the new route constants have meaningful exported behavior, add a small assertion that the project map client parser or route construction still uses the expected URL shape. Do not add brittle tests for presentation constants that would make harmless spacing edits unnecessarily noisy.

Update `ARCHITECTURE.md` only if the final module ownership changes are durable enough to mention. This likely means adding the new shared route constants module to the codemap/configuration summary. Do not update product, roadmap, or design docs unless implementation unexpectedly changes behavior or design language.

Throughout implementation, keep this plan current. Record unexpected compiler, browser, or visual findings in `Surprises & Discoveries`; record ownership decisions in `Decision Log`; update `Progress` after each stopping point.

## Concrete Steps

From `/home/caleb/EDHB`, confirm the worktree is clean:

    git status --short --branch
    # ## master...origin/master

Create artifact directories:

    mkdir -p plans/14-constant-ownership-audit/screenshots

Load browser guidance:

    agent-browser skills get core

Start the unchanged app for baseline capture:

    npm run dev -- --host 127.0.0.1

Capture baseline artifacts:

    plans/14-constant-ownership-audit/screenshots/before-implementation-1.png
    plans/14-constant-ownership-audit/screenshots/before-implementation-2.png
    plans/14-constant-ownership-audit/screenshots/before-implementation-3.png

After implementation, the focused tests passed:

    npm test
    # Test Files 5 passed (5)
    # Tests 68 passed (68)

Full validation passed:

    npm run validate
    # typecheck passed
    # Test Files 5 passed (5)
    # Tests 68 passed (68)
    # package build passed
    # frontend build passed

Capture matching after artifacts:

    plans/14-constant-ownership-audit/screenshots/after-implementation-1.png
    plans/14-constant-ownership-audit/screenshots/after-implementation-2.png
    plans/14-constant-ownership-audit/screenshots/after-implementation-3.png

Run the line-count review:

    { rg --files src dev -g '*.ts' -g '*.tsx' -g '*.js' -g '*.jsx' -g '*.css' -g '*.html'; printf '%s\n' index.html vite.config.ts vitest.config.ts; } | sort -u | xargs wc -l | sort -nr

Line-count review result:

    # largest hand-written non-test files
    586 src/frontend/hudRenderer.ts
    487 src/backend/game/types.ts
    478 src/frontend/setupController.ts
    380 src/frontend/gameApp.ts
    363 src/backend/simulation/combat.ts
    306 src/frontend/boardRenderer.ts

No hand-written non-test file exceeded 600 lines. No changed non-test file was close enough to 600 lines to require a refactor recommendation.

## Validation and Acceptance

Code acceptance: the authored-map API route strings have one shared source of truth that both frontend and Vite dev-server code consume. Frontend layout constants that were clustered in HUD or board layout code are named and owned in frontend constants. Gameplay constants remain backend-owned and no snapshot, command, authored-map JSON, or project-map index schema changes.

Test acceptance: `npm run validate` passes. Existing frontend helper tests still prove HUD metric behavior and project-map parsing. Any added tests should fail only if the shared route contract or extracted helper behavior drifts.

Browser acceptance: before and after screenshots at desktop, narrow/tablet, and mobile viewports show the same generated setup state with no regressions in panel placement, board placement, button grouping, text fit, clipping, overlap, or disabled-control readability. The visual review applies the UX quality bar from `DESIGN.md`: controls should feel intentionally aligned, repeated gaps should feel consistent, and the result should remain professional rather than merely non-overlapping.

Documentation acceptance: if `ARCHITECTURE.md` is updated, it must describe the new constant ownership accurately and stay consistent with the code layout. `PRODUCT.md`, `ROADMAP.md`, `DESIGN.md`, and `CODESTYLE.md` should remain unchanged unless behavior, product direction, design language, or style policy actually changes.

Line-count acceptance: the final line-count review is recorded in this plan. Any over-limit or risky near-limit hand-written non-test file receives a recommendation, not an automatic extra refactor.

## Idempotence and Recovery

The refactor is safe to repeat because it only moves constants and updates imports. If typecheck fails after moving route constants, search for the old constant names and update the remaining import sites. If browser capture fails because no browser is available, record the limitation in `Surprises & Discoveries` and use `npm run dev -- --host 127.0.0.1` plus an HTTP smoke check as fallback evidence.

Do not run project map save/delete during this refactor because it could mutate checked-in files under `assets/authored-maps/`. Static project-map loading is enough to prove the route constants still work.

## Artifacts and Notes

Baseline artifacts captured before frontend-visible source edits, then refreshed from a clean detached worktree at `HEAD` for correct viewport initialization:

    plans/14-constant-ownership-audit/screenshots/before-implementation-1.png
    plans/14-constant-ownership-audit/screenshots/before-implementation-2.png
    plans/14-constant-ownership-audit/screenshots/before-implementation-3.png

After artifacts captured from the implemented refactor:

    plans/14-constant-ownership-audit/screenshots/after-implementation-1.png
    plans/14-constant-ownership-audit/screenshots/after-implementation-2.png
    plans/14-constant-ownership-audit/screenshots/after-implementation-3.png

Visual comparison notes: before and after captures are pixel-identical for desktop, narrow/tablet, and mobile viewport screenshots. The generated setup state, map board position, control groups, notice text, and setup panel composition are unchanged.

## Interfaces and Dependencies

Use only existing dependencies: TypeScript, Pixi.js, `@pixi/ui`, Vite, Vitest, and `agent-browser`. Do not add a frontend framework, rendering stack, persistence layer, or browser runtime.

The new shared route constants module should export:

    export const PROJECT_AUTHORED_MAPS_API_BASE = "/__edhb/authored-maps";
    export const PROJECT_AUTHORED_MAPS_INDEX_URL = "/authored-maps/index.json";
    export const PROJECT_AUTHORED_MAPS_ROUTE = "/authored-maps/";

The exact filename should make ownership clear, such as `src/projectAuthoredMapRoutes.ts` or another equally specific module name. It must not import browser, Pixi, Vite, Node filesystem, or simulation modules.

Revision note, 2026-05-05T21:35Z: Created the initial plan so issue #33 can proceed with the required baseline evidence, narrow ownership refactor, validation, and line-count review.

Revision note, 2026-05-05T21:42Z: Recorded the completed constant ownership refactor, validation results, corrected screenshot baseline, visual comparison, and line-count review.
