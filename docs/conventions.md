# Conventions

## Code

- TypeScript strict (`strict`, `noUncheckedIndexedAccess`). No `any`.
- Named exports; one React component per file, file named after it (`Board.tsx`).
- Files and folders: `camelCase.ts` for modules, `PascalCase.tsx` for components.
- Code, comments, identifiers, commit messages and docs in English. UI strings in French, through i18next only.
- Comments explain *why*, not *what*.
- Lint with oxlint (the create-vite default); no formatter dependency for now.

## Tests

- Vitest, files next to the code: `foo.ts` → `foo.test.ts`.
- `engine` is unit-tested; every solver/generator change keeps the tests green.
- Randomized tests use a fixed seed so failures reproduce.

## Verification

`npm run check` runs lint, typecheck, tests and build. It must pass before any commit.

## Commits

Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`, `test:`, `perf:`, `refactor:`), small and focused, no signature lines.
