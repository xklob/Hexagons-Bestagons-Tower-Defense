# Particle VFX

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This file is saved at `plans/28-particle-vfx.md` and must be maintained in accordance with `PLANS.md`.

## Purpose / Big Picture

EDHB currently shows projectiles, laser beams, shield bars, and missile explosion rings, but enemies disappear without a death effect and shields vanish from meter rows without a clear break moment. After this change, a player can see enemy deaths, shield breaks, and missile detonations as readable particle bursts on the Pixi battlefield. Bosses should produce a larger death burst than ordinary enemies, missile detonations should look like impact explosions rather than only expanding rings, and shield breaks should use different colors for innate shields and support-bonus shields.

The behavior remains presentation-only. The backend simulation is still authoritative for damage, rewards, shields, missile splash, cleanup, and snapshots. The frontend only renders effects described by `RunSnapshot.combatEffects`.

## Progress

- [x] (2026-05-07T22:46:26Z) Read issue #73, inspected current combat-effect and Pixi rendering paths, and selected semantic backend VFX events plus Pixi `ParticleContainer`.
- [x] (2026-05-07T22:46:26Z) Confirmed current worktree has unrelated authored-map changes: `assets/authored-maps/index.json` and `assets/authored-maps/hexagon-love.json`. Do not touch or revert them.
- [x] (2026-05-07T22:46:26Z) Recorded the selected scope: enemy death particles, boss-scaled death particles, innate and support shield-break particles, and missile explosion particles.
- [x] (2026-05-07T22:46:26Z) Recorded that `.agents/skills/ui-mockups/SKILL.md` does not apply because this is animation/VFX on the existing board, not a substantial layout or design-direction choice.
- [x] (2026-05-07T22:48:00Z) Captured baseline Vitest coverage with `npm run coverage`: 95.27% statements, 90.72% branches, 99.21% functions, 95.16% lines.
- [x] (2026-05-07T22:51:00Z) Captured before screenshots and video for current missile explosion feedback across desktop, narrow desktop, and mobile viewports.
- [x] (2026-05-07T22:57:00Z) Implemented backend semantic combat-effect events and type ownership split.
- [x] (2026-05-07T22:57:00Z) Implemented frontend Pixi particle rendering in `src/frontend/particleEffectRenderer.ts` and wired it into `BoardRenderer`.
- [x] (2026-05-07T22:58:00Z) Added backend and frontend tests for death, shield-break, missile explosion particle handling, particle cleanup, and particle branch coverage.
- [x] (2026-05-07T23:00:00Z) Updated root control documents for current product behavior, architecture ownership, and motion/VFX design guidance.
- [x] (2026-05-07T23:02:00Z) Captured after screenshots and video for missile explosion particle feedback across desktop, narrow desktop, and mobile viewports.
- [x] (2026-05-07T23:03:00Z) Completed screenshot UX review with no blocking findings.
- [x] (2026-05-07T23:06:00Z) Ran final coverage, coverage gates, validation, line-count review, and `git diff --check`.
- [x] (2026-05-07T23:26:49Z) Follow-up tuning changed particles from dot bursts into outward spark streaks and captured fresh desktop, narrow, mobile, and video evidence.
- [x] (2026-05-07T23:56:15Z) Follow-up tuning changed sparks to additive neon streaks with white-hot cores, glow particles, fresh screenshots/video, coverage gates, validation, and line-count review.

## Surprises & Discoveries

- Observation: `src/backend/game/types.ts` is already close to EDHB's 600-line non-test TypeScript preference, and `src/frontend/boardRenderer.ts` is also close enough that feature work could make it harder to maintain.
  Evidence: `wc -l src/frontend/boardRenderer.ts src/backend/game/types.ts src/backend/simulation/combat.ts src/backend/game/snapshot.ts src/frontend/gameApp.ts` reported `545 src/frontend/boardRenderer.ts` and `595 src/backend/game/types.ts`.
