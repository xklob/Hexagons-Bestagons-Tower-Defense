# Add Pixi frontend starter and backend namespace

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This file follows `PLANS.md` in the repository root. Save this file at `plans/03-pixi-frontend-starter.md`.

## Purpose / Big Picture

EDHB has a tested deterministic simulation, but there is no browser entry point where a contributor can start rendering the game. After this work, a contributor can run a Vite dev server, open a Pixi.js starter screen, see the default hex board rendered from the authoritative simulation snapshot, and click compact controls that enqueue simulation commands. The existing backend simulation remains available as the package API, but its implementation files move under `src/backend` so future frontend code has a clear home in `src/frontend`.

## Progress

- [x] (2026-05-03 01:52Z) Read `PLANS.md`, inventoried the repository, found existing pending Pixi dependency edits in `package.json` and `package-lock.json`, and confirmed `plans/03-pixi-frontend-starter.md` is the next plan path.
- [x] (2026-05-03 01:55Z) Moved the existing game, simulation, and math source files under `src/backend`, updated the public package barrel and direct test imports, and confirmed `npm run typecheck` passes after the move.
- [x] (2026-05-03 02:02Z) Added the Pixi browser starter under `src/frontend`, root `index.html`, `vite.config.ts`, and npm scripts for `dev` and `build:frontend`; `npm run typecheck`, `npm run build`, and `npm run build:frontend` pass for this slice.
- [x] (2026-05-03 02:09Z) Updated `README.md`, `PRODUCT.md`, `ROADMAP.md`, `DESIGN.md`, `ARCHITECTURE.md`, and `AGENTS.md` so the durable control documents match the new frontend and backend layout; also updated the Vitest config comment to avoid stale browser-runtime language.
- [x] (2026-05-03 02:03Z) Ran `npm run validate`; typecheck, 18 Vitest tests, package build, and frontend build passed. Started the Vite dev server at `http://127.0.0.1:5173/` and confirmed it responds with HTTP 200.

## Surprises & Discoveries

- Observation: Pixi had already been added to `package.json` and `package-lock.json` before this work began.
  Evidence: `git diff -- package.json package-lock.json` showed `pixi.js` at version `^8.18.1` as an unstaged dependency change.

- Observation: Pixi v8 requires asynchronous `Application.init(...)` rather than constructor options.
  Evidence: Local `node_modules/pixi.js/lib/app/Application.d.ts` states that the application must be initialized through `init()` from v8 onward; the starter uses `await app.init(...)`.

## Decision Log

- Decision: Keep `src/index.ts` as the public package barrel while moving implementation modules under `src/backend`.
  Rationale: Existing consumers should keep importing from `edhb` or `../src/index.js`; the refactor clarifies internal ownership without making callers depend on a backend file path.
  Date/Author: 2026-05-03 / Codex

- Decision: Use Vite as the browser runner for the Pixi starter.
  Rationale: Pixi is a browser rendering library, and Vite gives the repository a lightweight TypeScript dev server and static frontend build without introducing a larger application framework.
  Date/Author: 2026-05-03 / Codex

## Outcomes & Retrospective

The Pixi frontend starter and backend namespace move are complete. Contributors can keep importing simulation APIs from `src/index.ts` or the package root, while implementation files now live under `src/backend`. The browser starter in `src/frontend` uses Pixi and Vite to render snapshots, enqueue public commands, and prove the frontend/backend boundary works without a larger framework.

## Context and Orientation

EDHB is a TypeScript tower-defense prototype. Before this work, `src/game` held the public run controller, state construction, snapshots, scenario tooling, and shared game types. `src/simulation` held ordered gameplay systems, pathfinding, projectile collision, and simulation constants. `src/math` held vector and axial-hex helpers. Tests under `tests/` import the public package barrel at `src/index.ts` and directly import `Simulation` for focused collision tests.

The new layout will make `src/backend` the home for authoritative game rules. In this plan, "backend" means the TypeScript modules that own simulation truth, not a network server. They still run locally in Node and in the browser bundle. `src/frontend` will hold browser-only Pixi rendering and input code. The frontend must consume `RunController` commands and `RunSnapshot` values; it must not mutate `GameState` or drive gameplay through rendering callbacks.

The root control documents constrain the work. `PRODUCT.md` must change because EDHB will gain a current browser starter. `ROADMAP.md` must change because the renderer choice is no longer an open future question. `DESIGN.md` must change because Pixi is now the first renderer and the starter should follow the existing board-first tactical direction. `ARCHITECTURE.md` must change because the durable module boundaries and dependencies change. `README.md` and `AGENTS.md` must change because setup, commands, and file ownership change.

## Plan of Work

