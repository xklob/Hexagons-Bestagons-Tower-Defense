# Homing Missiles

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md` in the repository root. It is saved at `plans/21-homing-missiles.md`, using the next available two-digit filename after `20` was reserved for another concurrent plan. The number appears only in the filename, not in this title.

## Purpose / Big Picture

GitHub issue #50 asks for missiles fired by the missile tower to home toward enemies, to look visibly missile-like through slower travel and limited turn speed, and to acquire the closest new target if the original target dies. EDHB currently gives missile projectiles a route-aware initial lead direction, then lets them fly as fixed-velocity, non-homing shots. After this change, missile tower projectiles still launch from the authoritative backend simulation, but each live missile curves toward a sticky target, re-acquires the closest active enemy when that target disappears, and loiters in a tight circle when no target is available.

Someone can see the feature working in tests, where missile velocity changes over time without changing bullet behavior, and in the Pixi starter, where missile trails visibly bend toward moving enemies rather than remaining straight after launch. The implementation must preserve EDHB's core rule that projectile collision is physical swept movement through space, not instant-hit damage.

## Progress

- [x] (2026-05-06 15:50Z) Read GitHub issue #50. It is open, labeled `feature request`, and requests homing missile behavior with closest-enemy re-acquisition after the target dies.
- [x] (2026-05-06 15:50Z) Inspected the current projectile implementation in `src/backend/simulation/combat.ts`, `src/backend/simulation/projectileAiming.ts`, `src/backend/game/types.ts`, `src/backend/game/content.ts`, `src/backend/game/snapshot.ts`, `src/frontend/boardRenderer.ts`, `src/frontend/commandShellFormatters.ts`, `PRODUCT.md`, `ARCHITECTURE.md`, and relevant tests.
- [x] (2026-05-06 15:55Z) Clarified behavior with the user: missiles keep their launch target while it remains active, re-acquire the closest active enemy only after that target dies/leaks/disappears, use readable-arc tuning, and circle in place at maximum turn speed when no active target exists.
- [x] (2026-05-06 15:58Z) Confirmed plan number `21` because another Codex instance is creating plan `20`.
- [x] (2026-05-06 16:00Z) Created this ExecPlan as a planning artifact only. No implementation code has been changed.
- [x] (2026-05-07 16:20Z) Ran `npm run coverage` before source edits. Baseline passed with 10 test files and 128 tests; headline coverage was 95.75% statements, 91.48% branches, 99.35% functions, and 95.66% lines.
- [x] (2026-05-07 16:24Z) Captured baseline browser screenshots and video before source edits using Vite at `http://127.0.0.1:5173/?edhbTest=1`. Screenshots cover desktop 1440x900, narrow 900x720, and mobile 390x844; video records selecting/building a missile tower, starting the run, and reaching active missile fire.
- [x] (2026-05-07 16:30Z) Extended missile/projectile state and public snapshots with missile turn rate and live projectile target ids.
- [x] (2026-05-07 16:30Z) Added `src/backend/simulation/projectileSteering.ts` and wired steering into `Simulation.tick` after combat-effect aging and before ready towers fire.
- [x] (2026-05-07 16:30Z) Tuned missile content to 140 world units per second with 4 radians per second turn rate, and added command-shell turn-rate stat formatting.
- [x] (2026-05-07 16:31Z) Added focused simulation, snapshot, formatter, and deterministic replay tests; focused Vitest subset passed with 5 files and 100 tests, then full `npm run test:unit` passed with 10 files and 134 tests.
- [x] (2026-05-07 16:32Z) Updated `PRODUCT.md` and `ARCHITECTURE.md` for homing missiles, projectile steering, snapshot fields, and frontend turn-rate display.
- [x] (2026-05-07 16:36Z) Captured after-implementation browser screenshots and video using the same desktop, narrow, and mobile active-missile states, plus extra mobile scrolled-state captures for the new turn-rate row.
- [x] (2026-05-07 16:38Z) Ran screenshot review over before/after artifacts. No blocking visible regressions were found; the new desktop, narrow, and mobile turn-rate rows fit without clipping or overlap.
- [x] (2026-05-07 16:42Z) Initial `npm run validate` exposed a flaky Playwright helper that could miss a short enemy-on-buildable-tile window. Hardened the helper to poll in the browser and pause immediately through the real DOM button.
- [x] (2026-05-07 16:45Z) Reran validation and coverage. `npm run validate`, `npm run coverage:check`, and `git diff --check` passed. Final coverage was 95.7% statements, 91.36% branches, 99.36% functions, and 95.6% lines.
- [x] (2026-05-07 16:46Z) Ran the required code-file line-count review. No hand-written non-test file exceeded its threshold; `src/backend/game/types.ts` is close at 595 lines, so this plan records a follow-up split recommendation without implementing it.

