# Audio feedback

This ExecPlan is a living document. Keep `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` current as work proceeds.

This plan follows `PLANS.md` from the repository root. It is self-contained so a novice can restart from this file alone.

Save this file at `plans/34-audio-feedback.md` using the next available two-digit prefix.


## Purpose / Big Picture

Issue #14 asks for generated combat sounds for projectile firing, projectile hits, and missile explosions, with distinct sounds per tower and `@pixi/sound` suggested as the playback library. After this change, a browser player hears short procedural sound effects for Basic shots and hits, Laser shots, Missile launches, and Missile explosions while the simulation remains authoritative and deterministic.

The important product boundary is that sound is presentation-only. The backend may emit deterministic snapshot effects that describe combat events, but no gameplay rule depends on audio playback, browser gesture state, or the frontend sound library.


## Progress

- [x] (2026-05-10 03:53Z) Issue #14, current frontend/backend snapshot shape, `PLANS.md`, `CODESTYLE.md`, `PRODUCT.md`, `ROADMAP.md`, `DESIGN.md`, `ARCHITECTURE.md`, and `AGENTS.md` reviewed.
- [x] (2026-05-10 03:53Z) Milestones approved in chat with the user-provided direction: top-rail mute toggle and backend projectile-impact snapshot event.
- [x] (2026-05-10 03:55Z) Baseline `npm run coverage` captured before implementation edits: statements 95.45%, branches 90.61%, functions 98.73%, lines 95.33%.
- [x] (2026-05-10 03:57Z) Baseline browser screenshots captured before frontend-visible implementation edits.
- [x] (2026-05-10 04:04Z) Backend impact effect and snapshot contract implemented with focused tests.
- [x] (2026-05-10 04:04Z) Frontend procedural audio controller and mute control implemented with focused tests.
- [x] (2026-05-10 04:06Z) Durable docs updated for current audio behavior and architecture.
- [x] (2026-05-10 04:16Z) Final coverage, coverage gates, validation, screenshot review, line-count review, and retrospective completed.


## Surprises & Discoveries

- Observation: `@pixi/sound` is not currently installed, but version `6.0.1` declares peer support for `pixi.js` `^8.0.0`, matching EDHB's current Pixi 8 runtime.
  Evidence: `npm view @pixi/sound version peerDependencies --json` returned version `6.0.1` and peer dependency `{ "pixi.js": "^8.0.0" }`.
- Observation: `src/frontend/gameApp.ts` is already 594 lines before this plan.
  Evidence: `wc -l src/frontend/gameApp.ts` returned `594`, so audio logic must live in a focused new module and only minimal wiring should be added to the app coordinator.
- Observation: The first final coverage gate pass landed just below the frontend branch gate after the new audio layer.
  Evidence: `npm run coverage:check` initially reported `src/frontend` branch coverage at 89.84%, then an added non-bullet projectile-impact test raised the final gate result to 90.07%.
- Observation: Minimal audio wiring still pushed `src/frontend/gameApp.ts` above the preferred non-test TypeScript file size.
  Evidence: Final changed-file line counts reported `src/frontend/gameApp.ts` at 608 lines.


## Decision Log

- Decision: Add a compact top-rail sound toggle.
  Rationale: The user approved this over no UI control or muted-by-default behavior. It gives players an opt-out and gives the browser a clear user gesture that can unlock audio.
  Date/Author: 2026-05-10 / user and Codex
- Decision: Add a deterministic backend `projectileImpact` combat effect for bullet hits.
  Rationale: The user approved this over frontend-only inference. A real snapshot event avoids classifying expired or reset projectiles as hits and makes behavior testable.
  Date/Author: 2026-05-10 / user and Codex
- Decision: Do not run the UI mockup workflow.
  Rationale: This is a bounded one-button gameplay control plus combat-audio feedback in the existing command shell, not a substantial UI addition, UI refactor, major responsive change, or design-direction choice.
  Date/Author: 2026-05-10 / Codex
- Decision: Use `@pixi/sound` for playback and generated WAV/data URI sounds for assets.
  Rationale: The issue suggested the Pixi sound library, it matches Pixi 8, and generated sounds avoid adding binary assets for the first pass.
  Date/Author: 2026-05-10 / Codex


## Outcomes & Retrospective

Implemented issue #14 as snapshot-driven browser presentation. The backend now emits deterministic `projectileImpact` combat effects for non-missile projectile hits. The frontend registers generated WAV data URI sounds through `@pixi/sound`, plays distinct sounds for Basic firing and hit impacts, Laser firing, Missile launch, and Missile explosion, and exposes a top-rail sound toggle that suppresses future playback without replaying stale events after unmute.

The simulation boundary held: audio consumes `RunSnapshot` values and browser gesture state only, and no gameplay rule depends on Pixi sound, mute state, or playback success. Durable docs now describe the current audio behavior and the snapshot-owned combat-event flow.

