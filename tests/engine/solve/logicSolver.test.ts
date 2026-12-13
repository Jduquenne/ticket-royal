import { describe, expect, it } from 'vitest'
import { generateLevel } from '@/engine/generate/generator'
import { solveLogically } from '@/engine/solve/logicSolver'

describe('solveLogically', () => {
  it('finds the true solution whenever it solves, and never claims more', () => {
    let solved = 0
    for (let size = 5; size <= 10; size++) {
      for (let seed = 1; seed <= 8; seed++) {
        const result = generateLevel({ size, seed })
        if (!result.ok) throw new Error('generation failed')
        const logic = solveLogically(result.level)
        if (logic.tier === null) {
          expect(logic.solution).toBeNull()
          continue
        }
        solved++
        expect(logic.solution, `size ${size} seed ${seed}`).toEqual(result.solution)
        expect(Object.values(logic.steps).reduce((a, b) => a + b, 0)).toBeGreaterThan(0)
      }
    }
    expect(solved).toBeGreaterThan(0)
  })
})
