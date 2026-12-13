import type { Solution } from '../solve/solver'
import type { CampaignStep } from './levels'

/** One try at a campaign level: lives, wrong queens, hints and stars (D-018, D-019). */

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