Follow-up recommendation: split or extract more `FrontendGameApp` coordination before adding another app-level feature. This plan kept audio behavior in `src/frontend/audioController.ts`, but the required app wiring moved `src/frontend/gameApp.ts` from an already-close 594 lines to 608 lines. Per `AGENTS.md`, that refactor is recorded here and not implemented without user approval.


## Context and Orientation

EDHB is a TypeScript browser tower-defense prototype. The backend simulation under `src/backend/` owns authoritative game rules. The frontend under `src/frontend/` renders immutable `RunSnapshot` values through Pixi and DOM controls, then submits user intent through public `RunController` commands. Frontend code must not mutate `GameState` or import backend simulation internals for gameplay rules.

Current combat feedback already uses snapshot-driven transient records. `src/backend/simulation/combat.ts` records laser beams, missile explosions, enemy deaths, and shield breaks into `GameState.combatEffects`. `src/backend/game/snapshot.ts` copies those into `RunSnapshot.combatEffects`. `src/frontend/boardRenderer.ts` and `src/frontend/particleEffectRenderer.ts` render them without changing gameplay. This plan extends that existing pattern with a projectile-impact effect for non-missile projectile hits so audio can consume a stable snapshot event.

The frontend coordinator is `src/frontend/gameApp.ts`. It owns the `RunController`, browser ticker, pause state, setup/gameplay routing, board renderer, and command shell. Because this file is close to the 600-line maintainability threshold, it should only create and call a new audio controller. The new audio controller should live in `src/frontend/` and own sound registration, event de-duplication, mute state, unlock handling, and cleanup.

The gameplay DOM command shell is `src/frontend/commandShell.ts`, with helper element creation in `src/frontend/commandShellElements.ts`, view-model shaping in `src/frontend/commandShellState.ts`, and styling under `src/frontend/styles/`. A new sound toggle should use the existing compact top-action-button style and should not appear on the setup hub.

Relevant durable-document rules:

- `PRODUCT.md` currently says there is no audio layer, so it must be updated when audio ships.
- `ROADMAP.md` lists audio as a later opportunity; it should be adjusted so the roadmap describes richer audio as later work rather than first audio.
- `ARCHITECTURE.md` must mention the frontend audio controller and keep the rule that UI/audio respond to snapshots instead of owning game rules.
- `DESIGN.md` should document restrained combat audio that reinforces events without distracting from board state.
- `README.md` should mention current procedural combat audio in the browser capabilities and workflow.
- `CODESTYLE.md` requires top-level file headers, comments for named functions/methods, and line-count review before completion.


## Milestone Approval

The milestone set was presented in chat and accepted when the user said, "Implement the plan." The accepted implementation choices are a top-rail mute toggle and a backend projectile-impact effect for bullet hits. Implementation may proceed without another milestone-approval pause.


## Milestones

Milestone 1 captures baselines and creates the durable artifact. Run `npm run coverage` before code edits and record the headline line, function, branch, and statement percentages here. Start the unchanged app with `npm run dev`, use `agent-browser` to capture desktop, narrow, and mobile gameplay screenshots under `plans/34-audio-feedback/screenshots/`, and record the paths. Acceptance: the plan contains baseline coverage and before screenshots.

Milestone 2 implements deterministic combat event data. Add `projectileImpact` to the combat-effect state and snapshot unions, push it when a non-missile projectile hits an enemy in `resolveProjectileCollisions`, and copy it through `buildSnapshot`. Acceptance: Vitest coverage proves bullet impacts emit the new snapshot effect and missile explosions still use the existing explosion event.

Milestone 3 implements the frontend audio layer. Add `@pixi/sound`, create a focused audio controller that registers procedural sounds from generated data URIs, detects new projectiles and combat effects from snapshots, plays distinct sounds for Basic fire/hit, Laser fire, Missile launch/explosion, respects mute, unlocks playback from a browser gesture, caps repeated playback per render, and cleans up on destroy. Acceptance: frontend unit tests mock playback and prove de-duplication, mute, reset, and trigger mapping.

Milestone 4 adds the player control and docs. Add the top-rail sound toggle, state plumbing through `FrontendGameApp`, command-shell view model and callbacks, and small CSS icon states. Update current product and architecture docs. Acceptance: unit and Playwright tests verify the toggle is present and changes state without breaking existing gameplay controls.

Milestone 5 validates, captures after evidence, and completes the review. Run final coverage, `npm run coverage:check`, `npm run validate`, `git diff --check`, browser screenshots for the same viewports, `review-ui-screenshots`, and changed-file line counts. Acceptance: validation passes, coverage does not drop significantly, screenshots show no obvious UI regression, and any file-size recommendation is recorded without unapproved follow-up refactors.


