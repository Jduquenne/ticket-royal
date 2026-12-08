/**
 * The queen symbol: a stylized crown. Kept in this single component so a theme can replace it
 * without touching the board. Drawn in a 40×40 box at (x, y).
 */
export function Queen({ x, y, size = 40 }: { x: number; y: number; size?: number }) {
  const s = size / 40
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} aria-hidden="true">
      <path
        d="M8 29 L6 13 L14 20 L20 9 L26 20 L34 13 L32 29 Z M8 31 H32 V34 H8 Z"
        fill="#161616"
        stroke="#ffffff"
        strokeWidth={2.4}
        strokeLinejoin="round"
        paintOrder="stroke"
      />
      <circle cx={6} cy={12} r={2.2} fill="#161616" stroke="#fff" strokeWidth={1.2} paintOrder="stroke" />
      <circle cx={20} cy={8} r={2.2} fill="#161616" stroke="#fff" strokeWidth={1.2} paintOrder="stroke" />
      <circle cx={34} cy={12} r={2.2} fill="#161616" stroke="#fff" strokeWidth={1.2} paintOrder="stroke" />
    </g>
  )
}
