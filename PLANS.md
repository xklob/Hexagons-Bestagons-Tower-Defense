# Codex Execution Plans (ExecPlans)

An ExecPlan is a self-contained implementation plan that Codex or a human novice can use to deliver a working, observable change. The reader has only the current working tree and the ExecPlan file. They do not have prior chat context, unstated assumptions, or memory of earlier plans.

Use this file as the authority for authoring, revising, and implementing ExecPlans in this repository. These rules intentionally include this project’s validation standards for Vitest coverage, UI mockups, browser evidence, screenshot review, durable docs, and code-size review.

## Core Rules

1. **Follow this file exactly.** If `PLANS.md` is present in the repository, read it fully before creating, revising, or implementing an ExecPlan.
2. **Keep every ExecPlan self-contained.** Restate all assumptions, constraints, relevant repository context, and decisions inside the plan. Do not rely on prior chat context or external links.
3. **Deliver observable behavior.** The plan must explain what a user can do after the change, what command or workflow proves it, and what output or UI state confirms success.
4. **Keep the plan alive.** Update `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` as work proceeds.
5. **Resolve ordinary ambiguity inside the plan.** Do not stop for vague “next steps.” Ask the user only at explicit approval gates described here, or when a missing requirement blocks safe progress.
6. **Pressure-test new plans.** When creating, revising, or materially expanding an ExecPlan, use `.agents/skills/grill-me/SKILL.md` to challenge the proposed scope, milestones, risks, validation evidence, and doc updates before milestone approval.
7. **Commit to project standards.** Code-changing plans must include coverage comparison, code-style review, line-count review, and all relevant UI evidence gates.

## File Location and Naming

Write new ExecPlans to `plans/NN-plan_name.md` from the repository root. Use the next available two-digit prefix in the filename only, such as `plans/04-balance-panel.md`. Create `plans/` if it does not exist. Use a short descriptive slug after the prefix. Do not include the number in the Markdown title unless the title itself needs it.

A plan-specific artifact directory should use the ExecPlan filename without `.md`, for example:

    plans/04-balance-panel/mockups/
    plans/04-balance-panel/screenshots/

## Authoring Workflow

When asked to create an ExecPlan:

1. Read this file and any relevant repository files before writing the plan.
2. Inspect the code and durable docs enough to understand the current system.
3. Load `.agents/skills/grill-me/SKILL.md` and use it to pressure-test the proposal. Ask only questions that materially change the plan and that repository discovery cannot answer.
4. Draft purpose, context, risks, and a scope-appropriate milestone list from the resolved decisions.
5. **Present the milestone list to the user for approval before continuing.** Ask whether they accept the milestones or want them split, merged, expanded, reordered, or revised.
6. If the user requests revisions, revise the milestone list and ask for explicit acceptance again.
7. Do not continue into detailed implementation steps or code changes until the milestone set is explicitly approved.
8. Record the approved milestone set and approval rationale in `Decision Log`, and record the approval checkpoint in `Progress`.

This milestone approval gate is mandatory for newly authored ExecPlans. It is an explicit exception to the normal rule against asking the user for vague next steps.

When implementing an already approved ExecPlan, proceed milestone by milestone. Update the plan at each stopping point. Do not ask the user what to do next unless the plan itself requires approval, such as the line-count follow-up gate described below.

When revising an ExecPlan, update every affected section, including the living-document sections, and add a short revision note at the bottom explaining what changed and why.

## Durable Project Context

Before authoring or implementing a plan, check for root-level project documents that define durable rules or product intent, including:

- `PRODUCT.md`
- `ROADMAP.md`
- `DESIGN.md`
- `ARCHITECTURE.md`
- `CODESTYLE.md`
- `AGENTS.md`
- any other root-level `ALLCAPS.md` file

Use them as inputs, not substitutes. Copy the relevant constraints, terminology, invariants, and validation expectations into the ExecPlan in your own words so the plan remains self-contained.

If a change affects durable product behavior, roadmap direction, visual language, module boundaries, code style, or any other project-wide rule, the ExecPlan must say whether the corresponding durable doc will be updated and how that update will be validated.

If a change introduces a new root-level `ALLCAPS.md` file, classify it in the same change. Either it is a durable control document that future ExecPlans may need to consult, or it should be renamed to something less authoritative. If it is durable, update `AGENTS.md` and this `PLANS.md` when the new file changes how plans should be authored, implemented, or validated.

## Code-Change Requirements

Every ExecPlan that changes code must include these gates.

### CODESTYLE Review

Read `CODESTYLE.md` before writing implementation steps. Restate the relevant standards in the ExecPlan, including formatting, naming, comments, file headers, file-size expectations, test expectations, and any project-specific documentation rules.

### Vitest Coverage Comparison

Run coverage before implementation edits:

    npm run coverage

Record headline line, function, branch, and statement percentages in the ExecPlan. The report is written under `coverage/` and measures TypeScript source covered by Vitest tests. It does not replace Playwright tests, browser checks, or visual evidence.

Run the same command again near the end. If any headline metric drops by at least 2 percentage points without a clear reason, or if coverage drops meaningfully in changed files or changed behavior, add or strengthen tests before completion.

