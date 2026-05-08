# Mockup Decision

Decision recorded before campaign UI source implementation.

## Options Reviewed

- option-01: Strong main-menu treatment, but it does not solve the level-select grid.
- option-02: Rich tactical dashboard with grid and selected details, but it adds unrelated side navigation and mission copy beyond v1 scope.
- option-03: Useful progress language, but the card density is too sparse and the side navigation is not a good fit for EDHB's existing setup hub.
- option-04: Best v1 fit because it presents a clear campaign grid with four-card desktop rows, visible locks, restrained tactical styling, and compact card states.

## Selected Direction

- Selected option: option-04.
- Changes requested before implementation: Keep the existing EDHB main-menu setup hub instead of copying the mockup's side navigation; add a Campaign button to the existing menu; render Campaign as a setup-hub panel with a back button, title, progress copy, and responsive four-column desktop level grid; use EDHB's existing map-preview styling inside each level card; make locked cards darkened and disabled; show completed cards with a restrained amber/completed marker.
- Notes to record in the ExecPlan Decision Log: Option 04 was selected by Codex as the conservative implementation direction after Stitch generation because the user requested implementation without a separate selection pause. The implementation should use the option's grid, lock-state, and tactical-card language, not its unrelated shell navigation.
