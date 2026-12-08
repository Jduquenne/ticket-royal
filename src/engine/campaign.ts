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
/** Generator attempts per seed when the level number is drawn (a failing seed is skipped quickly). */
const DRAWN_ATTEMPTS = 15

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
    lives: tier === 'expert' ? 1 : 3,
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
 * after MAX_SEEDS (MAX_DRAWN_SEEDS with a drawing), the closest rating found. A drawing that gives
 * no grid at all falls back to a plain level.
 */
export function campaignLevel(number: number): CampaignLevel {
  const step = campaignStep(number)
  const want = TIERS.indexOf(step.tier)
  const drawing = drawingFor(number)
  const tries: ({ size: number; template: Template } | null)[] = drawing ? [drawing, null] : [null]

  for (const draw of tries) {
    const size = draw ? draw.size : step.size
    const maxSeeds = draw ? MAX_DRAWN_SEEDS : MAX_SEEDS
    const shown: CampaignStep = { ...step, size, text: draw ? step.text : null }
    let best: Omit<CampaignLevel, 'step' | 'tries'> | null = null
    for (let tried = 1; tried <= maxSeeds; tried++) {
      const seed = (firstSeed(number) + tried - 1) >>> 0
      const result = generateLevel(
        draw ? { size, seed, pattern: { size, cells: draw.template.cells }, maxAttempts: DRAWN_ATTEMPTS } : { size, seed },
      )
      if (!result.ok) {
        if (result.reason === 'no-queen-placement') break
        continue
      }
      const rating = solveLogically(result.level).tier
      if (rating === null) continue
      const level: Level = draw ? { ...result.level, styles: draw.template.zoneStyles, background: 'muted' } : result.level
      const found = { level, solution: result.solution, tier: rating, seed }
      if (rating === step.tier) return { step: shown, tries: tried, ...found }
      const gap = Math.abs(TIERS.indexOf(rating) - want)
      if (!best || gap < Math.abs(TIERS.indexOf(best.tier) - want)) best = found
    }
    if (best) return { step: shown, tries: maxSeeds, ...best }
  }
  throw new Error(`campaignLevel: no level found for ${number}`)
}

/** The player's campaign progress (D-017), saved in the browser. */
export interface Progress {
  /** Current level number. */
  level: number
  /** Levels won in a row without running out of lives. */
  streak: number
  best: number
  /** Lives left on the current level. */
  lives: number
  /** Cells where a wrong queen was played on the current level: red cross, cannot be played again. */
  blocked: number[]
}

export function startProgress(): Progress {
  return { level: 1, streak: 0, best: 0, lives: campaignStep(1).lives, blocked: [] }
}

/** A queen on a cell outside the solution. */
export function isWrongQueen(size: number, solution: Solution, cell: number): boolean {
  return solution[Math.floor(cell / size)] !== cell % size
}

/** A wrong queen: one life less, the cell blocked; at 0 lives the streak is lost. */
export function afterWrongQueen(p: Progress, cell: number): Progress {
  if (p.lives === 0 || p.blocked.includes(cell)) return p
  const lives = p.lives - 1
  return { ...p, lives, blocked: [...p.blocked, cell], streak: lives === 0 ? 0 : p.streak }
}

/** Level won: next level, streak + 1. */
export function afterWin(p: Progress): Progress {
  const streak = p.streak + 1
  const level = p.level + 1
  return { level, streak, best: Math.max(p.best, streak), lives: campaignStep(level).lives, blocked: [] }
}

/** Out of lives: the same level again, lives back. */
export function afterRestart(p: Progress): Progress {
  return { ...p, lives: campaignStep(p.level).lives, blocked: [] }
}

/** A hint costs a life (D-018); never the last one, so a hint cannot lose the level. */
export const canBuyHint = (p: Progress): boolean => p.lives >= 2

export function afterHint(p: Progress): Progress {
  return canBuyHint(p) ? { ...p, lives: p.lives - 1 } : p
}
