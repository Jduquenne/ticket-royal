import { describe, expect, it } from 'vitest'
import { compactPattern, usedStyles, withLook } from '@/ui/editor/editorLevel'

describe('editor level helpers', () => {
  it('drops zones without cells and renumbers the others in order', () => {
    // Zone 1 is empty: zones 0 and 2 become 0 and 1, with their styles.
    const cells = [0, -1, 2, 2]
    expect(compactPattern(2, cells, [5, 7, 9])).toEqual({ pattern: { size: 2, cells: [0, -1, 1, 1] }, styles: [5, 9] })
  })

  it('gives the styles of used zones after a change', () => {
    expect(usedStyles([0, -1, 2, 2], [5, 7, 9], 2, 3)).toEqual([5, 3])
    expect(usedStyles([0, -1, 2, 2], [5, 7, 9], 1, 3)).toEqual([5, 9])
  })

  it('keeps only the look fields that are set', () => {
    const level = { size: 1, regions: [0] }
    expect(withLook({ ...level, styles: [], background: undefined })).toEqual(level)
    expect(withLook({ ...level, styles: [4], background: 'muted' })).toEqual({ ...level, styles: [4], background: 'muted' })
  })
})
