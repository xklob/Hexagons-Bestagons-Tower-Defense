# Enable Campaign Map Editing

This ExecPlan is a living document. Keep `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` current as work proceeds.

This plan follows `PLANS.md` from the repository root. It is self-contained so a novice can restart from this file alone.

Save this file at `plans/32-campaign-map-editing.md` using the next available two-digit prefix.


## Purpose / Big Picture

Issue #90 asks for the existing map editor to edit inbuilt maps, specifically the twenty Campaign level maps. Today the browser frontend can load and play Campaign maps from `assets/campaign-levels/`, and the editor can edit a separate authored-map draft, copy JSON, import JSON, and save/delete project-authored maps under `assets/authored-maps/` through the local Vite dev server. The missing user-visible capability is a direct path from a Campaign level card to the editor, plus a safe persistence path for edited Campaign map JSON.

The intended result is: from the Campaign level-select screen, a contributor can choose a Campaign level's map for editing, the setup hub switches to the existing editor with that level's board loaded, and local development can save the edited map back to the matching Campaign level JSON file after validation. Static builds remain read-only. Gameplay still starts Campaign runs through `CampaignController` and the public backend factories, not by mutating simulation state from the UI.


## Progress

- [x] (2026-05-10 00:06Z) Issue #90 read through GitHub REST API. It is open, labeled `feature request` and `QoL`, and has no clarifying comments. Body: "We should be able to used the map editor to edit inbuilt maps, like the 20 campaign levels."
- [x] (2026-05-10 00:10Z) Root planning and control documents reviewed: `PLANS.md`, `PRODUCT.md`, `ROADMAP.md`, `DESIGN.md`, `ARCHITECTURE.md`, `CODESTYLE.md`, `README.md`, and `AGENTS.md`.
- [x] (2026-05-10 00:16Z) Relevant code paths inspected: `src/frontend/campaignClient.ts`, `src/frontend/campaignController.ts`, `src/frontend/campaignLevelSelect.ts`, `src/frontend/setupController.ts`, `src/frontend/setupHub.ts`, `src/frontend/setupAppActions.ts`, `src/frontend/gameApp.ts`, `src/frontend/editorDraft.ts`, `vite.config.ts`, and `dev/projectAuthoredMapFiles.ts`.
- [x] (2026-05-10 00:22Z) Initial milestone set drafted with the main persistence decision called out for approval.
- [x] (2026-05-10 00:13Z) User approved the default milestone set and default decisions: true local-dev Campaign map overwrite, editing any loaded Campaign level, and no Stitch mockups.
- [x] (2026-05-10 00:14Z) Baseline `npm run coverage` captured before implementation edits: statements 95.38%, branches 90.68%, functions 98.51%, lines 95.30%.
- [x] (2026-05-10 00:18Z) Baseline Campaign/editor screenshots and workflow video captured before implementation edits.
- [x] (2026-05-10 00:44Z) Implementation completed across local-dev file API, frontend state, Campaign UI, tests, and durable docs.
- [x] (2026-05-10 00:48Z) Focused validation passed: `npm run test:unit -- tests/campaignLevelMapFiles.test.ts tests/campaign.test.ts tests/campaignLevelSelect.test.ts tests/setupHub.test.ts tests/frontendGameApp.test.ts tests/frontendCoverage.test.ts`, `npm run typecheck`, and `npm run test:e2e -- tests/e2e/frontend-workflows.spec.ts`.
- [x] (2026-05-10 01:02Z) Final coverage comparison, `npm run coverage:check`, `npm run validate`, browser evidence, screenshot review, line-count review, and retrospective completed.


## Surprises & Discoveries

- Observation: `gh issue view 90 --comments` failed because GitHub's GraphQL issue query still requested deprecated classic project fields. The issue was read successfully with the REST API instead.
  Evidence: `gh api repos/xklob/EDHB/issues/90` returned the issue title, labels, URL, and body, and `gh api repos/xklob/EDHB/issues/90/comments` returned an empty list.

