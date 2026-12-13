import { describe, expect, it } from 'vitest'
import { generateLevel } from '@/engine/generate/generator'
import { validateLevel } from '@/engine/core/level'
import { freeGroups, randomPatternSolution, validatePattern, type Pattern } from '@/engine/generate/pattern'
import { createRng } from '@/engine/core/prng'
import { solve } from '@/engine/solve/solver'

/** Builds a pattern from rows of characters: '.' free, '0'-'9' painted region ids. */
function draw(rows: string[]): Pattern {
  const size = rows.length
  return { size, cells: rows.flatMap((line) => [...line].map((c) => (c === '.' ? -1 : Number(c)))) }
}

// A "6" drawn with a hole (an enclosed free cell) and a bar, on a 10×10 board.
const SIX_AND_BAR = draw([
  '..........',
  '..........',
  '..000..1..',
  '..0....1..',
  '..000..1..',
  '..0.0..1..',
  '..000..1..',
  '..........',
  '..........',
  '..........',
])

describe('validatePattern', () => {
  it('accepts a valid drawing and an empty one', () => {
    expect(validatePattern(SIX_AND_BAR)).toBeNull()
    expect(validatePattern({ size: 6, cells: new Array(36).fill(-1) })).toBeNull()
  })

  it('names what is wrong', () => {
    expect(validatePattern({ size: 3, cells: new Array(9).fill(-1) })).toBe('size-out-of-range')
    expect(validatePattern({ size: 4, cells: new Array(15).fill(-1) })).toBe('wrong-cell-count')
    expect(validatePattern(draw(['1...', '....', '....', '....']))).toBe('missing-region')
    expect(validatePattern(draw(['0..0', '....', '....', '....']))).toBe('disconnected-region')
    expect(validatePattern(draw(['01..', '23..', '4...', '....']))).toBe('too-many-regions')
    // Three painted regions leave one free queen for two separate free groups.
    expect(validatePattern(draw(['.0..', '00..', '1111', '2222']))).toBe('free-cells-without-room')
  })
})

describe('freeGroups', () => {
  it('finds an enclosed pocket as its own group', () => {
    const { group, count } = freeGroups(SIX_AND_BAR)
    expect(count).toBe(2)
    expect(group[5 * 10 + 3]).not.toBe(group[0])
  })
})

describe('randomPatternSolution', () => {
  it('puts one queen in each painted region and one in the pocket', () => {
    const rng = createRng(9)
    for (let i = 0; i < 20; i++) {
      const solution = randomPatternSolution(SIX_AND_BAR, rng)
      expect(solution).not.toBeNull()
      const cells = solution!.map((col, row) => row * 10 + col)
      const ids = cells.map((cell) => SIX_AND_BAR.cells[cell])
      expect(ids.filter((id) => id === 0)).toHaveLength(1)
      expect(ids.filter((id) => id === 1)).toHaveLength(1)
      expect(cells).toContain(5 * 10 + 3)
    }
  })
})

describe('generateLevel with a pattern', () => {
  it('keeps the drawing exactly and has exactly one solution', () => {
    for (let seed = 1; seed <= 5; seed++) {
      const result = generateLevel({ size: 10, seed, pattern: SIX_AND_BAR })
      expect(result.ok, `seed ${seed}`).toBe(true)
      if (!result.ok) continue
      expect(validateLevel(result.level)).toBeNull()
      SIX_AND_BAR.cells.forEach((id, cell) => {
        if (id >= 0) expect(result.level.regions[cell]).toBe(id)
        else expect(result.level.regions[cell]).toBeGreaterThanOrEqual(2)
      })
      const check = solve(result.level, { limit: 2 })
      expect(check.complete).toBe(true)
      expect(check.solutions).toEqual([result.solution])
    }
  })

  it('is reproducible for the same drawing and seed', () => {
    expect(generateLevel({ size: 10, seed: 7, pattern: SIX_AND_BAR })).toEqual(
      generateLevel({ size: 10, seed: 7, pattern: SIX_AND_BAR }),
    )
  })

  it('takes a fully painted board as is when it is unique', () => {
    const level = generateLevel({ size: 6, seed: 4 })
    if (!level.ok) throw new Error('generation failed')
    const result = generateLevel({ size: 6, seed: 1, pattern: { size: 6, cells: level.level.regions } })
    expect(result.ok && result.level.regions).toEqual(level.level.regions)
  })
})

describe('generateLevel on an impossible drawing', () => {
  it('stops at once when no queen placement exists', () => {
    // Two one-cell zones in the same row: their queens would share it.
    const pattern = draw(['0.1...', '......', '......', '......', '......', '......'])
    const result = generateLevel({ size: 6, seed: 1, pattern })
    expect(result).toMatchObject({ ok: false, reason: 'no-queen-placement', attempts: 1 })
  })
})