- Observation: The repo-local browser skill exists, but the global `agent-browser` command is unavailable in this environment.
  Evidence: `agent-browser skills get core` failed with `/bin/bash: line 1: agent-browser: command not found`; `npx agent-browser skills get core` succeeded.
- Observation: The first final `npm run coverage:check` run failed even though headline coverage drop was small, because frontend branch coverage fell below the strict 90% gate.
  Evidence: `src/frontend branches coverage is below 90%` with frontend branches at 89.62%. Adding targeted particle-renderer branch coverage raised frontend branches to 90.82% and aggregate branches to 91.02%.

## Decision Log

- Decision: Use backend semantic combat-effect events for enemy death and shield break instead of renderer-local snapshot diffing.
  Rationale: Dead enemies are removed during cleanup, and renderer diffing cannot reliably distinguish death from leak or disappearance. Emitting semantic effects before cleanup preserves correctness while keeping the frontend snapshot-driven.
  Date/Author: 2026-05-07 / Codex.
- Decision: Render death, shield-break, and missile explosion bursts with Pixi `ParticleContainer`, while preserving existing Graphics effects for laser beams and explosion rings.
  Rationale: Issue #73 specifically suggested Pixi particles, and the official Pixi v8 guide describes `ParticleContainer` and `Particle` as high-performance lightweight visuals for explosions and sparks. Keeping rings preserves current readability while adding richer impact feedback.
  Date/Author: 2026-05-07 / Codex.
- Decision: Include both innate shield and support-bonus shield break effects in v1.
  Rationale: The selected scope includes both shield classes, and the combat system already applies damage through support shields, innate shields, and health in one ordered function.
  Date/Author: 2026-05-07 / Caleb and Codex.
- Decision: Do not run Stitch mockups for this feature.
  Rationale: This work changes in-canvas animation feedback rather than layout, responsive arrangement, or selectable visual direction. Before/after screenshots, videos, and `review-ui-screenshots` are the relevant visual evidence.
  Date/Author: 2026-05-07 / Caleb and Codex.
- Decision: Include a targeted file/module split as part of the feature.
  Rationale: `types.ts` is already near 600 lines, and particle rendering should not make `boardRenderer.ts` absorb another responsibility. Splitting combat-effect type definitions and particle rendering keeps ownership clearer.
  Date/Author: 2026-05-07 / Caleb and Codex.

## Outcomes & Retrospective

Implemented snapshot-backed VFX for missile explosions, enemy deaths, and innate/support shield breaks. Backend combat now emits semantic short-lived effects before cleanup removes defeated enemies or depleted shield state is hard to infer. The frontend renders missile explosion particles with Pixi `ParticleContainer` while preserving the existing explosion ring; renderer tests cover death and shield particle variants, and backend tests cover event emission.

Validation completed successfully. Baseline coverage was 95.27% statements, 90.72% branches, 99.21% functions, and 95.16% lines. Final coverage after targeted branch-test hardening was 95.51% statements, 91.01% branches, 99.25% functions, and 95.41% lines. `npm run coverage:check`, `npm run validate`, and `git diff --check` passed. The line-count review found no changed non-test file over the repo threshold and no changed file close enough to require a follow-up refactor recommendation.

Follow-up visual tuning changed the particle shape from square motes to short rectangular spark streaks that launch outward from each effect center. The renderer still uses deterministic seeds, snapshot combat-effect ids, and `Texture.WHITE`; only the presentation preset changed.

Second follow-up tuning made the spark style much brighter and more neon. The renderer now sets the particle layer to additive blending and renders each spark as a broad low-opacity glow streak plus a white-hot core streak. Explosion sparks use hot white, yellow, amber, orange, and red-orange colors; shield and enemy variants keep semantic cyan, lime, mint, magenta, or warm accents.

## Context and Orientation

EDHB is a deterministic hex tower-defense prototype. Backend gameplay lives under `src/backend/`, and browser rendering lives under `src/frontend/`. The public boundary is command input through `RunController.enqueueCommand`, tick advancement through `RunController.tick`, and immutable snapshots through `RunController.getSnapshot`. The frontend must not mutate backend game state directly.

