import { orthogonalNeighbours } from './level'
import type { Rng } from './prng'
import type { Solution } from './solver'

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
  const frontiers: number[][] = seeds.map(() => [])
  seeds.forEach((cell, id) => {
    regions[cell] = id
  })
  seeds.forEach((cell, id) => {
    for (const next of orthogonalNeighbours(size, cell)) if (regions[next] === -1) frontiers[id]!.push(next)
  })
  let remaining = size * size - seeds.length
  while (remaining > 0) {
    // Pick a region that can still grow.
    const growable: number[] = []
    for (let id = 0; id < frontiers.length; id++) if (frontiers[id]!.length > 0) growable.push(id)
    if (growable.length === 0) throw new Error('growRegions: free cells unreachable')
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
  return regions
}

/** Cell indices of the queens of a solution. */
export function solutionCells(solution: Solution): number[] {
  const size = solution.length
  return solution.map((col, row) => row * size + col)
}
