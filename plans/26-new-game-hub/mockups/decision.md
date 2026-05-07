# Mockup Decision

Complete this before implementation begins.

## Options Reviewed

- round-1 option-01: rejected; logo-only and not a usable setup/start screen.
- round-1 option-02: rejected; useful tactical density, but too much command-shell structure for the desired first screen.
- round-1 option-03: rejected; visually polished, but too scenic and hero-like.
- round-1 option-04: rejected; too blank and uses irrelevant deployment/navigation language.
- round-2 option-01: rejected; clearer functionally, but still uses side rails.
- round-2 option-02: rejected; too scenic and still has edge controls.
- round-2 option-03: rejected; visually strong, but still a rail-based command screen.
- round-2 option-04: rejected; too much top/side command structure and deployment language.
- round-3 option-01: accepted as the mobile scale reference because it uses a simple stacked main menu with large rectangular buttons.
- round-3 option-02: rejected; clean but the buttons are smaller and less dominant than the chosen direction.
- round-3 option-03: rejected; simple, but the 2x2 card grid feels less like a main menu.
- round-3 option-04: accepted as the desktop base because it has a centered composition, large rectangular buttons, subtle game background, and no sidebars or top bars.

## Selected Direction

- Selected option: round-3 option-04 for desktop, with round-3 option-01's stacked button scale for mobile.
- Changes requested before implementation: keep the first screen as a simple main menu with large centered rectangular buttons; avoid sidebars, top bars, bottom status bars, dense command rails, and distracting setup telemetry on the first screen. Put detailed generated/authored/editor controls behind secondary centered panels or focused editor mode surfaces.
- Notes to record in the ExecPlan Decision Log: the implementation should privilege simplicity over exposing every setup control at once. The first view should show HexagonsBestagons, Start Game, New Game Settings, Map Editor, Authored Maps, and a quiet notice/status line.
