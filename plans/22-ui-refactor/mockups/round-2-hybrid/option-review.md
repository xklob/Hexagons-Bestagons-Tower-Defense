# Round Two Hybrid Option Review

This review summarizes the generated desktop and mobile Stitch options before the user selects a final implementation direction. The source code implementation remains blocked until `decision.md` is completed.

## Generated Artifacts

Desktop options:

- `desktop/option-01.png`
- `desktop/option-02.png`
- `desktop/option-03.png`
- `desktop/option-04.png`

Mobile options:

- `mobile/option-01.png`
- `mobile/option-02.png`
- `mobile/option-03.png`
- `mobile/option-04.png`

## Desktop Review

| Option | Fit | Risks |
| --- | --- | --- |
| `desktop/option-01` | Dense right command stack and build deck show how a full command shell can scale. | The board reads like angled cubes, which conflicts with the top-down constraint. It also overweights the command panel. |
| `desktop/option-02` | Best minimal DOM command-shell feel: top status rail, right selected-tower panel, build deck, and restrained neon styling. | Board content is sparse and would need EDHB's route/enemy/tower density to avoid feeling empty. |
| `desktop/option-03` | Best top-down battlefield structure: strong central route, bottom build tray, compact side details, clear play/pause/reset controls. | The selected-tower and targeting details are too compressed and need more room in the DOM shell. |
| `desktop/option-04` | Good left intel rail plus right selected-unit rail, with strong command detail and bottom primary action. | The board grid can read less top-down, and the left log panel risks making the UI feel more debug-heavy than playable. |

Recommended desktop base: use `desktop/option-03` for board-first layout and bottom build tray, borrow `desktop/option-02` for the right-side selected-tower detail density and restrained panel styling.

## Mobile Review

| Option | Fit | Risks |
| --- | --- | --- |
| `mobile/option-01` | Good compact status, readable bottom build panel, and preserved board area. | Build panel is always large and may crowd selected-tower workflows. |
| `mobile/option-02` | Strongest mobile command-tab model with bottom navigation, build deck, and simple top status. | Board treatment is very sparse and needs EDHB's actual route and range visuals. |
| `mobile/option-03` | Strongest selected-tower detail surface, including sell, targeting, and upgrade protocols. | Board style risks isometric influence and the lower panel can dominate the viewport. |
| `mobile/option-04` | Cleanest board-first build flow with a focused construct dialog and bottom tabs. | The modal approach needs careful handling so tower detail and targeting do not become too many popups. |

Recommended mobile base: use `mobile/option-02` for persistent bottom navigation and tab structure, borrow `mobile/option-04` for focused build dialogs, and borrow `mobile/option-03` for selected-tower detail density.

## Implementation Guidance To Carry Forward

- Keep the Pixi board top-down and reject any generated angled tile/cube treatment.
- Use a compact top status rail for money, lives, wave progress, and pause/reset.
- Desktop should favor a board-first layout with a bottom build tray plus one command side rail for selected details.
- Mobile should favor persistent bottom tabs plus a focused command panel or drawer, not a tiny board preview.
- Future tabs can be visible as restrained placeholders: Build, Tower, Target, Intel, Upgrades, Walls.
- Replace generated fictional labels such as `Vector Command`, `Laser Node`, or `Tactical Override` with EDHB's current concepts.
