# Add explanatory comments across the TypeScript codebase

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This file follows `PLANS.md` in the repository root. Save this file at `plans/01-code-comments-pass.md`.

## Purpose / Big Picture

EDHB already has a working headless TypeScript simulation core, but many files are terse enough that a new contributor has to infer intent from implementation details. After this pass, every TypeScript source, test, and TypeScript config file has a top-of-file comment explaining its role. Non-trivial functions and methods explain their purpose before the code, and complex logic has short inline notes where names, ordering, or control flow would otherwise be unclear. A reviewer can see the improvement by opening the TypeScript files and by running the normal validation command to confirm the pass did not change behavior.

## Progress

- [x] (2026-05-02 23:15Z) Confirmed the working tree is clean on `codex/initialize-typescript-simulation`, read `PLANS.md`, inspected the existing initialization plan, and inventoried the TypeScript code files.
- [x] (2026-05-02 23:19Z) Added explanatory top-of-file, function-level, and targeted inline comments to all TypeScript source files under `src/`.
- [x] (2026-05-02 23:19Z) Added explanatory comments to `tests/simulation.test.ts` and `vitest.config.ts`.
- [x] (2026-05-02 23:20Z) Ran `git diff --check` and `npm run validate`; whitespace check, typecheck, 11 Vitest tests, and build passed.
- [x] (2026-05-02 23:21Z) Committed the comment pass as `c482fa9` and pushed it to `origin/codex/initialize-typescript-simulation` using the HTTPS remote URL.
- [x] (2026-05-03 00:26Z) Renamed this plan to the numbered filename `plans/01-code-comments-pass.md` and updated ExecPlan documentation to require numbered filenames.

## Surprises & Discoveries

- Observation: There are no EDHB-specific memory notes for this exact repo-wide pass, but prior wide comment work in another repo showed that file inventory is important.
  Evidence: `rg --files --hidden -g '!.git/**'` listed all current files, including every TypeScript source and test file to cover.

- Observation: The configured SSH remote could not push from this environment, but GitHub CLI credentials were available for HTTPS Git operations.
  Evidence: `git push origin HEAD` failed with `Permission denied (publickey)`, then `git push https://github.com/xklob/EDHB.git HEAD:codex/initialize-typescript-simulation` succeeded.

## Decision Log

- Decision: Scope the comment pass to TypeScript code files and the TypeScript Vitest config, not JSON or package metadata.
  Rationale: The user asked for comments in the codebase. TypeScript files can safely carry comments. JSON files such as `package.json` and `package-lock.json` cannot receive comments without becoming invalid, and the root Markdown control documents already explain the project at a higher level.
  Date/Author: 2026-05-02 / Codex

- Decision: Keep comments explanatory and behavior-preserving instead of rewriting code structure.
  Rationale: The requested outcome is clarity before merge. Reformatting or refactoring the simulation while adding comments would make review harder and could introduce behavior changes unrelated to the PR requirement.
  Date/Author: 2026-05-02 / Codex

## Outcomes & Retrospective

The comment pass is implemented, validated, committed, and pushed. Every TypeScript file now has a top-of-file purpose comment, and non-trivial source and test functions have explanatory comments. The code comments were pushed in commit `c482fa9`; this plan now uses the numbered filename convention recorded in `PLANS.md`.

## Context and Orientation

The repository is EDHB, a headless TypeScript simulation core for a 2D hex tower-defense game. The public API is exported from `src/index.ts`. `src/game/RunController.ts` is the public run facade that queues commands, advances ticks, and exposes snapshots. `src/game/createDefaultGameState.ts` creates the default board and initial state. `src/game/snapshot.ts` converts mutable simulation state into caller-safe snapshot objects. `src/game/types.ts` defines the shared TypeScript shapes used by the simulation and public API.

The simulation logic lives in `src/simulation/Simulation.ts`, with helper modules in `src/simulation/pathing.ts`, `src/simulation/collision.ts`, and `src/simulation/constants.ts`. Small reusable math helpers live in `src/math/vector.ts` and `src/math/hex.ts`. Behavior tests live in `tests/simulation.test.ts`, and Vitest configuration lives in `vitest.config.ts`.

