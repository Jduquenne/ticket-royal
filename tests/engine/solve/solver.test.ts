import { describe, expect, it } from 'vitest'
import { touchingCells, validateLevel, type Level } from '@/engine/core/level'
import { createRng } from '@/engine/core/prng'
import { growRegions, randomSolution, solutionCells } from '@/engine/generate/regions'
import { solve, uniqueSolution, type Solution } from '@/engine/solve/solver'
import { solveRowBitmask } from '@/engine/solve/solverRowBitmask'

/** Reference: try every column permutation. Only for small sizes. */
function bruteForce(level: Level): Solution[] {
  const n = level.size
  const out: Solution[] = []
  const cols: number[] = []
  const used = new Array<boolean>(n).fill(false)
  const go = (row: number) => {
    if (row === n) {
      const regionsSeen = new Set(cols.map((c, r) => level.regions[r * n + c]))
      if (regionsSeen.size === n) out.push([...cols])
      return
    }
    for (let c = 0; c < n; c++) {
      if (used[c]) continue
      if (row > 0 && Math.abs((cols[row - 1] as number) - c) <= 1) continue
      used[c] = true
      cols.push(c)
      go(row + 1)
      cols.pop()
      used[c] = false
    }
  }
  go(0)
  return out
}

const key = (s: Solution) => s.join(',')

function randomLevel(size: number, seed: number): Level {
  const rng = createRng(seed)
  const seeds = solutionCells(randomSolution(size, rng))
  return { size, regions: growRegions(size, seeds, rng) }
}

describe('solve', () => {
  it('finds every solution, same as brute force, on random small levels', () => {
    for (let size = 4; size <= 7; size++) {
      for (let seed = 1; seed <= 40; seed++) {
        const level = randomLevel(size, seed * 1000 + size)
        const expected = bruteForce(level).map(key).sort()
        const got = solve(level, { limit: 1_000_000 }).solutions.map(key).sort()
        const baseline = solveRowBitmask(level, { limit: 1_000_000 }).solutions.map(key).sort()
        expect(got).toEqual(expected)
        expect(baseline).toEqual(expected)
      }
    }
  })

  it('returns solutions that respect every rule', () => {
    const level = randomLevel(10, 42)
    for (const solution of solve(level, { limit: 50 }).solutions) {
      const cells = solutionCells(solution)
      expect(new Set(solution).size).toBe(10)
      expect(new Set(cells.map((c) => level.regions[c])).size).toBe(10)
      for (const cell of cells) {
        for (const other of touchingCells(10, cell)) expect(cells).not.toContain(other)
      }
    }
  })

  it('stops at the limit and reports maxNodes aborts', () => {
    // Stripes: region = row, many solutions.
    const size = 8
    const level: Level = { size, regions: Array.from({ length: size * size }, (_, i) => Math.floor(i / size)) }
    expect(validateLevel(level)).toBeNull()
    expect(solve(level, { limit: 2 }).solutions).toHaveLength(2)
    expect(uniqueSolution(level)).toBeNull()
    expect(solve(level, { limit: 1000, maxNodes: 3 }).complete).toBe(false)
  })

  it('never places a queen on an unassigned cell (region -1)', () => {
    const level = randomLevel(6, 99)
    const all = solve(level, { limit: 1_000_000 }).solutions
    expect(all.length).toBeGreaterThan(0)
    const first = all[0] as Solution
    // Unassign one queen cell of the first solution: that solution must disappear.
    const regions = [...level.regions]
    regions[solutionCells(first)[0] as number] = -1
    const rest = solve({ size: 6, regions }, { limit: 1_000_000 }).solutions
    expect(rest.map(key)).not.toContain(key(first))
    for (const s of rest) expect(all.map(key)).toContain(key(s))
  })

  it('agrees with brute force on a hand-made level', () => {
    // Solution rows→cols: [1, 3, 0, 2]. Each queen sits in its own region shaped so no other placement works.
    const level: Level = {
      size: 4,
      regions: [
        0, 1, 1, 1,
        0, 0, 2, 1,
        2, 2, 2, 3,
        2, 2, 3, 3,
      ],
    }
    expect(validateLevel(level)).toBeNull()
    expect(bruteForce(level).length).toBe(solve(level, { limit: 10 }).solutions.length)
  })
})