`src/backend/simulation/Simulation.ts` defines the ordered tick. Commands apply first, then waves spawn, enemies move, support shields update, towers cool down, combat effects age, missiles steer, towers fire, projectiles move and collide, damage applies, rewards apply, entities clean up, support shield grants prune, waves advance, and run status updates. This order matters because death and shield-break effects must be emitted after damage is known but before dead enemies are removed.

`src/backend/simulation/combat.ts` currently owns tower firing, projectile movement, projectile collision, damage, rewards, cleanup, and combat-effect aging. It already emits `laser` effects when a laser fires and `explosion` effects when a missile detonates. `src/backend/game/snapshot.ts` converts mutable combat effects into `RunSnapshot.combatEffects`, including each effect's `progressRatio` for rendering.

`src/frontend/boardRenderer.ts` currently owns Pixi board layers, board cells, route, selection, towers, enemies, projectiles, support aura rings, enemy bars, laser effects, and missile explosion rings. The new particle code should be moved into `src/frontend/particleEffectRenderer.ts` so `BoardRenderer` remains a board/entity coordinator rather than a full particle-system module.

Root control-document constraints are active. `PRODUCT.md` describes current product behavior and must be updated when user-visible VFX changes. `ARCHITECTURE.md` must describe the new combat-effect type ownership and particle renderer. `DESIGN.md` must keep motion guidance clear that effects communicate simulation state and must not obscure board state. `CODESTYLE.md` requires file headers, symbol comments, meaningful comments for non-obvious logic, Vitest coverage comparison, final line-count review, and `npm run validate` before completion.

## Plan of Work

First, capture the current baseline. Run `npm run coverage` and record the headline line, function, branch, and statement percentages here. Start the Vite dev server and use `npx agent-browser` to capture before screenshots and videos of active combat with missile explosions and shielded enemies at desktop, narrow desktop or tablet, and mobile viewport sizes. Save them under `plans/28-particle-vfx/screenshots/` and `plans/28-particle-vfx/videos/`.

Next, split combat-effect type ownership out of `src/backend/game/types.ts`. Create `src/backend/game/combatEffectTypes.ts` with state and snapshot interfaces for `laser`, `explosion`, `enemyDeath`, and `shieldBreak`. Keep the field shapes explicit and copy-safe. `enemyDeath` must include `enemyType`, `position`, `radius`, `age`, and `maxAge` in mutable state, and `enemyType`, `position`, `radius`, and `progressRatio` in snapshots. `shieldBreak` must include `shieldKind: "base" | "support"`, `enemyType`, `position`, `radius`, `age`, and `maxAge` in mutable state, and the same render fields plus `progressRatio` in snapshots. Re-export these types through `src/backend/game/types.ts` so existing imports from `../src/index.js` continue to work.

Then update backend combat behavior. In `src/backend/simulation/combat.ts`, track shield HP before and after shield absorption inside `applyDamage`. Emit one support shield-break effect when active support-bonus shield HP is positive before damage and zero after support absorption. Emit one base shield-break effect when innate shield HP is positive before damage and zero after innate absorption. Emit one enemy-death effect when a damage packet marks an active enemy dead. Scale the death effect radius from the enemy radius, and make boss death larger and longer than ordinary enemies. Keep missile explosion effects in `resolveMissileExplosion`, but make sure their snapshot still provides radius and progress so the frontend can render both the existing ring and new particles.

Then update frontend rendering. Create `src/frontend/particleEffectRenderer.ts` with a documented class that owns a Pixi `ParticleContainer`. The class should accept each `RunSnapshot` and current `BoardLayout`, create deterministic particles once for each new effect id, update particle positions, scale, rotation, and color as the effect progresses, and remove particles when their source effect id disappears from the snapshot. Use `Texture.WHITE` or another built-in texture so v1 does not add image assets. Use seeded pseudo-random values from the effect id so tests and replays are stable. Use enemy type colors from the current frontend color roles for death bursts, `COLORS.shieldBase` and `COLORS.shieldBonus` for shield-break bursts, and amber/threat colors for missile explosion bursts. Boss death should create more particles, use larger velocities, and last longer through the backend `maxAge`.

