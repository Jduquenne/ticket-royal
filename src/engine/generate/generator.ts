import { isRegionConnected, orthogonalNeighbours, type Level } from '../core/level'
import { paintedCount, randomPatternSolution, type Pattern } from './pattern'
import { createRng, type Rng } from '../core/prng'
import { fillRegions, randomSolution, solutionCells } from './regions'
import { solve, type Solution } from '../solve/solver'

/** With a pattern: target queen placements tried per attempt before starting over. */
const MAX_TARGET_DRAWS = 200

export interface GenerateOptions {
  size: number
  seed: number
  /** Regions painted by the owner, kept exactly as drawn (D-012). Its size must equal `size`. */
  pattern?: Pattern
  /** Fresh starts (new queens, new regions) before giving up. Default 50. */
  maxAttempts?: number
  /** Repair moves per attempt before starting over. Default 10 × size. */
  maxMovesPerAttempt?: number
  /** Solver node cap per check; a repair check that hits it ends the attempt. Default 50 000. */
  solverNodeCap?: number
  /** Called after each solver check. */
  onProgress?: (progress: GenerateProgress) => void
}

export interface GenerateProgress {
  attempt: number
  maxAttempts: number
  /** Solver checks so far, all attempts included. */
  checks: number
}

export type GenerateResult =
  | { ok: true; level: Level; solution: Solution; attempts: number; checks: number; solverNodes: number }
  | {
      ok: false
      /** no-queen-placement: the drawing leaves no way to put one queen per row, column and painted zone. */
      reason: 'attempts-exhausted' | 'no-queen-placement'
      attempts: number
      checks: number
      solverNodes: number
    }

/**
 * Builds a level with exactly one solution.
 *
 * 1. Pick a random valid queen placement (the target solution). Each queen starts a region of
 *    one cell; every other cell is unassigned and cannot hold a queen, so the target is unique.
 * 2. Grow: take a random unassigned cell next to a region and give it to a neighbouring region
 *    only if the solution stays unique. Adding cells can only add solutions, so a cell refused
 *    by a region now will be refused later too; such pairs are not retried.
 * 3. Cells that no neighbouring region can take are assigned at random, then repaired: while a
 *    second solution exists, move one of its queen cells (never a target queen) to a
 *    neighbouring region, which breaks it; check again.
 * 4. Too many repair moves, or a check that hits the node cap: start over.
 *
 * With a pattern (D-012), painted regions keep their ids (0..count-1) and never change: the
 * target has one queen in each of them and at least one in each group of free cells; only the
 * other regions grow, move or take cells. If the painted regions plus the single-cell free regions
 * already allow a second solution, growing cannot fix it, so another target is drawn.
 *
 * Every limit counts steps, never time, so a (size, seed, pattern) triple always gives the same level.
 */
