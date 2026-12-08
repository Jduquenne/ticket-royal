import { describe, expect, it } from 'vitest'
import { regionNeighbours, regionStyles } from './coloring'
import { CROSS, EMPTY, QUEEN, conflictingQueens, emptyMarks, isWon, type Mark } from './game'
import { generateLevel } from './generator'
import type { Level } from './level'

const stripes = (size: number): Level => ({ size, regions: Array.from({ length: size * size }, (_, i) => Math.floor(i / size)) })

describe('conflictingQueens', () => {
  it('flags queens sharing a column, a region or touching diagonally', () => {
    const level = stripes(5)
    const marks = emptyMarks(level)
    marks[0] = QUEEN // row 0 col 0
    marks[6] = QUEEN // row 1 col 1: touches diagonally, and row-regions differ
    marks[20] = QUEEN // row 4 col 0: same column as cell 0
    marks[23] = CROSS
    expect([...conflictingQueens(level, marks)].sort((a, b) => a - b)).toEqual([0, 6, 20])
  })

  it('accepts a valid placement as a win, and only with N queens', () => {
    const result = generateLevel({ size: 8, seed: 3 })
    if (!result.ok) throw new Error('generation failed')
    const marks: Mark[] = emptyMarks(result.level)
    result.solution.forEach((col, row) => {
      marks[row * 8 + col] = QUEEN
    })
    expect(isWon(result.level, marks)).toBe(true)
    marks[result.solution[0] as number] = EMPTY
    expect(isWon(result.level, marks)).toBe(false)
  })
})

describe('regionStyles', () => {
  it('gives unique styles up to 12 regions', () => {
    expect(regionStyles(stripes(10))).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
  })

  it('never gives the same style to two neighbouring regions above 12', () => {
    for (let seed = 1; seed <= 20; seed++) {
      for (const size of [13, 14, 16]) {
        const result = generateLevel({ size, seed })
        if (!result.ok) throw new Error('generation failed')
        const styles = regionStyles(result.level)
        const neighbours = regionNeighbours(result.level)
        styles.forEach((s, r) => {
          expect(s).toBeGreaterThanOrEqual(0)
          expect(s).toBeLessThan(12)
          for (const nb of neighbours[r]!) expect(styles[nb]).not.toBe(s)
        })
      }
    }
  }, 60_000)
})
