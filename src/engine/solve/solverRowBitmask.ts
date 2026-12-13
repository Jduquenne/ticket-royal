import type { Level } from '../core/level'
import type { SolveOptions, SolveResult, Solution } from './solver'

/**
 * Baseline solver for the benchmark: plain row-by-row backtracking with bitmasks
 * (used columns, used regions, columns touching the previous queen). No propagation.
 * Limited to size <= 31 (32-bit masks).
 */
export function solveRowBitmask(level: Level, options: SolveOptions = {}): SolveResult {
  const limit = options.limit ?? 2
  const maxNodes = options.maxNodes ?? Number.POSITIVE_INFINITY
  const n = level.size
  if (n > 31) throw new Error('solveRowBitmask supports size <= 31')
  const full = (1 << n) - 1
  const regions = level.regions
  const queenCol = new Int32Array(n)
  const solutions: Solution[] = []
  let nodes = 0
  let aborted = false

  const search = (row: number, colMask: number, regionMask: number, prevCol: number): boolean => {
    if (row === n) {
      solutions.push(Array.from(queenCol))
      return solutions.length >= limit
    }
    let free = full & ~colMask
    if (prevCol >= 0) free &= ~((7 << prevCol) >> 1)
    const base = row * n
    while (free !== 0) {
      const bit = free & -free
      free ^= bit
      const col = 31 - Math.clz32(bit)
      const regionBit = 1 << (regions[base + col] as number)
      if (regionMask & regionBit) continue
      if (++nodes > maxNodes) {
        aborted = true
        return true
      }
      queenCol[row] = col
      if (search(row + 1, colMask | bit, regionMask | regionBit, col)) return true
    }
    return false
  }

  search(0, 0, 0, -1)
  return { solutions, complete: !aborted, nodes }
}
