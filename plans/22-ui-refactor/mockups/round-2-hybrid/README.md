# Round Two Hybrid Mockup Pass

This folder owns the second visual decision gate for Plan 22. The architecture direction is already selected: Pixi owns the top-down battlefield, and DOM owns the command shell. This pass decides the concrete desktop and mobile layout before `index.html`, `src/frontend/styles.css`, or `src/frontend/commandShell.ts` are edited.

## Inputs

- Current UI evidence: `plans/22-ui-refactor/screenshots/current/`
- UX audit: `plans/22-ui-refactor/ux-audit.md`
- Architecture decision: `plans/22-ui-refactor/mockups/decision.md`
- Desktop reference: `plans/22-ui-refactor/pre-exec-plan-mockups/main_screen_two_versions/tactical_command_dark_mode/`
- Mobile references:
  - `plans/22-ui-refactor/pre-exec-plan-mockups/main_screen_two_versions/main_game_interface/`
  - `plans/22-ui-refactor/pre-exec-plan-mockups/stitch_minimalist_hex_defense/cyberpunk_game_screen/`
  - `plans/22-ui-refactor/pre-exec-plan-mockups/stitch_minimalist_hex_defense/pulse_emitter_upgrade/`
  - `plans/22-ui-refactor/pre-exec-plan-mockups/stitch_minimalist_hex_defense/enemy_intel/`

## Stitch Commands

Run these only when `STITCH_API_KEY`, or `STITCH_ACCESS_TOKEN` plus `GOOGLE_CLOUD_PROJECT`, is available.

```sh
npm run stitch:mockups -- --plan 22-ui-refactor --prompt-file plans/22-ui-refactor/mockups/round-2-hybrid/prompt-desktop.md --reference plans/22-ui-refactor/pre-exec-plan-mockups/main_screen_two_versions/tactical_command_dark_mode --variants 4 --device DESKTOP --title "EDHB hybrid command shell desktop"
```

```sh
npm run stitch:mockups -- --plan 22-ui-refactor --prompt-file plans/22-ui-refactor/mockups/round-2-hybrid/prompt-mobile.md --reference plans/22-ui-refactor/pre-exec-plan-mockups/stitch_minimalist_hex_defense/pulse_emitter_upgrade --variants 4 --device MOBILE --title "EDHB hybrid command shell mobile"
```

Current tooling writes generated options into `plans/22-ui-refactor/mockups/`. Preserve the architecture decision and move generated round-two option files into this folder before review.

## Completion

Complete `decision.md` before source implementation begins. Record the selected desktop layout, selected mobile layout, rejected alternatives, and implementation notes that should guide the DOM shell.

## Browser Preview

Open the generated preview page from Windows with:

`file://wsl.localhost/Ubuntu-24.04/home/caleb/EDHB/plans/22-ui-refactor/mockups/round-2-hybrid/index.html`
