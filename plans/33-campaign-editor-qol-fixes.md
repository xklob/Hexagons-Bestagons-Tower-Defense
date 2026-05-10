# Resolve campaign start, editor rollback, and capture guidance

This ExecPlan is a living document. Keep `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` current as work proceeds.

This plan follows `PLANS.md` from the repository root. It is self-contained so a novice can restart from this file alone.

Save this file at `plans/33-campaign-editor-qol-fixes.md` using the next available two-digit prefix.


## Purpose / Big Picture

Implement GitHub issues 91, 93, and 94 in one coordinated plan while keeping each issue fix in its own commit. After this work, EDHB contributors will no longer be asked to record video or `.webm` browser evidence, Campaign levels will enter gameplay paused so the player can build before enemies advance, and the map editor will reject an erase that breaks the entrance-to-goal path without corrupting the current editable draft.

The user-visible proof is direct: current process docs require screenshots but not video, starting a Campaign level shows a paused running state before the first tick advances, and an invalid editor erase leaves the previous valid draft in place so later valid edits and `Start Game` still work.


## Progress

- [x] (2026-05-10T01:29Z) Reviewed issues 91, 93, and 94, root control docs, current Campaign start flow, and editor draft mutation flow.
- [x] (2026-05-10T01:29Z) Milestone scope accepted from the user objective: one ExecPlan, three separately committed issue fixes, then one PR containing all three commits.
- [x] (2026-05-10T01:30Z) Baseline coverage captured before implementation edits: statements 95.44%, branches 90.62%, functions 98.71%, lines 95.32%.
- [x] (2026-05-10T01:34Z) Captured baseline screenshots for current Campaign instant-start behavior and editor invalid-erase behavior.
- [x] (2026-05-10T01:36Z) Fixed issue 91 by removing active video/`.webm` capture instructions from current contributor docs and the screenshot-review skill.
- [x] (2026-05-10T01:38Z) Fixed issue 93 so Campaign level launches begin paused, with focused frontend app coverage.
- [x] (2026-05-10T01:41Z) Fixed issue 94 so invalid editor erases roll back instead of poisoning the draft, with focused editor workflow coverage.
- [x] (2026-05-10T01:48Z) Ran final coverage, `npm run coverage:check`, browser screenshot review, line-count review, `npm run validate`, and `git diff --check`.
- [x] (2026-05-10T01:49Z) Pushed `codex/issues-91-93-94` and opened draft PR #96 with all three commits.


## Surprises & Discoveries

- Observation: `FrontendGameApp.launchCampaignLevel` starts a Campaign run by setting `paused = false` and then calling `enqueueAndStep(startRun)`, which performs a full fixed tick and lets wave spawning begin immediately.
  Evidence: `src/frontend/gameApp.ts` sets `this.paused = false` before `this.enqueueAndStep({ type: "startRun", ... })`.
- Observation: `SetupController.applyEditorTool` commits the pure editor result to `this.editorDraft` before the app rebuilds the preview, so an invalid erase can remain in editor state even when the app restores the previous valid preview.
  Evidence: `src/frontend/setupController.ts` assigns `this.editorDraft = result.draft` unconditionally.
- Observation: Issue 91 is a current-process documentation change, not a request to rewrite historical plan evidence from older completed plans.
  Evidence: the issue body asks to remove video-capture instructions because the user does not review them; current authoritative files are `AGENTS.md`, `PLANS.md`, `README.md`, `CODESTYLE.md`, and `.agents/skills/review-ui-screenshots/SKILL.md`.
- Observation: The baseline Campaign screenshot already reached tick 147 with five enemies after a short wait, confirming that the current Campaign start advances immediately instead of waiting for the player.
  Evidence: `plans/33-campaign-editor-qol-fixes/screenshots/before-campaign-start-desktop.png` plus browser state `{ paused: false, status: "running", tick: 147, enemies: 5 }`.
- Observation: The baseline invalid editor erase reports a validation message but leaves the action notice as `Erased -2,0`, which is misleading because the visible preview remains restored to the previous valid map.
  Evidence: `plans/33-campaign-editor-qol-fixes/screenshots/before-editor-invalid-erase-desktop.png` plus browser state `validation: "Authored map \"Level 1\" must contain a walkable entrance-to-goal path."`.
