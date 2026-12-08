import { describe, expect, it } from 'vitest'
import {
  PALIER,
  SIZE_RANGE,
  afterHint,
  afterRestart,
  afterWin,
  afterWrongQueen,
  campaignLevel,
  campaignStep,
  canBuyHint,
  drawingFor,
  isWrongQueen,
  startProgress,
} from './campaign'
import { solve } from './solver'

describe('campaignStep', () => {
  it('repeats the palier pattern, with one life for the very hard level', () => {
    expect(Array.from({ length: 20 }, (_, i) => campaignStep(i + 1).tier)).toEqual([...PALIER, ...PALIER])
    expect(campaignStep(10)).toMatchObject({ palier: 1, index: 9, tier: 'expert', lives: 1 })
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

describe('campaign progress', () => {
  it('costs a life per wrong queen, blocks the cell, and loses the streak at 0 lives', () => {
    let p = { ...startProgress(), streak: 4, best: 4 }
    expect(isWrongQueen(2, [1, 0], 1)).toBe(false)
    expect(isWrongQueen(2, [1, 0], 0)).toBe(true)
    p = afterWrongQueen(p, 7)
    expect(p).toMatchObject({ lives: 2, blocked: [7], streak: 4 })
    expect(afterWrongQueen(p, 7)).toBe(p) // the same cell cannot cost twice
    p = afterWrongQueen(afterWrongQueen(p, 8), 9)
    expect(p).toMatchObject({ lives: 0, streak: 0, best: 4 })
    expect(afterWrongQueen(p, 10)).toBe(p)
    p = afterRestart(p)
    expect(p).toMatchObject({ level: 1, lives: 3, blocked: [], streak: 0 })
  })

  it('moves to the next level on a win, with its lives', () => {
    let p = startProgress()
    for (let i = 0; i < 9; i++) p = afterWin(p)
    expect(p).toMatchObject({ level: 10, streak: 9, best: 9, lives: 1 })
    p = afterWin(p)
    expect(p).toMatchObject({ level: 11, lives: 3, streak: 10 })
  })
})

describe('hints', () => {
  it('cost a life, never the last one', () => {
    let p = startProgress()
    expect(canBuyHint(p)).toBe(true)
    p = afterHint(afterHint(p))
    expect(p.lives).toBe(1)
    expect(canBuyHint(p)).toBe(false)
    expect(afterHint(p)).toBe(p)
  })
})
