# Architecture

## Layout

```text
src/
  engine/      Pure TypeScript: grid model, solver, generator, PRNG, level format. No React, no DOM.
  worker/      Web Worker entry + typed messages; runs the generator off the main thread.
  ui/          React components (board, controls, colorblind palette, queen icon).
    park/      Drawings of the park theme (visitors, emotes, Land scenes, pixel icons), kept apart so an artist can redo them (D-024, docs/art-guide.md).
  i18n/        i18next setup and French strings.
  main.tsx     App entry.
bench/         Solver benchmarks (run with Node, not shipped).
docs/          Spec, architecture, conventions, roadmap, decisions.
log/           Development journal.
```

## Dependency rules

- `engine` imports nothing from `worker`, `ui`, `i18n`, React or the DOM. It runs in Node (tests, benchmarks) and in a worker.
- `worker` imports `engine` only.
- `ui` imports `engine` (types and pure helpers such as conflict checks) and talks to `worker` through typed messages.
- User-visible text lives in `i18n`; `engine` returns codes, never sentences.

## Data model

- A level is `{ size, regions }` where `regions` is a flat array of `size × size` region ids (row-major, ids `0..size-1`).
- Cell index = `row * size + col`.
- The solution is never stored in exported files (D-007).
