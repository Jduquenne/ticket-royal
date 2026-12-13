import { describe, expect, it } from 'vitest'
import {
  LAND_LENGTH,
  PALIER,
  SIZE_RANGE,
  afterReplayWin,
  afterRestart,
  afterWin,
  campaignLevel,
  campaignStep,
  canHint,
  drawingFor,
  hintsAreFree,
  isWrongQueen,
  landFirst,
  landOf,
  landStars,
  lockedBy,
  medalFor,
  palierStars,
  newRun,
  runHint,
  runWrongQueen,
  startProgress,
  starsFor,
  withRun,
} from '@/engine/campaign'
import { solve } from '@/engine/solver'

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

describe('campaign runs and stars', () => {
  it('costs a life and a star per wrong queen, blocks the cell, and loses the streak at 0 lives', () => {
    let p = { ...startProgress(), streak: 4, best: 4 }
    expect(isWrongQueen(2, [1, 0], 1)).toBe(false)
    expect(isWrongQueen(2, [1, 0], 0)).toBe(true)
    let run = runWrongQueen(p.run, 7)
    expect(run).toMatchObject({ lives: 2, blocked: [7], lost: 1 })
    expect(runWrongQueen(run, 7)).toBe(run) // the same cell cannot cost twice
    p = withRun(p, run)
    expect(p.streak).toBe(4)
    run = runWrongQueen(runWrongQueen(run, 8), 9)
    p = withRun(p, run)
    expect(p).toMatchObject({ streak: 0, best: 4, run: { lives: 0 } })
    expect(runWrongQueen(run, 10)).toBe(run)
    expect(afterRestart(p).run).toEqual(newRun())
  })

  it('charges hints a life except in the first palier, never the last life, and always a star', () => {
    expect(hintsAreFree(campaignStep(10))).toBe(true)
    expect(hintsAreFree(campaignStep(11))).toBe(false)
    let run = runHint(newRun(), false)
    expect(run).toMatchObject({ lives: 2, hints: 1, lost: 1 })
    run = runHint(run, false)
    expect(run.lives).toBe(1)
    expect(canHint(run, false)).toBe(false)
    expect(runHint(run, false)).toBe(run)
    expect(canHint(run, true)).toBe(true)
    expect(runHint(run, true)).toMatchObject({ lives: 1, hints: 3, lost: 3 })
  })

  it('gives 3 stars only without mistakes or hints, at least 1, and keeps the best on replays', () => {
    expect(starsFor(newRun())).toBe(3)
    expect(starsFor(runHint(newRun(), true))).toBe(2)
    expect(starsFor({ ...newRun(), lost: 5 })).toBe(1)
    let p = withRun(startProgress(), runWrongQueen(newRun(), 3))
    p = afterWin(p)
    expect(p).toMatchObject({ level: 2, streak: 1, stars: [2], run: newRun() })
    p = afterWin(afterWin(p))
    expect(p.stars).toEqual([2, 3, 3])
    p = afterReplayWin(p, 1, newRun())
    expect(p).toMatchObject({ level: 4, streak: 3, stars: [3, 3, 3] })
    expect(afterReplayWin(p, 2, runHint(newRun(), true)).stars).toEqual([3, 3, 3])
  })
})

describe('palier stars and medals', () => {
  const stars = (perLevel: number[]) => ({ ...startProgress(), stars: perLevel })

  it('sums the stars of a palier and gives medals at 20, 25 and 30', () => {
    const s = [...new Array<number>(10).fill(2), ...new Array<number>(10).fill(3)]
    expect(palierStars(s, 1)).toBe(20)
    expect(palierStars(s, 2)).toBe(30)
    expect(palierStars(s, 3)).toBe(0)
    expect([19, 20, 24, 25, 29, 30].map(medalFor)).toEqual([null, 'bronze', 'bronze', 'silver', 'silver', 'gold'])
  })

  it('locks a palier until the previous one has 20 stars, never after the first palier', () => {
    expect(lockedBy({ ...stars(new Array<number>(10).fill(1)), level: 11 })).toBeNull()
    const palier2 = [...new Array<number>(10).fill(1), ...new Array<number>(10).fill(2)]
    expect(lockedBy({ ...stars(palier2), level: 21 })).toBeNull()
    palier2[19] = 1
    expect(lockedBy({ ...stars(palier2), level: 21 })).toBe(2)
    expect(lockedBy({ ...stars(palier2), level: 22 })).toBeNull()
  })
})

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
