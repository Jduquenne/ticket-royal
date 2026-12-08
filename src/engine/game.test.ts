import { describe, expect, it } from 'vitest'
import { regionNeighbours, regionStyles } from './coloring'
import {
  AUTO_CROSS,
  CROSS,
  EMPTY,
  QUEEN,
  addAutoCrosses,
  conflictingQueens,
  deadUnits,
  emptyMarks,
  isWon,
  pruneAutoCrosses,
  type Mark,
} from './game'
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

describe('auto-crosses', () => {
  it('crosses the empty cells a new queen rules out, keeping marks already there', () => {
    const level = stripes(5) // region = row
    const marks = emptyMarks(level)
    marks[2] = CROSS // row 0, set by the player
    marks[12] = QUEEN // row 2 col 2
    const next = addAutoCrosses(level, marks, 12)
    const auto = next.flatMap((m, cell) => (m === AUTO_CROSS ? [cell] : []))
    // Row 2, column 2, and the touching cells of rows 1 and 3.
    expect(auto).toEqual([6, 7, 8, 10, 11, 13, 14, 16, 17, 18, 22].sort((a, b) => a - b))
    expect(next[2]).toBe(CROSS)
    expect(next[12]).toBe(QUEEN)
  })

  it('removes with a queen only the auto-crosses no other queen rules out', () => {
    const level = stripes(5)
    let marks: Mark[] = emptyMarks(level)
    marks[0] = QUEEN // row 0 col 0
    marks = addAutoCrosses(level, marks, 0)
    marks[13] = QUEEN // row 2 col 3
    marks = addAutoCrosses(level, marks, 13)
    marks[24] = CROSS // player's own cross, ruled out by nobody
    marks[13] = EMPTY
    const next = pruneAutoCrosses(level, marks)
    expect(next[11]).toBe(EMPTY) // row 2: only the removed queen ruled it out
    expect(next[10]).toBe(AUTO_CROSS) // row 2 but also column 0, still ruled out by the queen on 0
    expect(next[18]).toBe(EMPTY) // column 3, row 3
    expect(next[5]).toBe(AUTO_CROSS) // column 0: still ruled out by the queen on 0
    expect(next[6]).toBe(AUTO_CROSS) // touches the queen on 0
    expect(next[24]).toBe(CROSS)
  })
})

describe('deadUnits', () => {
  it('reports rows, columns and regions with every cell crossed', () => {
    const level: Level = { size: 4, regions: [0, 0, 1, 1, 0, 0, 1, 1, 2, 2, 3, 3, 2, 2, 3, 3] }
    const marks: Mark[] = emptyMarks(level)
    for (const cell of [0, 1, 2, 3]) marks[cell] = CROSS // row 0
    marks[4] = AUTO_CROSS // with 0 and 1 left: region 0 needs cell 5 too
    marks[5] = AUTO_CROSS
    expect(deadUnits(level, marks)).toEqual({ rows: [0], cols: [], regions: [0] })
    marks[8] = CROSS
    marks[12] = CROSS // column 0 now fully crossed
    expect(deadUnits(level, marks).cols).toEqual([0])
    marks[12] = QUEEN // a queen keeps its column alive
    expect(deadUnits(level, marks).cols).toEqual([])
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

describe('regionStyles with chosen styles', () => {
  it('keeps the chosen styles and gives the others unused ones up to 12 regions', () => {
    const styles = regionStyles({ ...stripes(6), styles: [3, 0] })
    expect(styles).toEqual([3, 0, 1, 2, 4, 5])
  })

  it('keeps the chosen styles above 12 regions, neighbours still differ', () => {
    const result = generateLevel({ size: 14, seed: 2 })
    if (!result.ok) throw new Error('generation failed')
    const level = { ...result.level, styles: [7, 7, 2] }
    const styles = regionStyles(level)
    expect(styles.slice(0, 3)).toEqual([7, 7, 2])
    const neighbours = regionNeighbours(level)
    styles.forEach((s, r) => {
      if (r < 3) return
      for (const nb of neighbours[r]!) expect(styles[nb]).not.toBe(s)
    })
  })
})

describe('regionStyles with a muted background', () => {
  it('gives the other regions muted styles, never alike between neighbours', () => {
    for (const size of [6, 10, 16]) {
      for (let seed = 1; seed <= 10; seed++) {
        const result = generateLevel({ size, seed })
        if (!result.ok) throw new Error('generation failed')
        const level = { ...result.level, styles: [1, 3], background: 'muted' as const }
        const styles = regionStyles(level)
        expect(styles.slice(0, 2)).toEqual([1, 3])
        const neighbours = regionNeighbours(level)
        styles.forEach((s, r) => {
          if (r < 2) return
          expect(s, `size ${size} seed ${seed}`).toBeGreaterThanOrEqual(12)
          for (const nb of neighbours[r]!) expect(styles[nb]).not.toBe(s)
        })
      }
    }
  })
})
