Create UI mockup options for the requested EDHB feature.

Use the requested feature for layout, content, workflow, and information architecture.
Use any supplied reference only for visual language: palette, typography, spacing rhythm, corner radius, shadows, density, icon feel, and component treatment.
Do not clone the reference screen's layout or content unless the feature prompt explicitly asks for that.
Favor a tactical, readable, board-first strategy game interface over marketing-page composition.

## Feature Request
# EDHB New Game Hub Mockup Prompt

Design a first-screen game hub for EDHB, a tactical 2D hex tower-defense browser game. The app currently has a Pixi battlefield canvas and a restrained DOM command shell. This new screen should load first, before gameplay starts, and replace the current in-game Setup tab.

The hub must feel like a precise strategy tool, not a marketing landing page. Keep the visual language tactical, readable, compact, and work-focused. Use a dark battlefield foundation, restrained panels, teal command accents, amber projectile/reward accents, red danger/error accents, and high-contrast text. Keep cards and panels squared or lightly rounded, with deliberate spacing and no decorative hero layout.

Primary workflow:

- The player lands on this hub when the app opens.
- The player can start a new game from the hub.
- The player can adjust the existing generated map settings before starting: map shape and radius.
- The player can choose an existing authored map from the project/session catalog.
- The player can enter editor mode to build or edit maps using the existing editor workflow.
- The player can use current authored-map utility actions where they fit: copy JSON, import JSON, save to project when local-dev write access is available, and delete project maps when local-dev write access is available.
- After gameplay starts, the gameplay command shell should not include a Setup tab.
- Reset from gameplay returns to this hub instead of resetting the same locked map in place.

Information to show:

- Brand: HexagonsBestagons.
- Current mode: Generated, Authored, or Editor.
- Generated map summary: shape and radius.
- Authored map summary: selected map label and source.
- Editor entry with the active editor tools visible or reachable: Add, Erase, Entrance, Goal, Buildable.
- A clear Start Game action.
- A clear editor entry or editor mode action.
- A concise notice/status area for setup validation or project-map capability messages.
- A board preview area that makes the selected/generated map feel connected to the game, without overwhelming the setup controls.

Desktop layout goal:

- Board preview remains a strong first-viewport signal.
- Setup controls are grouped as a command hub, not buried in a sidebar tab.
- The Start Game action is prominent and easy to find.
- Generated, Authored, and Editor choices are easy to compare.
- Dense controls should be organized in a way that can scale without looking cluttered.

Mobile layout goal:

- The board preview remains visible, but controls should become a practical bottom or stacked command surface.
- Start Game must remain obvious without crowding editor/map actions.
- Text must fit without clipping or overlapping at phone width.

Constraints:

- Do not add new gameplay settings such as starting money, lives, difficulty, or wave options.
- Do not invent a production map library or account system.
- Do not create future placeholder sections.
- Do not use a marketing hero, decorative dashboard, or atmospheric image.
- Keep the design compatible with a hybrid Pixi canvas plus DOM controls.
- Prefer compact segmented controls, clear button groups, and readable stat/status rows.

## Extracted Style Signals
Colors: none detected
Font families: none detected
Corner radius: none detected
Shadows: none detected
Spacing: none detected

Generate polished, high-fidelity alternatives that are materially different from one another while staying consistent with these style signals.
