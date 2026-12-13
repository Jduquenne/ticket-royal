import { useEffect, useState } from 'react'
import type { Pattern } from '../../engine/generate/pattern'
import { startGeneration, type GenerationJob } from '../../worker/generator/client'

/** "Faisable ?" check (D-015): one seed, few attempts, after the drawing rests this long. */
const CHECK_ATTEMPTS = 15
const CHECK_DELAY_MS = 700

export type Feasibility = { key: string; state: 'checking' } | { key: string; state: 'easy'; ms: number } | { key: string; state: 'hard' | 'impossible' }

/**
 * Quick trial generation once the drawing rests; cancelled as soon as it changes again, so it
 * never piles up work. `patternKey` is `size:cells` of the compact pattern. Returns the last
 * result and the state to show for the current drawing (null when there is nothing to check).
 */
export function useFeasibility(patternKey: string, checkable: boolean) {
  const [feasibility, setFeasibility] = useState<Feasibility | null>(null)

  // Starting a worker syncs with an external system, hence the effect.
  useEffect(() => {
    if (!checkable) return
    let trial: GenerationJob | null = null
    const timer = setTimeout(() => {
      setFeasibility({ key: patternKey, state: 'checking' })
      const [sizeText, cellsText] = patternKey.split(':') as [string, string]
      const pattern: Pattern = { size: Number(sizeText), cells: cellsText.split(',').map(Number) }
      const started = performance.now()
      trial = startGeneration(pattern.size, 1, undefined, pattern, CHECK_ATTEMPTS)
      void trial.result.then((result) => {
        if (!result) return
        if (result.ok) setFeasibility({ key: patternKey, state: 'easy', ms: performance.now() - started })
        else setFeasibility({ key: patternKey, state: result.reason === 'no-queen-placement' ? 'impossible' : 'hard' })
      })
    }, CHECK_DELAY_MS)
    return () => {
      clearTimeout(timer)
      trial?.cancel()
    }
  }, [patternKey, checkable])

  const shown = checkable ? (feasibility?.key === patternKey ? feasibility.state : 'checking') : null
  return { feasibility, shown }
}
