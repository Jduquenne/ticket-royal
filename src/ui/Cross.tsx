/**
 * The cross mark, bold with a white halo so it reads on every color and pattern. Drawn in a 40×40 box at (x, y).
 * `faint`: an automatic cross (D-011), thinner and lighter so the player tells it from their own.
 */
export function Cross({ x, y, size = 40, faint = false }: { x: number; y: number; size?: number; faint?: boolean }) {
  const s = size / 40
  const d = 'M13 13 L27 27 M27 13 L13 27'
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} aria-hidden="true" strokeLinecap="round" opacity={faint ? 0.6 : 1}>
      <path d={d} stroke="#ffffff" strokeWidth={faint ? 5 : 6} />
      <path d={d} stroke="#161616" strokeWidth={faint ? 2 : 3} />
    </g>
  )
}
