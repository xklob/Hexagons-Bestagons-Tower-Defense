# Codex Execution Plans (ExecPlans):

This document describes the requirements for an execution plan ("ExecPlan"), a design document that a coding agent can follow to deliver a working feature or system change. Treat the reader as a complete beginner to this repository: they have only the current working tree and the single ExecPlan file you provide. There is no memory of prior plans and no external context.

## How to use ExecPlans and PLANS.md

When authoring an executable specification (ExecPlan), follow PLANS.md _to the letter_. If it is not in your context, refresh your memory by reading the entire PLANS.md file. Be thorough in reading (and re-reading) source material to produce an accurate specification. When creating a spec, start from the skeleton and flesh it out as you do your research.

Write new ExecPlans to `plans/NN-plan_name.md` under the repository root, where `NN` is the next two-digit sequence number in the filename only, such as `plans/01-code-comments-pass.md`. Create the `plans/` directory if it does not already exist. Use a short, descriptive filename after the numeric prefix that reflects the work. Do not add the number to the plan title unless the title itself needs it.

If the repository contains root-level durable context documents such as `PRODUCT.md`, `ROADMAP.md`, `DESIGN.md`, `ARCHITECTURE.md`, `CODESTYLE.md`, or another `ALLCAPS.md` file with project-wide rules, read them before writing or implementing the ExecPlan whenever they are relevant to the change. Treat those files as inputs to the plan, not substitutes for it: copy the relevant constraints, terminology, and invariants into the ExecPlan in your own words so the plan remains self-contained.

When planning substantial UI additions, UI refactors, major responsive or layout changes, or any frontend presentation work where the user should choose among visual directions, use the repo-local `ui-mockups` skill at `.agents/skills/ui-mockups/SKILL.md` before implementation begins. Save generated mockup artifacts under `plans/<name-of-plan>/mockups/`, where `<name-of-plan>` is the ExecPlan filename without `.md`. If the user supplies a local reference image, HTML/CSS file, or Google Stitch export bundle, the default influence is style only: palette, typography, density, spacing, radius, shadows, and component feel, not copied layout or content unless the user explicitly asks for that. Record the chosen or hybrid mockup direction in the ExecPlan `Decision Log`, `Plan of Work`, and visual-evidence notes before editing UI code.

If an ExecPlan includes code changes, read `CODESTYLE.md` before writing implementation steps. The ExecPlan must restate the relevant formatting, file-size, naming, commenting, test coverage, and code-file documentation standards in its own words, including the strong preference for keeping hand-written non-test TypeScript, JavaScript, and similar source files below 600 lines, hand-written HTML and CSS files below 2000 lines, plus file-header, class/interface, function, and inline-comment expectations when source files are in scope. Test files may exceed 600 lines when that keeps related behavior coverage readable in one place. Its validation must include a review step for those standards in addition to runtime checks.

Every ExecPlan with code changes must include an explicit line-count review near the end of implementation, before the plan is called complete. The review should count lines for hand-written non-test code files and identify any non-test TypeScript, JavaScript, or similar source file over 600 lines, any hand-written HTML or CSS file over 2000 lines, plus any changed non-test file close enough to its threshold that the next related feature is likely to make it harder to understand. Test files may be counted for visibility, but they do not trigger the 600-line refactor recommendation by line count alone. If the review finds a problem, suggest a concrete response such as a refactor, file split, helper extraction, stylesheet split, or library addition. Do not implement that follow-up automatically. Ask the user for explicit approval first, then record the recommendation, approval or decline, and resulting outcome in the ExecPlan.

Every ExecPlan with code changes must include Vitest coverage comparison. Run `npm run coverage` before implementation, record the headline line, function, branch, and statement percentages in the ExecPlan, then rerun the same command near the end before calling the plan complete. The command measures TypeScript source covered by Vitest tests and writes detailed reports under `coverage/`; it does not replace Playwright workflow tests or visual evidence when browser behavior is in scope. If any headline metric drops by 2 percentage points or more without a clear reason, or if coverage drops meaningfully in the files or behavior changed by the plan, add or strengthen tests before marking the ExecPlan complete. Coverage-sensitive plans should also run `npm run coverage:check`, which enforces at least 90% line, function, and branch coverage for `src/frontend/**`, `src/backend/**`, and aggregate `src/**`. If a baseline cannot be captured because work already started or the command is blocked, record the limitation and reason in `Surprises & Discoveries` and treat the final coverage report as the new baseline for future plans.

