# Add UI Mockup Stitch Workflow

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan is maintained according to `PLANS.md`. Save this file at `plans/19-ui-mockup-stitch-workflow.md`; the sequence number appears only in the filename.

## Purpose / Big Picture

Issue `#51` asks EDHB to adopt the UI mockup skill and contributor guidance from `xklob/codex-repo-template` issue `#16` and PR `#17`. After this change, contributors planning substantial Pixi UI additions, UI refactors, major responsive layout changes, or design-direction choices can generate several Google Stitch mockup options before implementation, save those options under the active plan folder, present them to the user, and record the chosen direction before editing UI code.

This is a contributor-tooling and documentation change. It does not change runtime game behavior, the simulation contract, the Pixi HUD, or the local authored-map workflow. It must still ship with tests for the offline tooling and keep root control documents synchronized.

## Progress

- [x] 2026-05-06T06:09:39Z Issue `#51`, template issue `#16`, and template PR `#17` were inspected. The current EDHB checkout was verified clean on `master` at `origin/master`.
- [x] 2026-05-06T06:09:39Z The user accepted the default scope: port the current template PR approach now, omit `.agents/skills/project-bootstrap`, put Stitch tooling libraries in `devDependencies`, and validate offline only unless credentials are already present.
- [x] 2026-05-06T06:09:39Z Added the repo-local `ui-mockups` skill and interface metadata.
- [x] 2026-05-06T06:09:39Z Added Stitch mockup scripts and offline tests adapted to EDHB's npm workflow.
- [x] 2026-05-06T06:09:39Z Added package scripts, dev dependencies, `.env.example`, and local-secret ignores.
- [x] 2026-05-06T06:09:39Z Updated root control documents so they agree on when UI mockups are required and how mockup artifacts relate to screenshot evidence.
- [x] 2026-05-06T06:19:47Z Ran validation, audit, skill validation, syntax checks, diff hygiene, and the final hand-written non-test code-file line-count review.
- [x] 2026-05-06T06:21:33Z Published the completed changes as draft PR `#53`.

## Surprises & Discoveries

- Observation: EDHB does not currently have `.agents/skills/project-bootstrap`, although template PR `#17` updates that skill.
  Evidence: `find .agents -maxdepth 4 -type f` listed only `agent-browser`, `ask-questions-if-underspecified`, and `review-ui-screenshots`.
- Observation: Adding `@google/stitch-sdk@0.1.1` without an override introduces a moderate `ip-address` advisory through `@modelcontextprotocol/sdk`; adding `overrides.ip-address: ^10.2.0` makes `npm audit --omit=dev` clean in a temporary install check.
  Evidence: temporary install under `/tmp/edhb-stitch-install-check` reported three moderate advisories before the override and zero after the override.
- Observation: No Stitch credentials are present in this environment.
  Evidence: `env | rg '^STITCH_|^GOOGLE_CLOUD_PROJECT='` returned no values.
- Observation: The new offline tooling tests pass without Stitch credentials.
  Evidence: `npm run test:tooling` reported `tests 8`, `pass 8`, `fail 0`.
- Observation: Vitest attempted to collect the Node `.mjs` tooling test until the Vitest config was narrowed to TypeScript tests.
  Evidence: the first `npm run validate` attempt failed with `No test suite found in file /home/caleb/EDHB/tests/stitch-mockups.test.mjs`; `vitest.config.ts` now includes only `tests/**/*.test.ts`.
- Observation: After the user added credentials to local `.env`, live Stitch generation completed successfully and downloaded two option screenshots plus matching HTML files.
  Evidence: `npm run stitch:mockups -- --plan 19-ui-mockup-stitch-workflow --prompt-file plans/19-ui-mockup-stitch-workflow/mockups/live-smoke-feature-prompt.md --variants 2 --device DESKTOP --title "EDHB UI mockup workflow smoke test"` printed `Generated 2 Stitch mockup option(s).`
- Observation: PR review comment `4389662785` correctly identified that the quoted `tests/**/*.test.mjs` Node test target could be treated as a literal path on some Node versions even though it passed locally under Node 25.
  Evidence: `package.json` now uses the concrete path `node --test tests/stitch-mockups.test.mjs`.

## Decision Log

- Decision: Port the current template PR head instead of waiting for merge.
  Rationale: The user accepted the default recommendation after issue triage. The referenced PR already includes follow-up commits that address review findings around linked stylesheet copying and reference path preservation.
  Date/Author: 2026-05-06 / Codex.