- Observation: Current authoritative docs and the repo-local screenshot review skill no longer include `video`, `videos`, or `webm`.
  Evidence: `rg -n "video|webm|videos" AGENTS.md PLANS.md README.md CODESTYLE.md .agents/skills/review-ui-screenshots/SKILL.md PRODUCT.md ARCHITECTURE.md DESIGN.md ROADMAP.md` exited with no matches.
- Observation: The Campaign pause fix could stay in `FrontendGameApp.launchCampaignLevel` without changing `RunController` or simulation wave scheduling.
  Evidence: `enqueueAndStep` already uses `RunController.applyQueuedCommands()` while paused, and focused tests prove the Campaign run is `running` at tick 0 with no enemies until Resume.
- Observation: The editor rollback fix can reject any rebuild-triggering candidate draft that fails backend authored-map validation while still allowing later valid edits from the previous valid draft.
  Evidence: `SetupController.applyEditorTool` now validates candidate drafts before assignment, the setup hub renders validation text in the editor panel, and the frontend app test rejects an invalid erase, then successfully erases a different valid tile and starts the edited map.
- Observation: The final line-count review found two changed non-test frontend files close to the 600-line preference, though neither exceeds it.
  Evidence: `wc -l` reported `src/frontend/gameApp.ts` at 594 lines and `src/frontend/setupController.ts` at 597 lines.


## Decision Log

- Decision: Treat the user's implementation request as approval for this plan's milestone set instead of stopping for a separate milestone confirmation.
  Rationale: The user explicitly requested implementation of issues 91, 93, and 94 in a single ExecPlan with separate commits and a PR; the issue bodies are narrow bug/QoL scopes with no design-direction choice.
  Date/Author: 2026-05-10 / Codex
- Decision: Do not use the UI mockup workflow.
  Rationale: The changes are a documentation/process cleanup and two behavior bugs in existing UI flows. They do not introduce a substantial UI addition, UI refactor, major responsive/layout change, or new visual direction.
  Date/Author: 2026-05-10 / Codex
- Decision: Keep browser evidence screenshot-only for this plan.
  Rationale: Issue 91 specifically removes video and `.webm` capture expectations while preserving screenshot review.
  Date/Author: 2026-05-10 / Codex


## Outcomes & Retrospective

Issues 91, 93, and 94 are implemented in three separate commits and published in draft PR #96. Current contributor docs and the repo-local screenshot review skill no longer instruct agents to capture videos or `.webm` files. Campaign levels now start in gameplay paused at tick 0 with no enemies spawned, while normal New Game starts still run immediately. Invalid editor erases now validate the candidate draft before committing it, keep the previous valid map when validation fails, display the validation message in the editor panel, and allow later valid editor actions.

Final coverage comparison versus the baseline stayed within the plan threshold: statements 95.44% to 95.45%, branches 90.62% to 90.59%, functions 98.71% to 98.71%, and lines 95.32% to 95.33%. `npm run coverage:check`, `npm run validate`, and `git diff --check` passed.

Line-count follow-up recommendation: `src/frontend/setupController.ts` is 597 lines and `src/frontend/gameApp.ts` is 594 lines, both close to the 600-line non-test source preference. Do not split them in this issue-fix PR. For the next related frontend setup or app-coordinator feature, plan an approved extraction of focused setup/editor action helpers from `SetupController` and app launch/return helpers from `FrontendGameApp`.


## Context and Orientation

EDHB is a TypeScript hex tower-defense prototype with an authoritative backend simulation and a browser frontend. The backend owns gameplay rules in `src/backend/`; the frontend consumes `RunSnapshot` values and submits public commands through `RunController`.

Issue 91 affects contributor process. `PLANS.md` owns ExecPlan evidence requirements, `AGENTS.md` mirrors agent-facing repo rules, `README.md` summarizes validation workflow, `CODESTYLE.md` describes validation expectations for code changes, and `.agents/skills/review-ui-screenshots/SKILL.md` owns the deliberate screenshot inspection checklist. The current product still requires browser screenshot evidence and `review-ui-screenshots` for frontend-visible work, but this plan removes video and `.webm` capture requirements from current instructions.

Issue 93 affects Campaign start behavior. The setup hub routes Campaign level cards through `SetupHub` to `FrontendGameApp.startCampaignLevel`, which calls `launchCampaignLevel`. That method asks `CampaignController` for a campaign `GameState`, replaces the current `RunController`, switches to gameplay, and enqueues `startRun`. `FrontendGameApp.enqueueAndStep` respects the frontend `paused` flag: when paused it drains commands with `RunController.applyQueuedCommands()` without advancing autonomous simulation; when not paused it runs a full `tick(FIXED_DT)`. The intended fix should use that existing boundary so Campaign starts become paused without inventing a second command path.

