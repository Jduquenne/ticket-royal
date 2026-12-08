# Specification

## Game rules

An N×N grid is split into N connected regions. The player places N queens:

- exactly one per row, one per column and one per region;
- two queens never touch, not even diagonally.

A level is valid only if it has **exactly one** solution, proven by the solver.

## Features

Priority: **must** (needed for a playable tool), **should** (planned soon), **later** (not scheduled).

### Engine

| ID | Feature | Priority |
|---|---|---|
| F-01 | Solver that finds a solution and proves uniqueness (stops at 2 solutions) | must |
| F-02 | Generator for sizes 4×4 to 16×16 (32 and 64 deferred, see D-004) | must |
| F-03 | Seed: the same size + seed reproduces the same level | must |
| F-04 | Varied region shapes | must |
| F-05 | Generation runs in a Web Worker, with progress and cancel | must |
| F-06 | Generation limits count attempts, never wall-clock time (keeps seeds reproducible) | must |
| F-07 | Solver benchmark: bitmask backtracking + propagation vs a JS SAT solver | must |
| F-08 | Locked painted regions (heart, spiral, letter...): the generator completes the rest or says clearly it failed | should |
| F-09 | Logic solver: levels solvable without guessing, difficulty rating | later |
| F-10 | Batch export | later |
| F-11 | Sizes 32×32 and 64×64 | later |

### Game

| ID | Feature | Priority |
|---|---|---|
| F-20 | Tap/click: empty → cross; second tap within ~250 ms → queen; tap on cross or queen → empty (D-005) | must |
| F-21 | Drag from an empty cell crosses every empty cell the pointer passes over | must |
| F-22 | Mouse and touch; plays well on a tablet | must |
| F-23 | Conflicts highlighted (row, column, region, touching queens) | must |
| F-24 | Win detected | must |
| F-25 | Reset the board | must |
| F-26 | Undo / redo | must |
| F-27 | Thick borders between regions | must |
| F-28 | Queen drawn by a single swappable SVG component | must |
| F-29 | Timer, off by default, the player turns it on (D-006) | should |
| F-30 | Optional automatic crosses around a new queen, off by default, removed with the queen (D-011) | must |
| F-33 | Dead row, column or region (all crossed, no queen) marked without color alone (D-011) | must |
| F-31 | Zoom and pan for large grids | later |
| F-32 | Amusement park theme (D-021, D-023, D-024): park skin, kiosk queens, visitors reacting around the board | done (first version) |
| F-35 | Campaign by Lands of 50 levels: Land select and level grid with stars, medals and replay (D-023, D-024) | done |
| F-36 | Screens laid out as in the mockup: top bar with settings, level with mascot and big buttons, settings screen, victory screen (D-025) | done |
| F-34 | Isometric board as an option, entrance pavilions as queens, landscape fullscreen on phones (D-022) | should |

### Colorblind mode

| ID | Feature | Priority |
|---|---|---|
| F-40 | Toggle in one click, choice remembered (localStorage) | must |
| F-41 | Each color also has its own pattern; no pattern looks like the cross or the queen | must |
| F-42 | Palette varies lightness, not only hue | must |
| F-43 | Up to 12 regions: unique color+pattern pairs; above 12, pairs are reused but never on two neighbouring regions (graph coloring) | must |
| F-44 | Preview screen showing the 12 pairs side by side, for the owner's visual check | must |

### Import / export

| ID | Feature | Priority |
|---|---|---|
| F-50 | Export a level as JSON: grid only, no solution (D-007) | must |
| F-51 | Import JSON: format checked, uniqueness re-proven before play | must |
| F-52 | Files keep the owner's chosen region styles (format version 2, version 1 still read) | must |

### Pattern editor (D-012)

| ID | Feature | Priority |
|---|---|---|
| F-55 | Paint regions with a brush (click or drag), eraser, add/delete zones, clear | must |
| F-56 | Pick the color+pattern of each painted region among the 12 | must |
| F-57 | Generate around the drawing (drawing kept exactly, one queen per painted region); seeds tried automatically (D-013), progress, cancel, clear failure message | must |
| F-58 | Invalid drawings explained before generating (split zone, too many zones, isolated free cells) | must |
| F-59 | Play or export the generated level from the editor; "Jouer ma grille créée" on the game screen (D-014) | must |
| F-5B | Drawing and last created level survive a page reload; the current screen too (D-014) | must |
| F-5A | Templates: digits, heart, star, egg, tree, face (D-015) | must |
| F-5C | Muted background around the drawing, on by default (D-015) | must |
| F-5D | Fill, rectangle and mirror tools; full reset (D-015) | must |
| F-5E | Feasibility line while drawing: Faisable / Difficile / Impossible (D-015) | must |
| F-6A | Difficulty rating by human-like deductions (D-016) | must |
| F-6B | Campaign: paliers of 10 levels, lives, red crosses, win streak, progress kept (D-017) | must |
| F-6D | Campaign hint: next deduction from the player's board, explained, costs a life (never the last) (D-018) | must |
| F-6E | Campaign stars (3 − wrong queens − hints, min 1), replay of won levels, 3 lives everywhere (D-019) | must |
| F-6F | Campaign teaching: rules panel, technique cards, free hints in the first palier, visible reason for a disabled hint (D-019) | must |
| F-6G | Palier gate at 20 stars of 30 (first palier exempt) and medals bronze/silver/gold (D-020) | must |
| F-6C | Campaign: level number drawn on every 5th level when it can be drawn (D-017) | must |

### Interface

| ID | Feature | Priority |
|---|---|---|
| F-60 | French UI, every string through i18next (D-003) | must |
