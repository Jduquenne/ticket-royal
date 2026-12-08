# How many different levels per size

Measured on 2026-12-08 (generator of D-010, solver of D-009). "Level" = a split of the N×N board into N connected regions with exactly one solution; two levels are the same when their regions are the same (region numbers ignored).

## Levels per size

| Size | Different unique-solution levels | How it is known |
|---|---|---|
| 4×4 | **11 760** (exact) | Every split around both queen placements enumerated and checked (4 s) |
| 5×5 | at least ~500 000 (estimate) | Repeats among generated levels: 399 in 20 000 seeds |
| 6×6 | ~200 million or more (rough estimate) | 1 repeat in 20 000 seeds |
| 7×7 to 16×16 | astronomically many, not countable | No repeat seen (0 in 5 000 seeds at 8×8) |

The 5×5 and 6×6 estimates use the birthday rule (repeats ≈ samples² / 2 × count), which assumes the generator picks every level equally often. It does not (see below), so the real counts are higher.

## What the generator actually produces

- 4×4: not every level is equally likely. Distinct levels found: 100 000 seeds → 9 123, 300 000 → 10 489, 500 000 → 10 895 of the 11 760. Still rising slowly; whether all are reachable is not known.
- From 6×6 on, practically every seed gives a new level. The practical limit is then the number of seeds: 2³² ≈ 4.3 billion per size (the seed is a 32-bit number).
- In play: repeats are only noticeable at 4×4, sometimes 5×5.

## Queen placements per size (for reference)

Number of possible solutions on an empty board (one queen per row and column, no two touching), computed exactly:

| Size | Placements | Size | Placements |
|---|---|---|---|
| 4 | 2 | 11 | 5 296 790 |
| 5 | 14 | 12 | 63 779 034 |
| 6 | 90 | 13 | 831 283 558 |
| 7 | 646 | 14 | 11 661 506 218 |
| 8 | 5 242 | 15 | 175 203 184 374 |
| 9 | 47 622 | 16 | 2 806 878 055 610 |
| 10 | 479 306 | | |

At 4×4 the two placements mirror each other, so 4×4 players often meet the same queen positions.

## Method

One-off scripts, not kept in the repo: an exact enumeration for 4×4 (each placement, every assignment of the 12 other cells to the 4 regions, connectivity then uniqueness check), generator runs over consecutive seeds counting distinct levels, and a dynamic program over (used columns, last column) for placements.

## Capacity for an online game: unique grid per player at each level

Owner's target (2026-12-08, not decided, no online version planned yet: D-008): two players at the same level never get the same grid; a player never gets the same grid twice. A grid may come back for another player at another level.

Scheme: within one size, number the grids 0, 1, 2, … (seeds handed out in order, no random draw) and give player `p` at level `l` the grid `(p + l) mod M`, where `M` is the number of grids used for that size.

- At one level, players get different grids (different `p`).
- One player gets a different grid at each level (different `l`).
- It works as long as `M ≥ players` and `M ≥ levels at that size`.

| Size | Grids available (`M` max) | Players and levels at that size, each up to |
|---|---|---|
| 4×4 | 11 760 | 11 760, but only 2 queen placements: shared learning levels instead |
| 5×5 | ~500 000 or more (estimate) | ~500 000 (repeats grow when drawing many) |
| 6×6 | ~200 million (rough estimate) | ~200 million (repeats grow when drawing many) |
| 7×7 to 16×16 | 2³² ≈ 4.3 billion seeds | ~4.3 billion: no practical limit |

Limits of this estimate:

- Different seeds almost always give different grids from 7×7 on (no repeat seen in samples), but this is not proven at millions of grids: a server would keep a fingerprint of each grid and skip repeats.
- The 4.3 billion is the 32-bit seed of the current generator, not a property of the puzzle; a wider random generator would raise it.
- Two players comparing grids at different levels may see the same one.