- Decision: Omit `.agents/skills/project-bootstrap` from EDHB.
  Rationale: EDHB is no longer a raw template checkout and the skill is absent from the repository; reintroducing it would expand contributor workflow scope beyond issue `#51`.
  Date/Author: 2026-05-06 / Codex.
- Decision: Treat Stitch generation as contributor tooling and add its libraries as `devDependencies`.
  Rationale: The command is used by agents and contributors while planning UI work; it is not part of the runtime package or browser game.
  Date/Author: 2026-05-06 / Codex.
- Decision: Validate live generation only when credentials are available.
  Rationale: Live Stitch generation requires `STITCH_API_KEY` or `STITCH_ACCESS_TOKEN` with `GOOGLE_CLOUD_PROJECT`; no such credentials were configured during initial implementation, then the user added credentials and asked for a live smoke test.
  Date/Author: 2026-05-06 / Codex.

## Outcomes & Retrospective

The UI mockup workflow is implemented as contributor tooling. EDHB now has a repo-local `ui-mockups` skill, a Stitch-backed `npm run stitch:mockups` command, offline tests for the script behavior, credential documentation in `.env.example`, secret protection in `.gitignore`, synchronized root control-document guidance, and live Stitch smoke-test artifacts under `plans/19-ui-mockup-stitch-workflow/mockups/`. Runtime game behavior was not changed. The work was published as draft PR `#53`.

## Context and Orientation

EDHB is a TypeScript prototype for a 2D hex tower-defense game. Authoritative game rules live in `src/backend/`, the Pixi browser starter lives in `src/frontend/`, and substantial work is planned through numbered ExecPlans under `plans/`.

The existing UI validation workflow is post-implementation. The local `agent-browser` skill points agents to browser automation for screenshots and recordings. The local `review-ui-screenshots` skill inspects those captured artifacts after implementation for spacing, clipping, readability, state coverage, and responsive regressions. The new `ui-mockups` workflow is different: it happens before implementation when a UI change needs visual direction, creates candidate mockup options, waits for the user to choose or combine options, and records that decision in the active ExecPlan.

Root control documents are durable project truth. `PLANS.md` owns ExecPlan requirements, including numbered filenames, visual evidence, and code-file line-count reviews. `AGENTS.md` mirrors contributor instructions. `README.md` explains commands and layout. `PRODUCT.md` states current user-visible and contributor-visible capabilities. `ROADMAP.md` states intended direction. `DESIGN.md` defines the visual quality bar. `ARCHITECTURE.md` maps code boundaries and contributor tooling. `CODESTYLE.md` owns style, comments, tests, and line-count guidance.

The implementation adds a Node `.mjs` script because the Google Stitch SDK is an ESM package and the template implementation is already organized around small ESM helper modules. These script files are hand-written non-test code and must follow `CODESTYLE.md` header and function-comment expectations. The offline tests can be `.mjs` tests run with Node's built-in test runner because they test tool modules outside EDHB's TypeScript compilation boundary; they should be called from `npm test` or `npm run validate` so normal validation covers them.

## Plan of Work

First, add `.agents/skills/ui-mockups/SKILL.md` with precise trigger guidance for EDHB. The skill must say to create or continue an ExecPlan, read `DESIGN.md`, read the relevant UI files or screenshots, write a short feature prompt, run `npm run stitch:mockups` when credentials exist, inspect generated artifacts, present options to the user, stop for a selection, and record the selected direction before UI code is edited. Add `.agents/skills/ui-mockups/agents/openai.yaml` with matching UI metadata.

Second, add `scripts/stitch-mockups.mjs` and helper modules under `scripts/stitch-mockups/`. The script should parse safe plan stems such as `19-ui-mockup-stitch-workflow`, accept local reference images, HTML/CSS files, or folders, copy only supported reference artifacts into `plans/<plan-stem>/mockups/reference/`, preserve relative paths, extract CSS style signals, build a Stitch prompt, require credentials before networked generation, call `@google/stitch-sdk`, download option PNG/HTML artifacts, and write `index.md` plus `decision.md`.

Third, add offline tests under `tests/stitch-mockups.test.mjs`. The tests should validate argument parsing, path safety, HTML linked stylesheet copying, bundle relative path preservation, style extraction, prompt construction, and missing-credential failure without calling Stitch.

Fourth, update package metadata. Add `stitch:mockups` and a tooling test script. Add `@google/stitch-sdk`, `cheerio`, and `css-tree` to `devDependencies`. Add `overrides.ip-address: ^10.2.0` so the dependency tree avoids the known advisory in the temporary install check. Add `.env.example` documenting `STITCH_API_KEY`, `STITCH_ACCESS_TOKEN`, and `GOOGLE_CLOUD_PROJECT`, and update `.gitignore` so local `.env` files stay untracked while `.env.example` remains tracked.

