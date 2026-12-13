/**
 * The cross mark, bold with a white halo so it reads on every color and pattern. Drawn in a 40×40 box at (x, y).
 * `faint`: an automatic cross (D-011), thinner and lighter so the player tells it from their own.
 * `wrong`: a cell where a wrong queen was played (D-017), red and framed, so not by color alone.
 */
export function Cross({
  x,
  y,
  size = 40,
  faint = false,
  wrong = false,
}: {
  x: number
  y: number
  size?: number
  faint?: boolean
  wrong?: boolean
}) {
  const s = size / 40
  const d = 'M13 13 L27 27 M27 13 L13 27'
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} aria-hidden="true" strokeLinecap="round" opacity={faint ? 0.6 : 1}>
      {wrong && <rect x={5} y={5} width={30} height={30} rx={4} fill="rgba(255, 255, 255, 0.6)" stroke="#d00000" strokeWidth={2.5} />}
      <path d={d} stroke="#ffffff" strokeWidth={faint ? 5 : wrong ? 8 : 6} />
      <path d={d} stroke={wrong ? "#d00000" : "#161616"} strokeWidth={faint ? 2 : wrong ? 4.5 : 3} />
    </g>
  )
}