If an ExecPlan includes frontend-visible work, rendered documentation, UI styling, or backend snapshot fields that can affect frontend layout or presentation, it must include visual evidence work. Use the local `agent-browser` skill for browser automation, screenshots, and videos, then use the local `review-ui-screenshots` skill for the deliberate screenshot inspection pass. The ExecPlan must include an explicit baseline milestone before any implementation edits: start the unchanged app, capture representative screenshots and video recordings of the current behavior, save them under the plan artifact directory, and record the exact file paths in `Progress` or `Artifacts and Notes`. If implementation has already started before baseline capture, use a clean checkout, detached worktree, or other reproducible pre-change source when practical; if that is impossible, record the limitation and reason in `Surprises & Discoveries` and `Decision Log` instead of silently omitting baseline evidence. After implementation, repeat the captures at the same interaction points and viewport sizes, including desktop, narrow desktop or tablet, and mobile. Save screenshots under a plan-specific artifact directory such as `plans/06-pixi-canvas-hud/screenshots/before-implementation-1.png` and `plans/06-pixi-canvas-hud/screenshots/after-implementation-1.png`. Save videos under a sibling `videos/` directory, using names such as `before-implementation-1.webm` and `after-implementation-1.webm`. The ExecPlan must compare the before and after artifacts through `review-ui-screenshots`, call out regressions, fixes, and quality-of-life follow-ups, and list both before and after artifact paths before the work is considered complete.

Pre-implementation mockups and post-implementation screenshots are separate evidence types. Mockups under `plans/<name-of-plan>/mockups/` help choose a visual direction before implementation. Screenshots and recordings under `plans/<name-of-plan>/screenshots/` and `plans/<name-of-plan>/videos/` prove the implemented UI after code changes. A plan that uses `ui-mockups` must still include the normal before/after screenshot and screenshot UX review steps when there is a runnable visual target.

If a change introduces a new root-level `ALLCAPS.md` file, that same change must classify it. Either it is a durable control document that future ExecPlans may need to consult, or it should be renamed to something less authoritative. When it is a durable control document, update `AGENTS.md` and this file in the same change if the new document changes how plans should be authored, implemented, or validated.

When implementing an executable specification (ExecPlan), do not prompt the user for vague "next steps"; simply proceed to the next milestone. Keep all sections up to date, add or split entries in the list at every stopping point to affirmatively state the progress made and next steps. Resolve ambiguities autonomously, and commit frequently. The line-count follow-up approval described above is an explicit exception: ask only for approval of the proposed refactor, split, or dependency addition, and do not implement that follow-up until the user approves it.

When discussing an executable specification (ExecPlan), record decisions in a log in the spec for posterity; it should be unambiguously clear why any change to the specification was made. ExecPlans are living documents, and it should always be possible to restart from _only_ the ExecPlan and no other work.

When sizing an ExecPlan, do not start from a standard number of milestones or `Progress` checkboxes. The plan structure must be proportional to the work. Small, narrow changes should stay compact. Larger projects should gain more milestones and more progress items as they add independent user-visible slices, subsystem boundaries, validation types, design decisions, migration steps, browser evidence, approval gates, or rollback risks. Do not pad a small plan to look substantial, and do not compress a complex plan into a familiar checklist length.

When researching a design with challenging requirements or significant unknowns, use milestones to implement proof of concepts, "toy implementations", etc., that allow validating whether the user's proposal is feasible. Read the source code of libraries by finding or acquiring them, research deeply, and include prototypes to guide a fuller implementation.

## Requirements

NON-NEGOTIABLE REQUIREMENTS:

* Every ExecPlan must be fully self-contained. Self-contained means that in its current form it contains all knowledge and instructions needed for a novice to succeed.
* Every ExecPlan is a living document. Contributors are required to revise it as progress is made, as discoveries occur, and as design decisions are finalized. Each revision must remain fully self-contained.
* Every ExecPlan must enable a complete novice to implement the feature end-to-end without prior knowledge of this repo.
* Every ExecPlan must produce a demonstrably working behavior, not merely code changes to "meet a definition".
* Every ExecPlan must define every term of art in plain language or do not use it.
* Every ExecPlan for substantial UI additions or refactors must state whether `.agents/skills/ui-mockups/SKILL.md` applies. If it applies, the plan must name the `plans/<name-of-plan>/mockups/` artifacts, the reference sample if one is used, and the selected mockup direction before implementation starts.

Purpose and intent come first. Begin by explaining, in a few sentences, why the work matters from a user's perspective: what someone can do after this change that they could not do before, and how to see it working. Then guide the reader through the exact steps to achieve that outcome, including what to edit, what to run, and what they should observe.

The agent executing your plan can list files, read files, search, run the project, and run tests. It does not know any prior context and cannot infer what you meant from earlier milestones. Repeat any assumption you rely on. Do not point to external blogs or docs; if knowledge is required, embed it in the plan itself in your own words. If an ExecPlan builds upon a prior ExecPlan and that file is checked in, incorporate it by reference. If it is not, you must include all relevant context from that plan.

If `PRODUCT.md` exists and the work affects current user-visible capabilities, workflows, scope boundaries, or important product limitations, the ExecPlan must say how `PRODUCT.md` will be updated and validated. If `ROADMAP.md` exists and the work affects product vision, intended audience, strategic priorities, planned capabilities, sequencing assumptions, or explicit non-priorities, the ExecPlan must say how `ROADMAP.md` will be updated and validated. If `DESIGN.md` exists and the work affects stable visual language, interaction language, layout principles, or reusable component styling, the ExecPlan must say how `DESIGN.md` will be updated and validated. If `ARCHITECTURE.md` exists and the work affects durable module boundaries, ownership, extension points, or architectural invariants, the ExecPlan must say how `ARCHITECTURE.md` will be updated and validated. If `CODESTYLE.md` exists and the work affects code style, file-size expectations, naming, comments, or code-file documentation standards, the ExecPlan must say how `CODESTYLE.md` will be updated and validated. Apply the same rule to any other root-level `ALLCAPS.md` file that defines durable project-wide constraints.

## Formatting

Format and envelope are simple and strict. Each ExecPlan must be one single fenced code block labeled as `md` that begins and ends with triple backticks. Do not nest additional triple-backtick code fences inside; when you need to show commands, transcripts, diffs, or code, present them as indented blocks within that single fence. Use indentation for clarity rather than code fences inside an ExecPlan to avoid prematurely closing the ExecPlan's code fence. Use two newlines after every heading, use # and ## and so on, and correct syntax for ordered and unordered lists.

When writing an ExecPlan to a Markdown (.md) file where the content of the file *is only* the single ExecPlan, you should omit the triple backticks. The default on-disk location for such files is `plans/NN-plan_name.md`, with the sequence number appearing only in the filename.

Write in plain prose. Prefer sentences over lists. Avoid checklists, tables, and long enumerations unless brevity would obscure meaning. Checklists are permitted only in the `Progress` section, where they are mandatory. Narrative sections must remain prose-first. The `Progress` checklist must reflect the actual handoff-worthy steps for this specific plan; its length is not fixed. Add items when complexity creates distinct states that a future contributor must understand, split items when part of a task is done and part remains, and remove or merge items that only exist to hit a habitual count.

## Guidelines

Self-containment and plain language are paramount. If you introduce a phrase that is not ordinary English ("daemon", "middleware", "RPC gateway", "filter graph"), define it immediately and remind the reader how it manifests in this repository (for example, by naming the files or commands where it appears). Do not say "as defined previously" or "according to the architecture doc." Include the needed explanation here, even if you repeat yourself. You may use `PRODUCT.md`, `ROADMAP.md`, `DESIGN.md`, `ARCHITECTURE.md`, `CODESTYLE.md`, and other relevant root-level `ALLCAPS.md` files as source material, but the ExecPlan must restate the relevant facts rather than making the reader switch documents.

Avoid common failure modes. Do not rely on undefined jargon. Do not describe "the letter of a feature" so narrowly that the resulting code compiles but does nothing meaningful. Do not outsource key decisions to the reader. When ambiguity exists, resolve it in the plan itself and explain why you chose that path. Err on the side of over-explaining user-visible effects and under-specifying incidental implementation details.