Issue 94 affects setup editor state. The Pixi board click is routed through `FrontendGameApp.applyEditorToolAtPoint`, then `SetupAppActions.applyEditorToolAtPoint`, then `SetupController.applyEditorTool`. Pure coordinate transforms live in `src/frontend/editorDraft.ts`; validation and playable board creation still go through backend authored-map helpers. An invalid erase must be rejected without committing the invalid draft, and valid later edits must still update the draft and preview normally.

Relevant durable rules: `PRODUCT.md` must change if current user-visible behavior changes; issue 93 changes Campaign start behavior and issue 94 changes editor behavior. `ARCHITECTURE.md` must change if frontend coordination boundaries change, but the planned fixes preserve existing module ownership and command/snapshot boundaries. `ROADMAP.md` and `DESIGN.md` are not expected to change because no future direction or visual language changes are planned. `CODESTYLE.md` requires explicit comments for non-obvious flow, behavior-focused tests, baseline and final coverage comparison, final line-count review, and `npm run validate`.


## Milestone Approval

The milestone set is:

1. Capture baseline coverage and screenshot evidence, then remove active video-capture instructions for issue 91.
2. Make Campaign launches begin paused through existing `FrontendGameApp` command flushing, and prove it with focused tests.
3. Make invalid editor erases roll back cleanly, and prove it with focused tests.
4. Update durable product docs as needed, run final coverage and validation gates, inspect screenshots with `review-ui-screenshots`, perform the code-file line-count review, and publish one draft PR with three issue commits.

The user objective explicitly requested implementation of issues 91, 93, and 94 in a single ExecPlan with separate commits and a PR. Because these milestones directly decompose that exact objective and no design choice is being introduced, this plan records that as the approval checkpoint.


## Milestones

Milestone 1 captures pre-code evidence and fixes issue 91. Run `npm run coverage` before implementation edits and use `agent-browser` to capture baseline Campaign and editor screenshots under `plans/33-campaign-editor-qol-fixes/screenshots/`. Update current contributor docs and the screenshot-review skill so they require screenshots, not videos or `.webm` files. Acceptance: `rg -n "video|webm|videos"` in current control docs and skills finds no active future-capture instruction, and the issue 91 commit contains only plan/process files.

Milestone 2 fixes issue 93. Change `FrontendGameApp.launchCampaignLevel` so Campaign starts set `paused = true` before `startRun` is applied, letting `enqueueAndStep` call `applyQueuedCommands()` rather than a full tick. Update tests so starting an unlocked Campaign level yields `screen: "gameplay"`, `paused: true`, `snapshot.status: "running"`, Campaign metadata, no elapsed tick, and no spawned enemies until resume. Acceptance: focused frontend app tests pass and normal non-Campaign `Start Game` remains unchanged.

Milestone 3 fixes issue 94. Change `SetupController.applyEditorTool` so rebuild-triggering editor changes are validated before replacing the current draft. If validation fails, leave the old draft in place, surface the validation notice, and do not request a preview rebuild. Update helper/controller tests to cover invalid erase rejection followed by valid edits and successful game-start selection. Acceptance: focused editor tests pass and later valid erases/build actions no longer inherit the invalid draft.

Milestone 4 completes documentation, visual review, validation, and publishing. Update `PRODUCT.md` for current Campaign pause and editor rejection behavior. Capture after screenshots for Campaign paused start and editor invalid-erase recovery at representative desktop/narrow/mobile viewports, inspect them with `review-ui-screenshots`, and save the review note under the plan directory. Run final `npm run coverage`, `npm run coverage:check`, focused tests, `npm run validate`, `git diff --check`, and a changed-file line-count review. Commit the issue 93 and issue 94 fixes separately, push `codex/issues-91-93-94`, and open a draft PR against `master`.


## Plan of Work

For issue 91, edit `PLANS.md`, `AGENTS.md`, `README.md`, `CODESTYLE.md`, and `.agents/skills/review-ui-screenshots/SKILL.md` to remove future video and `.webm` capture requirements. Keep screenshot capture and screenshot review requirements intact. Do not rewrite completed historical plans or remove old evidence records.

