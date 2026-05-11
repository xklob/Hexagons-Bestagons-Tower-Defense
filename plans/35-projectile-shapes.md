# Projectile shape polish

This ExecPlan is a living document. Keep `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` current as work proceeds.

This plan follows `PLANS.md` from the repository root. It is self-contained so a novice can restart from this file alone.

This file is saved at `plans/35-projectile-shapes.md`. Plan number `34` is intentionally skipped on this branch because draft PR #102 already uses `plans/34-audio-feedback.md`; using `35` avoids a future plan-number merge conflict.


## Purpose / Big Picture

Issue #100 asks for two visual projectile improvements in the Pixi battlefield:

- Basic tower bullets should render at about one third of their current visible diameter.
- Missile tower projectiles should stop looking like round bullets and instead use a missile-shaped glyph selected from ten mockup options.

The player-visible result is clearer tower identity during combat: Basic bullets read as small fast shots, while missile projectiles read as guided missiles before they detonate. The gameplay simulation should remain authoritative; projectile collision, damage, splash, homing, and snapshots still come from backend state.


## Progress

- [x] (2026-05-11 01:33Z) Issue #100, current master worktree, projectile content stats, current Pixi projectile renderer, `DESIGN.md`, `PLANS.md`, `CODESTYLE.md`, `PRODUCT.md`, and `ARCHITECTURE.md` reviewed.
- [x] (2026-05-11 01:33Z) Plan number `35` chosen because plan `34` exists on the newly opened audio-feedback PR branch.
- [x] (2026-05-11 01:33Z) Pre-implementation missile projectile mockup page created under `plans/35-projectile-shapes/mockups/`.
- [x] (2026-05-11 01:34Z) Mockup page opened with `npx agent-browser`; the accessibility snapshot listed all ten option headings and `preview-check.png` was saved for a render sanity check.
- [x] (2026-05-11 01:39Z) User selected first-round Option 02 as the direction for another mockup pass.
- [x] (2026-05-11 01:45Z) Created ten hand-authored Option 02 variants and five Stitch-generated variants; second-round page opened with `npx agent-browser` and the accessibility snapshot listed all fifteen option headings.
- [x] (2026-05-11 01:51Z) User selected second-round Option 2A, Soft Capsule; selection recorded in `plans/35-projectile-shapes/mockups/decision.md`.
- [x] (2026-05-11 01:52Z) Baseline `npm run coverage` captured before runtime source edits: statements 95.45%, branches 90.61%, functions 98.73%, lines 95.33%.
- [x] (2026-05-11 01:54Z) Baseline browser screenshots captured before runtime source edits at desktop, narrow, and mobile viewports with active missile projectiles paused.
- [x] (2026-05-11 02:00Z) Runtime projectile rendering implemented in `src/frontend/projectileRenderer.ts` and wired through `src/frontend/boardRenderer.ts`; focused renderer tests and durable docs updated.
- [x] (2026-05-11 02:05Z) Final coverage, coverage gates, validation, browser evidence, screenshot review, line-count review, and retrospective completed.
- [x] (2026-05-11 02:24Z) User-requested follow-up changed the selected Missile projectile from a filled capsule to a hollow capsule with a thick glowing outline; focused tests, coverage gates, full validation, browser screenshots, and docs were refreshed.
- [x] (2026-05-11 02:35Z) User-requested follow-up changed the Missile outline to roughly one third of the prior thickness and switched the outline color from red to hacker-green; focused tests, coverage gates, full validation, browser screenshots, and docs were refreshed.


## Surprises & Discoveries

- Observation: Current projectile drawing is a single Pixi circle for both bullets and missiles, preceded by a short travel line.
  Evidence: `src/frontend/boardRenderer.ts` currently uses `projectile.projectileType === "missile" ? COLORS.threat : COLORS.projectile`, draws a line from `previousPosition` to `position`, then draws `circle(current.x, current.y, Math.max(3, projectile.radius * layout.scale))`.
- Observation: The current backend content uses a Basic projectile collision radius of `4` and a Missile projectile collision radius of `6`.
  Evidence: `src/backend/game/content.ts` defines `DEFAULT_GAME_CONTENT.towers.basic.attack.projectileRadius: 4` and `DEFAULT_GAME_CONTENT.towers.missile.attack.projectileRadius: 6`.
- Observation: The repo Stitch tool is not a clean fit for the required mockup count.
  Evidence: `.env` contains Stitch credentials, but `scripts/stitch-mockups/args.mjs` caps `--variants` at `5`, while issue #100 explicitly asks for `10` missile projectile versions. A hand-authored SVG/HTML mockup page better matches a small game-glyph decision than a full-screen UI generator.