Anchor the plan with observable outcomes. State what the user can do after implementation, the commands to run, and the outputs they should see. Acceptance should be phrased as behavior a human can verify ("after starting the server, navigating to [http://localhost:8080/health](http://localhost:8080/health) returns HTTP 200 with body OK") rather than internal attributes ("added a HealthCheck struct"). If a change is internal, explain how its impact can still be demonstrated (for example, by running tests that fail before and pass after, and by showing a scenario that uses the new behavior).

Specify repository context explicitly. Name files with full repository-relative paths, name functions and modules precisely, and describe where new files should be created. If touching multiple areas, include a short orientation paragraph that explains how those parts fit together so a novice can navigate confidently. If `PRODUCT.md`, `ROADMAP.md`, `DESIGN.md`, `ARCHITECTURE.md`, `CODESTYLE.md`, or another root-level `ALLCAPS.md` file is relevant, name those files explicitly and summarize the parts of them that constrain the work. When running commands, show the working directory and exact command line. When outcomes depend on environment, state the assumptions and provide alternatives when reasonable.

Be idempotent and safe. Write the steps so they can be run multiple times without causing damage or drift. If a step can fail halfway, include how to retry or adapt. If a migration or destructive operation is necessary, spell out backups or safe fallbacks. Prefer additive, testable changes that can be validated as you go.

Validation is not optional. Include instructions to run tests, to start the system if applicable, and to observe it doing something useful. Describe comprehensive testing for any new features or capabilities. Include expected outputs and error messages so a novice can tell success from failure. Where possible, show how to prove that the change is effective beyond compilation (for example, through a small end-to-end scenario, a CLI invocation, or an HTTP request/response transcript). State the exact test commands appropriate to the project’s toolchain and how to interpret their results. For code-changing plans, validation must also include the coverage comparison and line-count review required by `CODESTYLE.md`, with any refactor, file split, or library recommendation presented to the user for approval rather than implemented silently.

For frontend-visible validation, include exact `agent-browser` commands or clearly described browser steps for screenshots and video recordings. The plan must separate baseline capture from after-implementation capture in the `Progress`, `Concrete Steps`, and `Validation and Acceptance` sections so the implementer can verify that before artifacts exist before editing the UI. Specify the viewport sizes, interaction states, and artifact paths to capture, and acceptance must require a `review-ui-screenshots` pass for spacing, overlap, clipping, readability, regressions, and small UX issues.

For substantial UI additions or refactors, add a pre-implementation mockup step before code edits when design direction is not already approved. Use `.agents/skills/ui-mockups/SKILL.md`, create a feature prompt, run `npm run stitch:mockups` when Stitch credentials are available, and save options under `plans/<name-of-plan>/mockups/`. The plan should say whether the user supplied a local reference image, HTML/CSS file, or Stitch export bundle, whether the sample is copied into `plans/<name-of-plan>/mockups/reference/`, and which option the user selected. If no Stitch credentials are available, record that live mockup generation was skipped instead of fabricating artifacts.

That inspection pass must apply the UX quality bar in `DESIGN.md`. It should explicitly review each screenshot region, including the board, command panels, setup controls, tower/action panels, targeting controls, notices, and responsive layouts. It should verify whether panels and controls feel intentionally composed, whether button groups are centered or aligned to a clear rail with adequate internal padding, whether repeated gaps follow a consistent rhythm, and whether the result would satisfy a professional product-design review rather than merely compiling or avoiding hard overlap.

Documentation changes that are part of the feature are also subject to validation. If the ExecPlan includes updates to `PRODUCT.md`, `ROADMAP.md`, `DESIGN.md`, `ARCHITECTURE.md`, `CODESTYLE.md`, or another in-scope root-level `ALLCAPS.md` file, specify what a reviewer should check to confirm those files match the implemented behavior and remain consistent with the code layout and user-visible result.

Capture evidence. When your steps produce terminal output, short diffs, or logs, include them inside the single fenced block as indented examples. Keep them concise and focused on what proves success. If you need to include a patch, prefer file-scoped diffs or small excerpts that a reader can recreate by following your instructions rather than pasting large blobs.