## Plan of Work

1. Install `@pixi/sound@^6.0.1` so `package.json` and `package-lock.json` track the runtime dependency.
2. In the backend combat-effect model, add `projectileImpact` with id, `sourceTowerId`, position, radius, age, and maxAge. Emit it for non-missile projectile hits in `src/backend/simulation/combat.ts`; keep missile hits mapped to existing explosions.
3. Copy the new effect in `src/backend/game/snapshot.ts`; update exported types in `src/backend/game/combatEffectTypes.ts` and any renderer type narrowing that switches over effect kinds.
4. Add `src/frontend/audioController.ts` or similarly focused module. It should:
   - register short generated sounds for `basic-fire`, `basic-hit`, `laser-fire`, `missile-launch`, and `missile-explosion`;
   - play launch sounds from newly observed `RunSnapshot.projectiles` ids;
   - play hit/fire/explosion sounds from newly observed combat-effect ids;
   - use `sourceTowerId` plus current snapshot towers when needed to distinguish Basic projectile effects from future projectile towers;
   - maintain seen ids across renders and reset them when a fresh run returns to tick `0` with no active entities;
   - expose `setMuted`, `toggleMuted`, `isMuted`, `render(snapshot)`, and `destroy`.
5. Wire the controller into `FrontendGameApp` with minimal lines: construct it, expose muted state in render state, pass snapshots after refresh/render, register unlock listeners during initialize, and destroy it with other renderers.
6. Extend command-shell types, view model, top rail rendering, click routing, and CSS so the top rail includes a sound toggle near pause/reset. The button should have accessible label/title text that switches between mute and unmute.
7. Update tests. Backend tests should prove the new effect. Frontend tests should mock `@pixi/sound` for the audio controller. Command-shell and e2e tests should verify the toggle state. Existing renderer tests should include or safely ignore the new effect.
8. Update `README.md`, `PRODUCT.md`, `ROADMAP.md`, `DESIGN.md`, and `ARCHITECTURE.md`.


## Concrete Steps

Run from `/home/caleb/EDHB`.

Baseline:

    npm run coverage
    mkdir -p plans/34-audio-feedback/screenshots
    npm run dev
    agent-browser skills get core
    agent-browser open <vite-url>
    agent-browser screenshot --path plans/34-audio-feedback/screenshots/before-desktop-gameplay.png
    agent-browser screenshot --path plans/34-audio-feedback/screenshots/before-narrow-gameplay.png
    agent-browser screenshot --path plans/34-audio-feedback/screenshots/before-mobile-gameplay.png

Implementation and focused checks:

    npm install @pixi/sound@^6.0.1
    npm run test:unit -- tests/simulation.test.ts tests/combatEffects.test.ts tests/frontendGameApp.test.ts tests/frontendCoverage.test.ts tests/frontendRenderer.test.ts
    npm run test:e2e -- tests/e2e/frontend-workflows.spec.ts

Final:

    npm run coverage
    npm run coverage:check
    npm run validate
    git diff --check
    wc -l <changed hand-written code files>


## Validation and Acceptance

The change is accepted when:

- Browser gameplay emits distinct procedural sounds for Basic firing, Basic projectile impact, Laser firing, Missile launch, and Missile explosion after a user gesture unlocks audio.
- Muting suppresses future playback and unmuting resumes only future events, not a burst of old events.
- The backend snapshot contract exposes `projectileImpact` for non-missile projectile hits and existing combat outcomes stay deterministic.
- Tests cover backend event emission, frontend audio trigger mapping, mute/unmute, command-shell state, and the browser workflow.
- `npm run coverage`, `npm run coverage:check`, `npm run validate`, and `git diff --check` pass.
- Screenshot review finds no blocking visible regression from the added top-rail control.
- Durable docs describe current audio behavior and the snapshot-driven architecture.


## Idempotence and Recovery

The baseline and after screenshot commands can be rerun safely and overwrite plan-scoped artifacts if needed. `npm run coverage`, `npm run coverage:check`, `npm run validate`, and focused test commands are safe to rerun. `npm install @pixi/sound@^6.0.1` is idempotent for the chosen dependency range and should only change package metadata and lockfile entries.

If audio playback fails in a browser because the audio context is locked, verify that the first pointer or keyboard gesture calls the audio controller unlock path. If `@pixi/sound` causes build or type failures, first check whether the imported API comes from `@pixi/sound`'s ESM entrypoint. Do not replace the repo's Pixi rendering stack.


## Artifacts and Notes

Baseline coverage:

    npm run coverage
    Test Files  17 passed (17)
    Tests  187 passed (187)
    Statements   : 95.45% (3005/3148)
    Branches     : 90.61% (1748/1929)
    Functions    : 98.73% (705/714)
    Lines        : 95.33% (2905/3047)