Wire the particle renderer into `BoardRenderer`. Add a particle layer above board/path/range layers but below or alongside entity feedback so bursts appear near enemies and missile impacts without covering the DOM shell. `BoardRenderer.render` should call the particle renderer after drawing ordinary entities and combat-effect rings. `BoardRenderer.destroy` must destroy the particle renderer. Keep laser beams and the missile explosion ring in `drawCombatEffect` for readability, and add particle bursts for `explosion`, `enemyDeath`, and `shieldBreak`.

Add tests. Backend tests should prove that enemy death, innate shield break, support shield break, and missile explosion effects appear in snapshots through public or focused combat flows. Frontend renderer tests should mock Pixi `ParticleContainer`, `Particle`, and `Texture.WHITE`, then verify that particle effects are created for `enemyDeath`, `shieldBreak`, and `explosion`, are not created for `laser`, and are removed when the effect disappears. Existing renderer tests should still exercise `drawCombatEffect` for laser and explosion rings.

Finally, update docs and validate. Update `PRODUCT.md` to describe current particle VFX. Update `ARCHITECTURE.md` to include the combat-effect type module and particle renderer ownership. Update `DESIGN.md` motion guidance so effects are readable, restrained, and never obscure pathing, health bars, projectiles, or resources. Run the final coverage and validation commands, capture after screenshots and videos at the same viewports and interactions as the baseline, inspect them with `review-ui-screenshots`, and update this plan with the exact artifact paths and findings.

## Concrete Steps

Run all commands from `/home/caleb/EDHB`.

1. Confirm the worktree and record unrelated changes:

       git status --short --branch

2. Capture coverage baseline:

       npm run coverage

   Record the headline percentages in `Artifacts and Notes`.

3. Capture before visual evidence. Start the dev server:

       npm run dev

   Use `npx agent-browser` in another shell to open the local Vite URL, start gameplay, build or select a setup that produces missile and shield combat quickly, record video, and capture desktop, narrow, and mobile screenshots. Save artifacts under:

       plans/28-particle-vfx/screenshots/before-desktop-combat.png
       plans/28-particle-vfx/screenshots/before-narrow-combat.png
       plans/28-particle-vfx/screenshots/before-mobile-combat.png
       plans/28-particle-vfx/videos/before-combat-vfx.webm

4. Implement backend effect types and event emission.

5. Implement frontend particle rendering and BoardRenderer wiring.

6. Add tests, then run focused checks while iterating:

       npm run test:unit
       npm run typecheck

7. Update `PRODUCT.md`, `ARCHITECTURE.md`, and `DESIGN.md`.

8. Capture final coverage and compare against baseline:

       npm run coverage
       npm run coverage:check

   If any headline metric drops by 2 percentage points or more without explanation, or changed-area coverage drops meaningfully, add tests before completion.

9. Run complete validation:

       npm run validate

10. Run the code-file line-count review:

       { rg --files src dev scripts -g '*.ts' -g '*.tsx' -g '*.js' -g '*.jsx' -g '*.mjs' -g '*.css' -g '*.html'; printf '%s\n' index.html vite.config.ts vitest.config.ts; } | sort -u | xargs wc -l | sort -nr

   If a changed non-test file exceeds or nears the threshold, recommend the next refactor and ask for explicit approval before implementing that follow-up.

11. Capture after visual evidence at the same interaction points and viewports:

       plans/28-particle-vfx/screenshots/after-desktop-combat.png
       plans/28-particle-vfx/screenshots/after-narrow-combat.png
       plans/28-particle-vfx/screenshots/after-mobile-combat.png
       plans/28-particle-vfx/videos/after-combat-vfx.webm

12. Use `.agents/skills/review-ui-screenshots/SKILL.md` to inspect before and after artifacts. Save the review note at:

       plans/28-particle-vfx/screenshot-ux-review.md

## Validation and Acceptance