This pass does not change current user-visible product capabilities, future product direction, visual design language, or architectural boundaries. Therefore `PRODUCT.md`, `ROADMAP.md`, `DESIGN.md`, and `ARCHITECTURE.md` are inputs for terminology and boundaries, but they do not need edits for a comment-only change.

## Plan of Work

First, add a top-of-file comment to each TypeScript file explaining what the file owns and how its exports fit together. In `src/game/types.ts`, group the comments around public state, command, notice, and snapshot interfaces so readers understand the data model before reading individual fields. In `src/game/RunController.ts`, explain that the controller is the stable external API around mutable simulation state. In `src/game/createDefaultGameState.ts` and `src/game/snapshot.ts`, explain initialization and immutable snapshot copying.

Next, comment non-trivial functions and methods. In `src/simulation/Simulation.ts`, comments must explain the ordered tick pipeline, build validation and rerouting, wave spawning, enemy movement, tower firing, projectile movement, swept collision, damage, reward, cleanup, and status updates. Complex loops should get inline comments for variables such as remaining travel distance, route indexes, preview boards, reroute maps, and earliest projectile hit selection.

Then, add concise comments to helper files in `src/math/` and `src/simulation/` so coordinate math, path reconstruction, and segment-circle collision are understandable without external references. Finally, document the intent of the test helpers and the Vitest config.

## Concrete Steps

From the repository root:

    rg --files --hidden -g '!.git/**'

Use the output to ensure every TypeScript file is covered. Edit only comments in these files:

    src/index.ts
    src/game/RunController.ts
    src/game/createDefaultGameState.ts
    src/game/snapshot.ts
    src/game/types.ts
    src/math/hex.ts
    src/math/vector.ts
    src/simulation/Simulation.ts
    src/simulation/collision.ts
    src/simulation/constants.ts
    src/simulation/pathing.ts
    tests/simulation.test.ts
    vitest.config.ts

After editing, run:

    npm run validate

Expected result: typecheck, Vitest tests, and build all exit successfully.

## Validation and Acceptance

The pass is accepted when every listed TypeScript file has a top-of-file comment, non-trivial functions have purpose comments, complex logic has inline comments where useful, and `npm run validate` passes. A reviewer should be able to inspect the diff and confirm there are no behavior changes beyond explanatory comments.

## Idempotence and Recovery

The edits are additive comments and can be reviewed file by file. If validation fails, inspect the reported file and line, fix the malformed comment or accidental code change, and rerun `npm run validate`. Because this pass should not change runtime behavior, any behavioral diff should be treated as accidental and corrected before commit.

## Artifacts and Notes

The durable artifact is the checked-in comment pass plus this ExecPlan. Validation output and the final pushed commit hash will be recorded here before completion.

Validation evidence from 2026-05-02:

    git diff --check
    # exited successfully

    npm run validate
    # typecheck passed
    # Test Files  1 passed (1)
    # Tests       11 passed (11)
    # build passed

Push evidence from 2026-05-02:

    git push https://github.com/xklob/EDHB.git HEAD:codex/initialize-typescript-simulation
    # To https://github.com/xklob/EDHB.git
    #    15d921a..c482fa9  HEAD -> codex/initialize-typescript-simulation

## Interfaces and Dependencies

No interfaces or dependencies change. The public exports from `src/index.ts` remain the same. The validation command remains `npm run validate`.

## Revision Notes

- 2026-05-02 / Codex: Created the plan so the repo-wide comment pass can be restarted from a self-contained checklist and validation path.
- 2026-05-02 / Codex: Updated progress after adding comments across the TypeScript source, tests, and Vitest config.
- 2026-05-02 / Codex: Recorded successful whitespace and full validation results before committing.
- 2026-05-02 / Codex: Recorded the pushed comment commit and the SSH-to-HTTPS push fallback used in this environment.
- 2026-05-03 / Codex: Renamed the plan to `plans/01-code-comments-pass.md` and noted the new numbered filename convention.