- Observation: Stitch generation works for the requested additional five options.
  Evidence: `npm run stitch:mockups -- --plan 35-projectile-shapes --prompt-file plans/35-projectile-shapes/mockups/stitch-option-02-prompt.md --reference plans/35-projectile-shapes/mockups/round-1/index.html --variants 5 --device DESKTOP --title "EDHB Option 2 Missile Projectile Variants"` completed and wrote five PNG/HTML option pairs, now moved under `plans/35-projectile-shapes/mockups/stitch-option-02-variants/`.


## Decision Log

- Decision: Use `plans/35-projectile-shapes.md` instead of the next number visible on `master`.
  Rationale: Draft PR #102 already introduced `plans/34-audio-feedback.md`. Reusing `34` here would create a predictable plan-file conflict if both branches merge.
  Date/Author: 2026-05-11 / Codex
- Decision: Create manual SVG/HTML mockups instead of running Stitch for this checkpoint.
  Rationale: The user asked for exactly ten projectile-shape options, and the repo's Stitch CLI caps one run at five variants. Missile projectile glyphs also need implementation-oriented vector detail, rotation, and small-size readability rather than a full UI composition.
  Date/Author: 2026-05-11 / Codex
- Decision: Treat the Basic projectile request as a visual render-size change unless the user later asks for gameplay collision changes.
  Rationale: Issue #100 is labeled QoL and asks for projectile shapes. Changing the backend `projectileRadius` would alter collision behavior, tower stats, and possibly balance. A frontend draw scale can make Basic bullets one third the visible diameter while preserving authoritative backend collision.
  Date/Author: 2026-05-11 / Codex
- Decision: Narrow round 2 around first-round Option 02 and supplement it with five Stitch-generated variants.
  Rationale: The user liked Option 02 and requested ten variants in the same style plus five additional Stitch variants before implementation.
  Date/Author: 2026-05-11 / user and Codex
- Decision: Implement second-round Option 2A, Soft Capsule.
  Rationale: The user chose 2A after reviewing the narrowed Option 02 variants. This is the quietest capsule variant: short rounded body, tiny rear fins/exhaust, no sensor dot, and minimal detail for mobile readability.
  Date/Author: 2026-05-11 / user
- Decision: Preserve the 2A soft-capsule silhouette but make the Missile projectile hollow with a thick, slightly glowing outline.
  Rationale: The user requested a transparent middle after reviewing the first implementation. Layered Pixi strokes keep the projectile readable without filling the center or changing backend collision behavior.
  Date/Author: 2026-05-11 / user and Codex
- Decision: Reduce the hollow Missile outline thickness by about two thirds and use hacker-green instead of red.
  Rationale: The first hollow outline read too thick and comical at gameplay scale. A thinner green outline keeps the transparent 2A silhouette while making the projectile less heavy on the board.
  Date/Author: 2026-05-11 / user and Codex


## Outcomes & Retrospective

Implemented issue #100 as a frontend-only projectile presentation change. Basic bullet projectiles now render as much smaller amber dots with a tiny light rim, while preserving their backend collision radius and snapshot values. Missile projectiles now render as the selected 2A soft-capsule silhouette with a transparent center, thin hacker-green outline, slight glow pass, matching green fin/exhaust outlines, and rotation along the projectile travel segment. Backend projectile collision, damage, splash, homing, and tower stats were not changed.

The implementation ended up cleaner with a focused `src/frontend/projectileRenderer.ts` helper rather than growing `src/frontend/boardRenderer.ts`. `BoardRenderer` remains the board/entity coordinator, and projectile-specific shape math now lives in one small renderer module covered by Vitest.

Validation passed with `npm run coverage:check`, `npm run validate`, and `git diff --check`. Final coverage improved slightly from the baseline and all grouped coverage gates remained above 90%. Screenshot review found no projectile-rendering blockers. No changed non-test code file exceeds the line-count preference.


## Context and Orientation

EDHB is a TypeScript browser tower-defense prototype. The backend under `src/backend/` owns deterministic simulation rules, collision, projectile state, tower content, and read-only snapshots. The frontend under `src/frontend/` renders snapshots in Pixi and DOM controls, then submits public commands through `RunController`. Rendering changes must not mutate `GameState` or copy gameplay constants that are already in snapshots.

Relevant files:

- `src/backend/game/content.ts` defines Basic and Missile projectile stats, including projectile radius and speed.
- `src/backend/game/types.ts` defines projectile state and snapshot shapes.
- `src/backend/game/snapshot.ts` copies live projectiles into `RunSnapshot.projectiles`.
- `src/backend/simulation/combat.ts` creates and moves projectile records, resolves swept collision, and applies damage.
- `src/backend/simulation/projectileSteering.ts` steers live missiles after launch.
- `src/frontend/boardRenderer.ts` currently draws all live projectiles as circles on the Pixi entity layer.
- `tests/frontendRenderer.test.ts` covers frontend drawing behavior through mocked Pixi calls.

Important terms:

- Visible projectile diameter means the Pixi glyph size on screen. It can differ from collision diameter.
- Collision radius means the backend radius used by swept segment-against-circle collision. This is gameplay behavior.
- Missile glyph means the rendered missile shape that should rotate to the projectile's current travel direction.
- Velocity direction means the direction from a projectile's previous snapshot position to its current position, falling back to stored velocity only if the snapshot later exposes it.

Durable-doc context:

- `DESIGN.md` says projectile motion should communicate simulation state without hiding pathing, enemies, health bars, or resources.
- `PRODUCT.md` currently describes projectiles as part of the Pixi battlefield and says render-relevant projectile radius is exposed in snapshots.
- `ARCHITECTURE.md` maps `BoardRenderer` as the Pixi owner for projectiles.
- `CODESTYLE.md` requires comments for new named functions, frontend code below the 600-line preference where practical, behavior tests for frontend-visible rendering changes, and final validation with coverage and line-count review.


## Milestone Approval

The user initially instructed Codex to proceed and pause after the missile projectile mockups were complete. After the first mockup round, the user chose Option 02 as the direction for a narrowed pass. After the second mockup round, the user chose Option 2A, Soft Capsule. That selection authorized runtime implementation of the selected projectile rendering direction.


## Milestones

Milestone 1 creates the pre-implementation decision artifacts. Write this ExecPlan and a browser-viewable mockup page with ten missile projectile options, ranging from very simple to more complex. After the user picks a direction family, create a narrowed second-round comparison page when requested. Acceptance: `plans/35-projectile-shapes/mockups/index.html` opens locally and shows the current option set with enough context for the user to choose a direction.

Milestone 2 captures baselines after the user selects a direction. Run `npm run coverage` before runtime edits and record headline statement, branch, function, and line percentages. Start `npm run dev`, use `agent-browser` to capture baseline desktop, narrow, and mobile screenshots of active gameplay with projectile visibility, and save them under `plans/35-projectile-shapes/screenshots/`. Acceptance: baseline evidence is recorded before `src/` changes.

Milestone 3 implements projectile rendering. In `src/frontend/boardRenderer.ts`, render Basic bullets at roughly one third their current visible diameter while leaving backend collision radius unchanged. Render Missile projectiles as the selected missile glyph, rotated along travel direction, with a restrained trail and small-size readability. If helper extraction keeps `BoardRenderer` readable, add a focused renderer helper under `src/frontend/`. Acceptance: frontend renderer tests prove bullets and missiles use distinct draw paths and the selected missile shape draws deterministically.

Milestone 4 updates tests and durable docs. Update `tests/frontendRenderer.test.ts` and any affected frontend coverage tests. Update `PRODUCT.md` and `ARCHITECTURE.md` if the current visible projectile behavior or renderer ownership changes materially. `DESIGN.md` only needs an update if the selected missile direction creates a new durable visual language rule. Acceptance: docs match the code and no root control document drifts from current behavior.

Milestone 5 validates and completes. Run final `npm run coverage`, compare against baseline, run `npm run coverage:check` if coverage risk warrants it, run `npm run validate`, run `git diff --check`, capture after screenshots at the same viewport states, inspect them with `review-ui-screenshots`, and record a changed-file line-count review. Acceptance: validation passes, no significant unexplained coverage drop exists, screenshots show readable projectiles without visual clutter, and any file-size follow-up is recorded without unapproved refactoring.


## Plan of Work

The user selected second-round Option 2A, Soft Capsule, then requested a transparent center, thinner outline, and hacker-green color after reviewing implementation screenshots. The implemented missile glyph is a short rounded hollow capsule with thin hacker-green outline strokes, a subtle green glow pass, small matching fin/exhaust outlines, and no sensor dot. Keep the implementation minimal enough that the projectile still reads clearly on mobile and in dense combat.

Implementation should start from `src/frontend/boardRenderer.ts`. The current `drawEntities` loop should stop treating all projectiles as circles. A small helper can compute projectile heading from `previousPosition` to `position`, and another helper can draw the selected missile glyph around the current screen position. Basic bullets should keep the amber projectile color but use a smaller visible radius, likely `Math.max(1, projectile.radius * layout.scale / 3)`, so the diameter is about one third of the current `projectile.radius * layout.scale * 2` circle while still remaining visible at small viewport scales.