The implementation is accepted when the browser frontend visibly shows particle bursts for enemy deaths, larger particle bursts for boss deaths, shield-break bursts for innate and support-bonus shields, and particle bursts on missile detonations while preserving the current missile explosion ring. These effects must not obscure the board, route, enemy health/shield bars, projectiles, command panels, or notices.

`npm run test:unit`, `npm run typecheck`, `npm run coverage`, `npm run coverage:check`, `npm run validate`, and `git diff --check` must pass unless a blocker is recorded here with exact output and user-approved follow-up. The coverage comparison must not show an unexplained drop of 2 percentage points or more in any headline metric, and changed-area behavior must have tests.

Browser evidence must include before and after screenshots at desktop, narrow, and mobile viewports, plus before and after video for the combat VFX workflow. The screenshot UX review must explicitly inspect board state, effects, enemies, projectiles, command panels, notices, and responsive composition.

Docs are accepted when `PRODUCT.md` states the new current VFX capability, `ARCHITECTURE.md` names the combat-effect type and particle renderer ownership, and `DESIGN.md` records the restrained motion standard for particle effects.

## Idempotence and Recovery

The backend effect emission is additive and can be tested repeatedly by rerunning deterministic simulation flows. The particle renderer should rebuild particles from snapshot effect ids and remove particles for disappeared effects, so a rerender or resize should not duplicate existing effect bursts.

If browser evidence capture fails because `agent-browser` is unavailable globally, use `npx agent-browser`. If `agent-browser` cannot capture video in this environment, record the failure and use screenshots plus Playwright E2E validation as fallback evidence. Do not remove or revert the unrelated authored-map worktree changes.

## Artifacts and Notes

Baseline coverage:

    npm run coverage
    Test Files  11 passed (11)
    Tests       142 passed (142)
    Statements  95.27%
    Branches    90.72%
    Functions   99.21%
    Lines       95.16%

Before visual artifacts:

    plans/28-particle-vfx/screenshots/before-desktop-combat.png
    plans/28-particle-vfx/screenshots/before-narrow-combat.png
    plans/28-particle-vfx/screenshots/before-mobile-combat.png
    plans/28-particle-vfx/videos/before-combat-vfx.webm

The before capture uses `?edhbTest=1` only to observe snapshots and translate tile ids into canvas coordinates. The browser workflow still started the run with DOM controls, selected missile towers through DOM buttons, built them through canvas tile selection plus the Build button, and paused when an `explosion` combat effect appeared.

After visual artifacts:

    plans/28-particle-vfx/screenshots/after-desktop-combat.png
    plans/28-particle-vfx/screenshots/after-narrow-combat.png
    plans/28-particle-vfx/screenshots/after-mobile-combat.png
    plans/28-particle-vfx/videos/after-combat-vfx.webm
    plans/28-particle-vfx/screenshot-ux-review.md

Spark follow-up artifacts:

    plans/28-particle-vfx/screenshots/spark-desktop-combat.png
    plans/28-particle-vfx/screenshots/spark-narrow-combat.png
    plans/28-particle-vfx/screenshots/spark-mobile-combat.png
    plans/28-particle-vfx/videos/spark-combat-vfx.webm

Neon follow-up artifacts:

    plans/28-particle-vfx/screenshots/neon-desktop-combat.png
    plans/28-particle-vfx/screenshots/neon-narrow-combat.png
    plans/28-particle-vfx/screenshots/neon-mobile-combat.png
    plans/28-particle-vfx/videos/neon-combat-vfx.webm

Spark follow-up validation:

    npm run test:unit -- --run tests/frontendRenderer.test.ts
    passed: 1 file, 5 tests

    npm run typecheck
    passed

    npm run coverage:check
    Test Files  12 passed (12)
    Tests       147 passed (147)
    Statements  95.54%
    Branches    91.07%
    Functions   99.25%
    Lines       95.44%
    src/frontend branches 90.92%
    src/backend branches 91.29%

    npm run validate
    typecheck passed
    unit tests passed: 147 tests
    tooling tests passed: 10 tests
    Playwright E2E passed: 6 tests
    package build passed
    frontend build passed

    git diff --check
    passed

