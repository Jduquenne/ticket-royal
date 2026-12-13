import { describe, expect, it } from 'vitest'
import { generateLevel } from '@/engine/generate/generator'
import { exportLevel, importLevel } from '@/engine/io/levelFile'

const generated = (size: number, seed: number) => {
  const result = generateLevel({ size, seed })
  if (!result.ok) throw new Error('generation failed')
  return result
}

describe('level files', () => {
  it('round-trips a generated level, without the solution', () => {
    const { level, solution } = generated(9, 7)
    const exported = exportLevel(level)
    if (!exported.ok) throw new Error(exported.error)
    expect(exported.text).not.toContain('solution')
    expect(exported.text).not.toContain('seed')
    expect(JSON.parse(exported.text)).toMatchObject({ format: 'queens-level', version: 2, size: 9 })
    expect(exported.text).not.toContain('styles')
    const imported = importLevel(exported.text)
    expect(imported).toEqual({ ok: true, level })
    expect(solution).toHaveLength(9)
  })

  it('keeps the chosen styles (version 2) and still reads version 1', () => {
    const { level } = generated(8, 3)
    const styled = { ...level, styles: [5, 11] }
    const exported = exportLevel(styled)
    if (!exported.ok) throw new Error(exported.error)
    expect(exported.text).toContain('"styles": [5, 11]')
    expect(importLevel(exported.text)).toEqual({ ok: true, level: styled })
    const v1 = JSON.stringify({ ...JSON.parse(exported.text), version: 1, styles: undefined })
    expect(importLevel(v1)).toEqual({ ok: true, level })
    expect(exportLevel({ ...level, styles: [12] })).toEqual({ ok: false, error: 'bad-styles' })
    const muted = { ...styled, background: 'muted' as const }
    const mutedText = exportLevel(muted)
    if (!mutedText.ok) throw new Error(mutedText.error)
    expect(mutedText.text).toContain('"background": "muted"')
    expect(importLevel(mutedText.text)).toEqual({ ok: true, level: muted })
    expect(importLevel(mutedText.text.replace('"muted"', '"loud"'))).toEqual({ ok: false, error: 'wrong-format' })
    expect(importLevel(exported.text.replace('[5, 11]', '"red"'))).toEqual({ ok: false, error: 'bad-styles' })
  })

  it('rejects broken files with a reason', () => {
    expect(importLevel('{nope')).toEqual({ ok: false, error: 'invalid-json' })
    expect(importLevel('{"format":"other"}')).toEqual({ ok: false, error: 'wrong-format' })
    expect(importLevel('{"format":"queens-level","version":3}')).toEqual({ ok: false, error: 'unsupported-version' })
    expect(importLevel('{"format":"queens-level","version":1,"size":4,"regions":[[0,1,2,3]]}')).toEqual({
      ok: false,
      error: 'wrong-cell-count',
    })
  })

  it('rejects a level with several solutions, on import and on export', () => {
    const size = 6
    const stripes = Array.from({ length: size }, (_, row) => new Array<number>(size).fill(row))
    const text = JSON.stringify({ format: 'queens-level', version: 1, size, regions: stripes })
    expect(importLevel(text)).toEqual({ ok: false, error: 'several-solutions' })
    expect(exportLevel({ size, regions: stripes.flat() })).toEqual({ ok: false, error: 'several-solutions' })
  })

  it('rejects a level with no solution', () => {
    // Regions 0 and 1 are single cells in the same row: they cannot both hold a queen.
    const regions = [
      [0, 1, 2, 2],
      [2, 2, 2, 2],
      [3, 3, 3, 3],
      [3, 3, 3, 3],
    ]
    const result = importLevel(JSON.stringify({ format: 'queens-level', version: 1, size: 4, regions }))
    expect(result).toEqual({ ok: false, error: 'no-solution' })
  })
})
