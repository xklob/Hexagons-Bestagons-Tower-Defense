# Frontend And Backend Coverage Hardening

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md` in the repository root. It is saved at `plans/24-frontend-backend-coverage-hardening.md`, using the next available two-digit filename after Plan 23. The number appears only in the filename, not in this title.

## Purpose / Big Picture

EDHB now reports Vitest coverage, but the report shows uneven protection: backend modules are close to 90% line coverage while frontend modules are much lower because Pixi drawing, browser setup, and the app coordinator are not easy to exercise in Vitest. After this plan is complete, `npm run coverage` should be a useful gate for both gameplay rules and frontend code, not just a backend signal.

The accepted coverage target is at least 90% line coverage, 90% function coverage, and 90% branch coverage for `src/frontend/**`, `src/backend/**`, and the aggregate `src/**/*.ts` source report. Statement coverage must be recorded and improved where practical, but statements are not the hard gate for this plan. Playwright remains the workflow proof for real browser interactions; this plan should not add Playwright bundle coverage.

## Progress

- [x] (2026-05-07T00:26:55Z) Created this ExecPlan after Caleb approved applying 90% coverage to frontend and backend code and then added branch coverage to the gate.
- [x] (2026-05-07T00:26:55Z) Ran the baseline `npm run coverage`: all files lines 62.07%, functions 70.13%, branches 62.35%, statements 62.53%; `src/frontend` lines 37.89%, functions 52%, branches 44.37%, statements 38.41%; `src/backend/game` lines 91.21%, functions 98.9%, branches 86.25%, statements 91.62%; `src/backend/simulation` lines 91.14%, functions 97.26%, branches 83.38%, statements 91.2%; `src/backend/math` lines 93.75%, functions 100%, branches 50%, statements 94.11%.
- [x] (2026-05-07T00:40:43Z) Added focused frontend Vitest coverage for DOM helpers, command-shell formatters/state/elements, setup controller branches, project-map client parsing/IO, selection helpers, authored catalog helpers, editor draft helpers, and the read-only browser test bridge.
- [x] (2026-05-07T00:45:30Z) Added app-coordinator tests using fake BoardRenderer and CommandShell modules so `FrontendGameApp` command callbacks, pointer routing, fixed-tick advancement, setup workflows, and cleanup are covered without WebGL.
- [x] (2026-05-07T00:45:30Z) Added board renderer coverage with fake Pixi `Graphics`/`Container` objects, covering layout, tower/enemy/projectile/effect drawing branches, support aura rendering, health/shield bars, and tile fill decisions.
- [x] (2026-05-07T00:45:30Z) Added backend branch-coverage tests for authored-map validation failures, vector/pathing/collision edge cases, wave scheduler broken/no-op states, projectile aiming fallback branches, combat lifecycle branches, support shield behavior, and targeting selection.
- [x] (2026-05-07T00:51:06Z) Added `npm run coverage:check` and `scripts/check-coverage-gates.mjs` so grouped coverage gates are checked automatically from `coverage/lcov.info`.
- [x] (2026-05-07T00:51:06Z) Ran `npm run coverage:check`: all files statements 96.06%, branches 92.17%, functions 99.33%, lines 95.98%; grouped gates passed with `src/frontend` lines 97.01%, functions 99.64%, branches 93.77%; `src/backend` lines 94.73%, functions 98.87%, branches 90.21%; aggregate `src` lines 95.98%, functions 99.34%, branches 92.18%.
- [x] (2026-05-07T01:09:14Z) Reran final `npm run coverage:check`: all files statements 96.06%, branches 92.17%, functions 99.33%, lines 95.98%; grouped gates passed with `src/frontend` lines 97.01%, functions 99.64%, branches 93.77%; `src/backend` lines 94.73%, functions 98.87%, branches 90.21%; aggregate `src` lines 95.98%, functions 99.34%, branches 92.18%.
- [x] (2026-05-07T01:10:00Z) Ran final validation: `npm run validate` passed, including typecheck, 10 Vitest files / 121 tests, 10 Node tooling tests, 5 Playwright browser workflow tests, package build, and frontend build.
- [x] (2026-05-07T01:10:00Z) Ran `git diff --check`; it passed with no whitespace errors.
- [x] (2026-05-07T01:10:00Z) Ran final line-count review. No hand-written non-test TypeScript/JavaScript file exceeds 600 lines and no hand-written HTML/CSS file exceeds 2000 lines. Largest visible files were `src/frontend/styles.css` at 1064 lines, `src/backend/game/types.ts` at 567 lines, and `src/frontend/gameApp.ts` at 546 lines. `tests/frontendCoverage.test.ts` is 726 lines, but tests are exempt from the 600-line refactor recommendation when keeping related coverage together is clearer.

## Surprises & Discoveries

- Observation: Frontend coverage is low because the undercovered files are mostly browser or Pixi coordinator code.
  Evidence: The baseline report shows `src/frontend/gameApp.ts`, `src/frontend/main.ts`, and `src/frontend/testBridge.ts` at 0% lines, `src/frontend/boardRenderer.ts` at 8.47% lines, `src/frontend/setupController.ts` at 16.57% lines, and `src/frontend/projectMapClient.ts` at 26.31% lines.

- Observation: Backend branch coverage, not backend line or function coverage, is the backend gap.
  Evidence: The baseline report shows `src/backend/game` branches at 86.25%, `src/backend/simulation` branches at 83.38%, and `src/backend/math` branches at 50%, while those same groups already have line coverage around or above 91%.

- Observation: The grouped backend gate can pass even while a smaller backend subdirectory remains just below 90% branch coverage.
  Evidence: The final `npm run coverage:check` grouped `src/backend/**` branches at 90.21%, while the Vitest text table still shows `src/backend/simulation` at 89.97% branch coverage. The accepted gate is the grouped backend source tree recorded in this plan.

- Observation: The existing Playwright "valid builds after start" test used a fixed tile that could become enemy-occupied after the wave began.
  Evidence: `npm run validate` initially failed because building on `-1,-1` after start produced "Build rejected: enemy occupies that tile" while the test expected a successful second tower. The test now waits for an enemy-occupied buildable tile to assert the rejection, then selects open buildable tiles from the live snapshot for valid post-start builds.

## Decision Log

- Decision: Use Vitest-first coverage hardening instead of Playwright bundle instrumentation.
  Rationale: Caleb selected the Vitest-first option. Vitest coverage directly reports TypeScript source coverage and can drive focused unit and integration tests, while Playwright coverage instrumentation would add tooling complexity and could obscure whether assertions are meaningful.
  Date/Author: 2026-05-07 / Caleb and Codex.

- Decision: Require 90% line, function, and branch coverage for frontend, backend, and aggregate source.
  Rationale: Caleb clarified that the 90% target applies to frontend and backend code, then explicitly added branch coverage to the hard gate.
  Date/Author: 2026-05-07 / Caleb.

- Decision: Keep production behavior and public runtime APIs unchanged.
  Rationale: This plan is about testability and coverage. New seams should be dependency-injection or pure-helper seams used by tests, with production defaults preserving the hybrid Pixi and DOM frontend.
  Date/Author: 2026-05-07 / Codex.

- Decision: Use existing module seams and fake renderer/shell modules instead of adding new production constructor options to `FrontendGameApp`.
  Rationale: Vitest can mock `BoardRenderer` and `CommandShell` at the module boundary and still drive the real coordinator callbacks. That achieved coverage without widening production APIs or introducing browser-only test hooks.
  Date/Author: 2026-05-07 / Codex.

- Decision: Cover the existing board-render semantic decisions directly instead of extracting a new descriptor layer during this plan.
  Rationale: `buildBoardLayout` was already pure, and fake Pixi graphics made the current renderer's drawing decisions observable. A descriptor extraction would be a larger production refactor than needed for the approved coverage target.
  Date/Author: 2026-05-07 / Codex.

## Outcomes & Retrospective

Implemented. Plan 24 added coverage-focused Vitest tests across frontend helpers, command-shell state/DOM routing, setup/project-map workflows, the app coordinator, the Pixi renderer adapter, authored-map editor/catalog helpers, backend validation edges, pathing/collision/math helpers, wave scheduling, projectile aiming, combat phases, support shields, and target selection.

The final coverage gate is now automated through `npm run coverage:check`, backed by `scripts/check-coverage-gates.mjs`. The command regenerates Vitest coverage and fails if `src/frontend/**`, `src/backend/**`, or aggregate `src/**` is below 90% lines, functions, or branches. Root documentation now references this command where contributors need grouped coverage proof.

Final coverage from `npm run coverage:check`:

    All files: statements 96.06%, branches 92.17%, functions 99.33%, lines 95.98%.
    src/frontend: lines 97.01%, functions 99.64%, branches 93.77%.
    src/backend: lines 94.73%, functions 98.87%, branches 90.21%.
    src aggregate: lines 95.98%, functions 99.34%, branches 92.18%.

Final validation:

    npm run validate
    npm run coverage:check
    git diff --check

All passed. The full validation included typecheck, 10 Vitest files / 121 tests, 10 Node tooling tests, 5 Playwright workflow tests, package build, and frontend build.

Line-count review found no over-limit non-test source files. `src/backend/game/types.ts` at 567 lines and `src/frontend/gameApp.ts` at 546 lines are below the 600-line preference but close enough that the next related feature should consider splitting types or coordinator responsibilities if it adds meaningful size. No such refactor is part of this plan.

## Context and Orientation

EDHB is a TypeScript tower-defense prototype. `src/backend/**` owns authoritative game rules and exposes public interaction through `RunController.enqueueCommand`, `RunController.tick`, and `RunController.getSnapshot`. `src/frontend/**` owns the hybrid browser frontend: Pixi draws the battlefield, DOM renders the command shell, and `FrontendGameApp` coordinates setup state, backend commands, canvas pointer input, ticks, and rendering.

The current coverage command is `npm run coverage`, backed by Vitest's V8 coverage provider. It measures TypeScript files under `src/**/*.ts`, writes reports under `coverage/`, and currently runs the six Vitest test files under `tests/**/*.test.ts`. Playwright workflow tests under `tests/e2e/` are still required by `npm run validate`, but they do not count toward Vitest coverage.

Root control documents constrain the work. `CODESTYLE.md` requires code-changing ExecPlans to compare `npm run coverage` before and after implementation, to run `npm run validate`, and to perform a final line-count review. Hand-written non-test TypeScript, JavaScript, and similar files should stay under 600 lines; hand-written HTML and CSS should stay under 2000 lines. Test files may exceed 600 lines when that keeps related behavior readable.

## Plan of Work

First, improve coverage for modules that are already pure or easy to isolate. Add Vitest tests for `src/frontend/lib.ts`, `src/frontend/dom.ts`, `src/frontend/selection.ts`, `src/frontend/testBridge.ts`, `src/frontend/projectMapClient.ts`, `src/frontend/setupController.ts`, and additional branches in `src/frontend/commandShellFormatters.ts` and `src/frontend/commandShellState.ts`. These tests should use public snapshots and small fakes rather than browser side effects.

Second, make `FrontendGameApp` testable without a real WebGL context. Add narrow constructor options or small adapter interfaces for the board renderer, command shell, ticker/canvas event source, and browser APIs such as clipboard, prompt, alert, and confirm. Production construction should still create the real `BoardRenderer` and `CommandShell`. Tests should pass fakes and drive app behavior through the same coordinator methods and callbacks used by production.

Third, extract board-render planning from Pixi drawing. Move semantic drawing decisions into pure helpers: board cell descriptors, path point lists, selected range descriptors, tower/enemy/projectile/effect descriptors, and health/shield bar descriptors. `BoardRenderer` should remain responsible for turning those descriptors into Pixi `Graphics` calls. Vitest should cover the descriptor helpers heavily, including empty or degenerate paths, selected empty tiles, selected towers, boost towers, projectile trails, combat effects, innate shields, and support shields.

Fourth, add backend tests only where coverage is below the gate or uncovered branches represent real behavior. Prioritize authored-map validation edges, generated-map validation edges, shield helper branches, vector/math edge cases, pathing/collision/projectile-aiming edges, command rejection notices, run status transitions, and wave timing branches. Prefer public `RunController` behavior unless the algorithm itself is the behavior under test.

Fifth, rerun `npm run coverage` and use the report to close remaining gaps until `src/frontend/**`, `src/backend/**`, and aggregate `src/**/*.ts` each reach at least 90% lines, functions, and branches. Then run `npm run validate`, `git diff --check`, and the required line-count review.

## Concrete Steps

Run all commands from `/home/caleb/EDHB`.

1. Confirm the worktree and baseline:

       git status --short --branch
       npm run coverage

   Record the coverage percentages in `Progress`. The baseline from 2026-05-07 is already recorded above.

2. Add frontend helper tests. Prefer focused test files under `tests/` such as `frontendHelpers.test.ts`, `frontendApp.test.ts`, or `frontendRendererPlanning.test.ts`. Keep tests behavior-oriented and avoid direct mutation of backend state.

3. Add `FrontendGameApp` test seams. Keep them narrow, documented, and defaulted so production startup in `src/frontend/main.ts` does not need to know about tests.

4. Extract board-render planning helpers and test them. Keep Pixi-specific code in `BoardRenderer`, but make drawing decisions observable through pure data.

5. Add backend edge tests until backend line, function, and branch coverage meet the gate.

6. Rerun focused checks while implementing:

       npm run test:unit
       npm run coverage

7. Run full validation:

       npm run validate

8. Run whitespace validation:

       git diff --check

9. Run the final line-count review:

       wc -l index.html src/backend/**/*.ts src/frontend/*.ts src/frontend/*.css tests/*.ts tests/e2e/*.ts README.md AGENTS.md ARCHITECTURE.md CODESTYLE.md plans/24-frontend-backend-coverage-hardening.md | sort -nr

   Record changed non-test source files over or near the 600-line threshold and changed HTML/CSS files over or near the 2000-line threshold. Tests are counted for visibility only.

## Validation and Acceptance

The work is accepted only when `npm run coverage` shows at least 90% lines, 90% functions, and 90% branches for `src/frontend/**`, `src/backend/**`, and aggregate `src/**/*.ts`. Statements must be recorded but are not a hard gate.

The work must also pass `npm run validate`, including Playwright frontend workflows, and `git diff --check`. The final ExecPlan update must record final coverage percentages, validation commands, line-count review results, and any remaining caveats.

Production behavior is accepted only if existing Playwright workflows still pass. The `?edhbTest=1` bridge must remain read-only: tests may inspect snapshots and canvas coordinates, but gameplay actions still need to happen through visible DOM buttons and canvas clicks.

## Idempotence and Recovery

Coverage and validation commands are safe to rerun. The generated `coverage/`, `dist/`, and Playwright `test-results/` artifacts are ignored and should not be committed. If a coverage target is missed, use the HTML or text report to identify the files and branches still below target, add focused tests or extract pure helpers, and rerun `npm run coverage`.

If a testability seam begins to change production behavior or public APIs, stop and reduce it to a narrower adapter. This plan allows internal constructor options and pure helper extraction; it does not authorize new gameplay commands, new persistence behavior, or a new frontend framework.

## Artifacts and Notes

Planned changed or new test areas:

- Frontend helper and browser-adjacent Vitest tests.
- Frontend app coordinator Vitest tests using fake renderer, shell, and browser APIs.
- Board-render planning helpers and tests.
- Backend edge-case tests for uncovered branch behavior.

Current baseline coverage:

    All files: statements 62.53%, branches 62.35%, functions 70.13%, lines 62.07%.
    src/frontend: statements 38.41%, branches 44.37%, functions 52%, lines 37.89%.
    src/backend/game: statements 91.62%, branches 86.25%, functions 98.9%, lines 91.21%.
    src/backend/simulation: statements 91.2%, branches 83.38%, functions 97.26%, lines 91.14%.
    src/backend/math: statements 94.11%, branches 50%, functions 100%, lines 93.75%.

Revision note, 2026-05-07: Initial ExecPlan written after Caleb clarified that the 90% gate applies to frontend and backend code and must include branch coverage.
