import { generateLevel } from './generator'
import { randomPatternSolution } from './pattern'
import { createRng } from './prng'
import { MAX_SIZE, type Level } from './level'
import { solveLogically, TIERS, type Tier } from './logicSolver'
import type { Solution } from './solver'
import { digitsTemplate, type Template } from './templates'

/**
 * Campaign mode (D-017): levels come in paliers of 10 with a fixed difficulty pattern; level n
 * always gives the same grid. Every 5th level shows its number drawn on the board.
 */

export const PALIER_LENGTH = 10
export const PALIER: readonly Tier[] = [
  'easy', 'easy', 'medium', 'easy', 'medium', 'easy', 'medium', 'hard', 'hard', 'expert',
]
/** Board sizes per tier, inclusive. */
export const SIZE_RANGE: Record<Tier, readonly [number, number]> = {
  easy: [6, 9],
  medium: [8, 12],
  hard: [10, 14],
  expert: [13, 16],
}
/** Paliers over which sizes slide from the bottom to the top of their range. */
const SLIDE_PALIERS = 10
/** Seeds tried per level before taking the closest rating found. */
const MAX_SEEDS = 200
/** Same with the number drawn: a drawing leaves fewer grids of the wanted tier, so give up sooner. */
const MAX_DRAWN_SEEDS = 20
/** Drawn très difficile levels: grids with few tier-4 deductions are rarer (about 1 in 12 seeds for "30"). */
const MAX_DRAWN_EXPERT_SEEDS = 60
/** A drawing that gives no grid at all in this many seeds is dropped for a plain level. */
const DRAWN_GIVE_UP = 10
/** Generator attempts per seed when the level number is drawn (a failing seed is skipped quickly). */
const DRAWN_ATTEMPTS = 15
/**
 * Très difficile levels: at most this many tier-4 deductions (thinking moves ahead). Playtest
 * (D-019): level 30 needed 5 and forced every player to guess; the others needed 1.
 */
const MAX_EXPERT_STEPS = 2

export interface CampaignStep {
  /** Level number, from 1. */
  number: number
  /** Palier number, from 1. */
  palier: number
  /** Position in the palier, 0..9. */
  index: number
  tier: Tier
  size: number
  /** Lives at the start of the level. */
  lives: number
  /** Drawn on the board (every 5th level), or null. */
  text: string | null
}

/** What level `number` is: tier, size, lives, drawing. */
export function campaignStep(number: number): CampaignStep {
  if (!Number.isInteger(number) || number < 1) throw new Error('campaignStep: level numbers start at 1')
  const palier = Math.floor((number - 1) / PALIER_LENGTH)
  const index = (number - 1) % PALIER_LENGTH
  const tier = PALIER[index] as Tier
  const [lo, hi] = SIZE_RANGE[tier]
  // Levels of one tier in a palier use consecutive sizes from a window that slides up.
  const count = PALIER.filter((t) => t === tier).length
  const rank = PALIER.slice(0, index).filter((t) => t === tier).length
  const room = Math.max(0, hi - lo + 1 - count)
  const slide = Math.floor((Math.min(palier, SLIDE_PALIERS) / SLIDE_PALIERS) * room)
  const size = Math.min(hi, lo + slide + rank)
  return {
    number,
    palier: palier + 1,
    index,
    tier,
    size,
    lives: LIVES,
    text: number % 5 === 0 ? String(number) : null,
  }
}

export interface CampaignLevel {
  step: CampaignStep
  level: Level
  solution: Solution
  /** Rating of the grid found; differs from step.tier only if no seed gave that tier. */
  tier: Tier
  seed: number
  /** Seeds tried. */
  tries: number
}

/** First seed tried for a level: spread out so levels never share seeds in practice. */
const firstSeed = (number: number) => Math.imul(number, 2654435761) >>> 0

/**
 * The drawing of level `number` (every 5th level): its digits on the smallest board, from the
 * tier's size up to 16×16, where they fit and queens can be placed. Null when the level is plain:
 * not a 5th level, number too long, or loops of 0, 6, 8, 9 trapping cells that need too many queens.
 */
