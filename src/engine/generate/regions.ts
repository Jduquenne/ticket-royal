import { orthogonalNeighbours } from '../core/level'
import type { Rng } from '../core/prng'
import type { Solution } from '../solve/solver'

/**
 * A random valid queen placement (one per row and column, no two touching),
 * found by randomized backtracking. Exists for every size >= 4.
 */
export function randomSolution(size: number, rng: Rng): Solution {
  const cols = new Int32Array(size)
  const used = new Uint8Array(size)
  const order = Array.from({ length: size }, (_, i) => i)
  const place = (row: number): boolean => {
    if (row === size) return true
    for (const col of rng.shuffle([...order])) {
      if (used[col]) continue
      if (row > 0 && Math.abs((cols[row - 1] as number) - col) <= 1) continue
      cols[row] = col
      used[col] = 1
      if (place(row + 1)) return true
      used[col] = 0
    }
    return false
  }
  if (!place(0)) throw new Error(`no queen placement for size ${size}`)
  return Array.from(cols)
}

/**
 * Grows `seeds.length` regions from the given seed cells by random flood fill:
 * at each step a random region takes a random free neighbouring cell. Regions stay connected.
 */
export function growRegions(size: number, seeds: readonly number[], rng: Rng): number[] {
  const regions = new Array<number>(size * size).fill(-1)
  seeds.forEach((cell, id) => {
    regions[cell] = id
  })
  if (!fillRegions(size, regions, rng)) throw new Error('growRegions: free cells unreachable')
  return regions
}

/**
 * Assigns every unassigned cell (region id -1) by random flood fill from the assigned ones.
 * Regions with an id below `frozenBelow` (painted by the owner, D-012) never grow.
 * Mutates `regions`. Regions stay connected if they were. Returns false when a cell cannot be
 * reached by a growing region (`regions` is then partly filled).
 */
export function fillRegions(size: number, regions: number[], rng: Rng, frozenBelow = 0): boolean {
  const regionCount = Math.max(...regions) + 1
  const frontiers: number[][] = Array.from({ length: regionCount }, () => [])
  let remaining = 0
  regions.forEach((id, cell) => {
    if (id < 0) {
      remaining++
      return
    }
    if (id < frozenBelow) return
    for (const next of orthogonalNeighbours(size, cell)) if (regions[next] === -1) frontiers[id]!.push(next)
  })
  while (remaining > 0) {
    const growable: number[] = []
    for (let id = 0; id < regionCount; id++) if (frontiers[id]!.length > 0) growable.push(id)
    if (growable.length === 0) return false
    const id = growable[rng.int(growable.length)] as number
    const frontier = frontiers[id] as number[]
    const index = rng.int(frontier.length)
    const cell = frontier[index] as number
    frontier[index] = frontier[frontier.length - 1] as number
    frontier.pop()
    if (regions[cell] !== -1) continue
    regions[cell] = id
    remaining--
    for (const next of orthogonalNeighbours(size, cell)) if (regions[next] === -1) frontier.push(next)
  }
  return true
}

/** Cell indices of the queens of a solution. */
export function solutionCells(solution: Solution): number[] {
  const size = solution.length
  return solution.map((col, row) => row * size + col)
}
