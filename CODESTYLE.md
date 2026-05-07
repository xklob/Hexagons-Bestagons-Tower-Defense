# Code Style: EDHB

`CODESTYLE.md` is the durable source of truth for EDHB code formatting, file size, naming, commenting, and code-file documentation standards.

Update this file whenever the project-wide code style, file-size expectations, naming rules, commenting rules, language conventions, or code review expectations change. Keep `AGENTS.md`, `PLANS.md`, and any root control-document relationship lists in sync when this file's purpose or authority changes.

## Scope

These standards apply to all code in the repository:

- TypeScript source, tests, and TypeScript config files.
- Browser code, including CSS and HTML.
- Future scripts, build files, generated-code templates, or other code-like files.

Files whose format does not support comments, such as JSON and lockfiles, must stay valid for their parser. Do not add fake comments to those files. Use clear names and document non-obvious behavior in adjacent Markdown or TypeScript code instead.

## Formatting

- Use TypeScript with ESM imports for runtime code. Use modern JavaScript ESM for contributor scripts when a small `.mjs` tool is simpler than adding it to the TypeScript build boundary.
- Use 2 spaces for TypeScript, JSON, Markdown, CSS, and HTML.
- Prefer short modules with a single clear responsibility.
- Keep imports grouped by source: external packages first, then local value imports, then local type imports.
- Keep public boundary types explicit. Do not rely on inference for exported functions, exported methods, constructors with non-obvious inputs, or public return values.
- Prefer small pure helpers for math, pathing, collision, snapshot construction, and other deterministic transformations.
- Avoid `any`. If an unknown external value must be accepted, narrow it near the boundary and document why the loose type is necessary.
- Keep generated output, build artifacts, and dependency metadata out of hand-written style cleanup unless the task explicitly covers them.

## Code File Size

Strongly prefer keeping each hand-written non-test TypeScript, JavaScript, and similar source file below 600 lines, counting comments and blank lines. Hand-written HTML and CSS files may grow larger when a cohesive screen or responsive layout is clearer in one file, but should stay below 2000 lines. This is a maintainability guide, not a mechanical rewrite trigger. Test files are allowed to exceed 600 lines when that keeps related behavior coverage readable in one place. Generated files, lockfiles, package metadata, and other machine-owned artifacts are exempt.

When a non-test code file is over its threshold, or when a change would move a non-test file close enough to its threshold that future work is likely to push it over, first look for a clearer ownership boundary. Good responses include splitting a module by responsibility, extracting pure helpers, splitting a large stylesheet by durable surface, or adding a well-supported library when the file is carrying framework or algorithm code that the project should not own. Do not perform such refactors or dependency additions automatically. Present the recommendation, explain the tradeoff, and wait for explicit user approval before implementing it.

## Naming

- Use `camelCase` for variables, object properties, and functions.
- Use `PascalCase` for classes, interfaces, and exported type aliases.
- Use `CONSTANT_CASE` for exported constants that behave like named project constants, such as fixed timing values.
- Use descriptive names over abbreviations, especially for simulation state, pathing, collision, wave, and snapshot code.
- Use `kebab-case` for non-root Markdown filenames.
- For TypeScript filenames, follow the local pattern: class-like modules may use `PascalCase`, function or data modules usually use `camelCase` or lowercase, and tests should mirror the behavior they cover.

## Simulation Boundaries

- Keep authoritative gameplay behavior in ordered simulation systems.
- Do not add event buses, entity callbacks, rendering callbacks, or UI callbacks for authoritative gameplay rules.
- External callers enqueue commands and read snapshots. They should not mutate `GameState`.
- Use structured `SimulationNotice` codes for simulation feedback. Human-facing UI strings belong in frontend layers, not core simulation state.
- Frontend code consumes `RunSnapshot` values and enqueues public commands through `RunController`.
- Frontend code must not copy gameplay constants that are available through snapshots.

## Commenting Standards

Comments are part of the code contract in this repository. Write them for a junior developer who may know little TypeScript, Pixi, hex-grid math, or tower-defense terminology. A reader should be able to understand purpose, order, side effects, and important invariants without reverse-engineering every expression.

### File Headers

Every code file that supports comments must begin with a top-level header comment before imports or executable code. Use the language's normal block-comment syntax. In TypeScript, prefer `/** ... */`. HTML files may place the comment immediately after `<!doctype html>` so the document mode stays explicit.

The file header must explain:

- What the file owns.
- How the file fits into the broader backend, frontend, test, or tooling flow.
- Which boundary the file participates in, when relevant, such as command input, simulation mutation, snapshot output, rendering, scenario tooling, or validation.
- Any important vocabulary a new reader needs before reading the file.

If the file has several complex component parts, the header should briefly name those parts and the order in which to read them.

### Classes, Interfaces, Types, And Constants

Every class and interface must have a documentation comment immediately above it.

Exported type aliases, enums, object schemas, and constants should also have documentation comments when they are part of a public boundary, shared data model, or durable gameplay rule.

These comments should describe purpose and responsibility, not repeat the symbol name. For data shapes, explain who creates the value, who mutates or reads it, and which fields have non-obvious units or lifecycle rules.

