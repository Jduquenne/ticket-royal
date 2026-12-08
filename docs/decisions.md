# Decisions

Validated by the owner. Newest at the bottom.

## D-001 — Stack (2026-12-08)

Vite 8 + React 19 + TypeScript 7 (strict), from `create-vite` 9.4.0 (`react-ts` template). The template now ships **oxlint** instead of ESLint: kept as-is. Tests with Vitest 5. No backend, no Rust.

## D-002 — Git (2026-12-08)

The agent makes the commits (Conventional Commits, no Co-Authored-By or other signature). It never pushes; push stays with the owner.

## D-003 — i18n (2026-12-08)

Options: homemade typed dictionary (no dependency) vs a library. **Chosen: library** — i18next + react-i18next, French only for now, keys typed through `CustomTypeOptions`.

## D-004 — Maximum size (2026-12-08)

16×16 maximum for now. 32×32 and 64×64 are judged too big to play; deferred (F-11).

## D-005 — Input gesture (2026-12-08)

- Tap/click an empty cell: a cross appears immediately.
- A second tap on that cell within ~250 ms turns the cross into a queen (no delay on the first tap).
- Tap/click a cross or a queen: the cell becomes empty.
- Drag from an empty cell: crosses on every empty cell crossed.
- The browser double-tap zoom is disabled on the board.

## D-006 — Player aids (2026-12-08)

Undo/redo and drag-to-cross: yes. **No automatic crosses**: the player places them. Timer: optional, off by default, turned on by the player.

## D-007 — Level files (2026-12-08)

Exported JSON contains the grid only, never the solution (no leaks). Levels are proven unique before export, and again on import.

## D-008 — Deployment (2026-12-08)

Local only (`npm run dev`) for now.