For coverage-sensitive work, also run:

    npm run coverage:check

This project expects at least 90% line, function, and branch coverage for `src/frontend/**`, `src/backend/**`, and aggregate `src/**` when the check applies.

If a baseline cannot be captured because implementation already started or a command is blocked, record the reason in `Surprises & Discoveries` and treat the final coverage report as the baseline for future work.

### Line-Count Review

Before marking a code-changing plan complete, count changed hand-written source files and record the result. Identify:

- non-test TypeScript, JavaScript, or similar source files over 600 lines;
- hand-written HTML or CSS files over 2000 lines;
- changed non-test files close enough to a threshold that the next related feature would likely make them harder to understand.

Test files may exceed 600 lines when that keeps related behavior coverage readable in one place. Count them for visibility, but do not recommend a split based on test file length alone.

If the review finds a problem, propose a concrete response such as a refactor, file split, helper extraction, stylesheet split, or library addition. Do not implement that follow-up automatically. Ask the user for explicit approval, then record the recommendation, approval or decline, and outcome in the ExecPlan.

## UI, Mockup, and Visual Evidence Requirements

Use these rules for frontend-visible work, rendered documentation, UI styling, layout changes, or backend snapshot fields that can affect presentation.

### Pre-Implementation Mockups

For substantial UI additions, UI refactors, major responsive/layout changes, or frontend presentation work where the user should choose among visual directions, use the repo-local skill:

    .agents/skills/ui-mockups/SKILL.md

Create mockup options before implementation and save them under:

    plans/<plan-name>/mockups/

If the user supplies a local reference image, HTML/CSS file, or Google Stitch export bundle, treat it as style influence by default: palette, typography, density, spacing, radius, shadows, and component feel. Do not copy its layout or content unless the user explicitly asks.

Record the chosen or hybrid mockup direction in `Decision Log`, `Plan of Work`, and visual-evidence notes before editing UI code. If Stitch credentials or required tools are unavailable, record that live mockup generation was skipped; do not fabricate artifacts.

### Browser Evidence

For any runnable visual target, capture before/after evidence with the repo-local `agent-browser` skill and inspect screenshots with the repo-local `review-ui-screenshots` skill.

Before implementation edits, start the unchanged app and capture representative screenshots of the current behavior. Save artifacts under the plan directory, for example:

    plans/04-balance-panel/screenshots/before-implementation-1.png

After implementation, repeat the screenshot captures at the same interaction points and viewport sizes. Include desktop, narrow desktop or tablet, and mobile when responsive behavior is relevant. Save matching after artifacts, for example:

    plans/04-balance-panel/screenshots/after-implementation-1.png

If implementation already started before baseline capture, use a clean checkout or detached worktree when practical. If that is impossible, record the limitation in `Surprises & Discoveries` and `Decision Log`.

Mockups and browser evidence are different. Mockups choose a visual direction before implementation. Screenshots prove what the implemented app actually does. A plan that uses mockups still needs before/after browser evidence when a runnable UI exists.

### Screenshot Review Quality Bar

The `review-ui-screenshots` pass must inspect spacing, overlap, clipping, readability, responsive behavior, visual regressions, and small UX issues. For this project, explicitly review applicable regions such as the board, command panels, setup controls, tower/action panels, targeting controls, notices, and responsive layouts.

The UI should look intentionally composed: controls aligned to a clear rail or centered grouping, adequate internal padding, consistent repeated gaps, and no “it merely compiles” layout shortcuts. Record regressions, fixes, and quality-of-life follow-ups in the ExecPlan.

## Milestones

Every ExecPlan must include milestones. Choose the number from the work itself, not from a template. Small changes should have a compact sequence. Large projects should have more milestones when they cross independent user-visible slices, subsystems, validation types, design choices, migration steps, browser-evidence gates, approval gates, or rollback risks.

Each milestone must be independently verifiable. It should say what new capability, evidence, or decision exists at the end; which commands or checks prove it; and what the reader should observe.

Split a milestone when it hides unrelated work, crosses unrelated modules, contains a risky decision, or would leave too much ambiguous state for handoff. Combine adjacent milestones when neither can be verified without the other.

Use prototyping milestones when uncertainty is high. A prototype milestone should be additive, testable, clearly labeled as prototyping, and include criteria for promoting or discarding it. Parallel implementations are acceptable during migrations when they reduce risk and tests cover both paths; the plan must explain how to retire the old path safely.

## ExecPlan Content Requirements

Every ExecPlan must:

- begin with purpose and user-visible value;
- define non-obvious terms in plain language;
- name repository-relative paths, functions, modules, commands, and expected outputs precisely;
- explain how to retry or recover from risky steps;
- include validation that proves behavior, not just compilation;
- include concise evidence such as terminal snippets, artifact paths, short diffs, or test output when useful;
- include documentation validation when durable docs are changed;
- avoid outsourcing key decisions to future readers;
- avoid fixed-size checklists or boilerplate milestones.