- Observation: Campaign maps are not part of the project-authored map catalog. They are loaded through `CampaignClient` from `/campaign-levels/index.json` plus the fixed `level-NN.json` files, then stored in `CampaignController` with preview snapshots for level cards.
  Evidence: `src/frontend/campaignClient.ts` defines `CAMPAIGN_LEVELS_INDEX_URL = "/campaign-levels/index.json"` and validates each map against compiled `CAMPAIGN_LEVELS`; `src/frontend/campaignController.ts` stores loaded levels and previews.

- Observation: The existing editor draft is initialized from the first project-authored map or a fallback map, not from the selected Campaign level. `SetupController` has no public method yet for replacing the editor draft from an arbitrary authored-map definition.
  Evidence: `src/frontend/setupController.ts` initializes `editorDraft = createEditableMapDraft(createFallbackAuthoredMap())` and later replaces it only when the project-authored catalog loads or editor tools mutate the draft.

- Observation: The existing local-dev write API is intentionally scoped to `assets/authored-maps/`. Reusing its pattern for Campaign maps is cleaner than adding a production persistence layer, but it must target `assets/campaign-levels/` and preserve compiled Campaign metadata.
  Evidence: `vite.config.ts` mounts a private `__edhb` API for project-authored map writes; `dev/projectAuthoredMapFiles.ts` writes files only under `assets/authored-maps/`.

- Observation: `gameApp.ts` and `setupController.ts` stayed under the 600-line non-test TypeScript threshold after the first implementation pass, but both are now close enough to make future feature work harder to keep contained.
  Evidence: Current counts are `src/frontend/gameApp.ts` 591 lines and `src/frontend/setupController.ts` 585 lines.

- Observation: Screenshot review found that the Campaign-sourced editor initially left the red `Delete` action enabled, which could be read as deleting the active Campaign map even though the Campaign save path is a separate operation.
  Evidence: `plans/32-campaign-map-editing/screenshots/after-desktop-editor-campaign-source.png` was recaptured after `src/frontend/setupHub.ts` disabled Delete for Campaign-sourced editor drafts.


## Decision Log

- Decision: This turn stops after writing the ExecPlan draft and does not implement code.
  Rationale: The user asked to read the issue and begin writing an ExecPlan. `PLANS.md` requires milestone approval before continuing into detailed implementation steps or code changes for a newly authored ExecPlan.
  Date/Author: 2026-05-10 / Codex

- Decision: The implementation will support true local-dev Campaign map editing by saving validated edits back to `assets/campaign-levels/level-NN.json`, while static builds remain read-only.
  Rationale: Issue #90 says "edit inbuilt maps" and names Campaign levels. Copying a Campaign level into `assets/authored-maps/` would be useful but would not actually edit the built-in Campaign map that Campaign play uses.
  Date/Author: 2026-05-10 / Codex, approved by user

- Decision: Any loaded Campaign level can be opened for editing, including locked levels. Starting locked levels remains disabled.
  Rationale: This is a contributor authoring workflow, and requiring progression unlocks would block editing later level content.
  Date/Author: 2026-05-10 / Codex, approved by user

- Decision: Do not run the Stitch mockup workflow for the default approach.
  Rationale: The UI direction is not a new visual language or major layout redesign. The default plan extends existing Campaign level cards and the existing editor utility controls. If the user wants a redesigned Campaign content-management surface instead, this plan should be revised to add `.agents/skills/ui-mockups/SKILL.md` before implementation.
  Date/Author: 2026-05-10 / Codex, approved by user

- Decision: Disable the editor `Delete` action when the active editor draft came from a Campaign map.
  Rationale: Save Campaign is the only direct Campaign-map file operation in this feature. Leaving Delete enabled in that context created a misleading destructive affordance, while disabling it preserves project-authored delete behavior elsewhere.
  Date/Author: 2026-05-10 / Codex


## Outcomes & Retrospective

