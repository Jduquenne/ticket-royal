import Logic from 'logic-solver'
import type { Level } from '@/engine/core/level'
import type { SolveResult, Solution } from '@/engine/solve/solver'

/**
 * SAT encoding solved by MiniSat (logic-solver): one boolean per cell, "exactly one" per row,
 * column and region, "at most one" for each pair of diagonal neighbours (orthogonal pairs are
 * already covered by rows and columns). Uniqueness: solve, forbid that assignment, solve again.
 */
export function solveSat(level: Level, limit = 2): SolveResult {
  const n = level.size
  const v = (cell: number) => `c${cell}`
  const solver = new Logic.Solver()
  for (let i = 0; i < n; i++) {
    const row: string[] = []
    const col: string[] = []
    for (let j = 0; j < n; j++) {
      row.push(v(i * n + j))
      col.push(v(j * n + i))
    }
    solver.require(Logic.exactlyOne(...row))
    solver.require(Logic.exactlyOne(...col))
  }
  for (let id = 0; id < n; id++) {
    const cells: string[] = []
    level.regions.forEach((r, cell) => {
      if (r === id) cells.push(v(cell))
    })
    solver.require(Logic.exactlyOne(...cells))
  }
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n; c++) {
      if (c > 0) solver.require(Logic.atMostOne(v(r * n + c), v((r + 1) * n + c - 1)))
      if (c < n - 1) solver.require(Logic.atMostOne(v(r * n + c), v((r + 1) * n + c + 1)))
    }
  }
  const solutions: Solution[] = []
  while (solutions.length < limit) {
    const found = solver.solve()
    if (!found) break
    const trueVars = found.getTrueVars()
    const cols = new Array<number>(n).fill(-1)
    for (const name of trueVars) {
      const cell = Number(name.slice(1))
      cols[Math.floor(cell / n)] = cell % n
    }
    solutions.push(cols)
    solver.forbid(Logic.and(...trueVars))
  }
  return { solutions, complete: true, nodes: 0 }
}
