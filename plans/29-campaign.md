# Campaign

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md` from the repository root. It is saved at `plans/29-campaign.md`; the numeric prefix appears only in the filename. The plan artifact directory is `plans/29-campaign/`.

## Purpose / Big Picture

GitHub issue #75 asks for a player-facing Campaign mode with twenty sequential levels. After this work, a player can open the browser app, click `Campaign` on the main menu, see a level-select grid, start unlocked campaign levels, and unlock the next level by completing the current one. Each campaign level uses its own authored map file and its own twenty-wave sequence so later levels can become harder without changing normal New Game behavior.

This matters because EDHB currently has separate generated/authored setup and a playable twenty-wave run, but it does not have a durable progression path. Campaign mode turns checked-in maps and wave definitions into a visible sequence that can be edited and balanced over time while preserving the existing command-driven backend and snapshot-driven frontend boundaries.

## Progress

- [x] (2026-05-08T00:38:26Z) Inspected GitHub issue #75, root control docs, existing setup hub, command shell, wave scheduler, authored-map loading, tests, and current file sizes.
- [x] (2026-05-08T00:38:26Z) Confirmed scope decisions with Caleb: campaign unlock progress uses localStorage, v1 has twenty copied checked-in level map files, and campaign waves use a simple increasing ramp now.
- [x] (2026-05-08T00:38:26Z) Noted unrelated existing working-tree changes in `assets/authored-maps/index.json` and untracked `assets/authored-maps/hexagon-love.json`; they are not campaign work and must not be reverted.
- [x] (2026-05-08T00:38:26Z) Created this ExecPlan on disk before source implementation.
- [x] (2026-05-08T00:40:18Z) Ran `npm run coverage` before source implementation: 147 tests passed; statements 95.58%, branches 91.08%, functions 99.25%, lines 95.49%.
- [x] (2026-05-08T00:44:00Z) Captured baseline screenshots and video before frontend-visible source changes under `plans/29-campaign/screenshots/` and `plans/29-campaign/videos/`.
- [x] (2026-05-08T00:48:47Z) Generated four Stitch campaign mockups under `plans/29-campaign/mockups/` and recorded option-04 as the conservative implementation direction in `plans/29-campaign/mockups/decision.md`.
- [x] (2026-05-08T01:10:00Z) Implemented per-run wave definitions and campaign snapshot metadata while preserving default New Game behavior.
- [x] (2026-05-08T01:12:00Z) Added campaign map assets, campaign level catalog loading, localStorage progress, level-select UI, campaign start flow, current-level readout, and win-based unlocks.
- [x] (2026-05-08T01:25:00Z) Updated root control docs, captured after screenshots and video, and saved the screenshot UX review at `plans/29-campaign/screenshot-ux-review.md`.
- [x] (2026-05-08T01:32:00Z) Strengthened coverage for campaign client/controller, level select, and setup-action branches after final coverage showed the frontend branch gate below 90%.
- [x] (2026-05-08T01:35:00Z) Ran final validation: `npm run coverage`, `npm run coverage:check`, `npm run validate`, `git diff --check`, and the code-file line-count review.
- [x] (2026-05-08T02:08:00Z) Addressed GitHub issue #77 by moving the Campaign level-select Back button into the top header action area, shifting progress left, and capturing desktop/mobile follow-up screenshots.
- [x] (2026-05-08T02:11:00Z) Re-ran `npm run coverage:check`, `npm run validate`, `git diff --check`, and the code-file line-count review after the issue #77 fix.
- [x] (2026-05-08T02:13:00Z) Added a hover/focus-visible highlight for the Campaign header Back button and captured `plans/29-campaign/screenshots/fix-back-button-hover.png`.
- [x] (2026-05-08T02:16:00Z) Re-ran `npm run coverage:check`, `npm run validate`, and the code-file line-count review after the Back hover fix.
- [x] (2026-05-08T02:23:18Z) Inspected GitHub issue #82 and ran a follow-up coverage baseline: 164 tests passed; statements 95.40%, branches 90.75%, functions 98.68%, lines 95.32%.
- [x] (2026-05-08T02:38:00Z) Added terminal win/loss overlay actions for normal and Campaign runs, captured desktop/mobile overlay screenshots, and updated root product/design/architecture docs.
- [x] (2026-05-08T02:40:00Z) Re-ran `npm run coverage`, `npm run coverage:check`, `npm run validate`, `git diff --check`, and the code-file line-count review after the issue #82 overlay work.
- [x] (2026-05-08T03:04:59Z) Fixed the issue #82 overlay action regression by routing modal controls from direct pointer activation, adding overlay button hover/cursor affordance, capturing pointer-action screenshots, and re-running full validation.
- [x] (2026-05-08T03:15:31Z) Strengthened terminal overlay action hover/focus-visible highlights and captured primary/secondary hover screenshots.
- [x] (2026-05-08T04:50:28Z) Fixed the secondary terminal overlay hover state by adding pointer-driven hover tracking, switching secondary hover to a bright cyan fill, and capturing separate `Level Select` and `Main Menu` highlight evidence.
- [x] (2026-05-08T05:09:15Z) Reproduced the still-broken secondary overlay hover in the running game, found that repeated overlay DOM replacement detached hovered buttons, stabilized unchanged overlay rendering, and captured fresh `agent-browser` hover evidence for `Level Select` and `Main Menu`.

## Surprises & Discoveries

- Observation: `src/frontend/gameApp.ts` is already at the TypeScript file-size preference boundary.
  Evidence: The planning line-count command reported `src/frontend/gameApp.ts` at 599 lines, just below the 600-line non-test TypeScript preference in `CODESTYLE.md`.
- Observation: Campaign waves require a real per-run wave-content boundary, not just frontend labels.
  Evidence: `src/backend/simulation/waves.ts` and `src/backend/game/snapshot.ts` currently call `getWaveDefinition(index)`, which reads the global `DEFAULT_GAME_CONTENT.waves`; a campaign level with distinct waves would otherwise contaminate normal New Game or report incorrect wave labels/compositions.
- Observation: The current authored-map project catalog is the wrong home for campaign placeholders.
  Evidence: `assets/authored-maps/index.json` drives the normal Authored Maps setup panel. Issue #75 wants campaign levels behind Campaign level select, so campaign map files should be loaded from a separate campaign catalog and not appear in normal authored-map browsing.
- Observation: The first final coverage run recovered aggregate coverage but missed the grouped frontend branch gate.
  Evidence: `npm run coverage` reported aggregate branches at 90.24% but `src/frontend` branches at 89.38%. Focused campaign client/controller, level-select, and setup-action tests raised final grouped frontend branch coverage to 90.23%.
- Observation: `src/frontend/gameApp.ts` crossed the file-size preference during implementation and needed an in-scope split before final validation.
  Evidence: Interim line count reported `src/frontend/gameApp.ts` at 665 lines. Extracting `src/frontend/setupAppActions.ts` and `src/frontend/frontendTestState.ts` reduced it to 593 lines.
- Observation: The initial Campaign level-select footer placement made Back too hard to find on long level lists.
  Evidence: GitHub issue #77 reported that the Back button required scrolling to the bottom of the level-select window. Moving Back into the header beside progress keeps the exit control visible before the level grid on desktop and mobile.
- Observation: The moved Campaign Back button also needed an explicit hover affordance.
  Evidence: Level cards had a dedicated `:enabled:hover` / `:focus-visible` border and glow rule, while the header Back button inherited only the base secondary-action style. A scoped Back-button hover/focus rule now matches the Campaign card interaction language.
- Observation: Issue #82 needed a new end-of-run action boundary rather than reusing the top-right Reset behavior.
  Evidence: Reset intentionally returns gameplay to the main setup menu. The new overlay needs to retry the same normal setup selection, retry the same campaign level, return a campaign run to level select, or launch the next unlocked campaign level.
- Observation: The end-of-run work would have pushed `src/frontend/gameApp.ts` back over the TypeScript file-size preference without a small split.
  Evidence: Before issue #82, `gameApp.ts` was 593 lines. Moving active-run command callbacks into `src/frontend/gameplayCommandActions.ts` kept `gameApp.ts` at 563 lines after adding the overlay flow.
- Observation: Screenshot review caught a real overlay layout polish issue.
  Evidence: The first normal-run overlay screenshots showed `Main Menu` as a half-width secondary button when only two actions were present. The action-grid rule now spans the last even child across the dialog width, and the screenshots were recaptured.
- Observation: The terminal overlay needed to handle pointer activation directly, not only root-delegated clicks.
  Evidence: Browser reproduction of the reported failed overlay showed pointerdown and pointerup events reaching the `Main Menu` button, but no synthesized click was emitted. Routing the overlay buttons from `pointerup` made the same raw pointer sequence return to setup/level select.
- Observation: The initial overlay hover affordance still read too subtly compared with Campaign buttons.
  Evidence: The base primary overlay button was already cyan, while secondary buttons only had a mild fill/border shift. The updated hover/focus-visible state adds a cyan border, brighter label, stronger fill, and glow without changing button dimensions.
- Observation: The screenshot workflow drops native `:hover` before capture, and the previous secondary treatment was too subtle in manual testing.
  Evidence: `Level Select` and `Main Menu` now also receive an explicit `is-hovered` class from pointer movement, and their hover/focus-visible style inverts the button to bright cyan fill with dark text.
- Observation: The terminal overlay hover state was still being broken by repeated DOM replacement, not by the hover CSS itself.
  Evidence: Before the fix, Playwright's `locator.hover()` saw the `Level Select` button detach during hover attempts, and screenshots showed dark secondary buttons even while the pointer was over them. `CommandShell.renderEndRunOverlay` now keeps the dialog DOM stable while the overlay title, message, and actions are unchanged.

## Decision Log

- Decision: Store v1 campaign unlocks in browser localStorage under a versioned key.
  Rationale: Caleb selected localStorage. It persists across reloads on the same machine without adding a backend service, account model, or save-slot UI.
  Date/Author: 2026-05-08 / Caleb and Codex.
- Decision: Create twenty copied campaign level map files instead of referencing one shared placeholder map.
  Rationale: Caleb selected copied level files so each placeholder can be hand-edited independently later with no future map-splitting migration.
  Date/Author: 2026-05-08 / Caleb and Codex.
- Decision: Keep campaign maps separate from the normal project-authored map catalog.
  Rationale: Campaign level select should own campaign progression. Showing all campaign placeholders in the normal Authored Maps menu would make the setup catalog noisy and blur ownership.
  Date/Author: 2026-05-08 / Codex.
- Decision: Use a simple campaign wave ramp for v1.
  Rationale: Caleb selected simple ramp. This gives every level distinct content now and leaves exact balance tables for later authoring.
  Date/Author: 2026-05-08 / Caleb and Codex.
- Decision: Split campaign work into focused backend/frontend modules rather than expanding `src/frontend/gameApp.ts` and `src/frontend/setupHub.ts` heavily.
  Rationale: `gameApp.ts` is already 599 lines and `setupHub.ts` is 531 lines. Campaign UI and progress should have clear ownership and avoid pushing coordinator files far past the repo's maintainability preference.
  Date/Author: 2026-05-08 / Codex.
- Decision: Use `.agents/skills/ui-mockups/SKILL.md` before UI source edits.
  Rationale: Campaign adds a substantial level-select screen and a new first-screen menu path, so EDHB's planning rules require pre-implementation mockups and a recorded direction.
  Date/Author: 2026-05-08 / Codex.
- Decision: Implement from Stitch option-04, adapted into EDHB's existing setup hub rather than copying the mockup's side navigation.
  Rationale: Option-04 best matches the issue's four-card desktop grid, visible locked states, and restrained tactical-card language. The user asked for implementation immediately, so Codex selected the conservative grid direction after reviewing all generated options instead of pausing for another approval turn.
  Date/Author: 2026-05-08 / Codex.
- Decision: Treat the issue #82 terminal menu as a gameplay command-shell overlay.
  Rationale: The overlay is a terminal-run control surface, not setup. Keeping it in `CommandShell` lets it render from snapshot-derived status, reuse existing command button styling, and route actions back through `FrontendGameApp` without adding backend mutation shortcuts or a test-only browser bridge.
  Date/Author: 2026-05-08 / Codex.

## Outcomes & Retrospective

Implemented Campaign v1 end to end. The shipped slice adds twenty checked-in campaign level map files under `assets/campaign-levels/`, compiled campaign metadata and simple ramped per-level waves in `src/backend/game/campaign.ts`, per-run wave ownership in `GameState`, campaign snapshot metadata, static campaign asset loading, localStorage progress, the setup-hub Campaign button and responsive level-select grid, campaign run start, current-level gameplay readout, and win-based level completion/unlock handling.

Normal New Game behavior remains on the default wave list and does not display campaign metadata. Campaign maps stay out of the normal `assets/authored-maps/index.json` catalog, preserving the existing Authored Maps workflow. Root docs were updated to describe the new current product behavior, roadmap implications, level-select design guidance, and architecture boundaries.

Follow-up review fix #77 moved the level-select Back button from the bottom footer into the header action area and shifted the progress box left to make room, so users can return to the setup menu without scrolling through the campaign grid.

The Campaign header Back button now also has a hover and keyboard-focus highlight that changes the border and label to cyan, adds a subtle cyan fill, and uses an inset glow consistent with level-card hover states.

Follow-up issue #82 added a terminal win/loss overlay for all gameplay modes. Normal runs show `Try Again` and `Main Menu`. Campaign losses add `Level Select`; Campaign wins also show `Next Level` when the next level has been unlocked by completion. `Try Again` restarts the same setup selection or campaign level directly, `Level Select` returns to Campaign level select, and `Main Menu` preserves the existing reset-to-setup behavior. The active-run command callbacks were extracted into `src/frontend/gameplayCommandActions.ts` to keep `src/frontend/gameApp.ts` below the file-size preference while adding the new lifecycle flow.

The issue #82 follow-up now routes terminal overlay buttons from direct pointer activation as well as normal click activation, so the modal does not depend on the browser synthesizing a click after pointerup. The overlay buttons also have scoped hover/focus-visible and cursor affordance matching the rest of the Campaign control language.

The terminal overlay action hover/focus-visible states now use an unmistakable cyan highlight language. Primary actions brighten their cyan border, fill, label, and glow. Secondary actions now invert to a bright cyan fill with dark text and glow. Pointer movement also toggles an `is-hovered` class, and unchanged end-run overlay renders now reuse the existing dialog DOM so `Level Select` and `Main Menu` hold the visual state reliably while the game loop continues to render. New screenshots cover `Level Select` and `Main Menu` highlighted separately.

Validation completed successfully. Baseline coverage before source implementation was statements 95.58%, branches 91.08%, functions 99.25%, lines 95.49%. Final coverage after the issue #82 hover follow-up is statements 95.27%, branches 90.75%, functions 98.46%, lines 95.18%; all headline deltas are below two percentage points, and `npm run coverage:check` passes the 90% frontend/backend/source grouped gates. `npm run validate` passes typecheck, unit/tooling tests, Playwright E2E, package build, and frontend build. `git diff --check` passes. The final line-count review found no over-limit hand-written non-test code files: `src/frontend/styles.css` is 1872 lines, `src/backend/game/types.ts` is 578 lines, `src/frontend/gameApp.ts` is 563 lines, and `src/frontend/commandShell.ts` is 429 lines.

## Context and Orientation

EDHB is a TypeScript 2D hex tower-defense prototype. The backend simulation is authoritative: gameplay changes happen by enqueuing public `GameCommand` values through `src/backend/game/RunController.ts`, advancing ticks, and reading immutable `RunSnapshot` objects. Frontend code must render snapshots and enqueue commands; it must not mutate backend `GameState` directly.

Normal game setup currently starts in `src/frontend/setupHub.ts`. That setup hub renders the main menu, generated-map settings, authored-map selection, and map editor controls. `src/frontend/gameApp.ts` coordinates setup state, `RunController`, Pixi board rendering, DOM command shell rendering, pointer input, reset, pause, and start. `src/frontend/commandShell.ts` and `src/frontend/commandShellState.ts` render the active gameplay controls and status chips after a run starts.

Waves are currently global default content. `src/backend/game/content.ts` defines `DEFAULT_GAME_CONTENT.waves` and helper functions such as `getWaveDefinition` and `getWaveEnemyCount`. `src/backend/game/createDefaultGameState.ts` initializes `state.wave.totalWaves` from the default content. `src/backend/simulation/waves.ts` starts, schedules, spawns, and auto-advances waves by index. `src/backend/game/snapshot.ts` builds `RunSnapshot.wave` by looking up the current and next wave definitions from the global default list.

For this plan, "campaign" means a browser-visible sequence of authored levels. A "level" has a stable id, one-based number, label, authored map definition, and wave sequence. A "locked" level is visible in level select but cannot be started until local progress says the previous level has been completed. A "completed" level is one where the player has won that campaign level at least once. "localStorage" is browser key/value storage; it is suitable for a local prototype but not a production account save system.

Root docs constrain this work. `PRODUCT.md` must describe the new current Campaign workflow and the localStorage limitation. `ROADMAP.md` must reflect that the product now has a first campaign progression path while balance and production persistence remain future work. `DESIGN.md` must record durable level-select visual guidance after the mockup decision if it changes first-screen or card-grid language. `ARCHITECTURE.md` must describe campaign content modules, per-run wave ownership, frontend campaign progress, and the new level-select flow. `CODESTYLE.md` likely does not need behavior changes, but its file header, named-function comments, coverage comparison, and line-count review requirements apply to all new code.

## Plan of Work

First, capture baselines before source edits. Run `npm run coverage` and record statements, branches, functions, and lines. Start `npm run dev`, capture desktop, narrow/tablet, and mobile screenshots of the current main menu and gameplay status/readout state, and record a short before video showing main menu to Start Game to gameplay. Save these under `plans/29-campaign/screenshots/` and `plans/29-campaign/videos/`.

Second, run the UI mockup workflow. Create a prompt at `plans/29-campaign/mockups/feature-prompt.md` that asks for a tactical level-select grid reached from the existing main menu Campaign button. It should include twenty levels, four cards per row on desktop, darkened locked states, completed/unlocked states, map previews, compact level labels, mobile stacking, and EDHB's board-first tactical style. Load `.env` if present without printing secrets, run `npm run stitch:mockups -- --plan 29-campaign --prompt-file plans/29-campaign/mockups/feature-prompt.md --variants 4 --device AGNOSTIC`, inspect the generated options, and record the chosen or hybrid direction in `plans/29-campaign/mockups/decision.md` and this plan before source edits. If Stitch credentials are unavailable, record the limitation and implement a conservative grid direction only after documenting why live mockups were skipped.

Third, add per-run wave ownership. Extend `GameState` so each run carries its own readonly wave definitions, initialized from default content for normal games. Update `createGameStateFromBoard` or a nearby public factory so callers can create a run with custom wave definitions. Update `waves.ts` and `snapshot.ts` to read wave definitions from `state` instead of global `DEFAULT_GAME_CONTENT.waves`. Preserve the existing default New Game wave behavior, labels, snapshot fields, and tests.

Fourth, add campaign content. Create a backend or shared campaign module that defines `CampaignLevelDefinition` values for twenty levels. Each level should have id `campaign-level-01` through `campaign-level-20`, labels `Level 1` through `Level 20`, a map file path served from `assets/campaign-levels/`, and a twenty-wave sequence. The first level can be close to the normal default wave difficulty. Later levels should increase enemy counts and mix more fast, shielded, support, and boss enemies, with late levels including large waves up to about 100 enemies. Add twenty copied map JSON files from the tracked `training-pass` map, changing each id and label to match the level.

Fifth, add frontend campaign data loading and progress. Add a campaign client that loads the campaign index and level map JSON files from static assets, validates maps through existing authored-map validation, and builds playable campaign selections. Add a progress module that reads/writes localStorage key `edhb.campaignProgress.v1`, treats level 1 as unlocked by default, tolerates missing or malformed storage by resetting to default progress, and records completed/unlocked level ids. Keep progress frontend-local; do not add a backend persistence layer.

Sixth, add the Campaign UI path. Add a Campaign button to the setup hub main menu. Add a level-select panel or renderer that follows the chosen mockup direction and routes card clicks through `FrontendGameApp`. Locked cards must be darkened, disabled, and unclickable. Unlocked cards must start the selected campaign level by creating a `RunController` from the level's authored map plus campaign waves, marking the run as campaign metadata, locking setup for that campaign run, transitioning to gameplay, and enqueueing `startRun`. Reset from gameplay should return to the main setup menu like current behavior. The normal Start Game, New Game Settings, Map Editor, and Authored Maps flows must keep working.

Seventh, add current-level presentation. Extend `RunSnapshot` or frontend render state with campaign metadata so the command shell can display `Level N` below or next to the existing `Next` wave info. The readout must be null or absent for normal games. It must appear on desktop and mobile without crowding resources, tower cards, or notices. Human-facing campaign copy belongs in frontend formatters, not simulation notice codes.

Eighth, update tests and docs. Add or update Vitest tests for per-run wave definitions, campaign wave ramp generation, campaign progress parsing, campaign level loading, setup hub Campaign routing, level-card locked/unlocked states, and command-shell current-level display. Add Playwright tests for opening Campaign, seeing level select, locked Level 2 before progress, starting Level 1, and a focused win/unlock path that proves progress survives reload. Update root docs listed in Context and Orientation.

Finally, complete visual and command validation. Capture after screenshots and video at matching viewports, including main menu with Campaign, level select, locked cards, unlocked card hover/click if practical, active campaign gameplay with current-level readout, and mobile level select. Use `.agents/skills/review-ui-screenshots/SKILL.md` to inspect before and after artifacts. Run final coverage, coverage gates, validation, whitespace check, and line-count review. If changed non-test files exceed or meaningfully approach thresholds, recommend a split or helper extraction and wait for explicit approval before doing that follow-up.

## Concrete Steps

Run all commands from `/home/caleb/EDHB` unless stated otherwise.

1. Capture coverage baseline:

       npm run coverage

2. Start the unchanged browser app for baseline visual evidence:

       npm run dev

3. Load browser workflow help before browser commands:

       npx agent-browser skills get core

4. Capture baseline artifacts:

       plans/29-campaign/screenshots/before-desktop-menu.png
       plans/29-campaign/screenshots/before-desktop-gameplay.png
       plans/29-campaign/screenshots/before-narrow-menu.png
       plans/29-campaign/screenshots/before-mobile-menu.png
       plans/29-campaign/videos/before-menu-start-gameplay.webm

5. Create and run mockup prompt:

       plans/29-campaign/mockups/feature-prompt.md
       set -a
       [ ! -f .env ] || . ./.env
       set +a
       npm run stitch:mockups -- --plan 29-campaign --prompt-file plans/29-campaign/mockups/feature-prompt.md --variants 4 --device AGNOSTIC

6. Record the selected direction:

       plans/29-campaign/mockups/decision.md

7. Implement source changes in focused slices. Useful checks after slices:

       npm run typecheck
       npm run test:unit -- tests/simulation.test.ts tests/setupHub.test.ts tests/commandShell.test.ts tests/frontendGameApp.test.ts
       npm run test:e2e

8. Capture after visual evidence:

    plans/29-campaign/screenshots/after-desktop-menu.png
    plans/29-campaign/screenshots/after-desktop-level-select.png
    plans/29-campaign/screenshots/after-desktop-level-select-unlocked-level2.png
    plans/29-campaign/screenshots/after-desktop-campaign-gameplay.png
    plans/29-campaign/screenshots/after-narrow-level-select.png
    plans/29-campaign/screenshots/after-mobile-level-select.png
    plans/29-campaign/screenshots/fix-issue77-desktop-level-select.png
    plans/29-campaign/screenshots/fix-issue77-mobile-level-select.png
    plans/29-campaign/screenshots/fix-back-button-hover.png
    plans/29-campaign/screenshots/fix-issue82-desktop-normal-loss-overlay.png
    plans/29-campaign/screenshots/fix-issue82-desktop-campaign-win-overlay.png
    plans/29-campaign/screenshots/fix-issue82-mobile-normal-loss-overlay.png
    plans/29-campaign/screenshots/fix-issue82-overlay-pointer-actions.png
    plans/29-campaign/screenshots/fix-issue82-level-select-after-pointer.png
    plans/29-campaign/screenshots/fix-issue82-overlay-primary-hover.png
    plans/29-campaign/screenshots/fix-issue82-overlay-secondary-hover.png
    plans/29-campaign/screenshots/fix-issue82-overlay-main-menu-hover.png
    plans/29-campaign/screenshots/fix-issue82-overlay-level-select-hover-agent-browser.png
    plans/29-campaign/screenshots/fix-issue82-overlay-main-menu-hover-agent-browser.png
    plans/29-campaign/videos/after-campaign-level-start-unlock.webm
    plans/29-campaign/screenshot-ux-review.md

9. Run final validation:

       npm run coverage
       npm run coverage:check
       npm run validate
       git diff --check

10. Run final line-count review:

       { rg --files src dev scripts -g '*.ts' -g '*.tsx' -g '*.js' -g '*.jsx' -g '*.mjs' -g '*.css' -g '*.html'; printf '%s\n' index.html vite.config.ts vitest.config.ts; } | sort -u | xargs wc -l | sort -nr

## Validation and Acceptance

The feature is accepted when a human can run `npm run dev`, open the browser app, click `Campaign`, see twenty campaign levels in a responsive level-select screen, observe Level 1 unlocked and later levels locked at default progress, click Level 1 to start campaign gameplay, and see `Level 1` displayed near the wave readout. After winning a campaign level in tests or manual play, the next level must become unlocked and remain unlocked after page reload because localStorage stores progress.

Normal New Game behavior must remain intact. The existing Start Game, New Game Settings, Authored Maps, Map Editor, build, upgrade, sell, wall conversion, targeting, pause, and reset workflows must continue to work. Normal games must not show campaign level metadata and must keep using the default wave sequence.

Automated acceptance requires tests for per-run wave content, campaign catalog validity, localStorage progress handling, level-select locked/unlocked states, campaign start, campaign level readout, and unlock-on-win. Playwright tests must drive real DOM buttons and canvas interactions where relevant, using the read-only test bridge only for observation and tile coordinates.

Visual acceptance requires before/after screenshots and videos under `plans/29-campaign/`, plus a `review-ui-screenshots` note that checks board visibility, level-card previews, lock states, labels, spacing, text fit, disabled-state clarity, resource/wave/current-level readouts, notices, and responsive desktop/narrow/mobile composition.

Coverage acceptance requires recording `npm run coverage` before and after implementation. If any headline metric drops by at least two points without explanation, or if changed campaign/frontend/backend areas lose meaningful coverage, add tests before completion. `npm run coverage:check`, `npm run validate`, and `git diff --check` must pass.

Line-count acceptance requires a final review of hand-written non-test code. Any non-test TypeScript, JavaScript, or similar source file above 600 lines, any hand-written HTML or CSS file above 2000 lines, or any changed non-test file close enough to its threshold to create maintainability risk must produce a concrete recommendation. Do not implement an additional split, refactor, or dependency addition without explicit user approval.

Documentation acceptance requires `PRODUCT.md`, `ROADMAP.md`, `DESIGN.md`, and `ARCHITECTURE.md` to match the implemented behavior. `README.md` should mention the Campaign flow if it describes browser workflows.

## Idempotence and Recovery

Coverage, typecheck, tests, builds, and validation commands are safe to rerun. Browser screenshots and videos may be overwritten only when repeating the same named capture intentionally; otherwise add a descriptive suffix and record it here.

The campaign progress key is versioned. If localStorage data is malformed, frontend code should reset to default progress rather than throwing during app startup. This keeps development reloads recoverable.

Campaign map files are copied placeholders. If one copied file is malformed, tests should identify the exact level and file. Recopy from tracked `assets/authored-maps/training-pass.json`, then change only id and label for that level.

The repository currently contains unrelated authored-map changes. Do not delete or revert `assets/authored-maps/hexagon-love.json` or the existing modification to `assets/authored-maps/index.json`; work around them and keep campaign assets separate.

If `src/frontend/gameApp.ts` or another coordinator file grows past the file-size preference during implementation, stop and split campaign-specific behavior into focused helpers before continuing normal campaign work. If a larger refactor is still needed after the line-count review, ask Caleb for explicit approval.

## Artifacts and Notes

Issue inspected:

    #75 [feat] Add campaign
    URL: https://github.com/xklob/EDHB/issues/75
    Summary: Add a Campaign button, a level-select screen, gated levels, current-level display below Next Wave, twenty levels with hand-editable maps, and same wave count per level with different compositions.

Scope decisions:

    Progress persistence: localStorage.
    Level map assets: copied checked-in level files.
    Wave content: simple increasing ramp now.

Current line-count context before implementation:

    1570 src/frontend/styles.css
     599 src/frontend/gameApp.ts
     558 src/backend/game/types.ts
     554 src/frontend/boardRenderer.ts
     531 src/frontend/setupHub.ts
     483 src/frontend/setupController.ts

Baseline coverage:

    npm run coverage
    Test Files 12 passed (12)
    Tests 147 passed (147)
    Statements 95.58%
    Branches 91.08%
    Functions 99.25%
    Lines 95.49%

Final coverage:

    npm run coverage
    Test Files 15 passed (15)
    Tests 170 passed (170)
    Statements 95.27%
    Branches 90.75%
    Functions 98.46%
    Lines 95.18%

Final validation:

    npm run coverage:check
    src/frontend: lines 95.14%, functions 98.63%, branches 90.26%
    src/backend: lines 95.25%, functions 98.11%, branches 91.56%
    src: lines 95.19%, functions 98.46%, branches 90.75%

    npm run validate
    typecheck passed
    unit tests passed: 15 files, 170 tests
    tooling tests passed: 10 tests
    Playwright E2E passed: 7 tests
    package build passed
    frontend build passed

    git diff --check
    passed

Final line-count review:

    1872 src/frontend/styles.css
     578 src/backend/game/types.ts
     563 src/frontend/gameApp.ts
     554 src/frontend/boardRenderer.ts
     483 src/frontend/setupController.ts
     429 src/frontend/commandShell.ts

No hand-written non-test TypeScript, JavaScript, HTML, or CSS file is over the repo preference threshold.

Baseline visual artifacts:

    plans/29-campaign/screenshots/before-desktop-menu.png
    plans/29-campaign/screenshots/before-desktop-gameplay.png
    plans/29-campaign/screenshots/before-narrow-menu.png
    plans/29-campaign/screenshots/before-mobile-menu.png
    plans/29-campaign/videos/before-menu-start-gameplay.webm

Mockup artifacts:

    plans/29-campaign/mockups/index.html
    plans/29-campaign/mockups/index.md
    plans/29-campaign/mockups/option-01.png
    plans/29-campaign/mockups/option-02.png
    plans/29-campaign/mockups/option-03.png
    plans/29-campaign/mockups/option-04.png
    plans/29-campaign/mockups/decision.md

After visual artifacts:

    plans/29-campaign/screenshots/after-desktop-menu.png
    plans/29-campaign/screenshots/after-desktop-level-select.png
    plans/29-campaign/screenshots/after-desktop-level-select-unlocked-level2.png
    plans/29-campaign/screenshots/after-desktop-campaign-gameplay.png
    plans/29-campaign/screenshots/after-narrow-level-select.png
    plans/29-campaign/screenshots/after-mobile-level-select.png
    plans/29-campaign/screenshots/fix-issue77-desktop-level-select.png
    plans/29-campaign/screenshots/fix-issue77-mobile-level-select.png
    plans/29-campaign/screenshots/fix-back-button-hover.png
    plans/29-campaign/screenshots/fix-issue82-desktop-normal-loss-overlay.png
    plans/29-campaign/screenshots/fix-issue82-desktop-campaign-win-overlay.png
    plans/29-campaign/screenshots/fix-issue82-mobile-normal-loss-overlay.png
    plans/29-campaign/screenshots/fix-issue82-overlay-pointer-actions.png
    plans/29-campaign/screenshots/fix-issue82-level-select-after-pointer.png
    plans/29-campaign/screenshots/fix-issue82-overlay-primary-hover.png
    plans/29-campaign/screenshots/fix-issue82-overlay-secondary-hover.png
    plans/29-campaign/screenshots/fix-issue82-overlay-main-menu-hover.png
    plans/29-campaign/videos/after-campaign-level-start-unlock.webm
    plans/29-campaign/screenshot-ux-review.md

## Interfaces and Dependencies

No new npm dependencies are planned.

Add or end with these backend/shared interfaces, with names adjusted only if implementation discovers a clearer existing local naming pattern:

    export interface CampaignRunState {
      levelId: string;
      levelNumber: number;
      levelLabel: string;
      totalLevels: number;
    }

    export interface GameState {
      ...
      waves: readonly WaveDefinition[];
      campaign: CampaignRunState | null;
    }

    export interface RunSnapshot {
      ...
      campaign: CampaignRunSnapshot | null;
    }

    export interface CampaignLevelDefinition {
      id: string;
      levelNumber: number;
      label: string;
      mapFile: string;
      waves: readonly WaveDefinition[];
    }

    export function createGameStateFromAuthoredMap(
      definition: AuthoredMapDefinition,
      options?: { waves?: readonly WaveDefinition[]; campaign?: CampaignRunState | null }
    ): GameState;

Frontend-only modules should own browser concerns:

    src/frontend/campaignProgress.ts
    src/frontend/campaignClient.ts
    src/frontend/campaignLevelSelect.ts

Static campaign assets should live outside the normal authored-map catalog:

    assets/campaign-levels/index.json
    assets/campaign-levels/level-01.json
    ...
    assets/campaign-levels/level-20.json
