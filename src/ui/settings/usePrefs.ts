import { useCallback, useState } from 'react'
import type { BoardView } from '../board/Board'

export interface Prefs {
  colorblind: boolean
  timer: boolean
  autoCross: boolean
  /** Experiment (D-021): how the board is drawn. */
  view: BoardView
}

const KEY = 'queens.prefs'
const DEFAULTS: Prefs = { colorblind: false, timer: false, autoCross: false, view: 'flat' }

function load(): Prefs {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULTS
    const prefs = { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Prefs>) }
    // A view that no longer exists (the 3/4 experiment) falls back to the flat board.
    return prefs.view === 'iso' ? prefs : { ...prefs, view: 'flat' }
  } catch {
    return DEFAULTS
  }
}

/** Player preferences, remembered in localStorage. */
export function usePrefs() {
  const [prefs, setPrefs] = useState<Prefs>(load)
  const update = useCallback((change: Partial<Prefs>) => {
    setPrefs((current) => {
      const next = { ...current, ...change }
      try {
        localStorage.setItem(KEY, JSON.stringify(next))
      } catch {
        // Storage unavailable (private mode): the choice lasts for this visit only.
      }
      return next
    })
  }, [])
  return [prefs, update] as const
}
