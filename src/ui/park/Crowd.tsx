import { Emote, Visitor, type EmoteKind, type Pose } from './people'
import { LOOKS } from './sprites'

/**
 * Visitors on the paths around the board (D-023). They never
 * stand on a cell, so the puzzle stays readable. They react to the player's moves: cheering and
 * heart eyes on a good kiosk, one gets sick and one gets angry on a mistake.
 */

export type CrowdMood = 'idle' | 'happy' | 'oops' | 'talk'

export interface Spot {
  x: number
  y: number
  /** Walking direction along the path, in screen pixels (one way of the back-and-forth). */
  dx: number
  dy: number
}

interface Role {
  look: number
  walking: boolean
  idle?: EmoteKind
  happy: { pose: Pose; emote?: EmoteKind }
  oops: { pose: Pose; emote?: EmoteKind }
}

const ROLES: readonly Role[] = [
  { look: 0, walking: true, idle: 'hungry', happy: { pose: 'up', emote: 'love' }, oops: { pose: 'sick', emote: 'sick' } },
  { look: 1, walking: false, idle: 'love', happy: { pose: 'up', emote: 'scream' }, oops: { pose: 'stand', emote: 'dizzy' } },
  { look: 2, walking: true, happy: { pose: 'up' }, oops: { pose: 'stand', emote: 'angry' } },
  { look: 3, walking: false, idle: 'sleepy', happy: { pose: 'stand', emote: 'laugh' }, oops: { pose: 'stand' } },
  { look: 4, walking: true, happy: { pose: 'up', emote: 'love' }, oops: { pose: 'stand', emote: 'angry' } },
  { look: 5, walking: true, idle: 'dizzy', happy: { pose: 'up' }, oops: { pose: 'sick', emote: 'sick' } },
  { look: 6, walking: false, happy: { pose: 'up', emote: 'laugh' }, oops: { pose: 'stand' } },
]

export function Crowd({ spots, mood, px = 2, first = 0 }: { spots: readonly Spot[]; mood: CrowdMood; px?: number; first?: number }) {
  return (
    <g className="park-crowd" pointerEvents="none">
      {spots.map((spot, i) => {
        const role = ROLES[(first + i) % ROLES.length]!
        const react = mood === 'happy' ? role.happy : mood === 'oops' ? role.oops : null
        const pose = react?.pose ?? 'stand'
        const emote = react ? react.emote : role.idle
        const walking = !react && role.walking
        return (
          <g
            key={i}
            className={walking ? 'park-stroll' : undefined}
            style={{ ['--dx' as string]: `${spot.dx}px`, ['--dy' as string]: `${spot.dy}px`, animationDelay: `${-i * 1.7}s` }}
          >
            <g className={react ? 'park-hop' : undefined} style={{ transformOrigin: `${spot.x}px ${spot.y}px` }}>
              <ellipse cx={spot.x} cy={spot.y} rx={6 * px} ry={2 * px} fill="rgba(43,26,16,0.22)" />
              <Visitor look={LOOKS[role.look]!} pose={pose} walking={walking} x={spot.x} y={spot.y} px={px} />
              {emote && (
                <Emote
                  key={`${mood}-${emote}`}
                  kind={emote}
                  x={spot.x + 3 * px}
                  y={spot.y - 19 * px}
                  px={px}
                  className={react ? 'park-emote-pop' : 'park-emote-loop'}
                />
              )}
            </g>
          </g>
        )
      })}
    </g>
  )
}