export function drawingFor(number: number): { size: number; template: Template } | null {
  const step = campaignStep(number)
  if (!step.text) return null
  for (let size = step.size; size <= MAX_SIZE; size++) {
    const template = digitsTemplate(size, step.text)
    if (template && randomPatternSolution({ size, cells: template.cells }, createRng(1))) return { size, template }
  }
  return null
}

/**
 * Finds the grid of level `number`: seeds in a fixed order until the rating matches the tier;
 * after MAX_SEEDS (fewer with a drawing), the closest rating found, a très difficile grid with too
 * many tier-4 deductions counting as one tier off. A drawing that gives no grid at all (or none in
 * its first DRAWN_GIVE_UP seeds) falls back to a plain level.
 */
export function campaignLevel(number: number): CampaignLevel {
  const step = campaignStep(number)
  const want = TIERS.indexOf(step.tier)
  const drawing = drawingFor(number)
  const tries: ({ size: number; template: Template } | null)[] = drawing ? [drawing, null] : [null]

  for (const draw of tries) {
    const size = draw ? draw.size : step.size
    const maxSeeds = !draw ? MAX_SEEDS : step.tier === 'expert' ? MAX_DRAWN_EXPERT_SEEDS : MAX_DRAWN_SEEDS
    let generated = 0
    const shown: CampaignStep = { ...step, size, text: draw ? step.text : null }
    let best: Omit<CampaignLevel, 'step' | 'tries'> | null = null
    let bestGap = Infinity
    for (let tried = 1; tried <= maxSeeds; tried++) {
      if (draw && tried > DRAWN_GIVE_UP && generated === 0) break
      const seed = (firstSeed(number) + tried - 1) >>> 0
      const result = generateLevel(
        draw ? { size, seed, pattern: { size, cells: draw.template.cells }, maxAttempts: DRAWN_ATTEMPTS } : { size, seed },
      )
      if (!result.ok) {
        if (result.reason === 'no-queen-placement') break
        continue
      }
      generated++
      const logic = solveLogically(result.level)
      const rating = logic.tier
      if (rating === null) continue
      const level: Level = draw ? { ...result.level, styles: draw.template.zoneStyles, background: 'muted' } : result.level
      const found = { level, solution: result.solution, tier: rating, seed }
      const tooHard = logic.steps.expert > MAX_EXPERT_STEPS
      if (rating === step.tier && !tooHard) return { step: shown, tries: tried, ...found }
      const gap = Math.abs(TIERS.indexOf(rating) - want) + (tooHard ? 1 : 0)
      if (!best || gap < bestGap) {
        best = found
        bestGap = gap
      }
    }
    if (best) return { step: shown, tries: maxSeeds, ...best }
  }
  throw new Error(`campaignLevel: no level found for ${number}`)
}

/** Lives at the start of every level (D-019). */
export const LIVES = 3
/** Stars for a level won without a wrong queen or a hint. */
export const MAX_STARS = 3

/** One try at a level: lives, red crosses, hints used and stars lost so far. */
export interface Run {
  lives: number
  /** Cells where a wrong queen was played: red cross, cannot be played again. */
  blocked: number[]
  hints: number
  /** Stars lost: one per wrong queen and one per hint (D-019). */
  lost: number
}

export const newRun = (): Run => ({ lives: LIVES, blocked: [], hints: 0, lost: 0 })

/** A queen on a cell outside the solution. */
export function isWrongQueen(size: number, solution: Solution, cell: number): boolean {
  return solution[Math.floor(cell / size)] !== cell % size
}

/** A wrong queen: one life and one star less, the cell blocked. */
export function runWrongQueen(run: Run, cell: number): Run {
  if (run.lives === 0 || run.blocked.includes(cell)) return run
  return { ...run, lives: run.lives - 1, blocked: [...run.blocked, cell], lost: run.lost + 1 }
}

/** Hints are free in the first palier (learning, D-019); elsewhere they cost a life, never the last one (D-018). */
export const hintsAreFree = (step: CampaignStep): boolean => step.palier === 1
export const canHint = (run: Run, free: boolean): boolean => run.lives > 0 && (free || run.lives >= 2)

