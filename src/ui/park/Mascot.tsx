import type { CrowdMood } from './Crowd'
import { INK } from './sprites'

/**
 * The park mascot (D-025), a living ticket who talks to the player. Placeholder drawing: an artist
 * can redo it (docs/art-guide.md). Idle: bobs; talk: bobs fast; happy: jumps; oops: shakes its head
 * with closed eyes.
 */
export function Mascot({ mood = 'idle', size = 64 }: { mood?: CrowdMood; size?: number }) {
  const eyesClosed = mood === 'oops'
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={`park-mascot park-mascot-${mood}`}>
      <ellipse cx="32" cy="60" rx="16" ry="3" fill="rgba(74,46,26,0.2)" />
      <g className="park-mascot-body">
        <ellipse cx="24" cy="55" rx="5" ry="3" fill="#8b5a2b" stroke={INK} strokeWidth={1.6} />
        <ellipse cx="40" cy="55" rx="5" ry="3" fill="#8b5a2b" stroke={INK} strokeWidth={1.6} />
        {/* Ticket body with side notches */}
        <path
          d="M10,14 h44 a4,4 0 0 1 4,4 v8 a5,5 0 0 0 0,10 v12 a4,4 0 0 1 -4,4 h-44 a4,4 0 0 1 -4,-4 v-12 a5,5 0 0 0 0,-10 v-8 a4,4 0 0 1 4,-4 z"
          fill="#ffc93c"
          stroke={INK}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
        <path d="M10,18 h40" stroke="#fff3c4" strokeWidth={3} strokeLinecap="round" />
        <path d="M14,44 h36" stroke={INK} strokeWidth={1.2} strokeDasharray="2 2" opacity={0.5} />
        {/* Cap */}
        <path d="M18,14 q14,-14 28,0 z" fill="#e8453c" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        <path d="M30,4 v4" stroke={INK} strokeWidth={2} />
        <circle cx="30" cy="3.5" r="2.4" fill="#fff" stroke={INK} strokeWidth={1.4} />
        {eyesClosed ? (
          <g stroke={INK} strokeWidth={2.4} strokeLinecap="round">
            <path d="M21,27 l5,4 M26,27 l-5,4" />
            <path d="M38,27 l5,4 M43,27 l-5,4" />
          </g>
        ) : (
          <g>
            <ellipse cx="23.5" cy="29" rx="3.4" ry="4.2" fill={INK} />
            <ellipse cx="40.5" cy="29" rx="3.4" ry="4.2" fill={INK} />
            <circle cx="24.6" cy="27.4" r="1.2" fill="#fff" />
            <circle cx="41.6" cy="27.4" r="1.2" fill="#fff" />
          </g>
        )}
        <ellipse cx="17" cy="35" rx="3.2" ry="2" fill="#ff9a8a" opacity={0.8} />
        <ellipse cx="47" cy="35" rx="3.2" ry="2" fill="#ff9a8a" opacity={0.8} />
        {mood === 'oops' ? (
          <path d="M27,39 q5,-3 10,0" fill="none" stroke={INK} strokeWidth={2.2} strokeLinecap="round" />
        ) : mood === 'talk' || mood === 'happy' ? (
          <path d="M26,36 q6,8 12,0 z" fill="#8b2f2a" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
        ) : (
          <path d="M27,37 q5,4 10,0" fill="none" stroke={INK} strokeWidth={2.2} strokeLinecap="round" />
        )}
      </g>
    </svg>
  )
}