## Surprises & Discoveries

- Observation: The current missile behavior was recently improved by `plans/18-projectile-leading.md`. Missiles now calculate an initial route-aware lead through `src/backend/simulation/projectileAiming.ts`, but `src/backend/simulation/combat.ts` never steers them after launch.
  Evidence: `ARCHITECTURE.md` currently says `projectileAiming.ts` chooses the launch direction, and the projectile then moves each tick without homing or steering.

- Observation: The feature can stay inside the existing combat pipeline. Projectile movement and swept collision already operate on live projectile velocity, so homing only needs to update missile velocity before `moveProjectiles` runs.
  Evidence: `Simulation.tick` calls `fireReadyTowers`, then `moveProjectiles`, then `resolveProjectileCollisions`; `resolveProjectileCollisions` reads `projectile.previousPosition` and `projectile.position`, not tower state.

- Observation: `src/backend/game/types.ts` is close to EDHB's 600-line hand-written non-test file preference.
  Evidence: A planning-time line count showed `src/backend/game/types.ts` at 567 lines. The implementation must keep additions minimal and record the final line-count review before calling the plan complete.

- Observation: This is frontend-visible because projectile paths are rendered in the Pixi board, but it is not a substantial UI design or layout change.
  Evidence: `src/frontend/boardRenderer.ts` already draws projectile trails from snapshot `previousPosition` to `position`; curved movement should become visible through changed simulation snapshots without a new UI mockup direction.

- Observation: The planning artifact predated the current explicit requirement to capture Vitest coverage before implementation.
  Evidence: `PLANS.md` and `AGENTS.md` now require `npm run coverage` before and after ExecPlan-driven code changes, so implementation must begin with a recorded coverage baseline before source edits.

- Observation: `agent-browser` is not installed as a global command in this checkout environment, but the same workflow is available through `npx --yes agent-browser`.
  Evidence: `agent-browser skills get core` failed with `/bin/bash: line 1: agent-browser: command not found`; `npx --yes agent-browser skills get core` loaded the current core workflow successfully.

- Observation: The current frontend stat formatter file is `src/frontend/commandShellFormatters.ts`, not `src/frontend/hudFormatters.ts`.
  Evidence: Implementation added the missile turn-rate display to `buildTowerStatRows` and `buildPlacedTowerStatRows` in `src/frontend/commandShellFormatters.ts`; `rg --files src/frontend | rg hudFormatters` found no such file.

- Observation: The existing Playwright helper for finding an enemy-occupied buildable tile could miss the short valid state window under validation timing.
  Evidence: The first `npm run validate` failed in `tests/e2e/frontend-workflows.spec.ts` while waiting for that state. A reproduction showed an enemy occupied a buildable tile at tick 127, but the old helper polled through Node every 50 ms and paused after a separate round trip. The helper now polls through `window.__EDHB_TEST__.readState()` in the browser and clicks the real Pause button as soon as the state appears; `npm run test:e2e` then passed 6 tests.

- Observation: The final line-count review found `src/backend/game/types.ts` close to the 600-line preference but still under it.
  Evidence: The final review reported `src/backend/game/types.ts` at 595 lines, with the new `src/backend/simulation/projectileSteering.ts` at 123 lines and no hand-written non-test TypeScript/JavaScript file above 600 lines. A future type split is recommended before the next feature that adds fields to `types.ts`, but no unapproved refactor was performed in this plan.

## Decision Log

- Decision: Use sticky missile targets. A missile stores the enemy id selected at launch and keeps steering toward that enemy while it is active.
  Rationale: This matches the user's selected behavior and preserves tower targeting as the launch decision rather than making every missile constantly re-run targeting.
  Date/Author: 2026-05-06 / Codex

- Decision: Re-acquire only when the stored target is no longer active or no longer present. The replacement target is the closest active enemy to the missile, with deterministic ties resolved by existing enemy array order.
  Rationale: Issue #50 explicitly says to re-acquire the closest target if the target dies; using active enemies also covers leaks and cleanup without a separate rule.
  Date/Author: 2026-05-06 / Codex

