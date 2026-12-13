# Architecture

## Layout (D-026)

```text
src/
  main.tsx           App entry: i18n, fonts, styles, <App />.
  app/
    App.tsx          Production: the campaign only. Development: free play and its tools too (D-028).
                     Picks the screen from the address, holds the prefs and the free play level.
  router/            routes.ts (addresses, and what the progress lets an address show: pure, tested),
                     router.ts (History API, browser back button) (D-030).
  engine/            Pure TypeScript. No React, no DOM.
    core/            level.ts (model, validation, neighbours), prng.ts, coloring.ts (region styles).
    solve/           solver.ts (bitmask search, uniqueness proof), logicSolver.ts (human-like
                     techniques, difficulty tiers), solverRowBitmask.ts (variant kept for tests and bench).
    generate/        generator.ts, regions.ts (growing regions), pattern.ts (painted zones), templates.ts.
    play/            game.ts (marks, conflicts, auto crosses, win), hint.ts.
    campaign/        levels.ts (paliers, sizes, drawings, finding a level's grid), run.ts (lives,
                     wrong queens, hints, stars), progress.ts (progress, palier gate, medals), lands.ts.
    io/              levelFile.ts (versioned JSON import/export).
  worker/            One folder per Web Worker: its entry (*.worker.ts) and the client the UI calls.
    generator/       generator.worker.ts, client.ts, messages.ts.
    campaign/        campaign.worker.ts, client.ts.
  ui/                React, one folder per feature.
    board/           Flat and isometric boards, queen, cross, colorblind palette and patterns,
                     useGame (gestures, undo/redo), palette preview screen.
    freePlay/        Home screen: free play, its level state (useFreePlay) and game.
    campaign/        Campaign screen, Land select, level grid, victory, saved progress, hint text.
    editor/          Pattern editor, drawing tools, saved draft.
    settings/        Settings screen and saved prefs.
    splash/          Title screen (D-031).
    shared/          Parts used by several screens: top bar, pills, mascot bubble, timer, seed, download.
    park/            Drawings of the park theme (visitors, emotes, Land scenes, pixel icons, mascot),
                     kept apart so an artist can redo them (D-024, docs/art-guide.md).
  i18n/              i18next setup and typed keys.
    fr/              French strings, one file per domain (common, campaign, hint, editor, palette).
  styles/            CSS, one file per area; index.css imports them in cascade order.
tests/               Vitest unit tests, same folders as src/ (tests/engine/solve/solver.test.ts).
bench/               Solver and generator benchmarks (npm run bench, not shipped).
.github/workflows/   deploy.yml: build and publish on GitHub Pages (D-032).
docs/                Spec, architecture, conventions, roadmap, decisions.
log/                 Development journal.
```

`@/` points to `src/` (tsconfig `paths`, Vite and bench aliases). Tests and benchmarks import through
it; code inside `src/` keeps relative imports.

## Dependency rules

- `engine` imports nothing from `worker`, `ui`, `i18n`, React or the DOM. It runs in Node (tests, benchmarks) and in a worker.
- Inside `engine`: `core` imports nothing else; `solve` imports `core`; `generate` imports `core` and `solve`; `play`, `io` and `campaign` may import the folders above them.
- `worker` imports `engine` only.
- `ui` imports `engine` (types and pure helpers such as conflict checks) and talks to `worker` through its clients.
- `ui/park` holds drawings only: it imports nothing from the other `ui` folders.
- `router` imports `engine` only (types and pure helpers); `ui` and `app` may import `router`.
- `app` imports `ui`; nothing imports `app`.
- User-visible text lives in `i18n`; `engine` returns codes, never sentences.

## Styles

Plain global CSS, one file per area in `src/styles/`. The files are imported in the order of the
former single file, because later rules override earlier ones: a new rule goes into the file of its
area, and a file is never moved up or down in `index.css` without checking what it overrides.

## Data model

- A level is `{ size, regions }` where `regions` is a flat array of `size × size` region ids (row-major, ids `0..size-1`).
- Cell index = `row * size + col`.
- The solution is never stored in exported files (D-007).
