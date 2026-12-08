import type { ReactNode } from 'react'
import type { CrowdMood } from './Crowd'
import { ParkPath } from './ParkPath'

/**
 * The board between two park paths, with visitors reacting to the game (D-023). The mood comes
 * from `useCrowdReactions`, shared with the mascot.
 */
export function ParkStage({ mood, children }: { mood: CrowdMood; children: ReactNode }) {
  return (
    <div className="park-stage">
      <ParkPath mood={mood} side="top" />
      {children}
      <ParkPath mood={mood} side="bottom" />
    </div>
  )
}
