import { describe, expect, it } from 'vitest'
import { generateLevel } from '@/engine/generate/generator'
import { validateLevel } from '@/engine/core/level'
import { solve } from '@/engine/solve/solver'

describe('generateLevel', () => {
  it('produces well-formed levels with exactly one solution, for every size', () => {
    for (let size = 4; size <= 16; size++) {
      for (let seed = 1; seed <= 3; seed++) {
        const result = generateLevel({ size, seed })
        expect(result.ok, `size ${size} seed ${seed}`).toBe(true)
        if (!result.ok) continue
        expect(validateLevel(result.level)).toBeNull()
        const check = solve(result.level, { limit: 2 })
        expect(check.complete).toBe(true)
        expect(check.solutions).toEqual([result.solution])
      }
    }
  })

  it('is reproducible: same size and seed give the same level', () => {
    const a = generateLevel({ size: 10, seed: 123 })
    const b = generateLevel({ size: 10, seed: 123 })
    const c = generateLevel({ size: 10, seed: 124 })
    expect(a).toEqual(b)
    expect(a.ok && c.ok && a.level.regions.join() !== c.level.regions.join()).toBe(true)
  })

  it('reports failure when the limits are too tight', () => {
    // A node cap of 1 makes every check inconclusive, so nothing can be accepted.
    const result = generateLevel({ size: 12, seed: 5, maxAttempts: 1, maxMovesPerAttempt: 0, solverNodeCap: 1 })
    expect(result.ok).toBe(false)
  })
})
