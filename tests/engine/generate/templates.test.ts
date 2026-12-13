import { describe, expect, it } from 'vitest'
import { randomPatternSolution, validatePattern } from '@/engine/generate/pattern'
import { createRng } from '@/engine/core/prng'
import { MIN_SHAPE_SIZE, SHAPES, digitsTemplate, shapeTemplate } from '@/engine/generate/templates'

describe('templates', () => {
  it('gives valid drawings where queens fit, for every shape from its minimum size to 16×16', () => {
    for (let size = 8; size <= 16; size++) {
      for (const shape of SHAPES) {
        const template = shapeTemplate(size, shape)
        if (size < MIN_SHAPE_SIZE[shape]) {
          expect(template).toBeNull()
          continue
        }
        expect(template, `${shape} ${size}`).not.toBeNull()
        expect(validatePattern({ size, cells: template!.cells }), `${shape} ${size}`).toBeNull()
        expect(template!.zoneStyles.length).toBe(Math.max(...template!.cells) + 1)
        // Queens can be placed: one per row, column and painted zone.
        expect(randomPatternSolution({ size, cells: template!.cells }, createRng(1)), `${shape} ${size} queens`).not.toBeNull()
      }
    }
  })

  it('writes digits as large as fits, one zone per digit, or refuses when they cannot fit', () => {
    const date = digitsTemplate(16, '16')!
    expect(date.zoneStyles).toHaveLength(2)
    expect(date.cells.filter((z) => z === 0).length).toBe(8 * 4) // "1" (8 cells) drawn at scale 2
    expect(validatePattern({ size: 16, cells: digitsTemplate(16, '2025')!.cells })).toBeNull()
    expect(digitsTemplate(10, '2025')).toBeNull()
    expect(digitsTemplate(10, 'abc')).toBeNull()
  })
})
