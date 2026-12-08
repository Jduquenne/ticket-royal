import { useCallback, useEffect, useRef, useState } from 'react'
import type { CrowdMood } from './Crowd'

/** How long the visitors react before going back to their own business. */
const REACTION_MS = 1600

/**
 * The visitors' mood (D-023): `react` shows a reaction for a moment; a new reaction replaces the
 * previous one and lasts its full time.
 */
function useCrowdMood(): [CrowdMood, (mood: CrowdMood) => void] {
  const [mood, setMood] = useState<CrowdMood>('idle')
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const react = useCallback((next: CrowdMood) => {
    window.clearTimeout(timer.current)
    setMood(next)
    timer.current = window.setTimeout(() => setMood('idle'), REACTION_MS)
  }, [])
  return [mood, react]
}

interface Watched {
  /** Queens on the board. */
  queens: number
  /** Mistakes so far (wrong queens in the campaign, conflicts in free play). */
  mistakes: number
  won: boolean
}

/**
 * The crowd watches the board: a new mistake makes them sick or angry, a new queen makes them
 * cheer, a win keeps them cheering.
 */
export function useCrowdReactions({ queens, mistakes, won }: Watched): CrowdMood {
  const [mood, react] = useCrowdMood()
  const last = useRef({ queens, mistakes })
  // The board is an outside source of events for the crowd: react after it changed.
  useEffect(() => {
    const before = last.current
    last.current = { queens, mistakes }
    if (mistakes > before.mistakes) react('oops')
    else if (queens > before.queens) react('happy')
  }, [queens, mistakes, react])
  return won ? 'happy' : mood
}
