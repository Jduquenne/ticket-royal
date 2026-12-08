import { useCallback, useState } from 'react'

export interface Prefs {
  colorblind: boolean
  timer: boolean
  autoCross: boolean
  /** Experiment: isometric board (D-021). */
  iso: boolean
}

const KEY = 'queens.prefs'
const DEFAULTS: Prefs = { colorblind: false, timer: false, autoCross: false, iso: false }

function load(): Prefs {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Prefs>) } : DEFAULTS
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
