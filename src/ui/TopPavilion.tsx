/**
 * EXPERIMENT (branch experiment/iso-board): the queen as an entrance pavilion seen from 3/4 above,
 * for square cells (D-021). Pixel art drawn for this game, 16×22 pixels of 2 board units: it fills
 * its cell and its roof overhangs the cell above by OVERHANG units only. That cell is a neighbour,
 * so it can never hold a queen.
 */

const PX = 2
export const OVERHANG = 6 // board units drawn above the cell
const SPRITE = [
  '.......P........',
  '.......PFF......',
  '.......PFFF.....',
  '.......P........',
  '.......KK.......',
  '......KRrK......',
  '.....KRRrrK.....',
  '....KRRRrrrK....',
  '...KRRRRrrrrK...',
  '..KRRRRRrrrrrK..',
  '.KRRRRRRrrrrrrK.',
  'KKKKKKKKKKKKKKKK',
  '.KBBBBBBBBBBBbK.',
  '.KBYBYBYBYBYBbK.',
  '.KWWWWWWWWWWWwK.',
  '.KWGGWWWWWGGWwK.',
  '.KWGGWWDDWGGWwK.',
  '.KWWWWDDDDWWWwK.',
  '.KWWWWDDDDWWWwK.',
  '.KWWWWDDDDWWWwK.',
  '.KKKKKKKKKKKKKK.',
  '..SSSSSSSSSSSSSS',
]
/** Sprite pixels from the left of the cell (board units). */
export const SPRITE_LEFT = 4
export const SPRITE_WIDTH = 16 * PX

const INK = '#2b1d14'

function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16)
  const f = (v: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, '0')
  return `#${f(n >> 16)}${f((n >> 8) & 255)}${f(n & 255)}`
}

/** One path per color, so a pavilion costs about a dozen elements. */
const RUNS = (() => {
  const byKey = new Map<string, string[]>()
  SPRITE.forEach((line, y) =>
    [...line].forEach((ch, x) => {
      if (ch === '.') return
      const list = byKey.get(ch) ?? []
      list.push(`M${x * PX},${y * PX}h${PX}v${PX}h${-PX}z`)
      byKey.set(ch, list)
    }),
  )
  return [...byKey].map(([key, d]) => ({ key, d: d.join('') }))
})()

/** Pavilion standing on the cell whose top-left corner is (x, y); roof in its plot's color. */
export function TopPavilion({ x, y, cell, roof, conflict }: { x: number; y: number; cell: number; roof: string; conflict: boolean }) {
  const r = conflict ? '#d00000' : roof
  const colors: Record<string, string> = {
    P: INK,
    F: conflict ? '#ffd6d6' : '#ffd447',
    K: INK,
    R: r,
    r: shade(r, 0.7),
    B: conflict ? '#7a0000' : '#3b5f8a',
    b: conflict ? '#5a0000' : '#2a4566',
    Y: '#ffd447',
    W: conflict ? '#ffd6d6' : '#f1e2c6',
    w: conflict ? '#e8b4b4' : '#c9ae84',
    G: '#2e4a7a',
    D: '#3a2414',
    S: 'rgba(43,29,20,0.3)',
  }
  return (
    <g transform={`translate(${x + SPRITE_LEFT} ${y - OVERHANG})`} shapeRendering="crispEdges" aria-hidden="true" data-queen="true" data-cell={cell}>
      {RUNS.map(({ key, d }) => (
        <path key={key} d={d} fill={colors[key]} />
      ))}
    </g>
  )
}