- Decision: When no active target exists, a live missile rotates clockwise by its maximum turn amount each tick and keeps moving at its current speed until it expires or later re-acquires.
  Rationale: The user rejected coasting, expiring, and holding position and asked for a circular in-place behavior. Keeping speed while continuously turning creates a deterministic tight loiter with radius controlled by missile speed and turn rate.
  Date/Author: 2026-05-06 / Codex

- Decision: Use readable-arc v1 tuning: missile `projectileSpeed` becomes `140` world units per second and `projectileTurnRate` is `4` radians per second. Keep missile `projectileMaxAge` at `10`, `projectileRadius` at `6`, `damage` at `16`, and `splashRadius` at `44`.
  Rationale: The projectile-leading plan already raised max age to 10 seconds. Slowing speed from 190 to 140 and capping turn rate at about 229 degrees per second should make curves visible without making missiles feel inert.
  Date/Author: 2026-05-06 / Codex

- Decision: Steering runs after enemy movement and support/cooldown/effect updates, but before ready towers fire and before projectile movement.
  Rationale: Existing missiles should steer against enemy positions from the current tick. Newly fired missiles should keep their route-aware initial lead for their first movement step, then steer on later ticks.
  Date/Author: 2026-05-06 / Codex

- Decision: Keep bullets unchanged. Bullet projectiles continue to use route-aware initial lead only and store no target or turn rate.
  Rationale: Issue #50 is specifically about missile tower missiles. Changing bullets would broaden the feature and risk invalidating the recent projectile-leading behavior.
  Date/Author: 2026-05-06 / Codex

- Decision: Do not introduce a new library.
  Rationale: Homing requires only small vector rotation and angle clamping math over existing `Vec2` helpers. A dependency would add project surface without reducing meaningful complexity.
  Date/Author: 2026-05-06 / Codex

- Decision: Do not use `.agents/skills/ui-mockups/SKILL.md`.
  Rationale: The work changes simulation motion and small stat copy, not UI layout, responsive structure, or design direction. The normal before/after browser screenshot workflow still applies.
  Date/Author: 2026-05-06 / Codex

## Outcomes & Retrospective

Complete. Missile towers now launch with route-aware lead, then live missiles steer toward sticky targets, re-acquire the closest active enemy when the stored target is gone, and loiter by turning when no active target exists. Bullets remain fixed-velocity projectiles. Swept projectile collision and missile splash remain the damage authority.

Snapshots now expose missile turn rate on tower catalog and placed tower records, plus live projectile target ids. The command shell displays missile turn rate as degrees per second. `PRODUCT.md` and `ARCHITECTURE.md` now describe the current homing behavior, `src/backend/simulation/projectileSteering.ts`, tick-order placement, and new snapshot fields.

Validation passed with `npm run validate`, `npm run coverage:check`, and `git diff --check`. Browser evidence exists under `plans/21-homing-missiles/screenshots/` and `plans/21-homing-missiles/videos/`. Screenshot review found no blocking visible regressions. The only maintainability follow-up is a recommendation to split or reorganize `src/backend/game/types.ts` before future type-heavy features, because it is at 595 lines against the 600-line preference.

## Context and Orientation

EDHB is a TypeScript 2D hex tower-defense prototype with an authoritative backend simulation and a Pixi frontend starter. The backend owns gameplay state and produces `RunSnapshot` values; the frontend renders those snapshots and sends public commands through `RunController`. Frontend code must not copy gameplay constants that are available through snapshots.

The public simulation boundary is `RunController.enqueueCommand`, `RunController.tick`, and `RunController.getSnapshot`. `Simulation.tick` in `src/backend/simulation/Simulation.ts` applies commands, advances waves and enemies, updates support shields, updates tower cooldowns, ages combat effects, fires towers, moves projectiles, resolves projectile collisions, applies damage and rewards, cleans up entities, advances cleared waves, and updates run status. This order is gameplay-significant and must remain easy to audit.

Missile behavior currently spans these files:

- `src/backend/game/content.ts` owns default missile stats.
- `src/backend/game/types.ts` owns missile attack, projectile state, and snapshot type shapes.
- `src/backend/simulation/projectileAiming.ts` chooses the initial fixed-velocity aim direction for bullets and current missiles.
- `src/backend/simulation/combat.ts` creates projectiles, moves projectiles, resolves swept projectile collision, applies missile splash, applies damage and rewards, and cleans up entities.
- `src/backend/game/snapshot.ts` copies projectile and tower stats into public snapshots.
- `src/frontend/boardRenderer.ts` draws projectile trails and bodies from snapshot positions.
- `src/frontend/commandShellFormatters.ts` formats tower catalog and placed-tower projectile stats.