## Milestones

Milestones are narrative, not bureaucracy. Every ExecPlan must include milestones, and their number must be chosen from the work itself rather than from a template. Do not target ten milestones, avoid any other fixed count, and do not copy the shape of a previous plan unless the current work has the same scope and risk.

Start by identifying independently verifiable outcomes: discovery or design decisions, prototype spikes, baseline evidence, backend behavior, frontend behavior, authored content, docs, tests, visual validation, migration or cleanup, and release or rollback work. A narrow change may need only a short sequence. A complex project that crosses more subsystems, user workflows, evidence types, or uncertainty should have more milestones, because each milestone should give the next contributor a concrete point where they can run commands, inspect artifacts, and decide whether the plan is still on track.

Introduce each milestone with a brief paragraph that describes the scope, what will exist at the end of the milestone that did not exist before, the commands to run, and the acceptance you expect to observe. Keep it readable as a story: goal, work, result, proof. Progress and milestones are distinct: milestones tell the story, progress tracks granular work. Both must exist. Never abbreviate a milestone merely for the sake of brevity, do not leave out details that could be crucial to a future implementation.

Each milestone must be independently verifiable and incrementally implement the overall goal of the execution plan.

Split a milestone when it contains unrelated deliverables, spans different owners or modules that can be validated separately, hides a risky decision, or would leave too much ambiguous state for a future handoff. Combine adjacent milestones when neither one can be verified without the other or when the split only adds ceremony. Revisit the milestone structure whenever discoveries change the scope.

## Living plans and design decisions

* ExecPlans are living documents. As you make key design decisions, update the plan to record both the decision and the thinking behind it. Record all decisions in the `Decision Log` section.
* ExecPlans must contain and maintain a `Progress` section, a `Surprises & Discoveries` section, a `Decision Log`, and an `Outcomes & Retrospective` section. These are not optional.
* When you discover optimizer behavior, performance tradeoffs, unexpected bugs, or inverse/unapply semantics that shaped your approach, capture those observations in the `Surprises & Discoveries` section with short evidence snippets (test output is ideal).
* If you change course mid-implementation, document why in the `Decision Log` and reflect the implications in `Progress`. Plans are guides for the next contributor as much as checklists for you.
* At completion of a major task or the full plan, write an `Outcomes & Retrospective` entry summarizing what was achieved, what remains, and lessons learned.

# Prototyping milestones and parallel implementations

It is acceptable—-and often encouraged—-to include explicit prototyping milestones when they de-risk a larger change. Examples: adding a low-level operator to a dependency to validate feasibility, or exploring two composition orders while measuring optimizer effects. Keep prototypes additive and testable. Clearly label the scope as “prototyping”; describe how to run and observe results; and state the criteria for promoting or discarding the prototype.

Prefer additive code changes followed by subtractions that keep tests passing. Parallel implementations (e.g., keeping an adapter alongside an older path during migration) are fine when they reduce risk or enable tests to continue passing during a large migration. Describe how to validate both paths and how to retire one safely with tests. When working with multiple new libraries or feature areas, consider creating spikes that evaluate the feasibility of these features _independently_ of one another, proving that the external library performs as expected and implements the features we need in isolation.

