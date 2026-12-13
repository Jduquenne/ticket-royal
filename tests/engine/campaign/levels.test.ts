import { describe, expect, it } from 'vitest'
import { campaignLevel, campaignStep, drawingFor, PALIER, SIZE_RANGE } from '@/engine/campaign/levels'
import { solve } from '@/engine/solve/solver'

describe('campaignStep', () => {
  it('repeats the palier pattern, with 3 lives everywhere', () => {
    expect(Array.from({ length: 20 }, (_, i) => campaignStep(i + 1).tier)).toEqual([...PALIER, ...PALIER])
    expect(campaignStep(10)).toMatchObject({ palier: 1, index: 9, tier: 'expert', lives: 3 })
    expect(campaignStep(11)).toMatchObject({ palier: 2, index: 0, tier: 'easy', lives: 3 })
  })

  it('uses different sizes for one tier in a palier, inside its range, sliding up over paliers', () => {
    for (const palier of [0, 4, 10, 50]) {
      const steps = Array.from({ length: 10 }, (_, i) => campaignStep(palier * 10 + i + 1))
      for (const tier of ['easy', 'medium', 'hard', 'expert'] as const) {
        const sizes = steps.filter((s) => s.tier === tier).map((s) => s.size)
        expect(new Set(sizes).size).toBe(sizes.length)
        for (const size of sizes) {
          expect(size).toBeGreaterThanOrEqual(SIZE_RANGE[tier][0])
          expect(size).toBeLessThanOrEqual(SIZE_RANGE[tier][1])
        }
      }
    }
    expect(campaignStep(3).size).toBeLessThan(campaignStep(103).size)
    expect(campaignStep(10).size).toBe(13)
    expect(campaignStep(110).size).toBe(16)
  })

  it('draws the number on every 5th level', () => {
    expect(campaignStep(5).text).toBe('5')
    expect(campaignStep(10).text).toBe('10')
    expect(campaignStep(7).text).toBeNull()
    expect(drawingFor(5)?.template.zoneStyles).toHaveLength(1)
    expect(drawingFor(7)).toBeNull()
  })
})

describe('campaignLevel', () => {
  it('gives the same unique grid each time, of the wanted tier', () => {
    for (const n of [2, 3, 5]) {
      const a = campaignLevel(n)
      const b = campaignLevel(n)
      expect(b.level).toEqual(a.level)
      expect(a.tier).toBe(a.step.tier)
      const proof = solve(a.level, { limit: 2 })
      expect(proof.solutions).toEqual([a.solution])
    }
    const drawn = campaignLevel(5)
    expect(drawn.step.text).toBe('5')
    expect(drawn.level.styles).toHaveLength(1)
    expect(drawn.level.background).toBe('muted')
  })
})
