import { startProgress, type Progress } from '../engine/campaign'

const KEY = 'queens.campaign'

const isInt = (v: unknown, min: number) => Number.isInteger(v) && (v as number) >= min

/** Saved campaign progress, or a fresh start when there is none or it is damaged. */
export function loadProgress(): Progress {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Progress> | null
    if (
      data &&
      isInt(data.level, 1) &&
      isInt(data.streak, 0) &&
      isInt(data.best, 0) &&
      isInt(data.lives, 0) &&
      Array.isArray(data.blocked) &&
      data.blocked.every((c) => isInt(c, 0))
    ) {
      return data as Progress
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