### Functions And Methods

Every named function and class method must have a comment immediately above it.

The function comment must explain:

- What the function does.
- What its inputs mean when that is not obvious from the type.
- What it returns or mutates.
- Why its ordering matters, if it coordinates multiple steps.
- Any important edge cases, units, or assumptions.

For complex functions, the comment should step through the function at a high level before the implementation. Keep that overview accurate as the function changes.

Short anonymous callbacks may be covered by the surrounding function's comments when their behavior is trivial. Non-trivial callbacks need their own nearby comment.

### Inline Comments

Inside functions, add inline comments for each meaningful step that a new contributor could reasonably miss:

- Domain rules, such as why a build is rejected or why a wave waits.
- Control-flow phases, such as command handling, movement, collision, damage, cleanup, and snapshot generation.
- Non-obvious math, coordinate conversions, unit conversions, or time accumulation.
- Mutable state transitions and side effects.
- Early returns, guard clauses, and special cases that protect an invariant.
- Interactions between backend state and frontend rendering.

Do not comment completely trivial statements, such as assigning a plainly named variable from another plainly named variable. Avoid comments that merely spell out the syntax. Prefer comments that explain purpose, intent, ordering, or consequence.

### Comment Quality

- Keep comments close to the code they explain.
- Update comments in the same change as code behavior.
- Delete stale comments instead of leaving contradictory guidance.
- Avoid vague comments such as "handle stuff" or "do logic".
- Avoid TODO comments unless the task intentionally leaves follow-up work. A TODO must explain the missing behavior and the condition that should remove it.
- Do not use comments to justify confusing code when a small rename or extraction would make the behavior clear.

## Tests

- New behavior should ship with tests.
- Prefer tests that drive the simulation through `RunController`.
- Direct helper tests are appropriate for pathfinding, collision, math, or other algorithms where the helper itself is the behavior under test.
- Contributor tooling may use focused Node-based tests when the behavior lives in `.mjs` scripts outside the TypeScript build boundary.
- Browser workflow tests should use Playwright when behavior depends on real DOM controls, canvas clicks, responsive layout, or frontend/backend command routing that pure helpers cannot prove.
- Tests should cover deterministic replay when changes affect tick order, command handling, pathing, projectiles, damage, cleanup, rewards, waves, snapshots, or frontend-visible state.
- Test files follow the same file-header, function-comment, and inline-comment expectations as source files.

## CSS, HTML, And Other Code

- CSS files need a top-level comment describing the screen or component surface they style.
- Use section comments in CSS for groups of selectors whose relationship is not obvious.
- HTML files need a top-level comment when they define an application entry point, durable layout contract, or non-obvious browser integration.
- TypeScript config files should explain unusual compiler, test, or bundler settings.
- Future scripts should document entry points, side effects, required environment variables, and safe rerun behavior.

## Validation

Before calling code changes complete, run:

```sh
npm run validate
```

For ExecPlan-driven code changes, run Vitest coverage before implementation and again near the end:

```sh
npm run coverage
```

Record the headline line, function, branch, and statement percentages in the ExecPlan both times. The coverage report measures TypeScript files under `src/` that are exercised by Vitest; it complements, but does not replace, Playwright workflow tests for browser interactions. If any headline metric drops by 2 percentage points or more without a clear explanation, or if coverage drops in the files or behavior changed by the plan, add or strengthen tests before marking the ExecPlan complete.

Coverage-sensitive ExecPlans should also run:

```sh
npm run coverage:check
```

That command regenerates coverage and verifies that `src/frontend/**`, `src/backend/**`, and aggregate `src/**` each have at least 90% line coverage, 90% function coverage, and 90% branch coverage. If any grouped gate fails, add targeted behavior tests before calling the plan complete.

For code changes, include a line-count review of hand-written non-test code files before calling work complete. Test files may be counted for visibility, but they do not trigger the 600-line refactor recommendation by line count alone. Hand-written HTML and CSS files use the 2000-line threshold. One useful inventory command for the current layout is:

```sh
{ rg --files src dev scripts -g '*.ts' -g '*.tsx' -g '*.js' -g '*.jsx' -g '*.mjs' -g '*.css' -g '*.html'; printf '%s\n' index.html vite.config.ts vitest.config.ts; } | sort -u | xargs wc -l | sort -nr
```

If any hand-written non-test code file exceeds its threshold, or if a changed non-test file is close enough that the next related feature is likely to push it over the limit, recommend a concrete refactor, file split, helper extraction, stylesheet split, or library addition. Do not implement that follow-up without explicit user approval.

For frontend-visible code changes, also run a browser smoke pass with the local `agent-browser` skill. Capture and inspect screenshots across desktop, narrow desktop or tablet, and mobile viewports, and record videos when changed behavior involves animation or a multi-step visible workflow. Apply the UX quality bar in `DESIGN.md`, including alignment, spacing, internal padding, button placement, text fit, disabled states, and responsive composition.

For documentation-only changes to this file or other Markdown files, at minimum run:

```sh
git diff --check
```

Reviewers should check that new or changed code follows this file, especially the top-level header comments, symbol comments, and inline comments for non-obvious steps.