Fifth, update root control documents. `AGENTS.md` and `PLANS.md` must describe when to use `ui-mockups`, where `plans/<plan-stem>/mockups/` artifacts live, and that mockups do not replace before/after screenshot evidence. `README.md` must document the new command and contributor workflow. `PRODUCT.md` must describe the current contributor-visible mockup capability. `ROADMAP.md` must mention pre-implementation UI direction selection as part of frontend polish workflow. `DESIGN.md` must state that substantial UI design-direction work should use mockups before implementation. `ARCHITECTURE.md` must map the new skill and scripts as contributor tooling. `CODESTYLE.md` must include future scripts in validation expectations without changing runtime style rules.

## Concrete Steps

From `/home/caleb/EDHB`, create the skill and scripts with file-scoped edits. Run:

    npm install --save-dev @google/stitch-sdk@^0.1.1 cheerio@^1.2.0 css-tree@^3.2.1

Then update `package.json` scripts and add the `ip-address` override if npm did not preserve it automatically.

Validate with:

    npm run test:tooling
    npm test
    npm run validate
    npm audit --omit=dev
    python3 /home/caleb/.codex/skills/.system/skill-creator/scripts/quick_validate.py .agents/skills/ui-mockups
    node --check scripts/stitch-mockups.mjs
    find scripts/stitch-mockups -type f -name '*.mjs' -print0 | xargs -0 -n1 node --check
    git diff --check

If Stitch credentials are present, also run a small live smoke command against this plan's prompt file and record the generated artifact paths. If credentials are absent, do not fake mockup artifacts; record the skipped live generation in this plan.

Run the code-file line-count review:

    { rg --files src dev scripts -g '*.ts' -g '*.tsx' -g '*.js' -g '*.jsx' -g '*.mjs' -g '*.css' -g '*.html'; printf '%s\n' index.html vite.config.ts vitest.config.ts; } | sort -u | xargs wc -l | sort -nr

Report any hand-written non-test code file over 600 lines, plus any changed non-test file close enough to the limit that maintainability is at risk. Do not implement extra splitting or dependency changes unless explicitly approved.

Finally, create a branch, commit, push, and open a draft PR for issue `#51`.

## Validation and Acceptance

The change is accepted when `.agents/skills/ui-mockups/SKILL.md` exists, `npm run stitch:mockups -- --help` explains usage, offline tests pass without Stitch credentials, `npm run validate` passes, `npm audit --omit=dev` reports zero vulnerabilities, skill validation passes, and the updated root docs all agree on the mockup workflow.

The user-visible contributor workflow should be: for a future substantial UI addition or refactor, an agent creates or continues an ExecPlan, invokes `ui-mockups`, writes a prompt, optionally supplies a local style reference, runs Stitch generation when credentials exist, saves options under `plans/<plan-stem>/mockups/`, presents the options, waits for selection, records the selected direction, then proceeds to implementation and the usual screenshot review.

Runtime game behavior is accepted as unchanged when `npm run validate` passes and no `src/backend/` or `src/frontend/` gameplay files are edited except if documentation references require no source changes.

## Idempotence and Recovery

The scripts should be safe to rerun for the same plan stem. Existing mockup files in `plans/<plan-stem>/mockups/` may be overwritten by a deliberate rerun, while reference copying should stay inside the plan-owned `mockups/reference/` folder. The script must reject unsafe plan stems and references that are not files or directories with supported artifacts.

If package installation introduces audit failures, keep the package files uncommitted until the dependency tree is corrected. If live Stitch generation fails due to credentials or service errors, keep offline validation complete and record the live failure in `Surprises & Discoveries` instead of blocking the repo from publishing the offline workflow.

## Artifacts and Notes

Relevant external references inspected during planning:

    EDHB issue: https://github.com/xklob/EDHB/issues/51
    Template issue: https://github.com/xklob/codex-repo-template/issues/16
    Template PR: https://github.com/xklob/codex-repo-template/pull/17
    EDHB implementation PR: https://github.com/xklob/EDHB/pull/53

Temporary install audit result:

    Without overrides.ip-address: three moderate advisories through ip-address.
    With overrides.ip-address: npm audit --omit=dev reported zero vulnerabilities.