Implemented and validated. Contributors can open Campaign level select, use separate `Start` and `Edit Map` actions, edit any loaded Campaign map including locked levels, and save Campaign-sourced editor drafts through the local Vite dev-server API when available. The implementation keeps static builds read-only, derives Campaign save targets from compiled Campaign metadata, and validates authored-map JSON before writes.

Baseline evidence:

- `npm run coverage`: 15 test files passed, 175 tests passed. Headline coverage: statements 95.38%, branches 90.68%, functions 98.51%, lines 95.30%.
- Browser screenshots:
  - `plans/32-campaign-map-editing/screenshots/before-desktop-campaign.png`
  - `plans/32-campaign-map-editing/screenshots/before-narrow-campaign.png`
  - `plans/32-campaign-map-editing/screenshots/before-mobile-campaign.png`
  - `plans/32-campaign-map-editing/screenshots/before-desktop-editor.png`
- Browser video:
  - `plans/32-campaign-map-editing/videos/before-campaign-editor-workflow.webm`

Implementation summary:

- Added `src/campaignLevelMapRoutes.ts`, `dev/campaignLevelMapFiles.ts`, and Vite dev-server handling for a narrow local-only Campaign map save API.
- Extended `CampaignClient`, `CampaignController`, `SetupController`, `SetupHub`, `CampaignLevelSelect`, and `FrontendGameApp` so Campaign cards have separate Start/Edit Map actions, Campaign maps can be loaded into the existing editor, and Campaign-sourced drafts can be saved when the local-dev API is available.
- Added `src/frontend/campaignMapEditorActions.ts` to keep Campaign editor orchestration out of `gameApp.ts`.
- Updated `README.md`, `PRODUCT.md`, `ROADMAP.md`, and `ARCHITECTURE.md` for the current Campaign map authoring workflow and new module ownership.

Focused validation:

- `npm run test:unit -- tests/campaignLevelMapFiles.test.ts tests/campaign.test.ts tests/campaignLevelSelect.test.ts tests/setupHub.test.ts tests/frontendGameApp.test.ts tests/frontendCoverage.test.ts`: 6 test files passed, 51 tests passed.
- `npm run typecheck`: passed.
- `npm run test:e2e -- tests/e2e/frontend-workflows.spec.ts`: 7 tests passed.

Final validation:

- Final `npm run coverage`: 17 test files passed, 185 tests passed. Headline coverage: statements 95.44%, branches 90.62%, functions 98.71%, lines 95.32%.
- Coverage comparison from baseline: statements +0.06 percentage points, branches -0.06 percentage points, functions +0.20 percentage points, lines +0.02 percentage points. No headline metric dropped by 2 percentage points or more, and no changed area needed added tests after the final pass.
- `npm run coverage:check`: passed. Frontend gates: lines 95.30%, functions 98.56%, branches 90.08%. Backend gates: lines 95.35%, functions 99.06%, branches 91.56%. Aggregate `src`: lines 95.32%, functions 98.71%, branches 90.62%.
- `npm run validate`: passed: typecheck, unit tests, tooling tests, Playwright workflow tests, package build, and frontend build.
- `git diff --check`: passed.

After browser evidence:

- `plans/32-campaign-map-editing/screenshots/after-desktop-campaign-edit-action.png`
- `plans/32-campaign-map-editing/screenshots/after-narrow-campaign-edit-action.png`
- `plans/32-campaign-map-editing/screenshots/after-mobile-campaign-edit-action.png`
- `plans/32-campaign-map-editing/screenshots/after-desktop-editor-campaign-source.png`
- `plans/32-campaign-map-editing/videos/after-campaign-editor-save-workflow.webm`

Screenshot UX review:

- Review note: `plans/32-campaign-map-editing/screenshot-ux-review.md`.
- Finding fixed during review: disabled `Delete` for Campaign-sourced editor drafts so the editor no longer presents an ambiguous destructive action while showing `Save Campaign`.
- Remaining screenshot findings: none blocking in the reviewed desktop, narrow, mobile, and Campaign editor screenshots.

