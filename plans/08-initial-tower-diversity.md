# Add initial tower diversity

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md` in the repository root. Save this file at `plans/08-initial-tower-diversity.md`.

## Purpose / Big Picture

EDHB currently has one tower behavior: a single starter-style tower fires non-homing bullets. After this change, contributors and browser users can choose between four tower types: `basic`, `laser`, `missile`, and `boost`. This matters because tower choice becomes real executable game content instead of a placeholder, and because future balance, upgrades, enemies, and scenarios need more than one tower role to exercise the simulation.

A user can see the feature working by opening the Pixi starter, choosing a tower type from the canvas HUD, building that tower, and watching distinct combat feedback: basic bullets, piercing laser beams, missile explosions, and boost aura support. A contributor can prove the behavior by running tests that build each tower, verify deterministic combat effects, and validate that snapshots expose the render-relevant data without requiring frontend code to copy gameplay constants.

## Progress

- [x] (2026-05-03T22:11Z) Created this ExecPlan after reviewing GitHub issue #8, the current one-tower backend model, Pixi HUD build flow, tests, and root control-document requirements.
- [x] (2026-05-03T22:21Z) Implemented backend content, types, simulation rules, snapshots, and tests for `basic`, `laser`, `missile`, and `boost`.
- [x] (2026-05-03T22:21Z) Updated the Pixi starter so users can choose a tower type, see selected tower stats, build each tower, and see distinct laser, missile, and boost visual feedback.
- [x] (2026-05-03T22:21Z) Updated current-truth and architecture documents to describe initial tower diversity accurately.
- [x] (2026-05-03T22:26Z) Ran full validation and captured before/after browser evidence under this plan's artifact directories.

## Surprises & Discoveries

- Observation: The current backend tower id is `starter`, but the intended durable id for this feature is `basic`.
  Evidence: The user explicitly requested changing `starter` in the backend to `basic` before implementation.

- Observation: The new tower picker fits the existing selected-tile panel at desktop, narrow desktop, and mobile widths without needing a new frontend layout model.
  Evidence: Captured after screenshots show the picker, selected boost stats, disabled build state, and board-first layout at `1280x800`, `900x700`, and `390x844`.

## Decision Log

- Decision: Implement issue #8 end-to-end in one feature slice.
  Rationale: The issue names basic, laser, missile, and boost towers, and the user selected full backend plus frontend delivery instead of a backend-only or offense-only slice.
  Date/Author: 2026-05-03 / Codex.

- Decision: Rename the existing backend tower type from `starter` to `basic`.
  Rationale: `basic` is clearer product vocabulary and avoids keeping an outdated internal id that would leak into snapshots, scenarios, tests, and future content.
  Date/Author: 2026-05-03 / Codex.

- Decision: Use simple deterministic v1 combat mechanics.
  Rationale: Laser as an instant piercing line, missile as an exploding projectile, and boost as a non-stacking fire-rate aura exercise new system behavior without introducing homing, target-point commands, or persistent status effects.
  Date/Author: 2026-05-03 / Codex.

## Outcomes & Retrospective

Implemented and validated. EDHB now exposes `basic`, `laser`, `missile`, and `boost` tower content through backend types and snapshots; the simulation applies bullet, laser, missile splash, and boost aura behavior through the ordered tick pipeline; and the Pixi starter lets users choose and build each tower while drawing distinct tower bodies, laser beams, missile explosions, and boost aura rings. `npm run validate` passed, and before/after screenshots plus workflow videos were saved under this plan's artifact directories.

## Context and Orientation

The public simulation boundary is `RunController.enqueueCommand`, `RunController.tick`, and `RunController.getSnapshot` in `src/backend/game/RunController.ts`. Callers enqueue `GameCommand` values, advance deterministic ticks, and read `RunSnapshot` values. Frontend code in `src/frontend/main.ts` uses that same boundary and must not mutate `GameState` directly.

Current tower content lives in `src/backend/game/content.ts`, tower state and snapshot types live in `src/backend/game/types.ts`, the ordered combat systems live in `src/backend/simulation/Simulation.ts`, and snapshot construction lives in `src/backend/game/snapshot.ts`. Before this plan, `TowerTypeId` only allowed `"starter"`, every tower carried projectile stats directly, and the frontend always built the first `towerCatalog` entry through one "Build Tower" button.

The word "basic" in this plan means the renamed form of the current starter tower: an inexpensive tower that shoots non-homing bullets. A "laser" is an instant attack represented by a line segment from the tower through a selected target. "Piercing" means every active enemy whose collision circle intersects that segment receives damage. A "missile" is a non-homing projectile that explodes when its swept movement first hits an enemy. "Splash" means every active enemy within the explosion radius of that hit point receives damage. A "boost aura" is an area around a support tower that changes how nearby non-boost towers fire; in v1 it multiplies fire rate, does not stack with other boosts, and does not fire or damage enemies itself.

`PRODUCT.md` must be updated because this changes current user-visible and contributor-visible behavior. `ROADMAP.md` must be updated because "multiple tower types" moves from near-term intent into current capability. `ARCHITECTURE.md` must be updated because tower behavior becomes a typed content-driven extension point with multiple attack modes. `README.md` should be checked and updated if its examples or descriptions still imply one tower. `DESIGN.md` already contains the UX quality bar; it should guide the tower picker and visual-feedback review. `CODESTYLE.md` requires TypeScript ESM imports, explicit public boundary types, file headers, comments above every named function and method, and inline comments for non-obvious simulation phases.

## Plan of Work

Refactor the backend model first. In `src/backend/game/types.ts`, change `TowerTypeId` to `"basic" | "laser" | "missile" | "boost"`. Replace the assumption that every tower and catalog entry has projectile fields with a discriminated attack model: `bullet`, `laser`, `missile`, and `boost`. Keep only common tower fields on `TowerState`, then add optional or mode-specific fields needed by each behavior. Add snapshot-visible effect records for transient laser beams and missile explosions so the frontend can draw instant attacks for a short time without owning combat rules.

Update `src/backend/game/content.ts` so `DEFAULT_GAME_CONTENT.towers` contains `basic`, `laser`, `missile`, and `boost`. Use these v1 stats: basic costs `10`, has range `125`, fire rate `1.5`, damage `12`, projectile speed `260`, projectile radius `4`, and max age `2.5`; laser costs `25`, has range `145`, fire rate `0.9`, damage `8`, and beam width `12`; missile costs `35`, has range `170`, fire rate `0.6`, damage `16`, projectile speed `190`, projectile radius `6`, max age `3.2`, and splash radius `44`; boost costs `30`, has range `115`, and fire-rate multiplier `1.35`.

Update `Simulation` without changing the core tick order. A missing `BuildTowerCommand.towerType` must now default to `"basic"`. Ready `basic` and `missile` towers should create projectiles. A ready `laser` tower should create a transient beam effect and queue damage for every enemy intersecting the beam segment. A `missile` projectile should use the current swept collision scan to find the first enemy hit, then create a transient explosion effect and queue damage for every active enemy inside the splash radius. A `boost` tower should not target or fire. When a non-boost tower fires, calculate its effective fire rate by checking whether at least one active boost tower is within boost range of that tower; if so, multiply the firing tower's base fire rate by the highest boost multiplier in range. Do not stack multiple boosts and do not change already-running cooldowns.

Update snapshots so the tower catalog exposes all render-relevant stats and current affordability, tower snapshots identify tower type and support-relevant range, projectile snapshots include projectile kind and missile splash radius when relevant, and transient effect snapshots expose enough data to draw laser beams and explosion rings. Keep human-facing labels in frontend code, not in simulation state.

Update tests in `tests/simulation.test.ts` and `tests/scenario.test.ts` as needed. Tests should build all four tower types through `RunController`, verify costs and default basic behavior, assert catalog affordability, cover laser pierce damage, missile splash damage, boost fire-rate effect, and deterministic replay with mixed tower builds. Direct `Simulation` tests remain appropriate for precise combat geometry setups.

Update `src/frontend/main.ts` to replace the single primary tower assumption with selected tower state. Build a compact tower picker from `snapshot.towerCatalog`, keep the selected tower stable where possible after reset, and use the selected entry for range preview, stats, affordability, and `buildTower.towerType`. Draw basic, laser, missile, and boost towers with distinct simple shapes. Draw laser beam effects, missile explosion rings, and boost aura rings from snapshots. Preserve the board-first layout, avoid a card-in-card UI, and inspect desktop, narrow, and mobile compositions against `DESIGN.md`.

Update durable docs after behavior is implemented. `PRODUCT.md` should list initial tower diversity as current capability and replace "one starter tower" limitations. `ROADMAP.md` should mark this as current and leave richer upgrades/status effects/enemy diversity as future. `ARCHITECTURE.md` should describe tower attack modes and snapshot effects as part of the ordered simulation boundary. `README.md` should avoid stale single-tower wording.

## Concrete Steps

From `/home/caleb/EDHB`, run these commands while implementing:

    npm run typecheck
    npm test
    npm run build
    npm run build:frontend
    npm run validate

For browser evidence, load the browser workflow before using browser commands:

    agent-browser skills get core

Then start the app:

    npm run dev -- --host 127.0.0.1

Capture before and after screenshots under `plans/08-initial-tower-diversity/screenshots/` and workflow videos under `plans/08-initial-tower-diversity/videos/`. Use desktop, narrow desktop or tablet, and mobile viewports. The after evidence must include the tower picker, disabled or unaffordable states where practical, each built tower type, laser beam feedback, missile explosion feedback, and boost aura feedback.

## Validation and Acceptance

Backend acceptance: `npm test` includes tower diversity tests. `RunController` accepts omitted `towerType` and builds a `basic` tower. `snapshot.towerCatalog` exposes exactly `basic`, `laser`, `missile`, and `boost` with current affordability. Laser tests prove multiple enemies on the beam take damage while off-beam enemies do not. Missile tests prove splash hits enemies inside radius and ignores enemies outside radius. Boost tests prove a nearby non-boost tower fires more often than the same tower without boost.

Frontend acceptance: The Pixi starter exposes a tower picker derived from snapshots. Selecting each tower changes the visible stats, range preview, and build command. Built towers are visually distinguishable. Laser beams, missile explosions, and boost aura feedback are visible without requiring the frontend to inspect mutable simulation internals. The UI passes the `DESIGN.md` quality bar for alignment, spacing, padding, text fit, disabled state, and responsive composition.

Documentation acceptance: `README.md`, `PRODUCT.md`, `ROADMAP.md`, and `ARCHITECTURE.md` match the implemented behavior. No document claims upgrades, status effects, enemy diversity, homing missiles, target-point commands, content files, persistence, or a complete balance model.

Final validation acceptance: `npm run validate` passes, and plan-local before/after browser artifacts exist.

## Idempotence and Recovery

The changes are additive except for the intentional `starter` to `basic` rename. If tests fail during the rename, search for the literal string `starter` and update remaining references that describe the backend tower id. Validation commands are safe to repeat. Browser screenshots and videos can be recaptured into the same plan artifact directories if the first capture reveals layout regressions.

If combat refactoring becomes too large, preserve passing behavior by first keeping basic bullets working under the new attack-mode model, then add laser, missile, and boost one at a time with tests after each behavior.

## Artifacts and Notes

GitHub issue #8 asks for tower diversity beyond the single basic bullet tower. The selected v1 scope is all four tower families end-to-end: basic bullets, laser piercing, missile area damage, and boost fire-rate aura.

Baseline visual evidence was captured from a detached pre-change worktree at the same `HEAD` this plan started from:

    plans/08-initial-tower-diversity/screenshots/before-implementation-1.png
    plans/08-initial-tower-diversity/screenshots/before-implementation-2.png
    plans/08-initial-tower-diversity/screenshots/before-implementation-3.png
    plans/08-initial-tower-diversity/videos/before-implementation-1.webm

After-implementation visual evidence was captured from the changed worktree:

    plans/08-initial-tower-diversity/screenshots/after-implementation-1.png
    plans/08-initial-tower-diversity/screenshots/after-implementation-2.png
    plans/08-initial-tower-diversity/screenshots/after-implementation-3.png
    plans/08-initial-tower-diversity/screenshots/after-implementation-4.png
    plans/08-initial-tower-diversity/screenshots/after-implementation-5.png
    plans/08-initial-tower-diversity/videos/after-implementation-1.webm

Change note: This plan was created before implementation to lock the selected scope, the `basic` backend rename, and the simple deterministic mechanics. The reason is to make issue #8 implementable by a future contributor without relying on chat context.

Change note: This plan was updated after implementation to record completed progress, validation evidence, and the UI discovery that the existing selected-tile panel could absorb the tower picker. The reason is to keep the living plan restartable from the current repository state.

Change note: This plan was updated after the visual-evidence follow-up to list every before and after artifact path explicitly. The reason is to make baseline evidence visible in the plan itself, not only in the filesystem.