Plain-language terms used in this plan:

- A sticky target is the enemy id stored on a missile when it launches. The missile keeps steering toward that enemy until the enemy is dead, leaked, or gone.
- Re-acquire means choosing a replacement target after the sticky target is no longer active. This plan chooses the active enemy closest to the missile's current position.
- Turn rate is the maximum angle a missile can rotate its velocity direction per second. This plan stores it in radians per second because JavaScript trigonometry uses radians.
- Loiter means the missile keeps flying while turning continuously, producing a small circular path instead of flying straight away.
- Swept collision means collision checks the whole movement segment from a projectile's prior position to its new position, so fast projectiles do not tunnel through enemies.

`PRODUCT.md` currently says missiles are non-homing and do not steer after creation. That current product truth must be updated. `ARCHITECTURE.md` currently codemaps `projectileAiming.ts` as route-aware initial aim for fixed-velocity bullet and missile projectiles and says projectile movement does not home after launch. That architecture truth must be updated.

`ROADMAP.md` does not need a planned update because this issue implements a concrete current capability without changing long-term product direction. `DESIGN.md` does not need a planned update because no stable visual design language or layout principle changes. `CODESTYLE.md` does not need a planned update because no code-style rule changes.

`CODESTYLE.md` still constrains implementation. Every code file must keep its top-level header comments. Named functions and class methods need comments. New interfaces and exported types need comments. Inline comments should explain non-obvious math, ordered phases, state transitions, and edge cases. Hand-written non-test code files should stay below 600 lines; tests may exceed 600 lines when keeping related behavior coverage together is clearer.

## Plan of Work

Begin with evidence, not code. Confirm the working tree and branch, run `npm run coverage` and record headline line, function, branch, and statement percentages, start the Vite frontend, load the `agent-browser` workflow with `agent-browser skills get core`, then capture baseline desktop, narrow, and mobile screenshots plus one short video showing the current straight missile behavior. Save baseline artifacts under `plans/21-homing-missiles/screenshots/` and `plans/21-homing-missiles/videos/`. If browser automation cannot reliably build or observe a missile tower at one viewport, record the limitation in `Surprises & Discoveries` and still capture the closest active-projectile evidence available.

Extend the data model in `src/backend/game/types.ts`. Add `projectileTurnRate: number` to `MissileAttackDefinition`; the unit is radians per second. Add `targetEnemyId: EntityId | null` and `turnRate: number | null` to `ProjectileState`; bullet projectiles use `null` for both fields and missile projectiles use the target id and missile turn rate from launch time. Add `projectileTurnRate: number | null` to `TowerSnapshot` and `TowerCatalogEntrySnapshot`. Add `targetEnemyId: EntityId | null` to `ProjectileSnapshot`. Keep these additions minimal because `types.ts` is already near the 600-line preference.

Tune missile content in `src/backend/game/content.ts`. Change `DEFAULT_GAME_CONTENT.towers.missile.attack.projectileSpeed` from `190` to `140`, add `projectileTurnRate: 4`, and leave damage, radius, max age, and splash radius unchanged. Because `src/backend/game/towerStats.ts` spreads the base missile attack definition when deriving upgrade stats, the new turn rate will carry through upgraded missile tower records without a separate upgrade formula.

Update projectile creation in `src/backend/simulation/combat.ts`. When `fireProjectile` creates a bullet, set `targetEnemyId: null` and `turnRate: null`. When it creates a missile, set `targetEnemyId` to the selected enemy's id and `turnRate` to `tower.attack.projectileTurnRate`. Keep the route-aware initial lead from `calculateProjectileAim` for both bullet and missile launches. Do not add callbacks, timers, event buses, frontend hooks, or tower-owned projectile update logic.

Add `src/backend/simulation/projectileSteering.ts`. This module owns only homing velocity updates for live projectiles. Export `steerHomingProjectiles(state: GameState, dt: number): void`. Inside it, loop over live projectiles and skip destroyed projectiles, bullets, projectiles with `turnRate === null`, and projectiles whose current velocity has zero length. For each missile, find the stored target by id and keep it only if `isActiveEnemy` returns true. If no stored active target exists, choose the closest active enemy by squared distance from missile position, preserving `state.enemies` order for ties. If a target exists, rotate the missile's current velocity direction toward the target direction by no more than `turnRate * dt`. If no target exists, set `targetEnemyId` to `null` and rotate the current velocity direction clockwise by exactly `turnRate * dt`. In every case, preserve the missile's current speed magnitude and mutate only `projectile.velocity` and `projectile.targetEnemyId`.