Final line-count review:

- `src/campaignLevelMapRoutes.ts`: 17 lines.
- `dev/campaignLevelMapFiles.ts`: 78 lines.
- `src/frontend/campaignClient.ts`: 214 lines.
- `src/frontend/campaignController.ts`: 202 lines.
- `src/frontend/campaignLevelSelect.ts`: 65 lines.
- `src/frontend/commandShellState.ts`: 321 lines.
- `src/frontend/gameApp.ts`: 591 lines.
- `src/frontend/setupAppActions.ts`: 96 lines.
- `src/frontend/setupController.ts`: 585 lines.
- `src/frontend/setupHub.ts`: 441 lines.
- `src/frontend/styles/campaign.css`: 182 lines.
- `src/frontend/types.ts`: 256 lines.
- `vite.config.ts`: 210 lines.
- No changed non-test source file exceeds the configured 600-line TypeScript/JavaScript threshold or 2000-line CSS threshold. `gameApp.ts` and `setupController.ts` are near the 600-line threshold; future setup/Campaign work should extract more coordinator or setup-controller responsibilities before adding another substantial feature slice.


## Context and Orientation

EDHB is a TypeScript 2D hex tower-defense prototype. The backend simulation is authoritative. Frontend code submits public commands and reads snapshots; it must not own gameplay rules. For this feature, the important boundary is that Campaign map editing changes JSON content files before a run starts. It does not add new simulation commands, mutate `GameState` directly, or change `RunController` behavior.

Important terms:

- An authored map is a JSON-friendly `AuthoredMapDefinition` with `id`, `label`, `entrance`, `goal`, and present tile coordinates. Missing tiles are walls; present tiles are walkable unless occupied by a tower; present tiles can be marked `buildable: false`.
- A Campaign level is compiled metadata from `src/backend/game/campaign.ts` plus a checked-in map file under `assets/campaign-levels/`.
- The editor draft is the mutable browser-side authored-map definition that editor tools change before the draft is validated into a preview or saved.
- Local-dev write API means a private Vite dev-server route under `__edhb` that writes checked-in JSON files on the developer machine. Static frontend builds can read committed JSON assets but cannot write files.

Relevant durable-doc constraints:

- `PRODUCT.md` says the browser setup hub currently exposes Campaign level select, generated setup, authored map selection, and a custom map editor with local-dev project save/delete. If Campaign map editing ships, `PRODUCT.md` and `README.md` should describe it as current behavior.
- `ROADMAP.md` names replacing copied Campaign placeholder maps with intentionally authored layouts as a near-term priority. This feature supports that direction without claiming a production content pipeline.
- `DESIGN.md` says Campaign level cards are a durable repeated-card use case, locked cards should remain visible and disabled for play, and the UI should remain tactical and readable rather than becoming a content-management dashboard. This plan should keep edit affordances compact and visually subordinate to the primary Campaign play flow.
- `ARCHITECTURE.md` says `CampaignClient` loads Campaign level maps, `CampaignController` owns Campaign loading and progress, `SetupController` owns editor/setup state, and `vite.config.ts` owns the local authored-map write API. If a Campaign map write path is added, `ARCHITECTURE.md` should capture the new dev helper and route boundary.
- `CODESTYLE.md` requires file headers, symbol comments, small modules with clear ownership, public boundary types, no copied gameplay constants in frontend code, and a final line-count review for code-changing ExecPlans.
- `PLANS.md` requires baseline and final `npm run coverage`, frontend before/after browser evidence, `review-ui-screenshots`, final line-count review, and milestone approval before detailed implementation work.

Relevant current files:

