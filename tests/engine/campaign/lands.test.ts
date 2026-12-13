import { describe, expect, it } from 'vitest'
import { LAND_LENGTH, landFirst, landOf, landStars } from '@/engine/campaign/lands'

describe('Lands (D-023)', () => {
  it('groups 50 levels, 5 paliers of 10, per Land', () => {
    expect(LAND_LENGTH).toBe(50)
    expect(landOf(1)).toBe(1)
    expect(landOf(50)).toBe(1)
    expect(landOf(51)).toBe(2)
    expect(landFirst(1)).toBe(1)
    expect(landFirst(3)).toBe(101)
  })

  it('counts the stars of one Land only', () => {
    const stars = [...new Array<number>(50).fill(3), 2, 1]
    expect(landStars(stars, 1)).toBe(150)
    expect(landStars(stars, 2)).toBe(3)
    expect(landStars(stars, 3)).toBe(0)
  })
})