Wire steering into `src/backend/simulation/Simulation.ts`. Import `steerHomingProjectiles` and call it after `ageCombatEffects(state, dt)` and before `fireReadyTowers(state)`. This means existing missiles steer using enemy positions after movement, while missiles created later in the same tick get their initial lead movement first and start steering on the following tick.

Update snapshots in `src/backend/game/snapshot.ts`. `buildTowerCatalogSnapshot` and `toTowerSnapshot` should expose `projectileTurnRate` for missile attacks and `null` for non-missile attacks. `toProjectileSnapshot` should copy `targetEnemyId`. The frontend can then inspect current missile target state without importing backend internals.

Update frontend formatting in `src/frontend/commandShellFormatters.ts`. Missile tower catalog rows and placed missile tower stat rows should add a compact turn-rate row after speed, formatted from radians per second into degrees per second with a short label such as `Turn` and value such as `229 deg/s`. Add a small formatter helper if that keeps repeated code readable. Do not add a new panel, icon, control, or layout direction; this is only a stat-row addition.

Update tests. Add focused tests near the existing projectile-leading and free-projectile collision coverage in `tests/simulation.test.ts`. Tests should cover sticky target retention when a closer enemy exists, closest re-acquisition after the stored target is dead or reached the goal, clockwise targetless loiter, turn-rate clamping, missile snapshot target ids, and deterministic replay. Update existing content snapshot expectations for missile speed and turn rate. Add or update frontend formatter tests in `tests/frontendHelpers.test.ts` so missile tower rows include the turn-rate display.

Update durable docs. In `PRODUCT.md`, change the initial tower diversity and projectile sections so missiles are described as homing projectiles with sticky targets, closest re-acquisition, targetless loiter, and swept collision/splash. In `ARCHITECTURE.md`, add `src/backend/simulation/projectileSteering.ts` to the codemap, update the projectile flow to distinguish bullet fixed-velocity leading from missile homing after launch, and update configuration/snapshot discussion to include missile turn rate and projectile target ids where relevant.

Finish with validation and evidence. Run focused tests during development, then `npm run validate`. Start the frontend again and capture matching after screenshots and video. Use `.agents/skills/review-ui-screenshots/SKILL.md` to inspect before and after artifacts for projectile visibility, HUD stat fit, layout stability, clipping, overlap, unreadable text, and responsive regressions. Run the code-file line-count review and record the result in this ExecPlan before calling the implementation complete.

## Concrete Steps

1. Confirm the branch and worktree from `/home/caleb/EDHB`:

       git status --short --branch

   The expected clean starting point is a branch line plus no file entries. If unrelated user changes exist, do not revert them. Work around them or pause only if they block this plan.

2. Run Vitest coverage before editing source files:

       npm run coverage

   Record the headline line, function, branch, and statement percentages in `Progress` or `Artifacts and Notes`. Compare these values against the final `npm run coverage` result before calling the plan complete.

3. Create baseline evidence before editing source files. From `/home/caleb/EDHB`, run:

       agent-browser skills get core
       npm run dev

   Use the local browser workflow to open the Vite URL, start a run, build or observe at least one missile tower firing, and save these artifacts:

       plans/21-homing-missiles/screenshots/before-desktop-active-missiles.png
       plans/21-homing-missiles/screenshots/before-narrow-active-missiles.png
       plans/21-homing-missiles/screenshots/before-mobile-active-missiles.png
       plans/21-homing-missiles/videos/before-active-missiles.webm

   Record viewport sizes, browser URL, and any limitations in `Progress` and `Surprises & Discoveries`.

4. Edit `src/backend/game/types.ts` with the exact field additions described in `Plan of Work`. Document units for `projectileTurnRate` and `turnRate` in comments.

5. Edit `src/backend/game/content.ts` so missile attack content is:

       kind: "missile"
       damage: 16
       projectileSpeed: 140
       projectileRadius: 6
       projectileMaxAge: 10
       projectileTurnRate: 4
       splashRadius: 44

6. Edit `src/backend/simulation/combat.ts` so projectile creation stores `targetEnemyId` and `turnRate` for all projectiles, with missile-specific values only for missile attacks.