- `assets/campaign-levels/index.json` lists the twenty Campaign map files. Each entry mirrors compiled `CAMPAIGN_LEVELS` metadata.
- `assets/campaign-levels/level-01.json` through `level-20.json` are valid authored map definitions whose ids and labels match the Campaign level metadata.
- `src/frontend/campaignClient.ts` loads and validates Campaign map assets in the browser.
- `src/frontend/campaignController.ts` stores loaded Campaign maps, level-card previews, localStorage progress, and Campaign run creation.
- `src/frontend/campaignLevelSelect.ts` renders each Campaign level as one large button. That shape will likely need to change because a card needs both `Start` and `Edit Map` actions, and nested buttons are invalid HTML.
- `src/frontend/setupController.ts` owns generated/authored/edit setup mode, the editor draft, project/session authored maps, and project map save/delete.
- `src/frontend/setupHub.ts` renders the editor panel and the shared utility buttons: Copy JSON, Import JSON, Save Project, and Delete.
- `src/frontend/gameApp.ts` wires setup hub callbacks to `SetupController` and `CampaignController`.
- `vite.config.ts` mounts the current local-only project-authored map write API.
- `dev/projectAuthoredMapFiles.ts` is a useful pattern for safe file writes, validation, temporary-directory tests, and route-specific errors.

Current line-count observations:

- `src/frontend/gameApp.ts` is 591 lines, close to the 600-line non-test threshold.
- `src/frontend/setupController.ts` is 585 lines, close to the 600-line non-test threshold.
- `src/frontend/setupHub.ts` is 441 lines.

The implementation kept the main new workflow in `src/frontend/campaignMapEditorActions.ts`, but the two near-threshold files should be treated as extraction candidates before future frontend setup work.


## Milestone Approval

Before detailed implementation planning or code changes, approve or revise this milestone set and the product direction below.

Need-to-know decisions:

1. Persistence behavior for edited Campaign maps.
   Recommended default: edit a Campaign level in the existing editor and, when running under `npm run dev`, save the result back to the matching `assets/campaign-levels/level-NN.json`. Static builds keep the edit/copy workflow read-only or disable save.
   Alternative: copy Campaign maps into `assets/authored-maps/` only. This is less risky but does not modify the Campaign level that Campaign play uses.
   Alternative: support both "Save Campaign" and "Save Project Copy" from the editor. This is more flexible but adds more UI and test surface.

2. Which Campaign levels can be edited.
   Recommended default: allow editing any loaded Campaign level, including locked levels, because this is a contributor authoring workflow. Keep `Start` disabled for locked levels.
   Alternative: only unlocked levels can be edited. This matches player progression but blocks authoring later levels.

3. UI mockups.
   Recommended default: skip Stitch mockups and use existing Campaign card, setup panel, and editor utility patterns. Add mockups only if the user wants a larger Campaign content-editing redesign.
   Alternative: run `.agents/skills/ui-mockups/SKILL.md` and create selectable options before implementation.

The user approved the default milestone set and the recommended defaults on 2026-05-10 at 00:13Z. Implementation may proceed from these defaults when the user asks to implement the plan.


## Milestones

Milestone 1: Approval, baseline coverage, and baseline browser evidence.

After the user approves the milestone set, run `npm run coverage` before implementation edits and record headline line, function, branch, and statement percentages here. Start the unchanged browser app with `npm run dev`, use `agent-browser` to capture the existing Campaign level-select and Map Editor surfaces across desktop, narrow/tablet, and mobile viewports, and record a short before video that opens Campaign, returns, opens Map Editor, and shows the current editor draft behavior. Save artifacts under `plans/32-campaign-map-editing/screenshots/` and `plans/32-campaign-map-editing/videos/`. Acceptance: the plan names the baseline coverage percentages and exact artifact paths before code changes begin.

Milestone 2: Local-dev Campaign map file boundary.

Add a focused local-dev helper for saving Campaign map JSON under `assets/campaign-levels/` without broadening the existing project-authored map helper. The helper should validate that the requested level id exists in `CAMPAIGN_LEVELS`, force or verify the saved map's `id` and `label` match the compiled Campaign metadata, validate the authored-map shape through existing backend helpers, and write only the matching `level-NN.json` file. Add route constants and Vite dev-server handling, likely under a private route such as `/__edhb/campaign-levels/:levelId`, plus focused unit tests using temporary directories. Acceptance: tests prove valid saves, bad level ids, invalid maps, and metadata mismatches are handled deterministically without touching real assets.

