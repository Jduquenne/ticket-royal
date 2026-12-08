import type { ReactNode } from 'react'
import { Pixels } from './pixel'
import { INK } from './sprites'

/** Pixel icons of the park theme (D-023): star, medal and padlock. Original drawings. */

const STAR_ROWS = [
  '.....K.....',
  '....KYK....',
  '....KYK....',
  'KKKKYYYKKKK',
  'KYYYYWYYYYK',
  '.KYYYWYYYK.',
  '..KYYYYYK..',
  '..KYYKYYK..',
  '.KYYK.KYYK.',
  '.KYK...KYK.',
  '.KK.....KK.',
]

/** Gold star (empty: pale). */
export function PixelStar({ filled = true, size = 24 }: { filled?: boolean; size?: number }) {
  const palette = { K: INK, Y: filled ? '#ffc93c' : '#e8dcc4', W: filled ? '#fff3c4' : '#f2eadb' }
  return (
    <svg width={size} height={size} viewBox="0 0 11 11" aria-hidden="true" className="pixel-icon">
      <Pixels rows={STAR_ROWS} palette={palette} />
    </svg>
  )
}

const MEDAL_ROWS = ['..RR.BB..', '..RR.BB..', '...RBB...', '..KKKKK..', '.KMMMMMK.', 'KMMLMMMMK', 'KMLMMMMMK', 'KMMMMMMMK', '.KMMMMMK.', '..KKKKK..']
const MEDAL_COLORS = { gold: ['#ffc93c', '#fff1a8'], silver: ['#c8d0dc', '#ffffff'], bronze: ['#cd7f32', '#f0b27a'], none: ['#d9cbb3', '#ece2d0'] } as const

export type MedalKind = keyof typeof MEDAL_COLORS

/** Medal on its ribbon; `none` is the empty slot. */
export function PixelMedal({ kind, size = 22 }: { kind: MedalKind; size?: number }) {
  const [m, l] = MEDAL_COLORS[kind]
  const ribbon = kind === 'none' ? { R: '#c9bba3', B: '#b8aa92' } : { R: '#e8453c', B: '#3f6fd1' }
  return (
    <svg width={size} height={(size * 10) / 9} viewBox="0 0 9 10" aria-hidden="true" className="pixel-icon">
      <Pixels rows={MEDAL_ROWS} palette={{ K: INK, M: m, L: l, ...ribbon }} />
    </svg>
  )
}

const LOCK_ROWS = ['..KKKKK..', '.K.....K.', '.K.....K.', 'KKKKKKKKK', 'KGGGGGGGK', 'KGGGKGGGK', 'KGGGKGGGK', 'KGGGGGGGK', 'KKKKKKKKK']

/** Padlock. */
export function PixelLock({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 9 9" aria-hidden="true" className="pixel-icon">
      <Pixels rows={LOCK_ROWS} palette={{ K: INK, G: '#a8957e' }} />
    </svg>
  )
}

const HEART_ROWS = ['.KK...KK.', 'KRRK.KRWK', 'KRRRKRRWK', 'KRRRRRRRK', '.KRRRRRK.', '..KRRRK..', '...KRK...', '....K....']

/** Heart, one life (empty: a life lost). */
export function PixelHeart({ full = true, size = 26 }: { full?: boolean; size?: number }) {
  const palette = { K: INK, R: full ? '#e8453c' : '#d9cbb3', W: full ? '#ffb3a8' : '#efe4d0' }
  return (
    <svg width={size} height={(size * 8) / 9} viewBox="0 0 9 8" aria-hidden="true" className="pixel-icon">
      <Pixels rows={HEART_ROWS} palette={palette} />
    </svg>
  )
}

/** Line icons for the round and chunky buttons; they take the text color. */
function LineIcon({ size = 24, width = 2.4, children }: { size?: number; width?: number; children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="pixel-icon"
    >
      {children}
    </svg>
  )
}

export function GearIcon() {
  return (
    <LineIcon width={2}>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" />
      <circle cx="12" cy="12" r="6.6" />
    </LineIcon>
  )
}

export function BackIcon() {
  return (
    <LineIcon size={22} width={2.6}>
      <path d="M15 5l-7 7 7 7" />
    </LineIcon>
  )
}

export function BulbIcon() {
  return (
    <LineIcon size={26} width={2}>
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2h5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z" fill="#fff3c4" />
    </LineIcon>
  )
}

export function UndoIcon() {
  return (
    <LineIcon>
      <path d="M9 14L4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </LineIcon>
  )
}

export function RedoIcon() {
  return (
    <LineIcon>
      <path d="M15 14l5-5-5-5" />
      <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
    </LineIcon>
  )
}

/** Empty the board. */
export function RestartIcon() {
  return (
    <LineIcon>
      <path d="M20 12a8 8 0 1 1-2.3-5.7" />
      <path d="M20 4v5h-5" />
    </LineIcon>
  )
}

export function PlayIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" aria-hidden="true" className="pixel-icon">
      <path d="M8 5l11 7-11 7z" fill="#fff" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" />
    </svg>
  )
}