7. Add `src/backend/simulation/projectileSteering.ts` with file header, exported `steerHomingProjectiles`, and private helpers for active target lookup, closest active enemy selection, angle clamping, vector rotation, and speed calculation. Use existing vector helpers where they fit; add local helpers for cross product and rotation rather than changing `src/backend/math/vector.ts` unless the implementation clearly becomes duplicated elsewhere.

8. Edit `src/backend/simulation/Simulation.ts` to import and call `steerHomingProjectiles(state, dt)` after `ageCombatEffects(state, dt)` and before `fireReadyTowers(state)`.

9. Edit `src/backend/game/snapshot.ts` to copy `projectileTurnRate` and `targetEnemyId` into snapshots.

10. Edit `src/frontend/commandShellFormatters.ts` so missile catalog and placed-tower stat rows include turn rate in degrees per second. If the formatting helper is exported or behaviorally meaningful, cover it in `tests/frontendHelpers.test.ts`.

11. Add or update tests. Run the focused unit suite from `/home/caleb/EDHB`:

       npm run test:unit -- tests/simulation.test.ts

   If Vitest argument forwarding behaves unexpectedly, run:

       npm run test:unit

12. Update `PRODUCT.md` and `ARCHITECTURE.md` to match the implemented behavior.

13. Run full validation from `/home/caleb/EDHB`:

       npm run validate

   Expected shape:

       > edhb@0.1.0 validate
       > npm run typecheck && npm test && npm run build && npm run build:frontend

       Test Files  all passed
       Tests       all passed

   The exact test count may increase after new coverage.

14. Capture after-implementation evidence using the same interaction points and viewport sizes:

       plans/21-homing-missiles/screenshots/after-desktop-active-missiles.png
       plans/21-homing-missiles/screenshots/after-narrow-active-missiles.png
       plans/21-homing-missiles/screenshots/after-mobile-active-missiles.png
       plans/21-homing-missiles/videos/after-active-missiles.webm

15. Use `.agents/skills/review-ui-screenshots/SKILL.md` to review before and after artifacts. Record inspected paths and findings in this ExecPlan. Fix blocking regressions such as stat text clipping, HUD overlap, unreadable turn-rate copy, missing projectile trails, or unexpected layout shifts before continuing.

16. Rerun Vitest coverage near the end:

       npm run coverage

   Compare the headline line, function, branch, and statement percentages against the baseline from step 2. If any headline metric drops by 2 percentage points or more without a clear explanation, or if the changed missile behavior has weaker coverage than expected, add or strengthen tests before completion.

17. Run the line-count review from `/home/caleb/EDHB`:

       { rg --files src dev scripts -g '*.ts' -g '*.tsx' -g '*.js' -g '*.jsx' -g '*.mjs' -g '*.css' -g '*.html'; printf '%s\n' index.html vite.config.ts vitest.config.ts; } | sort -u | xargs wc -l | sort -nr

   Record the largest files and changed non-test files in `Surprises & Discoveries` or `Outcomes & Retrospective`. If any hand-written non-test code file is over 600 lines, or if a changed non-test file is close enough that the next related feature is likely to make it hard to understand, recommend a concrete split or helper extraction and stop for user approval before implementing that follow-up. Test files may exceed 600 lines and do not trigger a refactor recommendation by themselves.

18. Update `Progress`, `Decision Log`, `Surprises & Discoveries`, and `Outcomes & Retrospective` so the plan is truthful at completion.

## Validation and Acceptance

The implementation is acceptable when all of these are true:

- Missile tower projectiles launch with route-aware initial lead, then steer after launch on later ticks.
- Bullet projectiles remain fixed-velocity after launch and do not store target ids or turn rates.
- A missile keeps its launch target while that enemy remains active, even if another enemy becomes closer.
- A missile whose stored target is dead, reached the goal, or missing re-acquires the closest active enemy to the missile.
- A missile with no active target rotates clockwise by its maximum turn amount each tick, keeps moving, remains alive until normal collision or max-age expiry, and can re-acquire when enemies later appear.
- Missile steering preserves projectile speed magnitude except for normal lifetime/collision effects.
- Swept projectile collision remains the only projectile hit authority. Missiles still explode on first collision and damage enemies inside splash radius.
- Public snapshots expose missile turn rate for tower stats and projectile target ids for live missiles.
- The HUD can display missile turn rate without copying backend gameplay constants into frontend code.
- `PRODUCT.md` describes current homing missile behavior accurately.
- `ARCHITECTURE.md` describes the new steering module, tick-order placement, and projectile flow accurately.
- Focused and full validation pass with `npm run validate`.
- Before and after browser artifacts exist under `plans/21-homing-missiles/`, and screenshot review finds no blocking visible regressions.
- Vitest coverage is recorded before and after implementation, with any significant unexplained drop addressed through tests before completion.
- The code-file line-count review is recorded, with no unapproved refactor, split, or dependency addition performed.

