# Lead Non-Instant Projectiles

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md` in the repository root. It is saved at `plans/18-projectile-leading.md`, using the next two-digit filename prefix and no number in this title.

## Purpose / Big Picture

Issue #43 reports that towers with non-instant projectiles, currently the basic bullet tower and missile tower, aim at an enemy's current position instead of where that enemy will be when the projectile arrives. On route shapes where an enemy is crossing the tower's line of fire, this can cause shots to miss even though the tower selected a valid target. After this change, basic bullets and current dumb missiles still launch as free, non-homing projectiles, but their initial velocity is aimed at a predicted intercept point along the selected enemy's current route.

Someone can see the fix working in two ways. In tests, a moving target setup that previously required direct current-position aiming will now receive damage from a led projectile. In the Pixi starter, videos captured before and after implementation should show bullets and missiles taking visibly angled lead paths toward moving enemies rather than trailing behind their current positions.

## Progress

- [x] (2026-05-06 05:28Z) Read GitHub issue #43 and confirmed it is open, labeled `bug`, has no comments, and asks for projectile leading with a fallback of faster or longer-lived projectiles if leading is too large.
- [x] (2026-05-06 05:28Z) Inspected `src/backend/simulation/combat.ts`, `src/backend/simulation/enemyMovement.ts`, `src/backend/simulation/Simulation.ts`, `src/backend/game/content.ts`, `src/backend/game/towerStats.ts`, `PRODUCT.md`, `ARCHITECTURE.md`, and relevant tests.
- [x] (2026-05-06 05:28Z) Ran `npm test`; the current baseline passes with 5 test files and 79 tests.
- [x] (2026-05-06 05:36Z) Clarified feature direction with the user: both basic and missile projectiles should lead, projectile lifetime should become much higher, missiles should remain initial-lead only rather than homing, and browser video evidence should be included.
- [x] (2026-05-06 05:42Z) Captured baseline screenshots and video before implementation under `plans/18-projectile-leading/screenshots/` and `plans/18-projectile-leading/videos/`.
- [x] (2026-05-06 05:44Z) Added route-aware projectile aiming helper and wired it into projectile creation.
- [x] (2026-05-06 05:44Z) Increased default basic and missile projectile max age to 10 seconds and updated snapshot expectations.
- [x] (2026-05-06 05:44Z) Added focused tests for led aim, fallback/direct aim, missile behavior, and deterministic replay.
- [x] (2026-05-06 05:45Z) Updated `PRODUCT.md` and `ARCHITECTURE.md` so current product and architecture docs describe initial lead without implying homing.
- [x] (2026-05-06 05:46Z) Captured after screenshots and video, then performed `review-ui-screenshots` inspection.
- [x] (2026-05-06 05:47Z) Ran full validation and line-count review before calling the implementation complete.

## Surprises & Discoveries

The bug is localized. `fireProjectile` in `src/backend/simulation/combat.ts` currently computes `normalize(subtract(target.position, tower.position))`, so the shot always points at the target's current position. The enemy movement system already has route state, speed, `routeIndex`, and board tile centers, so no new enemy memory is needed to predict future positions.

The simulation tick order helps define the behavior. `Simulation.tick` advances waves, then moves enemies, then updates support shields and tower cooldowns, then fires ready towers, then moves projectiles and resolves collisions. A led shot should therefore use the target position after this tick's enemy movement has already happened, not the pre-move position from the prior snapshot.

Current projectile lifetimes are short but are centralized in static tower content. The basic tower has `projectileMaxAge: 2.5`, and the missile tower has `projectileMaxAge: 3.2`. `src/backend/game/towerStats.ts` spreads the base attack definition when deriving upgrade stats, so changing the base content changes the displayed and placed-tower max age for all levels unless future code intentionally overrides it.

The current test file `tests/simulation.test.ts` is over 600 lines. That is allowed by `CODESTYLE.md` because test files may exceed 600 lines when keeping related behavior coverage together improves readability. This plan should still count it for visibility during the final line-count review.

Baseline browser evidence was practical but imperfect. Desktop evidence includes both a basic tower and missile tower firing in `plans/18-projectile-leading/screenshots/before-desktop-active-projectiles.png` and `plans/18-projectile-leading/videos/before-active-projectiles.webm`. Narrow evidence includes a basic tower with visible projectile travel in `plans/18-projectile-leading/screenshots/before-narrow-active-projectiles.png`. Mobile evidence uses a basic tower because the compact board makes manual missile placement unreliable without over-driving the tiny canvas; this limitation is recorded rather than silently omitted.

Screenshot UX Review: reviewed `plans/18-projectile-leading/screenshots/before-desktop-active-projectiles.png`, `plans/18-projectile-leading/screenshots/before-narrow-active-projectiles.png`, `plans/18-projectile-leading/screenshots/before-mobile-active-projectiles.png`, `plans/18-projectile-leading/screenshots/after-desktop-active-projectiles.png`, `plans/18-projectile-leading/screenshots/after-narrow-active-projectiles.png`, `plans/18-projectile-leading/screenshots/after-mobile-active-projectiles.png`, `plans/18-projectile-leading/videos/before-active-projectiles.webm`, and `plans/18-projectile-leading/videos/after-active-projectiles.webm`. Viewports were desktop 1280x800, narrow 900x700, and mobile 390x844. Findings: no blocking visual regressions. The `10s` max-age text fits in desktop, narrow, and compact selected-tower panels; board, HUD panels, controls, notices, wave readouts, and responsive layout remain stable. The visible behavior change is projectile travel direction and longer projectile lifetime.

Validation passed with `npm run validate` on 2026-05-06. Output included 5 passing test files and 84 passing tests, then successful package and frontend builds.

Line-count review passed for changed hand-written non-test code files. The inventory command reported no hand-written non-test code file over 600 lines; the largest was `src/backend/game/types.ts` at 567 lines and it was not changed. Changed non-test files were `src/backend/simulation/combat.ts` at 373 lines, `src/backend/game/content.ts` at 246 lines, and `src/backend/simulation/projectileAiming.ts` at 180 lines. `tests/simulation.test.ts` is 1749 lines after new coverage; that is allowed because `CODESTYLE.md` explicitly exempts tests from the 600-line refactor trigger.

## Decision Log

- Decision: Lead both `basic` bullet projectiles and current `missile` projectiles. Rationale: the issue names both tower families, and both currently share the same fixed-velocity projectile creation path.
- Decision: Keep missiles non-homing for this issue. Rationale: the user chose initial lead only, and homing missiles are a future feature direction that would need separate projectile behavior, snapshot, rendering, and balance decisions.
- Decision: Increase default `projectileMaxAge` for both basic and missile attacks to `10` seconds. Rationale: the user requested a much higher max age as the fallback for hard-to-intercept shots. Ten seconds is clearly higher than the current 2.5 and 3.2 second values, lets slow missiles continue across unusually long lead paths, and remains easy to reason about in tests and frontend readouts.
- Decision: Add a focused `src/backend/simulation/projectileAiming.ts` helper instead of expanding `combat.ts` with all intercept math. Rationale: `combat.ts` already owns cooldowns, projectile creation, movement, collision, damage, rewards, and cleanup; closed-form lead math is a separate deterministic algorithm that is easier to test and document in its own small module.
- Decision: Do not add a dependency for intercept math. Rationale: the needed calculation is a small quadratic equation over existing `Vec2` helpers and enemy route data. A dependency would add project complexity without removing meaningful risk.
- Decision: Keep tower target selection unchanged. Rationale: targeting modes choose which enemy to shoot; leading only changes the initial direction for the selected enemy's projectile.
- Decision: Preserve free-projectile collision semantics. Rationale: a projectile may still hit a different enemy than the one used for aiming, and collision should continue to use swept segment-against-circle checks.

## Repository Context

EDHB's backend simulation is authoritative. Callers enqueue commands through `RunController.enqueueCommand`, advance the run with `RunController.tick`, and inspect immutable-facing snapshots through `RunController.getSnapshot`. The browser frontend renders those snapshots and must not drive authoritative gameplay behavior.

The projectile behavior in scope lives in `src/backend/simulation/combat.ts`. Ready towers select an enemy with `selectTowerTarget`, then `fireProjectile` creates a `ProjectileState` with position, previous position, velocity, radius, damage, age, max age, and optional missile splash radius. `moveProjectiles` advances free projectiles by velocity each tick. `resolveProjectileCollisions` checks the swept movement segment against active enemy circles and either queues bullet damage or resolves missile splash damage.

Enemy route movement lives in `src/backend/simulation/enemyMovement.ts`. Each active enemy has a world-space `position`, scalar `speed`, a `route` of board tile ids, and a `routeIndex` pointing at the next route tile it is moving toward. The movement system consumes `enemy.speed * dt` across one or more route segments and snaps to tile centers when a segment is reached. The aiming helper should mirror that route progression for prediction without mutating the enemy.

Default projectile stats live in `src/backend/game/content.ts`. Upgrade-derived tower stats live in `src/backend/game/towerStats.ts` and currently copy projectile speed, radius, max age, and missile splash radius from the base attack definition while scaling damage, range, and fire rate.

`PRODUCT.md` describes current user-visible behavior and must change because the current product will no longer say bullets and missiles simply aim at the current enemy position. `ARCHITECTURE.md` must change because projectile aiming behavior and the new helper module affect durable simulation ownership. `ROADMAP.md`, `DESIGN.md`, and `CODESTYLE.md` do not need changes unless implementation discovers a broader product direction, visual-design language, or code-style rule change.

## Interfaces and Dependencies

Add a new backend simulation helper:

    src/backend/simulation/projectileAiming.ts

Define an exported interface and function:

    export interface ProjectileAimSolution {
      direction: Vec2;
      aimPoint: Vec2;
      interceptTime: number | null;
    }

    export function calculateProjectileAim(
      towerPosition: Vec2,
      target: EnemyState,
      board: BoardState,
      projectileSpeed: number,
      projectileMaxAge: number
    ): ProjectileAimSolution;

`direction` is a normalized vector from the tower to the chosen aim point. `aimPoint` is either a predicted route position or the target's current position when no route-valid intercept is found. `interceptTime` is the number of seconds until the predicted intercept, or `null` when the helper used direct current-position fallback. If the target is exactly on the tower position and no stable direction exists, return `{ direction: { x: 0, y: 0 }, aimPoint: { ...target.position }, interceptTime: null }` and let `fireProjectile` keep its existing no-stationary-projectile guard.

The helper must use existing vector helpers from `src/backend/math/vector.ts`; add only small helpers there if a reusable operation is clearly useful. Avoid frontend imports, random values, timers, event callbacks, or new packages.

Update `src/backend/simulation/combat.ts` so `fireProjectile` calls `calculateProjectileAim` for both bullet and missile attacks, then uses `solution.direction` when assigning projectile velocity. Laser and boost behavior should not call the helper.

Update `src/backend/game/content.ts` so both default non-instant projectile attacks use `projectileMaxAge: 10`. Because `towerStats.ts` copies base attack definitions, no upgrade-specific lifetime override is expected.

## Algorithm

The helper should predict the selected enemy along its existing route and find the earliest point that a constant-speed projectile can reach at the same time.

For each future route segment, start from the enemy's current position for the first segment, then from each tile center after that. The segment end is the board tile center at the current predicted route index. If route data is missing or the enemy has no remaining route segments, fall back to aiming at the target's current position.

For a segment, define:

- `towerPosition` as the fixed projectile origin.
- `segmentStart` as the enemy position at the beginning of this predicted segment.
- `segmentEnd` as the next tile center.
- `enemyDirection` as the normalized vector from `segmentStart` to `segmentEnd`.
- `enemyVelocity` as `enemyDirection * target.speed`.
- `elapsedBeforeSegment` as seconds already spent on earlier predicted segments.
- `segmentTime` as segment length divided by target speed.
- `s` as seconds after the start of this segment.

Solve for the smallest `s` in `[0, segmentTime]` where:

    distance(towerPosition, segmentStart + enemyVelocity * s)
    =
    projectileSpeed * (elapsedBeforeSegment + s)

Expanded as a quadratic in `s`, this is:

    dot(enemyVelocity, enemyVelocity) - projectileSpeed^2
    times s^2
    plus 2 * (dot(segmentStart - towerPosition, enemyVelocity) - projectileSpeed^2 * elapsedBeforeSegment)
    times s
    plus dot(segmentStart - towerPosition, segmentStart - towerPosition) - projectileSpeed^2 * elapsedBeforeSegment^2
    equals 0

Choose the earliest root that is finite, non-negative, within the segment, and whose total time is no more than `projectileMaxAge`. If one exists, return the normalized direction from the tower to that predicted point. If none exists across all route segments, aim directly at the target's current position. This fallback should become rare in normal content because projectile lifetime will be 10 seconds, but it keeps the system deterministic and robust when an enemy is too fast, route data is invalid, or future content creates an impossible intercept.

Do not require the predicted intercept point to be inside tower range. The target was already inside range when selected, and current free projectiles can travel beyond tower range for up to their lifetime. This plan preserves that behavior.

## Milestones

### Milestone 1: Baseline Evidence

Before changing code, start from the current checkout, run `npm run dev`, and use the local browser workflow. First run:

    agent-browser skills get core

Then use that workflow to open the Vite URL, run an active wave with at least one basic tower and one missile tower firing, and capture the following artifacts:

- `plans/18-projectile-leading/screenshots/before-desktop-active-projectiles.png` at a desktop viewport.
- `plans/18-projectile-leading/screenshots/before-narrow-active-projectiles.png` at a narrow desktop or tablet viewport.
- `plans/18-projectile-leading/screenshots/before-mobile-active-projectiles.png` at a mobile-sized viewport.
- `plans/18-projectile-leading/videos/before-active-projectiles.webm` showing moving enemies and visible basic or missile projectile paths.

Record exact viewport sizes, commands, and any limitations in `Progress` and `Surprises & Discoveries`. If browser automation cannot reliably create a missile tower in the available UI state, record that limitation and still capture the best available active-projectile baseline.

### Milestone 2: Aiming Helper

Create `src/backend/simulation/projectileAiming.ts` with a file header that explains route-aware initial aiming in plain language. Add named helpers for solving segment intercepts and for direct current-position fallback. Keep the math deterministic, side-effect-free, and documented enough that a TypeScript reader can follow the route prediction without already knowing projectile-intercept equations.

At the end of this milestone, focused tests should be able to import the helper or observe its behavior through `Simulation` ticks. No production behavior should be wired until the helper has coverage for stationary targets, straight moving targets, route-turn targets, and no-solution fallback.

### Milestone 3: Combat Integration and Lifetime Tuning

Wire `calculateProjectileAim` into `fireProjectile` in `src/backend/simulation/combat.ts`. Basic bullets and missiles should use the returned direction for initial velocity. The projectile should remain non-homing after creation: no new target id, steering field, per-tick target lookup, or velocity updates should be added to `ProjectileState`.

Change `DEFAULT_GAME_CONTENT.towers.basic.attack.projectileMaxAge` and `DEFAULT_GAME_CONTENT.towers.missile.attack.projectileMaxAge` to `10`. Update any snapshot, tower catalog, or helper tests that currently expect `2.5` or `3.2`.

At the end of this milestone, tests should prove that the new projectile velocity points ahead of a moving target rather than directly at current position, and that a led missile still resolves splash only after ordinary projectile collision.

### Milestone 4: Documentation

Update `PRODUCT.md` so current product behavior says bullets and current missiles choose an initial lead direction for the selected target, then continue as non-homing free projectiles. Keep the note that a projectile can hit a different enemy than the one used for aiming.

Update `ARCHITECTURE.md` codemap to include `src/backend/simulation/projectileAiming.ts`, and update the projectile collision flow to describe target selection, initial route-aware lead calculation, fixed projectile movement, and swept collision.

Do not update `ROADMAP.md` unless implementation changes the future homing-missile story. Do not update `DESIGN.md` unless browser evidence reveals a stable visual-design issue that needs new design language. Do not update `CODESTYLE.md` unless implementation requires changing code-style rules.

### Milestone 5: Visual Evidence and Review

After implementation, run `npm run dev` again and repeat the same interaction points and viewport sizes:

- `plans/18-projectile-leading/screenshots/after-desktop-active-projectiles.png`
- `plans/18-projectile-leading/screenshots/after-narrow-active-projectiles.png`
- `plans/18-projectile-leading/screenshots/after-mobile-active-projectiles.png`
- `plans/18-projectile-leading/videos/after-active-projectiles.webm`

Use `review-ui-screenshots` with the before and after artifact paths. Inspect board state, towers, enemies, projectile trails, missile explosions, HUD panels, setup and selected-tower controls, wave readouts, notices, and responsive layout. The expected visual change is projectile travel direction, not a HUD redesign. Fix obvious regressions such as overlaps, clipping, unreadable stat text caused by the new `10s` max-age display, or projectiles drawing incorrectly.

### Milestone 6: Validation and Line-Count Review

Run:

    npm run validate

Then perform the required hand-written non-test code-file line-count review:

    { rg --files src dev -g '*.ts' -g '*.tsx' -g '*.js' -g '*.jsx' -g '*.css' -g '*.html'; printf '%s\n' index.html vite.config.ts vitest.config.ts; } | sort -u | xargs wc -l | sort -nr

Record the result in this ExecPlan. If any hand-written non-test code file is over 600 lines, or if a changed non-test file is close enough that the next related feature is likely to make it hard to understand, recommend a concrete refactor or file split and ask the user before implementing that follow-up. Test files may be counted for visibility but do not trigger a line-count refactor recommendation by themselves.

## Concrete Steps

1. Confirm the working tree and branch with `git status --short --branch`.
2. Run `agent-browser skills get core`, start `npm run dev`, and capture the baseline screenshots and video listed in Milestone 1.
3. Create `src/backend/simulation/projectileAiming.ts` with `ProjectileAimSolution`, `calculateProjectileAim`, and private helpers for segment walking and quadratic-root selection.
4. Add tests in `tests/simulation.test.ts` near the existing projectile and tower-diversity coverage. Use direct `Simulation` ticks only for precise projectile/enemy placement and route-prediction cases; prefer public `RunController` or `runScenario` for deterministic replay assertions.
5. Update `src/backend/simulation/combat.ts` to import and call `calculateProjectileAim`.
6. Update `src/backend/game/content.ts` to set basic and missile projectile max age to `10`.
7. Update existing expectations in `tests/simulation.test.ts` that assert old `projectileMaxAge` values.
8. Run focused tests with `npm test -- tests/simulation.test.ts` if Vitest accepts that file filter in the current environment. If the filter is awkward, use plain `npm test`, which is known to work in this repo.
9. Update `PRODUCT.md` and `ARCHITECTURE.md`.
10. Run `npm run validate`.
11. Capture after screenshots and video with the paths listed in Milestone 5, then use `review-ui-screenshots` to compare and inspect.
12. Run the line-count review command, record findings, and decide whether any follow-up refactor recommendation needs user approval.
13. Update `Outcomes & Retrospective` with what changed, validation results, visual artifacts, any remaining concerns, and the issue number.

## Validation and Acceptance

The implementation is acceptable when all of the following are true:

- Basic and missile towers both calculate an initial lead direction against moving targets that have valid route data.
- Projectiles remain non-homing after launch; `ProjectileState` does not gain target-tracking or steering state.
- Default basic and missile projectile max age are both `10` seconds and those values appear through existing snapshot/tower catalog fields.
- Existing target-selection modes still choose the enemy; leading only changes projectile initial velocity.
- Swept projectile collision remains the collision authority, and a led projectile can still hit a different enemy than the one used for aiming.
- Tests cover led basic shots, led missile splash, stationary or direct aim, no-solution fallback, route-turn prediction, and deterministic replay.
- `PRODUCT.md` and `ARCHITECTURE.md` match the implemented behavior.
- Browser before and after screenshots and videos exist under `plans/18-projectile-leading/`.
- The screenshot UX review finds no blocking visible regressions, or any deferred issue is explicitly recorded.
- `npm run validate` passes.
- The code-file line-count review is recorded, with no unapproved refactor or file split performed.

Expected successful validation output should include:

    > edhb@0.1.0 validate
    > npm run typecheck && npm test && npm run build && npm run build:frontend

    Test Files  5 passed
    Tests       all passed

The exact test count may increase after new coverage is added.

## Outcomes & Retrospective

Implemented. Basic bullets and current missiles now calculate an initial route-aware lead direction, then continue as fixed-velocity non-homing projectiles. Default basic and missile projectile lifetimes are now 10 seconds. Focused tests cover straight-line lead, route-turn lead, direct fallback, led missile splash, and deterministic replay. `PRODUCT.md` and `ARCHITECTURE.md` now describe the current initial-lead behavior and the new `projectileAiming.ts` ownership.

Validation passed with `npm run validate`, and visual evidence exists under `plans/18-projectile-leading/screenshots/` and `plans/18-projectile-leading/videos/`. No unapproved refactor or file split is needed from the line-count review.

## Revision Notes

2026-05-06: Initial plan created after reading issue #43, inspecting the local simulation code and root control documents, running `npm test`, and clarifying scope with the user.
2026-05-06: Implementation completed after adding route-aware projectile aim, increasing projectile lifetime, updating docs and tests, capturing before/after browser evidence, running screenshot review, validating with `npm run validate`, and recording the line-count review.