Milestone 3: Frontend state and controller plumbing.

Expose enough Campaign level data for editing without making setup code import Campaign internals. Add `CampaignController` methods for returning a level's map for editing and updating the loaded runtime map plus preview after a successful save. Add `SetupController` support for loading an external authored map into the editor draft, tracking that the draft came from a Campaign level, and saving the current editor draft to the Campaign dev API when available. Keep project-authored save/delete behavior unchanged. Acceptance: unit tests show that choosing a Campaign level loads its map into edit mode, editor changes rebuild the preview, save calls the Campaign map client, and the Campaign level preview updates after save.

Milestone 4: Campaign level-select and editor UI.

Change Campaign level cards from single start buttons into accessible cards with separate `Start` and `Edit Map` controls. Keep locked levels visible; if defaults are approved, keep their `Start` controls disabled while allowing `Edit Map`. Add setup-hub callback wiring from `Edit Map` to `FrontendGameApp`, and extend the editor panel to show the current editor source and a `Save Campaign` control when the draft came from a Campaign level. Keep Copy JSON and existing project save behavior available according to the approved direction. Acceptance: DOM tests and Playwright tests drive visible buttons, not test-bridge mutations, and prove a Campaign map can be opened in the editor from the level-select UI.

Milestone 5: Durable docs, behavior tests, and validation.

Update `PRODUCT.md`, `README.md`, and `ARCHITECTURE.md` for the new current behavior and module ownership. Update `ROADMAP.md` only if the final wording changes the status of Campaign map authoring priorities. Add or update Vitest tests for Campaign clients/controllers, setup controller, setup hub routes, `FrontendGameApp`, and the dev helper. Add or update Playwright workflow coverage for opening a Campaign map in the editor and exercising at least one visible editor interaction. Acceptance: targeted tests pass before the full validation pass.

Milestone 6: Final evidence, screenshot review, line-count review, and completion.

Run final `npm run coverage`, compare headline metrics with the baseline, and add tests if coverage drops significantly. Run `npm run coverage:check`, `npm run validate`, and `git diff --check`. Capture after screenshots and video at the same desktop, narrow/tablet, and mobile interaction points as baseline. Use `review-ui-screenshots` to inspect the before/after artifacts for spacing, clipping, disabled states, card actions, editor controls, notices, and responsive layout. Count changed hand-written source files, record any over-limit or near-limit findings, and ask for explicit approval before any extra refactor. Acceptance: the plan includes coverage comparison, commands and outcomes, artifact paths, screenshot-review notes, line-count review, docs consistency notes, and the user-visible behavior is observable.


## Plan of Work

This section is intentionally preliminary until the user approves the milestones. The likely implementation shape is:

- Add a Campaign map dev-client boundary near the existing project-map client pattern. Candidate files: a new `src/campaignLevelMapRoutes.ts`, a new `dev/campaignLevelMapFiles.ts`, and a focused browser client or extension near `src/frontend/campaignClient.ts`.
- Extend `vite.config.ts` with a second local-only API route for Campaign map saves. Keep the route narrow and level-id based so it cannot write arbitrary files.
- Extend `CampaignController` with read/update methods for Campaign level map editing. It should continue to be the only frontend owner of loaded Campaign level data and progress.
- Extend `SetupController` with methods to load an authored map into the editor draft with source metadata and to save the current editor draft back through the Campaign map client when the source is a Campaign level.
- Extend `SetupAppActions` and `FrontendGameApp` with a thin action bridge, minimizing new logic in `gameApp.ts` because that file is close to the 600-line guidance threshold.
- Refactor `src/frontend/campaignLevelSelect.ts` cards so they can hold separate Start and Edit controls without invalid nested buttons.
- Extend `src/frontend/setupHub.ts` and `src/frontend/types.ts` so the editor panel can display editor source context and show the approved save controls.
- Update CSS under `src/frontend/styles/` if required for compact Campaign card action rows and editor utility grouping.
- Update tests in `tests/campaign.test.ts`, `tests/setupHub.test.ts`, `tests/frontendGameApp.test.ts`, `tests/frontendCoverage.test.ts`, `tests/e2e/frontend-workflows.spec.ts`, and add a new focused dev-helper test if a new file helper is introduced.
- Update durable docs: at minimum `README.md`, `PRODUCT.md`, and `ARCHITECTURE.md`; update `ROADMAP.md` if the Campaign authoring priority wording needs to reflect the new local-dev edit workflow.


