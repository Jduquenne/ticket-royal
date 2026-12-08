import { memo, useMemo, useRef, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { regionStyles } from '../engine/coloring'
import { AUTO_CROSS, CROSS, QUEEN, type DeadUnits, type Marks } from '../engine/game'
import type { Level } from '../engine/level'
import { ALL_STYLES, REGION_STYLES } from './palette'

/**
 * EXPERIMENT (branch experiment/iso-board): the board drawn in isometric pixel art, for the owner to
 * judge the park theme (D-021). Same props and gestures as Board; patterns for colorblind play are
 * replaced by ground textures.
 */

const TW = 64 // tile width; tile height is TW / 2
const TH = TW / 2
const SLAB = 18 // depth of the earth slab under the board
const INK = '#2b1d14'

interface IsoBoardProps {
  level: Level
  marks: Marks
  conflicts: ReadonlySet<number>
  dead: DeadUnits
  disabled: boolean
  blocked?: ReadonlySet<number>
  hint?: { focus: readonly number[]; targets: readonly number[] }
  onPress(cell: number): void
  onDragOver(cell: number): void
  onRelease(): void
}

/** Ride entrance kiosk, 12×16 pixels, drawn for this game. */
const KIOSK = [
  '.....f......',
  '.....fFF....',
  '.....fFFF...',
  '.....f......',
  '...rrwwrr...',
  '.rrwwrrwwrr.',
  'rrwwrrwwrrww',
  'r.w.r.w.r.w.',
  'kkkkkkkkkkkk',
  '.cccccccccc.',
  '.cdddcccddc.',
  '.cdddcccddc.',
  '.ccccbbcccc.',
  '.ccccbbcccc.',
  '.ssssssssss.',
  '..ssssssss..',
]
const KIOSK_PALETTE: Record<string, string> = {
  f: '#5a4632', F: '#ffd447', r: '#d8433b', w: '#fff7ea', k: INK,
  c: '#f3e4c4', d: '#7fc3e8', b: '#8b5a2b', s: 'rgba(43,29,20,0.28)',
}
const CONFLICT_PALETTE = { ...KIOSK_PALETTE, r: '#7a0000', w: '#ffb3b3', c: '#ffd6d6' }

/** Kiosk pixels as one path per color, so a piece costs a few elements, not 150. */
function spritePaths(palette: Record<string, string>) {
  const byColor = new Map<string, string[]>()
  KIOSK.forEach((line, y) =>
    [...line].forEach((ch, x) => {
      const color = palette[ch]
      if (!color) return
      const list = byColor.get(color) ?? []
      list.push(`M${x},${y}h1v1h-1z`)
      byColor.set(color, list)
    }),
  )
  return [...byColor].map(([fill, d]) => ({ fill, d: d.join('') }))
}
const KIOSK_PATHS = spritePaths(KIOSK_PALETTE)
const CONFLICT_PATHS = spritePaths(CONFLICT_PALETTE)

/** Pixel texture spots inside a tile, as fractions of the tile: one layout per style family. */
const TEXTURES: readonly (readonly [number, number])[][] = [
  [[-0.2, -0.05], [0.15, 0.1], [0.02, -0.25], [-0.05, 0.22]],
  [[-0.25, 0], [0.25, 0], [0, -0.25], [0, 0.25], [0, 0]],
  [[-0.22, 0], [-0.08, 0], [0.08, 0], [0.22, 0]],
  [[-0.2, -0.2], [-0.07, -0.07], [0.07, 0.07], [0.2, 0.2]],
  [[-0.2, 0.05], [-0.07, -0.05], [0.07, 0.05], [0.2, -0.05]],
]

/** Same hue, darker: the texture of a ground. */
function darker(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  const f = (v: number) => Math.round(v * 0.8).toString(16).padStart(2, '0')
  return `#${f(n >> 16)}${f((n >> 8) & 255)}${f(n & 255)}`
}

export function IsoBoard({ level, marks, conflicts, dead, disabled, blocked, hint, onPress, onDragOver, onRelease }: IsoBoardProps) {
  const { t } = useTranslation()
  const { size } = level
  const svgRef = useRef<SVGSVGElement>(null)
  const lastCell = useRef(-1)
  const ox = (size * TW) / 2
  const width = size * TW
  const height = size * TH + SLAB
  const top = (cell: number): [number, number] => {
    const r = Math.floor(cell / size)
    const c = cell % size
    return [ox + ((c - r) * TW) / 2, ((c + r) * TH) / 2]
  }

  const cellAt = (event: PointerEvent<SVGSVGElement>): number => {
    const svg = svgRef.current
    const ctm = svg?.getScreenCTM()
    if (!svg || !ctm) return -1
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(ctm.inverse())
    const u = (p.x - ox) / (TW / 2)
    const v = p.y / (TH / 2)
    const c = Math.floor((u + v) / 2)
    const r = Math.floor((v - u) / 2)
    if (r < 0 || r >= size || c < 0 || c >= size) return -1
    return r * size + c
  }

  const handleDown = (event: PointerEvent<SVGSVGElement>) => {
    if (disabled || !event.isPrimary || event.button > 0) return
    const cell = cellAt(event)
    if (cell < 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    lastCell.current = cell
    onPress(cell)
  }
  const handleMove = (event: PointerEvent<SVGSVGElement>) => {
    if (!event.isPrimary || lastCell.current < 0) return
    const cell = cellAt(event)
    if (cell < 0 || cell === lastCell.current) return
    lastCell.current = cell
    onDragOver(cell)
  }
  const handleUp = () => {
    lastCell.current = -1
    onRelease()
  }

  const diamond = (cell: number, k = 1) => {
    const [x, y] = top(cell)
    const dx = (TW * k) / 2
    const dy = (TH * k) / 2
    const cy = y + TH / 2
    return `${x},${cy - dy} ${x + dx},${cy} ${x},${cy + dy} ${x - dx},${cy}`
  }

  // Drawn pieces, back to front so a kiosk overlaps the tiles behind it.
  const order = useMemo(
    () => Array.from({ length: size * size }, (_, cell) => cell).sort((a, b) => {
      const da = Math.floor(a / size) + (a % size)
      const db = Math.floor(b / size) + (b % size)
      return da - db || a - b
    }),
    [size],
  )

  const deadOutline = (() => {
    const { regions } = level
    const parts: string[] = []
    const add = (cells: number[]) => {
      const inUnit = new Set(cells)
      for (const cell of cells) {
        const r = Math.floor(cell / size)
        const c = cell % size
        const [x, y] = top(cell)
        const T = `${x},${y}`, R = `${x + TW / 2},${y + TH / 2}`, B = `${x},${y + TH}`, L = `${x - TW / 2},${y + TH / 2}`
        if (r === 0 || !inUnit.has(cell - size)) parts.push(`M${T} L${R}`)
        if (c === 0 || !inUnit.has(cell - 1)) parts.push(`M${T} L${L}`)
        if (c === size - 1 || !inUnit.has(cell + 1)) parts.push(`M${R} L${B}`)
        if (r === size - 1 || !inUnit.has(cell + size)) parts.push(`M${L} L${B}`)
      }
    }
    const all = Array.from({ length: size * size }, (_, cell) => cell)
    for (const row of dead.rows) add(all.filter((cell) => Math.floor(cell / size) === row))
    for (const col of dead.cols) add(all.filter((cell) => cell % size === col))
    for (const region of dead.regions) add(all.filter((cell) => regions[cell] === region))
    return parts.join(' ')
  })()

  return (
    <svg
      ref={svgRef}
      className="board iso-board"
      viewBox={`-6 -6 ${width + 12} ${height + 12}`}
      role="grid"
      aria-label={t('board.label', { size })}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerCancel={handleUp}
      onContextMenu={(event) => event.preventDefault()}
    >
      <IsoGround level={level} />
      {deadOutline && (
        <g aria-hidden="true" data-dead="true">
          <path d={deadOutline} stroke="#fff" strokeWidth={7} fill="none" strokeLinecap="round" />
          <path d={deadOutline} stroke="#d00000" strokeWidth={4} strokeDasharray="8 5" fill="none" />
        </g>
      )}
      {hint?.focus.map((cell) => (
        <g key={`focus-${cell}`} aria-hidden="true" data-hint="focus">
          <polygon points={diamond(cell, 0.72)} fill="none" stroke="#fff" strokeWidth={6} />
          <polygon points={diamond(cell, 0.72)} fill="none" stroke="#0047d6" strokeWidth={3.5} />
        </g>
      ))}
      {order.map((cell) => {
        const mark = marks[cell]
        const [x, y] = top(cell)
        const cx = x
        const cy = y + TH / 2
        if (blocked?.has(cell)) {
          return (
            <g key={cell}>
              <polygon points={diamond(cell, 0.86)} fill="rgba(255,255,255,0.55)" stroke="#d00000" strokeWidth={2.5} />
              <IsoCross cx={cx} cy={cy} color="#d00000" />
            </g>
          )
        }
        if (mark === CROSS) return <IsoCross key={cell} cx={cx} cy={cy} color={INK} />
        if (mark === AUTO_CROSS) return <IsoCross key={cell} cx={cx} cy={cy} color={INK} faint />
        if (mark !== QUEEN) return null
        const conflict = conflicts.has(cell)
        const px = 3.2
        return (
          <g key={cell} data-queen="true">
            {conflict && <polygon points={diamond(cell, 0.9)} fill="rgba(255,255,255,0.55)" stroke="#d00000" strokeWidth={3} strokeDasharray="6 3" />}
            <g transform={`translate(${cx - 6 * px},${cy - 14 * px}) scale(${px})`} shapeRendering="crispEdges">
              {(conflict ? CONFLICT_PATHS : KIOSK_PATHS).map(({ fill, d }) => (
                <path key={fill} d={d} fill={fill} />
              ))}
            </g>
          </g>
        )
      })}
      {hint?.targets.map((cell) => {
        const [x, y] = top(cell)
        return (
          <g key={`target-${cell}`} aria-hidden="true" data-hint="target">
            <ellipse cx={x} cy={y + TH / 2} rx={TW * 0.36} ry={TH * 0.36} fill="none" stroke="#fff" strokeWidth={6} />
            <ellipse cx={x} cy={y + TH / 2} rx={TW * 0.36} ry={TH * 0.36} fill="none" stroke="#e05a00" strokeWidth={3.5} strokeDasharray="6 3" />
          </g>
        )
      })}
    </svg>
  )
}

/** Tiles, textures, plot borders and the earth slab: only changes with the level. */
const IsoGround = memo(function IsoGround({ level }: { level: Level }) {
  const { size, regions } = level
  const styles = useMemo(() => regionStyles(level, REGION_STYLES.length), [level])
  const ox = (size * TW) / 2
  const at = (r: number, c: number): [number, number] => [ox + ((c - r) * TW) / 2, ((c + r) * TH) / 2]
  const reg = (r: number, c: number) => (r < 0 || c < 0 || r >= size || c >= size ? -1 : (regions[r * size + c] as number))

  const tiles: { points: string; fill: string }[] = []
  const texture = new Map<string, string[]>()
  const borders: string[] = []
  const p = 4
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const [x, y] = at(r, c)
      const region = reg(r, c)
      const style = styles[region] as number
      const color = ALL_STYLES[style]?.color ?? '#cccccc'
      tiles.push({ points: `${x},${y} ${x + TW / 2},${y + TH / 2} ${x},${y + TH} ${x - TW / 2},${y + TH / 2}`, fill: color })
      const spots = TEXTURES[style % TEXTURES.length] ?? []
      const dark = darker(color)
      const list = texture.get(dark) ?? []
      for (const [u, v] of spots) {
        list.push(`M${Math.round(x + u * 0.7 * TW - p / 2)},${Math.round(y + TH / 2 + v * 0.7 * TH - p / 2)}h${p}v${p}h${-p}z`)
      }
      texture.set(dark, list)
      const T = `${x},${y}`, R = `${x + TW / 2},${y + TH / 2}`, B = `${x},${y + TH}`, L = `${x - TW / 2},${y + TH / 2}`
      if (reg(r - 1, c) !== region) borders.push(`M${T} L${R}`)
      if (reg(r, c - 1) !== region) borders.push(`M${T} L${L}`)
      if (reg(r, c + 1) !== region) borders.push(`M${R} L${B}`)
      if (reg(r + 1, c) !== region) borders.push(`M${L} L${B}`)
    }
  }
  const [lx, ly] = at(size - 1, 0)
  const [bx, by] = at(size - 1, size - 1)
  const [rx, ry] = at(0, size - 1)
  return (
    <g aria-hidden="true">
      <polygon points={`${lx - TW / 2},${ly + TH / 2} ${bx},${by + TH} ${bx},${by + TH + SLAB} ${lx - TW / 2},${ly + TH / 2 + SLAB}`} fill="#8a5b34" />
      <polygon points={`${bx},${by + TH} ${rx + TW / 2},${ry + TH / 2} ${rx + TW / 2},${ry + TH / 2 + SLAB} ${bx},${by + TH + SLAB}`} fill="#6e4426" />
      {tiles.map((tile, i) => (
        <polygon key={i} points={tile.points} fill={tile.fill} stroke="rgba(43,29,20,0.22)" strokeWidth={1} data-region={regions[i]} />
      ))}
      {[...texture].map(([fill, d]) => (
        <path key={fill} d={d.join('')} fill={fill} />
      ))}
      <path d={borders.join(' ')} stroke={INK} strokeWidth={4} strokeLinecap="round" fill="none" />
    </g>
  )
})

function IsoCross({ cx, cy, color, faint }: { cx: number; cy: number; color: string; faint?: boolean }) {
  const s = 7
  const d = `M${cx - s * 1.6},${cy - s * 0.8} L${cx + s * 1.6},${cy + s * 0.8} M${cx + s * 1.6},${cy - s * 0.8} L${cx - s * 1.6},${cy + s * 0.8}`
  return (
    <g aria-hidden="true" opacity={faint ? 0.45 : 1}>
      <path d={d} stroke="#fff" strokeWidth={8} strokeLinecap="square" />
      <path d={d} stroke={color} strokeWidth={5} strokeLinecap="square" />
    </g>
  )
}