export function generateLevel(options: GenerateOptions): GenerateResult {
  const { size, seed } = options
  const maxAttempts = options.maxAttempts ?? 50
  const maxMoves = options.maxMovesPerAttempt ?? 10 * size
  const nodeCap = options.solverNodeCap ?? 50_000
  const rng = createRng(seed)
  const pattern = options.pattern
  if (pattern && pattern.size !== size) throw new Error('generateLevel: pattern size differs from size')
  const painted = pattern ? paintedCount(pattern) : 0
  let solverNodes = 0
  let checks = 0

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const check = (regions: number[]) => {
      const result = solve({ size, regions }, { limit: 2, maxNodes: nodeCap })
      solverNodes += result.nodes
      checks++
      options.onProgress?.({ attempt, maxAttempts, checks })
      return result
    }

    // 1. Target queens; each queen on a free cell starts a one-cell region.
    const start = (target: Solution) => {
      const regions = pattern ? [...pattern.cells] : new Array<number>(size * size).fill(-1)
      let nextId = painted
      for (const cell of solutionCells(target)) if (regions[cell] === -1) regions[cell] = nextId++
      return regions
    }
    let target: Solution | null = null
    let regions: number[] = []
    if (!pattern) {
      target = randomSolution(size, rng)
      regions = start(target)
    } else {
      // A start with a second solution cannot be fixed by growing: draw again (cheap).
      for (let draw = 0; draw < MAX_TARGET_DRAWS && !target; draw++) {
        const candidate = randomPatternSolution(pattern, rng)
        if (!candidate) {
          // Found none at all on the first try: the drawing itself rules them out, stop here.
          if (attempt === 1 && draw === 0) return { ok: false, reason: 'no-queen-placement', attempts: 1, checks, solverNodes }
          break
        }
        regions = start(candidate)
        const result = check(regions)
        if (result.complete && result.solutions.length === 1) target = candidate
      }
      if (!target) continue
    }
    const queenCells = solutionCells(target)
    // Cells that never move: target queens and painted cells.
    const fixed = new Uint8Array(size * size)
    regions.forEach((id, cell) => {
      if (id >= 0 && id < painted) fixed[cell] = 1
    })
    for (const cell of queenCells) fixed[cell] = 1

    // 2. Grow while keeping the solution unique.
    const refused = new Set<number>() // cell * size + region
    const frontier: number[] = []
    const inFrontier = new Uint8Array(size * size)
    const pushNeighbours = (cell: number) => {
      for (const nb of orthogonalNeighbours(size, cell)) {
        if (regions[nb] === -1 && !inFrontier[nb]) {
          inFrontier[nb] = 1
          frontier.push(nb)
        }
      }
    }
    for (const cell of queenCells) if ((regions[cell] as number) >= painted) pushNeighbours(cell)
    while (frontier.length > 0) {
      const index = rng.int(frontier.length)
      const cell = frontier[index] as number
      frontier[index] = frontier[frontier.length - 1] as number
      frontier.pop()
      inFrontier[cell] = 0
      const choices = rng.shuffle([
        ...new Set(orthogonalNeighbours(size, cell).map((nb) => regions[nb] as number).filter((r) => r >= painted)),
      ])
      for (const region of choices) {
        if (refused.has(cell * size + region)) continue
        regions[cell] = region
        const result = check(regions)
        if (result.complete && result.solutions.length === 1) break
        regions[cell] = -1
        refused.add(cell * size + region)
      }
      // Assigned cells open their neighbours; a refused cell comes back only if one of its
      // neighbours is assigned later (it may then touch a new region).
      if (regions[cell] !== -1) pushNeighbours(cell)
    }

    let unassigned = 0
    for (const r of regions) if (r === -1) unassigned++
    if (unassigned === 0) return { ok: true, level: { size, regions }, solution: target, attempts: attempt, checks, solverNodes }

    // 3. Assign the rest at random, then repair.
    if (!fillRegions(size, regions, rng, painted)) continue
    let solved = false
    for (let move = 0; move <= maxMoves; move++) {
      const result = check(regions)
      if (!result.complete) break
      if (result.solutions.length === 1) {
        solved = true
        break
      }
      const other = result.solutions.find((s) => s.join() !== target.join())
      if (!other || move === maxMoves) break
      if (!breakSolution(size, regions, fixed, painted, other, rng)) break
    }
    if (solved) return { ok: true, level: { size, regions }, solution: target, attempts: attempt, checks, solverNodes }
  }
  return { ok: false, reason: 'attempts-exhausted', attempts: maxAttempts, checks, solverNodes }
}

/**
 * Breaks the second solution `other`: the only way is to move one of its queen cells
 * (not a fixed cell: target queen or painted) into another, unpainted region. Tries that directly; when every such cell is
 * stuck (surrounded by its own region, or a cut point of it), moves instead the nearest
 * movable cell of that region, which brings the border closer for the next round.
 * Old regions always stay connected. Returns false when nothing can move.
 */
function breakSolution(
  size: number,
  regions: number[],
  fixed: Uint8Array,
  painted: number,
  other: Solution,
  rng: Rng,
): boolean {
  const candidates = rng.shuffle(solutionCells(other).filter((cell) => !fixed[cell]))
  for (const cell of candidates) {
    if (tryMove(size, regions, cell, painted, rng)) return true
  }
  for (const start of candidates) {
    const region = regions[start] as number
    // Breadth-first search inside the region, nearest cells first.
    const seen = new Set([start])
    let layer = [start]
    while (layer.length > 0) {
      const next: number[] = []
      for (const cell of layer) {
        for (const nb of orthogonalNeighbours(size, cell)) {
          if (seen.has(nb) || regions[nb] !== region) continue
          seen.add(nb)
          next.push(nb)
        }
      }
      for (const cell of rng.shuffle(next)) {
        if (!fixed[cell] && tryMove(size, regions, cell, painted, rng)) return true
      }
      layer = next
    }
  }
  return false
}

/** Moves `cell` to a random neighbouring unpainted region if its own region stays connected. */
function tryMove(size: number, regions: number[], cell: number, painted: number, rng: Rng): boolean {
  const from = regions[cell] as number
  const targets = rng.shuffle([
    ...new Set(orthogonalNeighbours(size, cell).map((nb) => regions[nb] as number).filter((r) => r !== from && r >= painted)),
  ])
  for (const to of targets) {
    regions[cell] = to
    if (isRegionConnected({ size, regions }, from)) return true
    regions[cell] = from
  }
  return false
}
