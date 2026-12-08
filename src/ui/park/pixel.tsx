/**
 * Pixel sprites (D-023). A sprite is a list of rows of characters, each
 * character a palette key ('.' = transparent). Drawn as one SVG path per color, with crisp edges.
 */

import type { Palette } from './sprites'

export function Pixels({ rows, palette, px = 1, x = 0, y = 0 }: { rows: readonly string[]; palette: Palette; px?: number; x?: number; y?: number }) {
  const byColor = new Map<string, string[]>()
  rows.forEach((line, row) =>
    [...line].forEach((ch, col) => {
      const color = palette[ch]
      if (ch === '.' || !color) return
      const list = byColor.get(color) ?? []
      list.push(`M${x + col * px},${y + row * px}h${px}v${px}h${-px}z`)
      byColor.set(color, list)
    }),
  )
  return (
    <g shapeRendering="crispEdges">
      {[...byColor].map(([fill, d]) => (
        <path key={fill} d={d.join('')} fill={fill} />
      ))}
    </g>
  )
}

/** A sprite on its own, as an inline SVG of its pixel size times `px`. */
export function Sprite({ rows, palette, px = 3, className, label }: { rows: readonly string[]; palette: Palette; px?: number; className?: string; label?: string }) {
  const w = (rows[0]?.length ?? 0) * px
  const h = rows.length * px
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className={className} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <Pixels rows={rows} palette={palette} px={px} />
    </svg>
  )
}
