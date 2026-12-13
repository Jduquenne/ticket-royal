import { startProgress, type Progress } from '../../engine/campaign/progress'
import { LIVES, MAX_STARS, newRun, type Run } from '../../engine/campaign/run'
import { TIERS, type Tier } from '../../engine/solve/logicSolver'

const KEY = 'queens.campaign'

const isInt = (v: unknown, min: number, max = Infinity) => Number.isInteger(v) && (v as number) >= min && (v as number) <= max

function readRun(data: Partial<Run> | undefined): Run | null {
  if (!data || !isInt(data.lives, 0, LIVES) || !Array.isArray(data.blocked) || !data.blocked.every((c) => isInt(c, 0))) return null
  const hints = isInt(data.hints, 0) ? (data.hints as number) : 0
  const lost = isInt(data.lost, 0) ? (data.lost as number) : LIVES - (data.lives as number)
  return { lives: data.lives as number, blocked: data.blocked, hints, lost }
}

/**
 * Saved campaign progress, or a fresh start when there is none or it is damaged. Saves from before
 * stars (D-019: lives and red crosses at the top level) are read too; they keep level and streak.
 */
export function loadProgress(): Progress {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? 'null') as (Partial<Progress> & Partial<Run>) | null
    if (data && isInt(data.level, 1) && isInt(data.streak, 0) && isInt(data.best, 0)) {
      const run = readRun(data.run) ?? readRun(data) ?? newRun()
      const stars = Array.isArray(data.stars) && data.stars.every((s) => isInt(s, 0, MAX_STARS)) ? data.stars : []
      const seenTips = Array.isArray(data.seenTips) ? data.seenTips.filter((t): t is Tier => TIERS.includes(t)) : []
      // A save from before D-019 had seen the campaign already.
      const seenRules = typeof data.seenRules === 'boolean' ? data.seenRules : (data.level as number) > 1
      return { level: data.level as number, streak: data.streak as number, best: data.best as number, run, stars, seenRules, seenTips }
    }
  } catch {
    // Damaged entry: start again.
  }
  return startProgress()
}

export function saveProgress(progress: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress))
  } catch {
    // Storage unavailable (private mode): progress lasts for this visit only.
  }
}