Missile drawing should use snapshot data only. The glyph should derive scale from `projectile.radius * layout.scale`, use `COLORS.threat` and restrained warm highlights, and rotate to the travel segment so homing motion is readable. It should not change projectile state, collision, damage, splash, max age, targeting, or backend content values.

Tests should inspect mocked Pixi graphics calls rather than requiring image comparison. Browser screenshots after implementation should verify the selected missile shape remains legible during gameplay and does not cover route lines, enemies, health bars, shield bars, or command panels.


## Concrete Steps

Mockup review checkpoint:

    open plans/35-projectile-shapes/mockups/index.html

Baseline capture before runtime source edits:

    npm run coverage
    npm run dev
    agent-browser skills get core
    agent-browser open http://127.0.0.1:<vite-port>/?edhbTest=1

Focused implementation checks:

    npm run test:unit -- tests/frontendRenderer.test.ts tests/frontendCoverage.test.ts

Final validation:

    npm run coverage:check
    npm run validate
    git diff --check
    { rg --files src dev scripts -g '*.ts' -g '*.tsx' -g '*.js' -g '*.jsx' -g '*.mjs' -g '*.css' -g '*.html'; printf '%s\n' index.html vite.config.ts vitest.config.ts; } | sort -u | xargs wc -l | sort -nr


## Validation and Acceptance

The completed implementation is accepted when Basic tower bullets appear about one third as wide as they did before, Missile tower projectiles use the selected missile-like glyph instead of a round projectile, the backend gameplay projectile radius and collision behavior remain unchanged unless explicitly approved otherwise, and tests plus browser evidence prove the change.

Validation must include baseline `npm run coverage`, final coverage evidence from `npm run coverage` or `npm run coverage:check`, final `npm run validate`, `git diff --check`, browser screenshots across desktop, narrow, and mobile gameplay states, and a `review-ui-screenshots` pass.


## Idempotence and Recovery

The mockup page is static and can be edited safely. If the selected missile shape is too detailed at gameplay scale, return to the mockup page, choose a simpler option, or combine the selected option's silhouette with simpler internal markings.

Runtime rendering should remain isolated to frontend presentation. If tests show backend collision or snapshots changed unexpectedly, revert that runtime edit and keep the implementation inside Pixi drawing code.


## Artifacts and Notes

Mockup artifacts:

- `plans/35-projectile-shapes/mockups/index.html`
- `plans/35-projectile-shapes/mockups/index.md`
- `plans/35-projectile-shapes/mockups/prompt.md`
- `plans/35-projectile-shapes/mockups/stitch-option-02-prompt.md`
- `plans/35-projectile-shapes/mockups/decision.md`
- `plans/35-projectile-shapes/mockups/preview-check.png`
- `plans/35-projectile-shapes/mockups/round-1/`
- `plans/35-projectile-shapes/mockups/stitch-option-02-variants/`
- `plans/35-projectile-shapes/mockups/round-2-preview-check.png`

The current mockup page includes ten hand-authored Option 02 variants, five Stitch-generated Option 02 variants, and a link back to the first-round page. The Basic bullet change remains planned as a visual scale change rather than a backend collision-radius change.

Baseline coverage:

    npm run coverage
    Test Files  17 passed (17)
    Tests  187 passed (187)
    Statements   : 95.45% (3005/3148)
    Branches     : 90.61% (1748/1929)
    Functions    : 98.73% (705/714)
    Lines        : 95.33% (2905/3047)

Before screenshots:

- `plans/35-projectile-shapes/screenshots/before-desktop-active-projectiles.png` at 1440x900.
- `plans/35-projectile-shapes/screenshots/before-narrow-active-projectiles.png` at 900x760.
- `plans/35-projectile-shapes/screenshots/before-mobile-active-projectiles.png` at 390x844.

After screenshots:

- `plans/35-projectile-shapes/screenshots/after-desktop-active-projectiles.png` at 1440x900.
- `plans/35-projectile-shapes/screenshots/after-narrow-active-projectiles.png` at 900x760.
- `plans/35-projectile-shapes/screenshots/after-mobile-active-projectiles.png` at 390x844.
- `plans/35-projectile-shapes/screenshots/after-desktop-basic-projectile.png` at 1440x900, Basic-only run paused on a visible smaller Basic bullet.
- `plans/35-projectile-shapes/screenshots/after-desktop-outlined-missile-projectile.png` at 1440x900, follow-up thin hacker-green hollow-outline Missile projectile.
- `plans/35-projectile-shapes/screenshots/after-narrow-outlined-missile-projectile.png` at 900x760, follow-up thin hacker-green hollow-outline Missile projectile.
- `plans/35-projectile-shapes/screenshots/after-mobile-outlined-missile-projectile.png` at 390x844, follow-up thin hacker-green hollow-outline Missile projectile.