## Skeleton of a Good ExecPlan

    # <Short, action-oriented description>

    This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

    If PLANS.md file is checked into the repo, reference the path to that file here from the repository root and note that this document must be maintained in accordance with PLANS.md.

    Save this file at `plans/NN-plan_name.md` in the repository root, using the next two-digit filename prefix and a short descriptive filename.

    ## Purpose / Big Picture

    Explain in a few sentences what someone gains after this change and how they can see it working. State the user-visible behavior you will enable.

    ## Progress

    Use a list with checkboxes to summarize granular steps. Every stopping point must be documented here, even if it requires splitting a partially completed task into two (“done” vs. “remaining”). This section must always reflect the actual current state of the work.

    - [x] (2025-10-01 13:00Z) Example completed step.
    - [ ] Example incomplete step.
    - [ ] Example partially completed step (completed: X; remaining: Y).

    Use timestamps to measure rates of progress.

    Do not use a fixed number of checkboxes. Scale this list to the real work, adding more items as the plan gains more subsystems, evidence gates, approvals, or handoff points.

    ## Surprises & Discoveries

    Document unexpected behaviors, bugs, optimizations, or insights discovered during implementation. Provide concise evidence.

    - Observation: …
      Evidence: …

    ## Decision Log

    Record every decision made while working on the plan in the format:

    - Decision: …
      Rationale: …
      Date/Author: …

    ## Outcomes & Retrospective

    Summarize outcomes, gaps, and lessons learned at major milestones or at completion. Compare the result against the original purpose.

    ## Context and Orientation

    Describe the current state relevant to this task as if the reader knows nothing. Name the key files and modules by full path. Define any non-obvious term you will use. Do not refer to prior plans. If `PRODUCT.md`, `ROADMAP.md`, `DESIGN.md`, `ARCHITECTURE.md`, `CODESTYLE.md`, or another root-level `ALLCAPS.md` file constrains this work, summarize the relevant guidance here and cite their repository-relative paths.

    ## Milestones

    Describe the scope-driven milestones for this plan. Use as many as the work needs and no more. Each milestone must be independently verifiable, must state what new capability or evidence exists at the end, and must grow out of this plan's actual complexity rather than a default checklist size.

    ## Plan of Work

    Describe, in prose, the sequence of edits and additions. For each edit, name the file and location (function, module) and what to insert or change. Keep it concrete and minimal. If the work changes current product behavior, future product direction, stable design language, durable architecture, or any other documented root-level project constraint, include the edits to the corresponding `ALLCAPS.md` files as first-class steps, not optional follow-up notes.

    ## Concrete Steps

    State the exact commands to run and where to run them (working directory). When a command generates output, show a short expected transcript so the reader can compare. This section must be updated as work proceeds. For code-changing plans, include an early step that runs `npm run coverage` and records the headline coverage percentages before implementation edits, plus a final step that reruns `npm run coverage`, compares the percentages, and adds tests before completion if coverage dropped significantly. Also include a final implementation step that runs a code-file line-count review, reports any hand-written non-test TypeScript, JavaScript, or similar source file over 600 lines, any hand-written HTML or CSS file over 2000 lines, or any changed non-test file nearing its threshold, and pauses for user approval before implementing any recommended refactor, split, or dependency addition. Test files may be reported for visibility, but they do not require a line-count refactor recommendation by themselves.

    ## Validation and Acceptance

    Describe how to start or exercise the system and what to observe. Phrase acceptance as behavior, with specific inputs and outputs. If tests are involved, say "run <project’s test command> and expect <N> passed; the new test <name> fails before the change and passes after>". If `PRODUCT.md`, `ROADMAP.md`, `DESIGN.md`, `ARCHITECTURE.md`, `CODESTYLE.md`, or another root-level `ALLCAPS.md` file is in scope, include acceptance criteria for those files as well. For code-changing plans, acceptance includes completing and recording the Vitest coverage comparison and code-file line-count review.

    ## Idempotence and Recovery

    If steps can be repeated safely, say so. If a step is risky, provide a safe retry or rollback path. Keep the environment clean after completion.

    ## Artifacts and Notes

    Include the most important transcripts, diffs, or snippets as indented examples. Keep them concise and focused on what proves success.

    ## Interfaces and Dependencies

    Be prescriptive. Name the libraries, modules, and services to use and why. Specify the types, traits/interfaces, and function signatures that must exist at the end of the milestone. Prefer stable names and paths such as `crate::module::function` or `package.submodule.Interface`. E.g.:

    In crates/foo/planner.rs, define:

        pub trait Planner {
            fn plan(&self, observed: &Observed) -> Vec<Action>;
        }

If you follow the guidance above, a single, stateless agent -- or a human novice -- can read your ExecPlan from top to bottom and produce a working, observable result. That is the bar: SELF-CONTAINED, SELF-SUFFICIENT, NOVICE-GUIDING, OUTCOME-FOCUSED.

When you revise a plan, you must ensure your changes are comprehensively reflected across all sections, including the living document sections, and you must write a note at the bottom of the plan describing the change and the reason why. ExecPlans must describe not just the what but the why for almost everything.
