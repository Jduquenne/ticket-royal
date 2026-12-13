# Roadmap

## Current focus

Phase 7 — campaign mode (D-017), hints (D-018), stars and teaching (D-019), palier gate and medals (D-020) done. Theme chosen: amusement park (D-021, proposal in `docs/game-design.md`); isometric board kept as an option (D-022). Animated mockup on branch `mockup/park-ui` (`#maquette`); owner's verdict: clean but no soul. Decided (D-023): Lands of 50 levels, Land select and level grid, old-school cartoon pixel art with visitor emotes. Second mockup validated (layout); the park style is now in the game (D-024): skin, kiosk queens, visitors reacting around the board, campaign by Lands with a level grid. Screens now laid out as in the mockup (D-025): top bar with settings gear, level with pills, mascot bubble and big buttons, settings screen, victory screen. Source folders reorganized by concern, tests in `tests/` (D-026); the editor and campaign components split into smaller files. Level screen that never moves (D-027): hearts and stars in the top bar, the mascot only when useful, the board sized from the screen only. Free play and its tools in development only, the campaign alone in production (D-028). Addresses for every screen, guarded by the progress (D-030). Title screen, the game named "Ticket Royal" (D-031). GitHub Pages workflow (D-032), waiting for the repository. Next, for the owner: test on the phone, Land names and themes, an artist for the drawings (docs/art-guide.md), tickets once they have a use.

## Phases

Each phase ends with `npm run check` green, the devlog updated and a commit.

### Phase 0 — Framing ✅
- Spec, architecture, conventions, decisions, devlog, AGENTS.md.
- Vite skeleton with strict TS, Vitest, oxlint, i18next.
- **Done when**: `npm run check` passes on the skeleton.

### Phase 1 — Solver + benchmark ✅
- Bitmask backtracking solver with propagation; counts solutions up to a limit (2 = uniqueness proof).
- Comparison with a JS SAT solver on the same instances.
- **Done when**: tests prove correctness on known levels; a benchmark table (sizes 8, 12, 16; 32 for information) is in the devlog; the recommendation is recorded.

### Phase 2 — Generator ✅
- Place queens, grow regions, check uniqueness, move cells between neighbouring regions while another solution exists.
- Seeded PRNG; attempt limits, not time limits; worker with progress and cancel.
- **Done when**: tests show every generated level has exactly one solution and the same seed gives the same level; generation times per size are measured.

### Phase 3 — Game interface ✅ (owner checks pending: colors by eye, real tablet)
- Board with thick region borders, gesture D-005, drag-to-cross, conflicts, win, reset, undo/redo, optional timer, queen SVG component.
- Colorblind mode with patterns, graph coloring above 12 regions, palette preview screen.
- **Done when**: a generated level can be played to a win with mouse; touch is wired (tested by the owner on a tablet).

### Phase 4 — Import / export ✅
- JSON grid-only format, versioned; import re-proves uniqueness.
- **Done when**: export → import round-trip test passes; invalid files show a clear error.

### Phase 5 — Pattern editor ✅ (D-012)
- Paint and lock regions; the generator completes the rest or reports failure.
- **Done when**: a drawn "16" can be generated, played and exported with its colors; success rates for sample drawings are measured.

### Phase 6 — Difficulty (D-016) ✅ (solver and measurement)
- Human-like logic solver: techniques in four tiers, rating = hardest tier needed; no-guess check.
- Measure the tier distribution and rating time per size.
- **Done when**: the solver is tested against the search solver, and the distribution table is in the devlog. Generating by difficulty is a later step, after the owner sees the numbers.

### Phase 7 — Campaign (D-017) ✅
- Paliers of 10 (F F M F M F M D D TD), sizes per tier sliding up, lives (3, 1 for TD), red crosses, restart and lost streak at 0 lives, number drawn every 5th level, progress in the browser, next level prepared ahead.
- **Done when**: progress rules tested, a level played to a win and a loss in the browser, search times measured.

### Later
- Generate by difficulty; batch export; 32×32 and 64×64 with zoom and pan.
- Art direction and UI/UX: settings menu (board view, colorblind, timer, auto crosses), phone layout (the board is small, the controls take most of the screen), park look; installable app (PWA, needs hosting with https) for a real fullscreen.