Validation evidence:

    npm run test:tooling
    Result: tests 8, pass 8, fail 0.

    python3 /home/caleb/.codex/skills/.system/skill-creator/scripts/quick_validate.py .agents/skills/ui-mockups
    Result: Skill is valid!

    node --check scripts/stitch-mockups.mjs && find scripts/stitch-mockups -type f -name '*.mjs' -print0 | xargs -0 -n1 node --check
    Result: all script files passed syntax checks.

    npm audit --omit=dev
    Result: found 0 vulnerabilities.

    git diff --check
    Result: no whitespace errors.

    npm run validate
    Result: typecheck passed; Vitest reported 5 files and 84 tests passed; Node tooling tests reported 8 tests passed; package build and frontend build passed.

    npm run stitch:mockups -- --plan 19-ui-mockup-stitch-workflow --prompt-file plans/19-ui-mockup-stitch-workflow.md
    Result: failed clearly with "Missing STITCH_API_KEY, or STITCH_ACCESS_TOKEN plus GOOGLE_CLOUD_PROJECT, for Stitch generation".

    npm run stitch:mockups -- --plan 19-ui-mockup-stitch-workflow --prompt-file plans/19-ui-mockup-stitch-workflow/mockups/live-smoke-feature-prompt.md --variants 2 --device DESKTOP --title "EDHB UI mockup workflow smoke test"
    Result: Generated 2 Stitch mockup option(s). Review: plans/19-ui-mockup-stitch-workflow/mockups/index.md

Line-count review:

    No hand-written non-test code file exceeds 600 lines.
    Largest files: src/backend/game/types.ts at 567 lines, src/frontend/setupController.ts at 478 lines, src/frontend/gameApp.ts at 465 lines.
    Changed script files are well below the threshold: scripts/stitch-mockups/style.mjs at 298 lines, reference.mjs at 247 lines, args.mjs at 149 lines, stitch.mjs at 146 lines, workflow.mjs at 133 lines, prompt.mjs at 46 lines, and stitch-mockups.mjs at 31 lines.

Live Stitch generation:

    Succeeded after the user added credentials to local .env.
    Generated artifact paths:
    plans/19-ui-mockup-stitch-workflow/mockups/live-smoke-feature-prompt.md
    plans/19-ui-mockup-stitch-workflow/mockups/stitch-prompt.md
    plans/19-ui-mockup-stitch-workflow/mockups/reference-style.json
    plans/19-ui-mockup-stitch-workflow/mockups/reference-style.md
    plans/19-ui-mockup-stitch-workflow/mockups/index.md
    plans/19-ui-mockup-stitch-workflow/mockups/decision.md
    plans/19-ui-mockup-stitch-workflow/mockups/option-01.png
    plans/19-ui-mockup-stitch-workflow/mockups/option-01.html
    plans/19-ui-mockup-stitch-workflow/mockups/option-01-notes.md
    plans/19-ui-mockup-stitch-workflow/mockups/option-02.png
    plans/19-ui-mockup-stitch-workflow/mockups/option-02.html
    plans/19-ui-mockup-stitch-workflow/mockups/option-02-notes.md

## Interfaces and Dependencies

The command interface is:

    npm run stitch:mockups -- --plan <plan-stem> --prompt-file <prompt.md> [--reference <sample-path>] [--variants 1-5] [--device DESKTOP|MOBILE|TABLET|AGNOSTIC] [--model GEMINI_3_PRO|GEMINI_3_FLASH] [--project-id <id>] [--title <title>]

The credential interface is:

    STITCH_API_KEY
    STITCH_ACCESS_TOKEN
    GOOGLE_CLOUD_PROJECT

The new script modules are:

    scripts/stitch-mockups.mjs
    scripts/stitch-mockups/args.mjs
    scripts/stitch-mockups/prompt.mjs
    scripts/stitch-mockups/reference.mjs
    scripts/stitch-mockups/stitch.mjs
    scripts/stitch-mockups/style.mjs
    scripts/stitch-mockups/workflow.mjs

The new skill directory is:

    .agents/skills/ui-mockups/

The dependency additions are contributor tooling only:

    @google/stitch-sdk
    cheerio
    css-tree

Revision note, 2026-05-06: Initial plan created after the user accepted default scope and asked Codex to proceed through PR publication.

Revision note, 2026-05-06: Updated the plan after implementation and validation. Added the validation transcript summary, no-credential live-generation note, line-count review, and the Vitest collection discovery.

Revision note, 2026-05-06: Marked draft PR publication complete after opening EDHB PR #53.

Revision note, 2026-05-06: Added live Stitch smoke-test evidence after credentials were supplied locally. Recorded generated artifact paths and clarified that the mockup decision file is smoke-test evidence, not an implementation direction for this tooling change.

Revision note, 2026-05-06: Addressed PR review comment 4389662785 by replacing the quoted Node test glob with a concrete tooling test path.
