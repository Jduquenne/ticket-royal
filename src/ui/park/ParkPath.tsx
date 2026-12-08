import { Crowd, type CrowdMood, type Spot } from './Crowd'

/**
 * A park path with visitors (D-023), shown above or below the board so nobody stands on a cell.
 * Purely decorative: hidden from assistive technology, never catches a touch.
 */

/** Wide and low so the visitors stay small: the board matters most (owner, D-025). */
const W = 560
const H = 76
const PATH_TOP = 48
/** Where the visitors stand, as a share of the width; they stroll back and forth. */
const PLACES = [0.12, 0.37, 0.63, 0.88]

export function ParkPath({ mood, side }: { mood: CrowdMood; side: 'top' | 'bottom' }) {
  const spots: Spot[] = PLACES.map((k, i) => ({ x: k * W, y: PATH_TOP + 18, dx: i % 2 ? -18 : 18, dy: 0 }))
  return (
    <svg className={`park-path park-path-${side}`} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
      <rect x={0} y={PATH_TOP} width={W} height={H - PATH_TOP - 2} rx={8} fill="#ead7ae" />
      <path d={`M10,${PATH_TOP + 13}H${W - 10}`} stroke="#d6bf8f" strokeWidth={2} strokeDasharray="6 8" />
      <Crowd spots={spots} mood={mood} first={side === 'top' ? 0 : 4} />
    </svg>
  )
}
