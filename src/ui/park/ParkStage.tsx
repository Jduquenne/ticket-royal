import type { ReactNode } from 'react'
import { QUEEN, type Marks } from '../../engine/game'
import { ParkPath } from './ParkPath'
import { useCrowdReactions } from './useCrowdMood'

interface ParkStageProps {
  marks: Marks
  /** Mistakes so far (wrong queens in the campaign, conflicts in free play). */
  mistakes: number
  won: boolean
  children: ReactNode
}

/** The board between two park paths, with visitors reacting to the game (D-023). */
export function ParkStage({ marks, mistakes, won, children }: ParkStageProps) {
  const queens = marks.filter((m) => m === QUEEN).length
  const mood = useCrowdReactions({ queens, mistakes, won })
  return (
    <div className="park-stage">
      <ParkPath mood={mood} side="top" />
      {children}
      <ParkPath mood={mood} side="bottom" />
    </div>
  )
}