First, move the current implementation directories so `src/game`, `src/simulation`, and `src/math` become `src/backend/game`, `src/backend/simulation`, and `src/backend/math`. Update every relative import inside those modules. Update `src/index.ts` to export from the backend paths, and update direct test imports that referenced old internal paths. Keep the package API names unchanged.

Second, add the frontend starter. Add `index.html` at the repository root as the Vite entry point. Add `src/frontend/main.ts` to create a Pixi application, advance a `RunController`, render the board, path, towers, enemies, projectiles, and compact status text from snapshots, and wire buttons that build one starter tower, start the wave, pause or resume ticks, and reset the run. Add `src/frontend/styles.css` for the browser shell around the Pixi canvas. Add `vite.config.ts` so `npm run dev` serves the starter and `npm run build:frontend` emits a frontend bundle under `dist/frontend`.

Third, install or preserve dependencies. `pixi.js` is the required runtime dependency. Vite should be added as a development dependency because the frontend needs a browser dev server and bundler. Keep the existing package validation command and extend it to cover the frontend build if that remains fast and stable.

Finally, update durable documentation. The README should explain the backend/frontend split, the dev server command, and the public package API. `PRODUCT.md` should list the Pixi starter as a current contributor-visible capability and remove claims that no frontend exists. `ROADMAP.md` should reflect Pixi as the chosen initial renderer while keeping richer UI as future work. `DESIGN.md` should say the first implementation uses Pixi and describe the starter screen's board-first constraints. `ARCHITECTURE.md` should map the new directories, flows, and frontend/backend dependency boundary. `AGENTS.md` should match the new project structure and validation commands.

## Concrete Steps

From the repository root:

    rg --files --hidden -g '!.git/**'
    npm install -D vite
    npm run validate
    npm run dev -- --host 127.0.0.1

Expected result after implementation: `npm run validate` typechecks the TypeScript sources, runs the Vitest suite, builds the package, and builds the Vite frontend. The dev server should print a local URL, and opening that URL should show the Pixi-rendered starter board with controls.

## Validation and Acceptance

The refactor is accepted when existing tests still pass after the backend move and direct test imports use `src/backend` only where they intentionally test internals. The public package barrel at `src/index.ts` must still export `RunController`, `FIXED_DT`, `runScenario`, and the existing public types.

The frontend is accepted when `npm run dev -- --host 127.0.0.1` serves an `index.html` that loads `src/frontend/main.ts`, creates a Pixi canvas, renders the default board from `RunController.getSnapshot()`, and lets a contributor start a wave and build at least one starter tower through public commands.

Documentation is accepted when the root control documents describe Pixi as the current starter renderer, `src/backend` as the authoritative simulation home, `src/frontend` as the browser starter home, and `npm run validate` as the complete validation command for this change.

## Idempotence and Recovery

Moving files is safe if imports are updated immediately and validated with `npm run typecheck`. If the dependency install partially fails, rerun `npm install`; npm will reconcile `package.json` and `package-lock.json`. If the Vite dev server is already using its default port, Vite can choose another port or the user can pass `--port` with an unused value. Do not revert unrelated existing worktree changes.

## Artifacts and Notes

Initial repository evidence:

    git status --short
     M package-lock.json
     M package.json

    find plans -maxdepth 1 -type f -printf '%f\n' | sort
    00-initialize-typescript-simulation.md
    01-code-comments-pass.md
    02-scenario-replay-tooling.md

Validation evidence from 2026-05-03:

    npm run validate
    # typecheck passed
    # Test Files  2 passed (2)
    # Tests       18 passed (18)
    # package build passed
    # frontend build passed

    npm run dev -- --host 127.0.0.1
    # Local: http://127.0.0.1:5173/

    curl -I http://127.0.0.1:5173/
    # HTTP/1.1 200 OK

## Interfaces and Dependencies

`src/index.ts` remains the public package entry point. It exports backend functionality from `src/backend/game`, `src/backend/simulation`, and `src/backend/math` without exposing the old directory names.

`src/frontend/main.ts` depends on `pixi.js` and on public backend exports from `src/index.ts`. It may import `RunSnapshot` and related public types, but it must not import mutable-only helpers from `src/backend/simulation` or mutate `GameState` directly.

`vite.config.ts` defines the browser build. `package.json` exposes `npm run dev` for local frontend work and `npm run build:frontend` for a static bundle.

## Revision Notes

- 2026-05-03 / Codex: Created the plan before implementation so the Pixi frontend starter and backend relocation can be resumed from a self-contained file.
- 2026-05-03 / Codex: Recorded the completed backend move, Pixi/Vite starter, documentation updates, validation output, and local dev-server smoke check.
