# Roadmap

## Current focus

Phase 6 — difficulty: logic solver and measurement done; waiting for the owner to choose how to generate by difficulty.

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

### Later
- Generate by difficulty; batch export; rollercoaster theme; 32×32 and 64×64 with zoom and pan.