## Concrete Steps

After milestone approval:

1. Record baseline coverage:

       npm run coverage

2. Start the baseline browser app:

       npm run dev

3. Load current browser automation workflow before capture:

       agent-browser skills get core

4. Capture before artifacts with `agent-browser`:

       plans/32-campaign-map-editing/screenshots/before-desktop-campaign.png
       plans/32-campaign-map-editing/screenshots/before-narrow-campaign.png
       plans/32-campaign-map-editing/screenshots/before-mobile-campaign.png
       plans/32-campaign-map-editing/screenshots/before-desktop-editor.png
       plans/32-campaign-map-editing/videos/before-campaign-editor-workflow.webm

5. Implement milestone work in small commits or patch groups, updating this plan after each completed milestone.

6. Run focused checks as the code changes:

       npm run test:unit -- tests/campaign.test.ts tests/setupHub.test.ts tests/frontendGameApp.test.ts tests/frontendCoverage.test.ts
       npm run test:e2e -- tests/e2e/frontend-workflows.spec.ts

   Add new focused test files to this command when introduced.

7. Run final validation:

       npm run coverage
       npm run coverage:check
       npm run validate
       git diff --check

8. Capture after artifacts at matching viewports and states:

       plans/32-campaign-map-editing/screenshots/after-desktop-campaign-edit-action.png
       plans/32-campaign-map-editing/screenshots/after-narrow-campaign-edit-action.png
       plans/32-campaign-map-editing/screenshots/after-mobile-campaign-edit-action.png
       plans/32-campaign-map-editing/screenshots/after-desktop-editor-campaign-source.png
       plans/32-campaign-map-editing/videos/after-campaign-editor-save-workflow.webm

9. Run `review-ui-screenshots` against the before/after screenshots and record findings in this plan or a plan-scoped review note.

10. Run a final line-count review for changed hand-written source files and record results before marking the plan complete.


## Validation and Acceptance

The feature is accepted when a contributor running the browser frontend can:

- open Campaign level select;
- see each loaded level with a separate start affordance and edit affordance;
- open a Campaign level's map in the existing editor;
- use editor tools on that loaded map and see the preview update;
- copy edited Campaign map JSON;
- when running through `npm run dev`, save the edited map to the correct `assets/campaign-levels/level-NN.json` file with validated id and label;
- reload or return to Campaign and see the level preview reflect the saved map;
- start that Campaign level and observe that the Campaign run uses the edited map while still carrying correct Campaign metadata and wave content;
- use static/read-only builds without seeing a fake writable Campaign save path.

Automated acceptance requires:

- focused Vitest coverage for new dev file helpers, frontend clients/controllers, setup state, and DOM route changes;
- Playwright coverage that drives the visible Campaign edit workflow through DOM buttons and Pixi canvas clicks where appropriate;
- final `npm run coverage` with no unexplained significant drop from baseline;
- `npm run coverage:check` passes grouped 90 percent gates;
- `npm run validate` passes;
- `git diff --check` passes;
- after screenshots/videos captured and reviewed with `review-ui-screenshots`;
- durable docs updated when behavior or architecture changes;
- final line-count review recorded, with any recommended refactor paused for user approval.


## Idempotence and Recovery