For issue 93, edit `src/frontend/gameApp.ts` in `launchCampaignLevel`. Set `this.paused = true` before calling `enqueueAndStep(startRun)` so Campaign runs enter gameplay in a paused running state. Use the existing `togglePause` flow to resume. Update `tests/frontendGameApp.test.ts` to assert Campaign starts paused and does not tick or spawn until resumed.

For issue 94, edit `src/frontend/setupController.ts` in `applyEditorTool`. Preserve the current draft, validate the candidate draft when `shouldRebuild` is true, commit only if validation succeeds, clear the setup validation message on success, and leave the previous draft plus existing preview intact on validation failure. Add tests in `tests/frontendGameApp.test.ts` and/or `tests/frontendHelpers.test.ts` that reproduce an invalid erase, verify the draft stays playable, then perform a later valid editor action and start the run.

For durable docs, update `PRODUCT.md` because Campaign start and editor behavior are user-visible current product state. Only update `ARCHITECTURE.md` if the final implementation changes boundaries beyond the existing setup-controller and app-coordinator responsibilities.


## Concrete Steps

From `/home/caleb/EDHB`:

    git switch -c codex/issues-91-93-94
    npm run coverage
    agent-browser skills get core
    npm run dev -- --host 127.0.0.1

Capture baseline screenshots under:

    plans/33-campaign-editor-qol-fixes/screenshots/before-campaign-start-desktop.png
    plans/33-campaign-editor-qol-fixes/screenshots/before-editor-invalid-erase-desktop.png
    plans/33-campaign-editor-qol-fixes/screenshots/before-campaign-start-narrow.png
    plans/33-campaign-editor-qol-fixes/screenshots/before-campaign-start-mobile.png

Then implement and validate in focused loops:

    npm run test:unit -- tests/frontendGameApp.test.ts tests/frontendHelpers.test.ts
    npm run test:unit -- tests/setupHub.test.ts tests/campaign.test.ts
    npm run coverage
    npm run coverage:check
    npm run validate
    git diff --check

Capture after screenshots under:

    plans/33-campaign-editor-qol-fixes/screenshots/after-campaign-paused-start-desktop.png
    plans/33-campaign-editor-qol-fixes/screenshots/after-editor-invalid-erase-recovery-desktop.png
    plans/33-campaign-editor-qol-fixes/screenshots/after-campaign-paused-start-narrow.png
    plans/33-campaign-editor-qol-fixes/screenshots/after-campaign-paused-start-mobile.png

Write screenshot review notes to:

    plans/33-campaign-editor-qol-fixes/screenshot-ux-review.md

Publish:

    git status -sb
    git log --oneline --decorate -3
    git push -u origin codex/issues-91-93-94

Open a draft PR titled `[codex] Fix campaign start and editor rollback issues`.


## Validation and Acceptance

Issue 91 is accepted when current contributor-facing instructions no longer ask agents to capture videos or `.webm` files for frontend-visible changes, while screenshot capture and `review-ui-screenshots` remain required.

Issue 93 is accepted when Campaign level starts enter gameplay with `paused: true`, `snapshot.status: "running"`, Campaign metadata present, no first-tick spawn advancement, and normal resume behavior through the existing Pause/Resume button. Normal New Game start should still begin running immediately.

Issue 94 is accepted when an editor erase that would break the route reports a validation notice, leaves the previous valid draft active, does not poison subsequent valid editor actions, and still allows `Start Game` from the editor once the visible draft is playable.

Plan acceptance requires no unexplained 2-point or larger drop in coverage headline metrics, `npm run coverage:check` passing, `npm run validate` passing, screenshot review showing no blocking visual regressions, `git diff --check` passing, line-count review recorded, three issue commits on the branch, and one draft PR opened with all three commits.


## Idempotence and Recovery

The documentation changes are safe to reapply by searching the current process docs for `video`, `videos`, and `webm`. If a historical completed plan still mentions video evidence, leave it alone unless it is clearly future-facing guidance.

The Campaign pause fix is reversible by restoring `paused = false` in `launchCampaignLevel`, but that would reintroduce issue 93. If focused tests fail because normal New Game behavior changes, keep the pause change scoped to `launchCampaignLevel` only.

The editor rollback fix should commit candidate drafts only after validation succeeds. If a validation message is too broad, keep the rollback behavior and adjust only frontend copy through existing formatting helpers. Do not bypass backend authored-map validation or mutate snapshots directly.