Spark follow-up line-count spot check:

    554 src/frontend/boardRenderer.ts
    313 src/frontend/particleEffectRenderer.ts
    537 tests/frontendRenderer.test.ts

Changed non-test source files remain below the TypeScript 600-line threshold. No follow-up refactor is recommended for this tuning pass.

Neon follow-up validation:

    npm run test:unit -- --run tests/frontendRenderer.test.ts
    passed: 1 file, 5 tests

    npm run typecheck
    passed

    npm run coverage:check
    Test Files  12 passed (12)
    Tests       147 passed (147)
    Statements  95.58%
    Branches    91.08%
    Functions   99.25%
    Lines       95.49%
    src/frontend branches 90.95%
    src/backend branches 91.29%

    npm run validate
    typecheck passed
    unit tests passed: 147 tests
    tooling tests passed: 10 tests
    Playwright E2E passed: 6 tests
    package build passed
    frontend build passed

    git diff --check
    passed

Neon follow-up line-count spot check:

    554 src/frontend/boardRenderer.ts
    373 src/frontend/particleEffectRenderer.ts
    540 tests/frontendRenderer.test.ts

Changed non-test source files remain below the TypeScript 600-line threshold. No follow-up refactor is recommended for this tuning pass.

Final coverage and validation:

    npm run coverage:check
    Test Files  12 passed (12)
    Tests       147 passed (147)
    Statements  95.51%
    Branches    91.01%
    Functions   99.25%
    Lines       95.41%
    src/frontend branches 90.82%
    src/backend branches 91.29%

    npm run validate
    typecheck passed
    unit tests passed: 147 tests
    tooling tests passed: 10 tests
    Playwright E2E passed: 6 tests
    package build passed
    frontend build passed

Line-count review:

    1570 src/frontend/styles.css
     599 src/frontend/gameApp.ts
     558 src/backend/game/types.ts
     554 src/frontend/boardRenderer.ts
     531 src/frontend/setupHub.ts
     428 src/backend/simulation/combat.ts
     359 src/backend/game/snapshot.ts
     282 src/frontend/particleEffectRenderer.ts
     123 src/backend/game/combatEffectTypes.ts

Changed non-test source files are below the TypeScript 600-line threshold. `src/frontend/gameApp.ts` remains at 599 lines but was not changed by this plan; no automatic follow-up refactor is included.

## Interfaces and Dependencies

Use existing dependencies only. Pixi.js v8 already provides `ParticleContainer`, `Particle`, and `Texture`; do not add a particle library or image asset pipeline for v1.

`src/backend/game/combatEffectTypes.ts` must export:

    export type ShieldBreakKind = "base" | "support";
    export type CombatEffectState =
      | LaserCombatEffectState
      | ExplosionCombatEffectState
      | EnemyDeathCombatEffectState
      | ShieldBreakCombatEffectState;
    export type CombatEffectSnapshot =
      | LaserCombatEffectSnapshot
      | ExplosionCombatEffectSnapshot
      | EnemyDeathCombatEffectSnapshot
      | ShieldBreakCombatEffectSnapshot;

`src/frontend/particleEffectRenderer.ts` must export a class usable by `BoardRenderer`, with a constructor that accepts a Pixi `Container`, a `render(snapshot, layout)` method, and a `destroy()` method. The renderer must consume only `RunSnapshot.combatEffects`, frontend color constants, and board layout conversion helpers; it must not import mutable backend simulation state.

## Revision Notes

- 2026-05-07: Initial plan created from issue #73 and selected implementation direction.
- 2026-05-07: Plan updated with implementation, visual artifacts, coverage comparison, validation results, and line-count review.
- 2026-05-07: Follow-up tuning changed particles into outward spark streaks and added fresh visual evidence.
- 2026-05-07: Follow-up tuning changed sparks into additive neon streaks with glow particles and added fresh visual evidence.
