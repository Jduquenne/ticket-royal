/** The cross mark, bold with a white halo so it reads on every color and pattern. Drawn in a 40×40 box at (x, y). */
export function Cross({ x, y, size = 40 }: { x: number; y: number; size?: number }) {
  const s = size / 40
  const d = 'M13 13 L27 27 M27 13 L13 27'
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} aria-hidden="true" strokeLinecap="round">
      <path d={d} stroke="#ffffff" strokeWidth={6} />
      <path d={d} stroke="#161616" strokeWidth={3} />
    </g>
  )
}