If browser capture fails, record the blocker in `Surprises & Discoveries` and keep code validation moving, but do not mark the frontend-visible work complete without either screenshot artifacts or a concrete documented tooling blocker.


## Artifacts and Notes

- Baseline coverage: `npm run coverage` at 2026-05-10T01:30Z passed 17 files and 185 tests. Headline coverage was statements 95.44%, branches 90.62%, functions 98.71%, lines 95.32%.
- Baseline screenshots captured:
  - `plans/33-campaign-editor-qol-fixes/screenshots/before-campaign-start-desktop.png`
  - `plans/33-campaign-editor-qol-fixes/screenshots/before-campaign-start-narrow.png`
  - `plans/33-campaign-editor-qol-fixes/screenshots/before-campaign-start-mobile.png`
  - `plans/33-campaign-editor-qol-fixes/screenshots/before-editor-invalid-erase-desktop.png`
- Issue 91 process-doc verification: `rg -n "video|webm|videos" AGENTS.md PLANS.md README.md CODESTYLE.md .agents/skills/review-ui-screenshots/SKILL.md PRODUCT.md ARCHITECTURE.md DESIGN.md ROADMAP.md` returned no matches.
- Documentation whitespace check: `git diff --check` passed after the issue 91 edits.
- Issue 93 focused test: `npm run test:unit -- tests/frontendGameApp.test.ts` passed 1 test file and 13 tests after adding paused Campaign start coverage.
- Issue 94 focused test: `npm run test:unit -- tests/frontendGameApp.test.ts tests/frontendHelpers.test.ts tests/setupHub.test.ts` passed 3 test files and 30 tests after adding invalid-erase rollback and visible editor validation coverage.
- After screenshot paths:
  - `plans/33-campaign-editor-qol-fixes/screenshots/after-campaign-paused-start-desktop.png`
  - `plans/33-campaign-editor-qol-fixes/screenshots/after-campaign-paused-start-narrow.png`
  - `plans/33-campaign-editor-qol-fixes/screenshots/after-campaign-paused-start-mobile.png`
  - `plans/33-campaign-editor-qol-fixes/screenshots/after-editor-invalid-erase-recovery-desktop.png`
- Screenshot UX review: `plans/33-campaign-editor-qol-fixes/screenshot-ux-review.md` found no blocking regressions after adding visible editor validation text.
- Final coverage: `npm run coverage` passed 17 test files and 186 tests with statements 95.45%, branches 90.59%, functions 98.71%, lines 95.33%.
- Coverage gate: `npm run coverage:check` passed with `src/frontend` at lines 95.31%, functions 98.56%, branches 90.03%; `src/backend` at lines 95.35%, functions 99.06%, branches 91.56%; aggregate `src` at lines 95.33%, functions 98.71%, branches 90.59%.
- Full validation: `npm run validate` passed typecheck, 17 Vitest files / 186 tests, 12 tooling tests, 7 Playwright tests, package build, and frontend build.
- Final line-count review: `src/frontend/gameApp.ts` 594, `src/frontend/setupController.ts` 597, `src/frontend/setupHub.ts` 442, `tests/frontendGameApp.test.ts` 723, `tests/setupHub.test.ts` 329. Test file length is exempt. Recommend a future approved split for the two near-limit frontend source files; do not include that refactor in this PR.
- Final whitespace/doc check: `git diff --check` passed.
- Draft PR: https://github.com/xklob/EDHB/pull/96


## Interfaces and Dependencies

- `FrontendGameApp.launchCampaignLevel(levelId: string): void` remains the Campaign launch coordinator. It should keep using `RunController`, `CampaignController`, and `enqueueAndStep`.
- `RunController.applyQueuedCommands()` is the correct dependency for applying `startRun` while paused because it drains commands and refreshes snapshots without advancing waves, enemies, cooldowns, projectiles, or effects.
- `SetupController.applyEditorTool(coord: HexCoord): SetupActionResult` remains the editor mutation boundary. It should keep using `applyEditorToolToDraft` for pure transforms and `validateAuthoredMapDefinition` for authoritative map validity.
- `review-ui-screenshots` remains the required visual inspection skill after screenshots are captured.


## Revision Notes

- 2026-05-10: Initial plan created for GitHub issues 91, 93, and 94 after issue and code inspection.
- 2026-05-10: Updated with final validation evidence, screenshot review, coverage comparison, and line-count recommendation before PR publication.