Before screenshots:

- `plans/34-audio-feedback/screenshots/before-desktop-gameplay.png` at 1440x900, active gameplay.
- `plans/34-audio-feedback/screenshots/before-narrow-gameplay.png` at 900x760, active gameplay.
- `plans/34-audio-feedback/screenshots/before-mobile-gameplay.png` at 390x844, active gameplay.

After screenshots:

- `plans/34-audio-feedback/screenshots/after-desktop-gameplay.png` at 1440x900, active gameplay with the new top-rail `Sound` control.
- `plans/34-audio-feedback/screenshots/after-narrow-gameplay.png` at 900x760, active gameplay with compact top-rail icon controls.
- `plans/34-audio-feedback/screenshots/after-mobile-gameplay.png` at 390x844, active gameplay with the mobile command panel and compact top-rail icon controls.

Screenshot UX Review:

- Artifacts reviewed: the three before screenshots and three after screenshots listed above.
- Viewports and states inspected: desktop 1440x900 active gameplay, narrow 900x760 active gameplay, mobile 390x844 active gameplay, plus the mobile `Muted` state after toggling the new sound control.
- Findings: no blocking visible regression from the added top-rail sound control. The control remains visible and reachable on desktop, narrow, and mobile layouts; the accessible state changes from `Sound` to `Muted`; existing command sections and build controls remain present in the active-run accessibility tree.
- Fixes made during review: added one audio-controller branch test after coverage review; no screenshot-driven UI fixes were required.
- Deferred issues: none for UI quality in this plan.

Final coverage comparison:

    npm run coverage
    Test Files  18 passed (18)
    Tests  193 passed (193)
    Statements   : 95.47% (3189/3340)
    Branches     : 90.59% (1830/2020)
    Functions    : 98.52% (736/747)
    Lines        : 95.35% (3081/3231)

Coverage comparison result: no headline metric dropped by 2 percentage points or more from the baseline. Statement coverage increased by 0.02 percentage points, branch coverage dropped by 0.02 percentage points, function coverage dropped by 0.21 percentage points, and line coverage increased by 0.02 percentage points.

Coverage gates:

    npm run coverage:check
    Coverage gates: 90% minimum for lines, functions, and branches.
    src/frontend: lines 95.33% (2064/2165), functions 98.28% (513/522), branches 90.07% (1179/1309)
    src/backend: lines 95.38% (1011/1060), functions 99.11% (223/225), branches 91.56% (651/711)
    src: lines 95.36% (3081/3231), functions 98.53% (736/747), branches 90.59% (1830/2020)

Focused implementation tests:

    npm run test:unit -- tests/audioController.test.ts tests/combatEffects.test.ts tests/commandShell.test.ts tests/frontendGameApp.test.ts tests/frontendCoverage.test.ts tests/frontendRenderer.test.ts
    Test Files  6 passed (6)
    Tests  62 passed (62)

Focused browser workflow:

    npm run test:e2e -- tests/e2e/frontend-workflows.spec.ts
    7 passed

Full validation:

    npm run validate
    typecheck passed
    npm test passed: 18 Vitest files / 193 tests, plus 12 Node tooling tests
    npm run test:e2e passed: 7 Playwright tests
    npm run build passed
    npm run build:frontend passed

Whitespace check:

    git diff --check
    passed

Line-count review:

    608 src/frontend/gameApp.ts
    580 src/backend/game/types.ts
    486 src/backend/simulation/combat.ts
    455 src/frontend/styles/gameplay.css
    448 src/frontend/commandShell.ts
    435 src/frontend/boardRenderer.ts
    435 src/frontend/audioController.ts
    375 src/backend/game/snapshot.ts
    323 src/frontend/commandShellState.ts
    261 src/frontend/types.ts
    147 src/backend/game/combatEffectTypes.ts

Tests were also counted but are exempt from the 600-line preference. The only over-limit non-test file is `src/frontend/gameApp.ts` at 608 lines. Recommendation: before the next app-level frontend feature, extract part of the app coordinator into a focused helper or smaller controller so `FrontendGameApp` returns below the preferred threshold. No unapproved refactor was applied in this plan.


## Interfaces and Dependencies

Runtime dependency:

    @pixi/sound@^6.0.1

Backend snapshot addition:

    effectType: "projectileImpact"
    sourceTowerId: EntityId
    position: Vec2
    radius: number
    progressRatio: number

Frontend audio controller public surface:

    render(snapshot: RunSnapshot): void
    toggleMuted(): boolean
    setMuted(muted: boolean): void
    isMuted(): boolean
    destroy(): void

Command-shell callback addition:

    toggleSound(): void

Command-shell render-state addition:

    soundMuted: boolean


## Revision Notes

- 2026-05-10: Initial plan written from issue #14 discovery, approved chat decisions, and repository control documents.
