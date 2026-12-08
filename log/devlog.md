# Devlog

Newest on top.

## 2026-12-08 — Phase 1: solver and benchmark

- `src/engine/solver.ts`: backtracking on the most constrained unit (row, column or region), bitset propagation: a cell that attacks every candidate of an open unit is removed. Counts solutions up to a limit (2 proves uniqueness), optional node cap.
- `src/engine/solverRowBitmask.ts`: row-by-row bitmask baseline. `bench/satSolver.ts`: MiniSat via logic-solver.
- Tests: both engine solvers match a brute-force reference on 160 random levels (4×4 to 7×7).
- Benchmark (`npm run bench`, table in D-009): propagation wins up to 16×16 (median < 1 ms) but has a heavy tail (178 ms worst at 16, gives up on 7/20 at 24). Confirms D-004.

### Still open
- D-009 is provisional until the owner confirms.
- Heavy tail of the solver: re-measure on the generator workload.

## 2026-12-08 — Phase 0: framing

- Scaffolded with `create-vite` 9.4.0 (`react-ts`): Vite 8.4, React 19.3, TypeScript 7.0, oxlint 1.94 (the template replaced ESLint with oxlint).
- Added Vitest 5.1.2, i18next 27.2.11, react-i18next 18.0.3. Strict TS + `noUncheckedIndexedAccess`.
- Wrote AGENTS.md, docs (spec, architecture, conventions, roadmap, decisions D-001 to D-008) and `.claude/settings.json` (denies push and history rewrites).
- `npm run check` green on the skeleton.

### Still open
- Rollercoaster theme: what replaces the queen (front car suggested) — owner to decide later.
- Owner overnight go (2026-12-08): build phases 1 to 4 without stopping, functional game first, design later.
