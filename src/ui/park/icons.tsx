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
