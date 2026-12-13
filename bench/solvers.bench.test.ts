import { writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Level } from '@/engine/core/level'
import { createRng } from '@/engine/core/prng'
import { growRegions, randomSolution, solutionCells } from '@/engine/generate/regions'
import { solve, type SolveResult } from '@/engine/solve/solver'
import { solveRowBitmask } from '@/engine/solve/solverRowBitmask'
import { solveSat } from './satSolver'

// Run with `npm run bench`. Prints one table: time to answer "0, 1 or at least 2 solutions?"
// on random-region levels (the generator's question), per solver and size. Result: bench/last-run.md.
// 16 is the max size (D-004). capped = gave up after NODE_CAP nodes, so a run always ends.

const SIZES = [8, 12, 16]
const LEVELS_PER_SIZE = 20
const NODE_CAP = 200_000

function randomLevel(size: number, seed: number): Level {
  const rng = createRng(seed)
  return { size, regions: growRegions(size, solutionCells(randomSolution(size, rng)), rng) }
}

interface Row {
  size: number
  solver: string
  medianMs: number
  maxMs: number
  capped: number
}

function measure(name: string, size: number, levels: Level[], run: (l: Level) => SolveResult, rows: Row[]) {
  const times: number[] = []
  let capped = 0
  const counts: number[] = []
  for (const level of levels) {
    const t0 = performance.now()
    const result = run(level)
    times.push(performance.now() - t0)
    if (!result.complete) capped++
    counts.push(result.solutions.length)
  }
  times.sort((a, b) => a - b)
  rows.push({
    size,
    solver: name,
    medianMs: Number((times[Math.floor(times.length / 2)] as number).toFixed(2)),
    maxMs: Number((times[times.length - 1] as number).toFixed(2)),
    capped,
  })
  return counts
}

describe('solver benchmark', () => {
  it('compares solvers on random-region levels', () => {
    const rows: Row[] = []
    for (const size of SIZES) {
      const levels = Array.from({ length: LEVELS_PER_SIZE }, (_, i) => randomLevel(size, 7919 * (i + 1) + size))
      // Warm-up so JIT compilation does not land on the first measured size.
      for (const level of levels.slice(0, 3)) solve(level, { maxNodes: NODE_CAP })
      const reference = measure('propagation (MRV)', size, levels, (l) => solve(l, { limit: 2, maxNodes: NODE_CAP }), rows)
      if (size <= 16) {
        const sat = measure('SAT (logic-solver)', size, levels, (l) => solveSat(l, 2), rows)
        expect(sat).toEqual(reference)
      }
      if (size <= 16) measure('row bitmask', size, levels, (l) => solveRowBitmask(l, { limit: 2, maxNodes: NODE_CAP }), rows)
    }
    // Vitest hides console output of passing tests: write the table to a file.
    const lines = ['| size | solver | median ms | max ms | capped |', '|---|---|---|---|---|']
    for (const r of rows) lines.push(`| ${r.size} | ${r.solver} | ${r.medianMs} | ${r.maxMs} | ${r.capped}/${LEVELS_PER_SIZE} |`)
    writeFileSync('bench/last-run.md', lines.join('\n') + '\n')
  }, 600_000)
})