Reading Campaign maps, opening a Campaign map in the editor, copying JSON, and rebuilding previews should be safe to repeat. Saving a Campaign map intentionally overwrites one checked-in JSON asset and must validate the level id before writing. If a save writes an unintended map during development, recover by restoring that specific `assets/campaign-levels/level-NN.json` file from git or from the before-work artifact if one is created. Do not use broad destructive git commands.

The local-dev Campaign save route should never accept arbitrary filenames or paths. It should derive the target file from compiled Campaign metadata and write only inside `assets/campaign-levels/`.

If baseline browser capture cannot be taken before implementation starts, record the reason in `Surprises & Discoveries` and use the earliest clean checkout or current `master` source as the comparison baseline when practical.


## Artifacts and Notes

Planned artifact directories:

- `plans/32-campaign-map-editing/screenshots/`
- `plans/32-campaign-map-editing/videos/`
- `plans/32-campaign-map-editing/screenshot-ux-review.md`, if a separate review note is useful

Baseline artifacts captured before source implementation edits:

- `plans/32-campaign-map-editing/screenshots/before-desktop-campaign.png`
- `plans/32-campaign-map-editing/screenshots/before-narrow-campaign.png`
- `plans/32-campaign-map-editing/screenshots/before-mobile-campaign.png`
- `plans/32-campaign-map-editing/screenshots/before-desktop-editor.png`
- `plans/32-campaign-map-editing/videos/before-campaign-editor-workflow.webm`

After artifacts captured after implementation:

- `plans/32-campaign-map-editing/screenshots/after-desktop-campaign-edit-action.png`
- `plans/32-campaign-map-editing/screenshots/after-narrow-campaign-edit-action.png`
- `plans/32-campaign-map-editing/screenshots/after-mobile-campaign-edit-action.png`
- `plans/32-campaign-map-editing/screenshots/after-desktop-editor-campaign-source.png`
- `plans/32-campaign-map-editing/videos/after-campaign-editor-save-workflow.webm`
- `plans/32-campaign-map-editing/screenshot-ux-review.md`

GitHub issue:

- `https://github.com/xklob/EDHB/issues/90`

Current relevant code-size observations:

- `src/frontend/gameApp.ts`: 591 lines
- `src/frontend/setupController.ts`: 585 lines
- `src/frontend/setupHub.ts`: 441 lines
- `src/frontend/campaignMapEditorActions.ts`: 73 lines


## Interfaces and Dependencies

Likely new or changed interfaces:

- A Campaign map route constant, for example:

      export const CAMPAIGN_LEVEL_MAPS_API_BASE = "/__edhb/campaign-levels";

- A dev helper that saves one Campaign level map by level id, with an injectable directory for tests:

      export async function saveCampaignLevelMap(
        levelId: string,
        definition: AuthoredMapDefinition,
        directory?: URL
      ): Promise<CampaignLevelMapSaveResult>;

- A browser client method that calls the local-dev API and parses failure responses without assuming static builds are writable.

- `CampaignController` methods that return a readonly Campaign level map for editing and update one level runtime map plus preview after a successful save.

- `SetupController` methods for loading an authored map into the editor draft with source metadata and saving the draft to the Campaign source when applicable.

- `SetupHubCallbacks` action for editing a Campaign level from a visible Campaign card.

Dependencies should remain the existing stack: TypeScript, Vite, Pixi, DOM helpers, Vitest, Playwright, and existing backend authored-map validation. Do not add a frontend framework, rendering stack, database, or production persistence layer.


## Revision Notes

- 2026-05-10: Initial issue #90 plan draft created.
- 2026-05-10: Recorded user approval of the default milestone set, Campaign map overwrite behavior, editing locked and unlocked Campaign levels, and skipping Stitch mockups.
- 2026-05-10: Recorded baseline coverage and browser evidence before source implementation edits.
- 2026-05-10: Recorded implementation, durable docs, focused unit/typecheck/e2e validation, and current file-size observations before final validation gates.
- 2026-05-10: Completed final coverage comparison, coverage gates, full validation, after browser evidence, screenshot UX review, line-count review, and outcomes.