Specific test scenarios to include:

- A direct `steerHomingProjectiles` test where current velocity points east, target is north/east, `dt` is small, and the new velocity turns by no more than `turnRate * dt`.
- A sticky-target test where the stored target is farther away than another active enemy, and the missile keeps the stored target id.
- A re-acquisition test where the stored target is marked dead or reached-goal, and the missile chooses the closest active replacement.
- A no-target loiter test where no active enemies exist, and the missile velocity rotates clockwise while `targetEnemyId` becomes `null`.
- A public snapshot test where a fired missile has a non-null `targetEnemyId` and missile tower stats include `projectileTurnRate`.
- A deterministic replay test where two identical missile-homing traces serialize to identical JSON.

## Idempotence and Recovery

Most steps are additive and safe to retry. Re-running tests and validation is expected. Browser screenshots and videos can be overwritten if the same paths are used, but the ExecPlan must record the final artifact paths that were actually reviewed.

If the dev server is already running on Vite's default port, use the URL Vite prints or start on another available port. Record the URL used for evidence. If browser automation cannot capture one of the requested viewports, record the failure and capture the closest practical manual or automated evidence instead.

If implementation causes `src/backend/game/types.ts` or another hand-written non-test code file to exceed the 600-line preference, do not silently split it during this plan. Record a concrete recommendation and ask the user for explicit approval before doing that follow-up.

If homing math behaves unexpectedly, first add a focused helper test with a tiny state and known vectors. Avoid debugging only through the Pixi frontend; the backend steering function should be deterministic and directly testable.

## Artifacts and Notes

Issue #50 text, captured during planning:

    Missiles from the missile tower should home towards enemies, with a slow enough turn speed and projectile speed so that they look "missile-like". If their target dies, they should re-acquire a new target - the closest one.

Baseline artifact paths to create before implementation:

    plans/21-homing-missiles/screenshots/before-desktop-active-missiles.png (1440x900, paused active run with a missile projectile visible)
    plans/21-homing-missiles/screenshots/before-narrow-active-missiles.png (900x720, same paused active run after responsive resize)
    plans/21-homing-missiles/screenshots/before-mobile-active-missiles.png (390x844, same paused active run after responsive resize)
    plans/21-homing-missiles/videos/before-active-missiles.webm (1440x900 workflow: select missile tower, build on `-1,0`, start, observe active missile fire)

After artifact paths to create after implementation:

    plans/21-homing-missiles/screenshots/after-desktop-active-missiles.png (1440x900, paused active run with curved missile velocity and `Turn 229 deg/s` visible)
    plans/21-homing-missiles/screenshots/after-narrow-active-missiles.png (900x720, same paused active run after responsive resize)
    plans/21-homing-missiles/screenshots/after-mobile-active-missiles.png (390x844, active run at default mobile panel scroll)
    plans/21-homing-missiles/screenshots/after-mobile-stats-missile.png (390x844, mobile panel scrolled into tower stat area)
    plans/21-homing-missiles/screenshots/after-mobile-turn-stat-missile.png (390x844, mobile panel scrolled to show `Turn 229 deg/s`)
    plans/21-homing-missiles/videos/after-active-missiles.webm (1440x900 workflow: select missile tower, build on `-1,0`, start, observe a steered active missile)

Planning-time line-count note:

    src/backend/simulation/combat.ts: 373 lines
    src/backend/game/types.ts: 567 lines
    src/backend/game/snapshot.ts: 303 lines
    src/frontend/commandShell.ts: 355 lines
    src/frontend/commandShellFormatters.ts: 309 lines
    tests/simulation.test.ts: 1749 lines, allowed because tests are exempt from the 600-line refactor trigger

Pre-implementation Vitest coverage baseline captured on 2026-05-07 before source edits:

    npm run coverage
    Test Files  10 passed (10)
    Tests       128 passed (128)
    Statements  95.75%
    Branches    91.48%
    Functions   99.35%
    Lines       95.66%