Do not point a novice to external blogs or docs for required knowledge. Embed the necessary explanation in the plan. If the plan builds on a checked-in prior plan, it may reference that file, but it must still restate the context needed to proceed safely.

## Formatting Rules

When presenting an ExecPlan in chat, wrap the whole plan in one fenced code block labeled `md`. Do not nest triple-backtick fences inside it. Show commands, transcripts, diffs, and code as indented blocks inside the single fence.

When saving an ExecPlan as a `.md` file, omit the outer fence because the file itself is the plan.

Use Markdown headings with two blank lines after each heading. Prefer prose over tables and long enumerations. Use checklists only in `Progress`, where they are required.

## Required ExecPlan Skeleton

Use this skeleton unless the task clearly requires an additional section. Keep the section order stable so future agents can scan plans quickly.

    # <Short, action-oriented title>

    This ExecPlan is a living document. Keep `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` current as work proceeds.

    This plan follows `PLANS.md` from the repository root. It is self-contained so a novice can restart from this file alone.

    Save this file at `plans/NN-plan_name.md` using the next available two-digit prefix.

    ## Purpose / Big Picture

    Explain what the user gains, what behavior changes, and how to see the result working.

    ## Progress

    Track handoff-worthy steps with checkboxes and timestamps. Split partially completed work into done and remaining pieces.

    - [ ] (YYYY-MM-DD HH:MMZ) Initial context reviewed; milestone approval pending.
    - [ ] Milestones approved by user; approval recorded in `Decision Log`.
    - [ ] Baseline coverage captured, if code changes are in scope.
    - [ ] Baseline UI screenshots captured, if frontend-visible behavior is in scope.
    - [ ] Implementation milestone work completed.
    - [ ] Final validation, coverage comparison, line-count review, and retrospective completed.

    Do not use this example as a fixed checklist. Replace it with the actual stopping points for the plan.

    ## Surprises & Discoveries

    Record unexpected behavior, bugs, performance findings, tool limitations, or useful discoveries.

    - Observation: …
      Evidence: …

    ## Decision Log

    Record every material decision, including milestone approval.

    - Decision: …
      Rationale: …
      Date/Author: …

    ## Outcomes & Retrospective

    Summarize results, gaps, follow-ups, and lessons at major milestones and at completion.

    ## Context and Orientation

    Describe the current system as if the reader knows nothing. Name relevant files and modules. Define non-obvious terms. Summarize relevant guidance from `PRODUCT.md`, `ROADMAP.md`, `DESIGN.md`, `ARCHITECTURE.md`, `CODESTYLE.md`, `AGENTS.md`, and any other relevant root-level `ALLCAPS.md` file.

    ## Milestone Approval

    Before detailed implementation planning or code changes, present the proposed milestone list to the user. Ask whether they approve it or want milestones split, merged, expanded, reordered, or revised. Do not proceed until the user explicitly approves the milestone set. After approval, record the approval in `Progress` and `Decision Log`.

    ## Milestones

    Describe scope-driven milestones in prose. Each milestone must state the goal, work, resulting capability or evidence, commands to run, and acceptance criteria. Include mockup, baseline evidence, implementation, documentation, validation, migration, cleanup, or rollback milestones when the work needs them.

    ## Plan of Work

    Describe the sequence of edits and additions. Name each file, module, function, type, component, or document section to change. Keep implementation direction concrete but avoid unnecessary micromanagement.

    If UI mockups apply, include the selected direction and artifact paths. If durable docs must change, include those edits as first-class work.

    ## Concrete Steps

    List exact commands with working directory and expected concise output. Include setup, tests, app startup, coverage baseline, visual evidence capture, implementation checks, final coverage comparison, line-count review, and documentation validation as applicable.

    For code-changing plans, include:

        npm run coverage
        npm run coverage:check   # when coverage-sensitive

    For frontend-visible plans, include baseline and after-implementation `agent-browser` capture steps plus `review-ui-screenshots` inspection.

    ## Validation and Acceptance

    State the behavior a human can verify. Include test commands, expected pass counts or success patterns, UI/browser observations, coverage comparison, line-count review, screenshot review results, and durable-doc consistency checks.

    Acceptance must prove the intended result, not merely that files changed.

    ## Idempotence and Recovery

    Explain which steps can be repeated safely. For risky, destructive, or migration steps, provide rollback, retry, or backup instructions.

    ## Artifacts and Notes

    List important artifact paths, short transcripts, concise diffs, screenshots, coverage summaries, or logs that prove progress. Keep examples focused.

    ## Interfaces and Dependencies

    Name the libraries, modules, services, functions, components, types, traits, interfaces, or commands the implementation must use or create. Explain why each dependency is appropriate. Include required signatures when they matter, for example:

        In src/example/planner.ts, export:

            export interface Planner {
              plan(observed: Observed): Action[];
            }

    ## Revision Notes

    Add a dated note whenever this plan is revised. State what changed and why.

## Completion Standard

A plan is complete only when a stateless agent or novice human can read it from top to bottom, implement or verify the work, and observe the intended behavior without hidden context. The completed plan must include current progress, decisions, surprises, outcomes, validation evidence, and any approved or declined follow-up recommendations.
