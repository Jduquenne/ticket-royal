import type { ReactNode } from 'react'
import type { CrowdMood } from './Crowd'
import { ParkPath } from './ParkPath'

interface ParkStageProps {
  mood: CrowdMood
  /** Straight paths above and below (flat board). The isometric board draws its own path around the diamond. */
  paths: boolean
  children: ReactNode
  /** Under the board and its paths: the mascot's slot (D-027). */
  below?: ReactNode
}

/**
 * The board with park paths and visitors reacting to the game (D-023, D-025). The mood comes from
 * `useCrowdReactions`, shared with the mascot.
 */
export function ParkStage({ mood, paths, children, below }: ParkStageProps) {
  return (
    <div className="park-stage">
      {paths && <ParkPath mood={mood} side="top" />}
      {children}
      {paths && <ParkPath mood={mood} side="bottom" />}
      {below}
    </div>
  )
}
