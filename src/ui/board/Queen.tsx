/**
 * The queen symbol of the park theme (D-021, D-023): a festival kiosk seen from the sky, a round
 * tent roof in red and cream stripes with a dark outline, a gold knob and a flag. Readable on every
 * region color. Kept in this single component so a theme can replace it without touching the
 * board. Drawn in a 40×40 box at (x, y); it pops in when placed.
 */

const INK = '#2b1a10'
const R = 14.5
const C = 20

const wedge = (i: number) => {
  const a = (i * Math.PI) / 4 - Math.PI / 8
  const b = a + Math.PI / 4
  return `M${C},${C} L${C + R * Math.cos(a)},${C + R * Math.sin(a)} L${C + R * Math.cos(b)},${C + R * Math.sin(b)} Z`
}
const WEDGES = [0, 1, 2, 3, 4, 5, 6, 7].map(wedge)

export function Queen({ x, y, size = 40 }: { x: number; y: number; size?: number }) {
  const s = size / 40
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} aria-hidden="true">
      <g className="queen-kiosk">
        <ellipse cx={C + 2.5} cy={C + 3} rx={R + 0.5} ry={R - 1} fill="rgba(43,26,16,0.3)" />
        <circle cx={C} cy={C} r={R + 1.5} fill="#fff7ea" />
        {WEDGES.map((d, i) => (
          <path key={d} d={d} fill={i % 2 ? '#fff7ea' : i < 4 ? '#e8453c' : '#b8322b'} />
        ))}
        <circle cx={C} cy={C} r={R} fill="none" stroke={INK} strokeWidth={2.2} />
        <circle cx={C} cy={C} r={3} fill="#ffc93c" stroke={INK} strokeWidth={1.4} />
        <line x1={C} y1={C} x2={C + 1.5} y2={C - 12} stroke={INK} strokeWidth={1.6} />
        <polygon points={`${C + 1.5},${C - 12} ${C + 10},${C - 9.5} ${C + 1.5},${C - 7}`} fill="#ffc93c" stroke={INK} strokeWidth={1} />
      </g>
    </g>
  )
}
