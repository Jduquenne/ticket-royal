# Queens-like puzzle — agent guide

A Queens-style logic puzzle with a level generator that only accepts levels with a **proven unique solution**.
Local web app: React + TypeScript (strict) + Vite, no backend. The owner speaks French; code, comments and these docs are in English.

## Working rules (non-negotiable)

1. **Git**: the agent commits (Conventional Commits, clean focused commits, **no Co-Authored-By or other signature**). The agent **never pushes** and never rewrites history. `.claude/settings.json` enforces part of this.
2. **Architecture decisions belong to the owner**: propose options, trade-offs and a recommendation, wait, then record in `docs/decisions.md`.
3. **Work in phases**: do not start the next phase without the owner's go (unless the owner explicitly gave a multi-phase go).
4. **No over-engineering**: every dependency or layer answers a current need.
5. **No versions from memory**: use official generators, check versions with `npm view`.
6. **Honest progress**: what is not tested or measured is reported as such.

## Session routine

1. Read this file, the "Current focus" in `docs/roadmap.md`, and the latest entries of `log/devlog.md`.
2. Propose a plan, wait for validation, implement.
3. Verify with `npm run check` (lint, types, tests, build).
4. Update `log/devlog.md` (newest on top, with "Still open") and `docs/roadmap.md`, then commit.

## Where to look

| Need | File |
|---|---|
| Features and priorities (F-xx) | `docs/spec.md` |
| Folder layout, dependency rules | `docs/architecture.md` |
| Style, naming, tests | `docs/conventions.md` |
| Phases, current focus, definition of done | `docs/roadmap.md` |
| Validated decisions (D-xxx) | `docs/decisions.md` |
| How many different levels per size | `docs/level-counts.md` |
| Theme and game design proposal (park) | `docs/game-design.md` |
| Session journal | `log/devlog.md` |