/** A hint: one star less, and one life less unless free. */
export function runHint(run: Run, free: boolean): Run {
  if (!canHint(run, free)) return run
  return { ...run, lives: free ? run.lives : run.lives - 1, hints: run.hints + 1, lost: run.lost + 1 }
}

/** Stars for a won run: at least 1. */
export const starsFor = (run: Run): number => Math.max(1, MAX_STARS - run.lost)

/** The player's campaign progress (D-017, D-019), saved in the browser. */
export interface Progress {
  /** Current level number. */
  level: number
  /** Levels won in a row without running out of lives. */
  streak: number
  best: number
  /** The try at the current level. */
  run: Run
  /** Best stars per level won: stars[n - 1] for level n (0 = none recorded). */
  stars: number[]
  /** The "Comment jouer" panel was shown once. */
  seenRules: boolean
  /** Tiers whose technique card was shown. */
  seenTips: Tier[]
}

export function startProgress(): Progress {
  return { level: 1, streak: 0, best: 0, run: newRun(), stars: [], seenRules: false, seenTips: [] }
}

/** The current level's run changed; running out of lives loses the streak. */
export function withRun(p: Progress, run: Run): Progress {
  return { ...p, run, streak: run.lives === 0 ? 0 : p.streak }
}

function recordStars(stars: number[], level: number, got: number): number[] {
  const next = [...stars]
  while (next.length < level) next.push(0)
  next[level - 1] = Math.max(next[level - 1] ?? 0, got)
  return next
}

/** Current level won: its stars kept, next level, streak + 1. */
export function afterWin(p: Progress): Progress {
  const streak = p.streak + 1
  return {
    ...p,
    level: p.level + 1,
    streak,
    best: Math.max(p.best, streak),
    run: newRun(),
    stars: recordStars(p.stars, p.level, starsFor(p.run)),
  }
}

/** An earlier level replayed and won: only its best stars change. */
export function afterReplayWin(p: Progress, level: number, run: Run): Progress {
  return { ...p, stars: recordStars(p.stars, level, starsFor(run)) }
}

/** Out of lives: the same level again. */
export function afterRestart(p: Progress): Progress {
  return { ...p, run: newRun() }
}

/** Stars needed in a palier to play the next one (D-020); the first palier (learning) is exempt. */
export const GATE_STARS = 20
export type Medal = 'bronze' | 'silver' | 'gold'
/** Medal thresholds per palier of 10 levels (30 stars at most). */
export const MEDALS: readonly [Medal, number][] = [
  ['gold', 30],
  ['silver', 25],
  ['bronze', 20],
]

/** Stars won in palier `palier` (from 1). */
export function palierStars(stars: readonly number[], palier: number): number {
  return stars.slice((palier - 1) * PALIER_LENGTH, palier * PALIER_LENGTH).reduce((a, b) => a + b, 0)
}

export function medalFor(total: number): Medal | null {
  return MEDALS.find(([, min]) => total >= min)?.[0] ?? null
}

/** The palier whose stars are missing before the current level can be played, or null. */
export function lockedBy(p: Progress): number | null {
  const step = campaignStep(p.level)
  if (step.index !== 0 || step.palier <= 2) return null
  const previous = step.palier - 1
  return palierStars(p.stars, previous) < GATE_STARS ? previous : null
}

/** Levels per Land (D-023): 5 paliers of 10. */
export const LAND_LENGTH = 5 * PALIER_LENGTH

/** The Land (from 1) of level `number`. */
export const landOf = (number: number): number => Math.floor((number - 1) / LAND_LENGTH) + 1

/** First level of Land `land`. */
export const landFirst = (land: number): number => (land - 1) * LAND_LENGTH + 1

/** Stars won in Land `land` (from 1). */
export function landStars(stars: readonly number[], land: number): number {
  return stars.slice((land - 1) * LAND_LENGTH, land * LAND_LENGTH).reduce((a, b) => a + b, 0)
}
