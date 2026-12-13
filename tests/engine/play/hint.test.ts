import { describe, expect, it } from 'vitest'
import { CROSS, EMPTY, QUEEN, isWon, type Mark } from '@/engine/play/game'
import { generateLevel } from '@/engine/generate/generator'
import { findHint } from '@/engine/play/hint'

describe('findHint', () => {
  it('solves whole levels by following hints only, never asking to cross a solution cell', () => {
    for (const [size, seed] of [[6, 1], [8, 2], [10, 3], [12, 4], [14, 5]] as const) {
      const result = generateLevel({ size, seed })
      if (!result.ok) throw new Error('generation failed')
      const { level, solution } = result
      const isSolution = (cell: number) => solution[Math.floor(cell / size)] === cell % size
      let marks: Mark[] = new Array<Mark>(size * size).fill(EMPTY)
      let hints = 0
      while (!isWon(level, marks) && hints < 500) {
        const hint = findHint(level, solution, marks)
        hints++
        expect(hint.kind).not.toBe('reveal')
        expect(hint.targets.length).toBeGreaterThan(0)
        marks = [...marks]
        for (const cell of hint.targets) {
          expect(marks[cell], `${hint.kind} targets a cell already done`).not.toBe(hint.action === 'queen' ? QUEEN : CROSS)
          if (hint.action === 'queen') {
            expect(isSolution(cell)).toBe(true)
            marks[cell] = QUEEN
          } else {
            expect(isSolution(cell), `size ${size}: ${hint.kind} crosses a solution cell`).toBe(false)
            marks[cell] = CROSS
          }
        }
      }
      expect(isWon(level, marks), `size ${size}`).toBe(true)
    }
  })

  it('points out a cross on a solution cell first', () => {
    const result = generateLevel({ size: 8, seed: 7 })
    if (!result.ok) throw new Error('generation failed')
    const marks: Mark[] = new Array<Mark>(64).fill(EMPTY)
    const cell = 3 * 8 + (result.solution[3] as number)
    marks[cell] = CROSS
    expect(findHint(result.level, result.solution, marks)).toMatchObject({ kind: 'wrongCross', targets: [cell], action: 'uncross' })
  })
})