Screenshot UX Review:

    Reviewed before and after screenshots at 1440x900 desktop, 900x720 narrow, and 390x844 mobile, plus after-only mobile scrolled stat captures for the new turn row. Inspected board, route, enemies, projectile visibility, tower selection, command panels, tower stat grids, notice strips, run controls, tower deck, and mobile bottom navigation. No blocking regressions were found. The new `Turn 229 deg/s` row fits in the desktop and narrow stat grids and remains readable in the mobile scrolled stat view. The default mobile active screenshot does not show the stat grid because the selected-tower panel is scrollable; the added scrolled captures cover that state. Deferred issues: none for this plan.

Final validation:

    npm run validate
    Typecheck passed.
    Vitest passed: 10 test files, 134 tests.
    Tooling tests passed: 10 tests.
    Playwright passed: 6 tests.
    Package build passed.
    Frontend build passed.

    npm run coverage:check
    Test Files  10 passed (10)
    Tests       134 passed (134)
    Statements  95.7%
    Branches    91.36%
    Functions   99.36%
    Lines       95.6%
    Coverage gates passed for src/frontend, src/backend, and src.

    git diff --check
    passed with no whitespace errors

Final line-count review:

    src/frontend/styles.css: 1016 lines, below the 2000-line CSS threshold.
    src/backend/game/types.ts: 595 lines, below but close to the 600-line non-test TypeScript preference.
    src/frontend/gameApp.ts: 547 lines.
    src/frontend/boardRenderer.ts: 512 lines.
    src/backend/simulation/projectileSteering.ts: 123 lines.

Recommendation: split or reorganize `src/backend/game/types.ts` before approving the next type-heavy feature that would add more public state or snapshot fields. A likely split would move command types, mutable state types, and snapshot DTOs into focused files while preserving the public barrel exports. This follow-up was not implemented because the current file remains under the threshold and the repo rules require explicit approval for the extra refactor.

## Interfaces and Dependencies

Use no new npm dependencies.

In `src/backend/game/types.ts`, `MissileAttackDefinition` must include:

    projectileTurnRate: number;

This is measured in radians per second.

In `src/backend/game/types.ts`, `ProjectileState` must include:

    targetEnemyId: EntityId | null;
    turnRate: number | null;

`targetEnemyId` is the sticky target for homing missiles. `turnRate` is the per-projectile maximum steering angle in radians per second. Bullets use `null` for both.

In `src/backend/game/types.ts`, `TowerSnapshot` and `TowerCatalogEntrySnapshot` must include:

    projectileTurnRate: number | null;

Missile towers expose the configured rate. Non-missile towers expose `null`.

In `src/backend/game/types.ts`, `ProjectileSnapshot` must include:

    targetEnemyId: EntityId | null;

This lets tests and renderers inspect which enemy a live missile is pursuing without exposing mutable simulation state.

Create `src/backend/simulation/projectileSteering.ts` with:

    export function steerHomingProjectiles(state: GameState, dt: number): void;

The function mutates only missile projectile velocity and `targetEnemyId`. It must not move projectiles, apply damage, create effects, alter towers, alter enemies, alter commands, or perform cleanup.

Private helper names may vary, but the module should contain these responsibilities:

- Find an active enemy by id.
- Select the closest active enemy to a projectile position.
- Rotate a direction vector by a signed angle.
- Clamp signed angle difference to `[-turnRate * dt, turnRate * dt]`.
- Preserve projectile speed while changing direction.

`Simulation.tick` must call `steerHomingProjectiles(state, dt)` before `fireReadyTowers(state)` and before `moveProjectiles(state, dt)`.

## Revision Notes

- 2026-05-06: Initial ExecPlan written from issue #50, local repo inspection, and user decisions. The plan intentionally stops before implementation.
- 2026-05-07: Implementation review added the required pre- and post-implementation Vitest coverage comparison steps because current repo planning rules require them for ExecPlan-driven code changes.
- 2026-05-07: Implementation corrected the frontend formatter path from `src/frontend/hudFormatters.ts` to `src/frontend/commandShellFormatters.ts` after current repo inspection showed that command-shell formatter owns tower stat copy.
- 2026-05-07: Implementation completed homing missile behavior, docs, tests, browser evidence, screenshot review, validation, coverage gates, and line-count review. It also recorded the `src/backend/game/types.ts` follow-up split recommendation without implementing that unapproved refactor.