Final coverage and gates:

    npm run coverage:check
    Test Files  17 passed (17)
    Tests  189 passed (189)
    Statements   : 95.51% (3067/3211)
    Branches     : 90.65% (1756/1937)
    Functions    : 98.75% (716/725)
    Lines        : 95.39% (2965/3108)
    src/frontend: lines 95.41% (1953/2047), functions 98.60% (494/501), branches 90.15% (1107/1228)
    src/backend: lines 95.36% (1006/1055), functions 99.11% (222/224), branches 91.54% (649/709)
    src: lines 95.40% (2965/3108), functions 98.76% (716/725), branches 90.66% (1756/1937)

Coverage comparison result: no headline metric dropped from the baseline. Statements increased by 0.06 percentage points, branches increased by 0.04 percentage points, functions increased by 0.02 percentage points, and lines increased by 0.06 percentage points.

Focused renderer checks:

    npm run test:unit -- tests/frontendRenderer.test.ts tests/frontendCoverage.test.ts
    Test Files  2 passed (2)
    Tests  27 passed (27)

Full validation:

    npm run validate
    typecheck passed
    npm test passed: 17 Vitest files / 189 tests, plus 12 Node tooling tests
    npm run test:e2e passed: 7 Playwright tests
    npm run build passed
    npm run build:frontend passed

Whitespace check:

    git diff --check
    passed

Screenshot UX Review:

- Artifacts reviewed: the three before screenshots, the filled-capsule after screenshots, `after-desktop-basic-projectile.png`, and the three follow-up hollow-outline screenshots.
- Viewports and states inspected: desktop 1440x900 active run paused on Missile projectile; narrow 900x760 active run paused on Missile projectile; mobile 390x844 active run paused on Missile projectile; desktop 1440x900 Basic-only run paused on a Basic bullet.
- Findings: no blocking projectile-rendering regressions. The latest follow-up Missile projectile now has a transparent center with a much thinner hacker-green outline and a restrained green glow pass. The glyph no longer reads as a heavy red cartoon shape, and it remains compact and readable against the board on desktop, narrow, and mobile captures. The board path, enemy body, tower bodies, selected range ring, tower tray, notices, and command panels remain usable in the reviewed states.
- Fixes made during review: added a light stroke around the smaller Basic bullet dot so the one-third-size visual remains visible; extracted projectile drawing to `src/frontend/projectileRenderer.ts`; added fallback-heading tests for zero-length projectile movement segments; changed the Missile glyph from filled geometry to layered outline strokes with a low-alpha glow pass; reduced the outline widths by about two thirds and switched all Missile projectile outline strokes to hacker-green; recaptured follow-up desktop, narrow, and mobile screenshots.
- Deferred issues: the focused mobile projectile capture shows the selected tile/tower panel heading close to the board/panel boundary. This is outside the projectile renderer change and is deferred rather than widening this PR.

Line-count review:

    777 tests/frontendRenderer.test.ts
    502 plans/35-projectile-shapes/mockups/index.html
    416 src/frontend/boardRenderer.ts
    291 plans/35-projectile-shapes.md
    281 ARCHITECTURE.md
    226 src/frontend/projectileRenderer.ts
    212 README.md
    161 PRODUCT.md
    76 src/frontend/constants.ts

Tests were counted for visibility but are exempt from the 600-line preference. The changed hand-written non-test TypeScript files are below 600 lines, and the hand-written mockup HTML file is below the 2000-line preference. No line-count follow-up is recommended.


## Interfaces and Dependencies

No new runtime dependency was added. The implementation depends only on Pixi `Graphics` drawing already used by `src/frontend/boardRenderer.ts`.


## Revision Notes

- 2026-05-11: Created the initial plan and pre-implementation mockup checkpoint for issue #100.
- 2026-05-11: Added second-round Option 02 variants, including ten hand-authored SVG options and five Stitch-generated options.
- 2026-05-11: Implemented Option 2A projectile rendering and completed validation.
- 2026-05-11: Changed the Option 2A Missile projectile to a transparent-center, glowing outline treatment and refreshed validation evidence.
- 2026-05-11: Reduced the hollow Missile outline thickness, switched it to hacker-green, and refreshed validation evidence.
