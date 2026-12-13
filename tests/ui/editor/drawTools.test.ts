import { describe, expect, it } from 'vitest'
import { floodCells, mirrorCell, paintCells, rectCells, withMirror } from '@/ui/editor/drawTools'

describe('drawing tools', () => {
  it('mirrors left and right', () => {
    expect(mirrorCell(4, 0)).toBe(3)
    expect(mirrorCell(4, 6)).toBe(5)
    expect(withMirror(4, [0, 3], true).sort()).toEqual([0, 3])
    expect(withMirror(4, [4], false)).toEqual([4])
  })

  it('fills the connected area of the same value only', () => {
    // 0 0 1
    // 1 0 1
    // 0 1 1
    const drawing = [0, 0, 1, 1, 0, 1, 0, 1, 1]
    expect(floodCells(3, drawing, 0).sort()).toEqual([0, 1, 4])
    expect(floodCells(3, drawing, 6)).toEqual([6])
    expect(floodCells(3, drawing, 2).sort()).toEqual([2, 5, 7, 8])
  })

  it('makes a rectangle from any two corners', () => {
    expect(rectCells(4, 9, 2).sort((a, b) => a - b)).toEqual([1, 2, 5, 6, 9, 10])
    expect(paintCells([-1, -1, -1], [0, 2], 4)).toEqual([4, -1, 4])
  })
})
