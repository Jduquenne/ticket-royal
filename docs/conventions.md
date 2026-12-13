# Conventions

## Code

- TypeScript strict (`strict`, `noUncheckedIndexedAccess`). No `any`.
- Named exports; one React component per file, file named after it (`Board.tsx`).
- Files and folders: `camelCase.ts` for modules, `PascalCase.tsx` for components.
- A new file goes into the folder of its concern (`docs/architecture.md`); a folder holds one feature or one engine concern, not a kind of file.
- Inside `src/`, imports are relative; `tests/` and `bench/` import `src/` through `@/`.
- French strings go into the `src/i18n/fr/` file of their domain; styles into the `src/styles/` file of their area.
- No visible scrollbar, anywhere (D-029): a global rule in `src/styles/base.css` hides them; never bring one back on a new screen, element or library widget.
- Code, comments, identifiers, commit messages and docs in English. UI strings in French, through i18next only.
- Comments explain *why*, not *what*.
- Lint with oxlint (the create-vite default); no formatter dependency for now.

## Tests

- Vitest, in `tests/` with the same folders as `src/`: `src/engine/solve/solver.ts` → `tests/engine/solve/solver.test.ts`.
- `engine` is unit-tested; every solver/generator change keeps the tests green.
- Randomized tests use a fixed seed so failures reproduce.

## Verification

`npm run check` runs lint, typecheck, tests and build. It must pass before any commit.

## Commits

Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`, `test:`, `perf:`, `refactor:`), small and focused, no signature lines.
