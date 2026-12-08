import { isRegionConnected, orthogonalNeighbours, type Level } from './level'
import { createRng, type Rng } from './prng'
import { fillRegions, randomSolution, solutionCells } from './regions'
import { solve, type Solution } from './solver'

export interface GenerateOptions {
  size: number
  seed: number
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
  | { ok: false; reason: 'attempts-exhausted'; attempts: number; checks: number; solverNodes: number }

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
 * Every limit counts steps, never time, so a (size, seed) pair always gives the same level.
 */
export function generateLevel(options: GenerateOptions): GenerateResult {
  const { size, seed } = options
  const maxAttempts = options.maxAttempts ?? 50
  const maxMoves = options.maxMovesPerAttempt ?? 10 * size
  const nodeCap = options.solverNodeCap ?? 50_000
  const rng = createRng(seed)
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

    const target = randomSolution(size, rng)
    const queenCells = solutionCells(target)
    const isQueen = new Uint8Array(size * size)
    const regions = new Array<number>(size * size).fill(-1)
    queenCells.forEach((cell, id) => {
      isQueen[cell] = 1
      regions[cell] = id
    })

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
    for (const cell of queenCells) pushNeighbours(cell)
    while (frontier.length > 0) {
      const index = rng.int(frontier.length)
      const cell = frontier[index] as number
      frontier[index] = frontier[frontier.length - 1] as number
      frontier.pop()
      inFrontier[cell] = 0
      const choices = rng.shuffle([
        ...new Set(orthogonalNeighbours(size, cell).map((nb) => regions[nb] as number).filter((r) => r >= 0)),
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
    fillRegions(size, regions, rng)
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
      if (!breakSolution(size, regions, isQueen, other, rng)) break
    }
    if (solved) return { ok: true, level: { size, regions }, solution: target, attempts: attempt, checks, solverNodes }
  }
  return { ok: false, reason: 'attempts-exhausted', attempts: maxAttempts, checks, solverNodes }
}

/**
 * Breaks the second solution \`other\`: the only way is to move one of its queen cells
 * (not a target queen) into another region. Tries that directly; when every such cell is
 * stuck (surrounded by its own region, or a cut point of it), moves instead the nearest
 * movable cell of that region, which brings the border closer for the next round.
 * Old regions always stay connected. Returns false when nothing can move.
 */
function breakSolution(size: number, regions: number[], isQueen: Uint8Array, other: Solution, rng: Rng): boolean {
  const candidates = rng.shuffle(solutionCells(other).filter((cell) => !isQueen[cell]))
  for (const cell of candidates) {
    if (tryMove(size, regions, cell, rng)) return true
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
        if (!isQueen[cell] && tryMove(size, regions, cell, rng)) return true
      }
      layer = next
    }
  }
  return false
}

/** Moves \`cell\` to a random neighbouring region if its own region stays connected. */
function tryMove(size: number, regions: number[], cell: number, rng: Rng): boolean {
  const from = regions[cell] as number
  const targets = rng.shuffle([
    ...new Set(orthogonalNeighbours(size, cell).map((nb) => regions[nb] as number).filter((r) => r !== from)),
  ])
  for (const to of targets) {
    regions[cell] = to
    if (isRegionConnected({ size, regions }, from)) return true
    regions[cell] = from
  }
  return false
}
