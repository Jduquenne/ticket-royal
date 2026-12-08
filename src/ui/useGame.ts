import { useCallback, useMemo, useRef, useState } from 'react'
import {
  CROSS,
  EMPTY,
  QUEEN,
  addAutoCrosses,
  conflictingQueens,
  deadUnits,
  emptyMarks,
  isWon,
  pruneAutoCrosses,
  type Mark,
} from '../engine/game'
import type { Level } from '../engine/level'

/** Second tap on the same cell within this delay turns a fresh cross into a queen (D-005). */
export const DOUBLE_TAP_MS = 250

interface History {
  past: Mark[][]
  present: Mark[]
  future: Mark[][]
}

/**
 * Board state with undo/redo and the gesture rules of D-005:
 * - press an empty cell: cross at once; a second press within DOUBLE_TAP_MS turns it into a queen
 *   (one undo step for both);
 * - press a cross or a queen: empty;
 * - drag after pressing an empty cell: crosses every empty cell passed over (one undo step).
 * With `autoCross` (D-011), a new queen also crosses the empty cells it rules out; removing a queen
 * removes the auto-crosses no other queen still rules out.
 */
export function useGame(level: Level, autoCross: boolean) {
  const [history, setHistory] = useState<History>(() => ({ past: [], present: emptyMarks(level), future: [] }))
  const [levelKey, setLevelKey] = useState(level)
  if (levelKey !== level) {
    // New level: start afresh (state reset during render, React's recommended pattern).
    setLevelKey(level)
    setHistory({ past: [], present: emptyMarks(level), future: [] })
  }
  const lastTap = useRef<{ cell: number; time: number } | null>(null)
  const dragging = useRef(false)

  const marks = history.present
  const conflicts = useMemo(() => conflictingQueens(level, marks), [level, marks])
  const won = useMemo(() => isWon(level, marks), [level, marks])
  const dead = useMemo(() => deadUnits(level, marks), [level, marks])

  /** New undo step. */
  const commit = (h: History, next: Mark[]): History => ({ past: [...h.past, h.present], present: next, future: [] })
  /** Change the current step (drag continuation, double tap). */
  const amend = (h: History, next: Mark[]): History => ({ ...h, present: next })
  const withCell = (marks: Mark[], cell: number, mark: Mark) => {
    const next = [...marks]
    next[cell] = mark
    return next
  }

  const press = useCallback(
    (cell: number) => {
      if (won) return
      const now = performance.now()
      const tap = lastTap.current
      const isDoubleTap = tap !== null && tap.cell === cell && now - tap.time < DOUBLE_TAP_MS
      const mark = marks[cell] as Mark
      lastTap.current = mark === EMPTY ? { cell, time: now } : null
      dragging.current = mark === EMPTY
      if (mark === EMPTY) setHistory((h) => commit(h, withCell(h.present, cell, CROSS)))
      else if (mark === CROSS && isDoubleTap) {
        setHistory((h) => {
          const next = withCell(h.present, cell, QUEEN)
          return amend(h, autoCross ? addAutoCrosses(level, next, cell) : next)
        })
      } else {
        setHistory((h) => {
          const next = withCell(h.present, cell, EMPTY)
          return commit(h, mark === QUEEN ? pruneAutoCrosses(level, next) : next)
        })
      }
    },
    [won, marks, autoCross, level],
  )

  const dragOver = useCallback((cell: number) => {
    if (!dragging.current) return
    lastTap.current = null // moving to another cell is not a double tap
    setHistory((h) => (h.present[cell] === EMPTY ? amend(h, withCell(h.present, cell, CROSS)) : h))
  }, [])

  const release = useCallback(() => {
    dragging.current = false
  }, [])

  const undo = useCallback(() => {
    lastTap.current = null
    setHistory((h) => {
      const previous = h.past[h.past.length - 1]
      if (!previous) return h
      return { past: h.past.slice(0, -1), present: previous, future: [h.present, ...h.future] }
    })
  }, [])

  const redo = useCallback(() => {
    lastTap.current = null
    setHistory((h) => {
      const [next, ...rest] = h.future
      if (!next) return h
      return { past: [...h.past, h.present], present: next, future: rest }
    })
  }, [])

  const reset = useCallback(() => {
    lastTap.current = null
    setHistory((h) => (h.present.every((m) => m === EMPTY) ? h : commit(h, emptyMarks(level))))
  }, [level])

  return {
    marks,
    conflicts,
    dead,
    won,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    press,
    dragOver,
    release,
    undo,
    redo,
    reset,
  }
}
