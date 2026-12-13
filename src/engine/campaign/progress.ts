import type { Tier } from '../solve/logicSolver'
import { campaignStep, PALIER_LENGTH } from './levels'
import { newRun, starsFor, type Run } from './run'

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
