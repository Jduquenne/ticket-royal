import { memo, useMemo, useRef, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { regionStyles } from '../../engine/core/coloring'
import { AUTO_CROSS, CROSS, QUEEN, type DeadUnits, type Marks } from '../../engine/play/game'
import type { Level } from '../../engine/core/level'
import { Crowd, type CrowdMood, type Spot } from '../park/Crowd'
import { ALL_STYLES, REGION_STYLES, patternId } from './palette'
import { PatternDefs } from './Patterns'

/**
 * EXPERIMENT (branch experiment/iso-board): the board in isometric view, for the owner to judge the
 * park theme (D-021). Same props and gestures as Board.
 *
 * The ground is drawn as the flat square grid (same colors, same colorblind patterns) under one
 * isometric matrix, so patterns stay centred in their cell. Pieces are not transformed: each queen
 * is an entrance pavilion standing on its cell, built from the projected corners of its footprint.
 */

const TW = 64 // tile width on screen; tile height is TW / 2
const TH = TW / 2
const SLAB = 18 // depth of the earth slab under the board
const S = 40 // cell side in the flat (square) space, same as the flat board
const INK = '#2b1d14'

// Pavilion proportions (screen units). The walls stay below one tile height and the roof apex
// stays inside the cell right behind: only neighbour cells are covered, and a neighbour of a
// queen can never hold one.
const FOOT = 0.15 // footprint inset on each side, in cells (footprint = 70 % of the cell)
const WALL = 20
const ROOF = 26
const EAVE = 0.06 // roof overhang, in cells

interface IsoBoardProps {
  level: Level
  marks: Marks
  conflicts: ReadonlySet<number>
  dead: DeadUnits
  colorblind: boolean
  disabled: boolean
  blocked?: ReadonlySet<number>
  hint?: { focus: readonly number[]; targets: readonly number[] }
  /** Set: a park path runs along the four sides of the diamond, with visitors in this mood (D-025). */
  mood?: CrowdMood
  onPress(cell: number): void
  onDragOver(cell: number): void
  onRelease(): void
}

/* Park ground around the board, in cells away from its edges: grass, then the sandy path. */
const GRASS = 0.6
const SAND = 1.4
const WALK = 1.05 // where the visitors stand
const VISITOR_PX = 1.25 // small visitors: the board matters most
const PARK_TOP = 52 // room above the back path for the visitors and their emotes
const PARK_SIDE = 24

type Pt = readonly [number, number]
const pts = (list: readonly Pt[]) => list.map(([x, y]) => `${x},${y}`).join(' ')
const up = ([x, y]: Pt, h: number): Pt => [x, y - h]

/** Point inside a convex polygon given in drawing order. */
function inside(p: Pt, poly: readonly Pt[]): boolean {
  let sign = 0
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i] as Pt
    const [bx, by] = poly[(i + 1) % poly.length] as Pt
    const cross = (bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax)
    if (cross === 0) continue
    const s = Math.sign(cross)
    if (sign === 0) sign = s
    else if (s !== sign) return false
  }
  return true
}

/** Same hue, darker: the shaded faces. */
function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16)
  const f = (v: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, '0')
  return `#${f(n >> 16)}${f((n >> 8) & 255)}${f(n & 255)}`
}

export function IsoBoard({ level, marks, conflicts, dead, colorblind, disabled, blocked, hint, mood, onPress, onDragOver, onRelease }: IsoBoardProps) {
  const { t } = useTranslation()
  const { size, regions } = level
  const svgRef = useRef<SVGSVGElement>(null)
  const lastCell = useRef(-1)
  const ox = (size * TW) / 2
  const width = size * TW
  const height = size * TH + SLAB
  const styles = useMemo(() => regionStyles(level, REGION_STYLES.length), [level])

  /** Screen point of a ground position given in cells (x = column, y = row). */
  const iso = (x: number, y: number): Pt => [ox + ((x - y) * TW) / 2, ((x + y) * TH) / 2]
  const rowCol = (cell: number) => [Math.floor(cell / size), cell % size] as const
  const centre = (cell: number): Pt => {
    const [r, c] = rowCol(cell)
    return iso(c + 0.5, r + 0.5)
  }

  /** Corners of a pavilion: footprint (N, E, S, W from the back corner), roof eaves and apex. */
  const pavilion = (cell: number) => {
    const [r, c] = rowCol(cell)
    const foot = (k: number) => [iso(c + k, r + k), iso(c + 1 - k, r + k), iso(c + 1 - k, r + 1 - k), iso(c + k, r + 1 - k)] as const
    const [n, e, s, w] = foot(FOOT)
    const eaves = foot(FOOT - EAVE).map((p) => up(p, WALL)) as unknown as readonly [Pt, Pt, Pt, Pt]
    const apex = up(centre(cell), WALL + ROOF)
    return { n, e, s, w, eaves, apex }
  }

  const queens = useMemo(() => marks.flatMap((m, cell) => (m === QUEEN && !blocked?.has(cell) ? [cell] : [])), [marks, blocked])

  const cellAt = (event: PointerEvent<SVGSVGElement>): number => {
    const svg = svgRef.current
    const ctm = svg?.getScreenCTM()
    if (!svg || !ctm) return -1
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(ctm.inverse())
    // A pavilion hides part of the cells behind it: touching it means its own cell. Front first.
    const front = [...queens].sort((a, b) => rowCol(b)[0] + rowCol(b)[1] - (rowCol(a)[0] + rowCol(a)[1]))
    for (const cell of front) {
      const { e, s, w, eaves, apex } = pavilion(cell)
      if (inside([p.x, p.y], [w, s, e, eaves[1], apex, eaves[3]])) return cell
    }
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

  /** The cell's diamond, shrunk around its centre by k. */
  const diamond = (cell: number, k = 1) => {
    const [r, c] = rowCol(cell)
    const a = (1 - k) / 2
    return pts([iso(c + a, r + a), iso(c + 1 - a, r + a), iso(c + 1 - a, r + 1 - a), iso(c + a, r + 1 - a)])
  }

  // Back to front, so a pavilion overlaps what stands behind it.
  const order = useMemo(
    () => Array.from({ length: size * size }, (_, cell) => cell).sort((a, b) => {
      const da = Math.floor(a / size) + (a % size)
      const db = Math.floor(b / size) + (b % size)
      return da - db || a - b
    }),
    [size],
  )

  const deadOutline = (() => {
    const parts: string[] = []
    const add = (cells: number[]) => {
      const inUnit = new Set(cells)
      for (const cell of cells) {
        const [r, c] = rowCol(cell)
        const T = iso(c, r), R = iso(c + 1, r), B = iso(c + 1, r + 1), L = iso(c, r + 1)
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

  // With the park: the view grows upward for the back visitors and down to the path's front tip;
  // the path's left and right corners are cut by the view.
  const park = mood !== undefined
  const top = park ? PARK_TOP : WALL + ROOF
  const side = park ? PARK_SIDE : 6
  const bottom = park ? ((2 * size + 2 * SAND) * TH) / 2 + 2 : height + 6
  const ring = (d: number) => pts([iso(-d, -d), iso(size + d, -d), iso(size + d, size + d), iso(-d, size + d)])
  // Two visitors on each back side, away from the corners the view cuts: behind the board they never
  // hide a cell. Left side walks down-left, right side down-right.
  const spot = (x: number, y: number, left: boolean): Spot => {
    const [sx, sy] = iso(x, y)
    return { x: sx - 7 * VISITOR_PX, y: sy, dx: left ? -16 : 16, dy: 8 }
  }
  const near = 1
  const far = Math.max(near + 1.2, size - 2)
  const backSpots = [spot(-WALK, near, true), spot(-WALK, far, true), spot(near, -WALK, false), spot(far, -WALK, false)]

  return (
    <svg
      ref={svgRef}
      className="board iso-board"
      viewBox={`${-side} ${-top} ${width + 2 * side} ${bottom + top}`}
      role="grid"
      aria-label={t('board.label', { size })}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerCancel={handleUp}
      onContextMenu={(event) => event.preventDefault()}
    >
      {park && (
        <g aria-hidden="true">
          <polygon points={ring(SAND)} fill="#ead7ae" />
          <polygon points={ring((GRASS + SAND) / 2)} fill="none" stroke="#d6bf8f" strokeWidth={2} strokeDasharray="6 8" />
          <polygon points={ring(GRASS)} fill="#8fcf5f" stroke="#6cb04a" strokeWidth={2} />
          <Crowd spots={backSpots} mood={mood} px={VISITOR_PX} />
        </g>
      )}
      <IsoGround level={level} styles={styles} colorblind={colorblind} />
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
        const [cx, cy] = centre(cell)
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
        const roof = conflict ? '#d00000' : (ALL_STYLES[styles[regions[cell] as number] as number]?.color ?? '#c4474b')
        return (
          <g key={cell} data-queen="true">
            {conflict && <polygon points={diamond(cell, 0.95)} fill="rgba(255,255,255,0.6)" stroke="#d00000" strokeWidth={3} strokeDasharray="6 3" />}
            <Pavilion {...pavilion(cell)} roof={roof} conflict={conflict} />
          </g>
        )
      })}
      {hint?.targets.map((cell) => {
        const [x, y] = centre(cell)
        return (
          <g key={`target-${cell}`} aria-hidden="true" data-hint="target">
            <ellipse cx={x} cy={y} rx={TW * 0.36} ry={TH * 0.36} fill="none" stroke="#fff" strokeWidth={6} />
            <ellipse cx={x} cy={y} rx={TW * 0.36} ry={TH * 0.36} fill="none" stroke="#e05a00" strokeWidth={3.5} strokeDasharray="6 3" />
          </g>
        )
      })}
    </svg>
  )
}

interface PavilionProps {
  n: Pt
  e: Pt
  s: Pt
  w: Pt
  eaves: readonly [Pt, Pt, Pt, Pt]
  apex: Pt
  roof: string
  conflict: boolean
}

/**
 * Entrance pavilion, drawn for this game: stone walls, a sign band, a door, two windows, a pyramid
 * roof in the color of its plot and a small pennant. Only the two front walls and front roof faces
 * show.
 */
function Pavilion({ e, s, w, eaves, apex, roof, conflict }: PavilionProps) {
  const wallLight = conflict ? '#ffd6d6' : '#f1e2c6'
  const wallDark = conflict ? '#e8b4b4' : '#cdb48c'
  const band = conflict ? '#7a0000' : '#3b5f8a'
  const [, eE, eS, eW] = eaves
  // Point at (u along the wall from its left end, h above the ground) on a front wall.
  const on = (a: Pt, b: Pt, u: number, h: number): Pt => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - h]
  const quad = (a: Pt, b: Pt, u0: number, u1: number, h0: number, h1: number) =>
    pts([on(a, b, u0, h0), on(a, b, u1, h0), on(a, b, u1, h1), on(a, b, u0, h1)])
  const pole: Pt = up(apex, 12)
  return (
    <g aria-hidden="true" stroke={INK} strokeWidth={1.5} strokeLinejoin="round">
      {/* Walls: left front face lit, right front face in shade. */}
      <polygon points={pts([w, s, up(s, WALL), up(w, WALL)])} fill={wallLight} />
      <polygon points={pts([s, e, up(e, WALL), up(s, WALL)])} fill={wallDark} />
      {/* Sign band under the eaves. */}
      <polygon points={quad(w, s, 0, 1, WALL - 6, WALL)} fill={band} stroke="none" />
      <polygon points={quad(s, e, 0, 1, WALL - 6, WALL)} fill={shade(band, 0.75)} stroke="none" />
      {/* Windows on the left face, arched door on the right face. */}
      <polygon points={quad(w, s, 0.2, 0.38, 5, 11)} fill="#2e4a7a" stroke="none" />
      <polygon points={quad(w, s, 0.62, 0.8, 5, 11)} fill="#2e4a7a" stroke="none" />
      <polygon points={quad(s, e, 0.35, 0.65, 0, 12)} fill="#3a2414" stroke="none" />
      {/* Roof: two visible faces of the pyramid. */}
      <polygon points={pts([eW, eS, apex])} fill={roof} />
      <polygon points={pts([eS, eE, apex])} fill={shade(roof, 0.72)} />
      {/* Pennant. */}
      <line x1={apex[0]} y1={apex[1]} x2={pole[0]} y2={pole[1]} strokeWidth={1.5} />
      <polygon points={pts([pole, [pole[0] + 8, pole[1] + 2.5], [pole[0], pole[1] + 5]])} fill={conflict ? '#ffd6d6' : '#ffd447'} strokeWidth={1} />
    </g>
  )
}

interface IsoGroundProps {
  level: Level
  styles: readonly number[]
  colorblind: boolean
}

/**
 * Tiles, colorblind patterns, plot borders and the earth slab: only changes with the level.
 * Tiles and patterns live in the flat square space (cell = S units) under the isometric matrix.
 */
const IsoGround = memo(function IsoGround({ level, styles, colorblind }: IsoGroundProps) {
  const { size, regions } = level
  const ox = (size * TW) / 2
  const iso = (x: number, y: number): Pt => [ox + ((x - y) * TW) / 2, ((x + y) * TH) / 2]
  const reg = (r: number, c: number) => (r < 0 || c < 0 || r >= size || c >= size ? -1 : (regions[r * size + c] as number))
  const matrix = `matrix(${TW / 2 / S} ${TH / 2 / S} ${-TW / 2 / S} ${TH / 2 / S} ${ox} 0)`

  const lines: string[] = []
  for (let i = 1; i < size; i++) lines.push(`M${iso(i, 0)} L${iso(i, size)} M${iso(0, i)} L${iso(size, i)}`)
  const borders: string[] = []
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const region = reg(r, c)
      const T = iso(c, r), R = iso(c + 1, r), B = iso(c + 1, r + 1), L = iso(c, r + 1)
      if (reg(r - 1, c) !== region) borders.push(`M${T} L${R}`)
      if (reg(r, c - 1) !== region) borders.push(`M${T} L${L}`)
      if (reg(r, c + 1) !== region) borders.push(`M${R} L${B}`)
      if (reg(r + 1, c) !== region) borders.push(`M${L} L${B}`)
    }
  }
  const left = iso(0, size), bottom = iso(size, size), right = iso(size, 0)
  return (
    <g aria-hidden="true">
      {colorblind && <PatternDefs />}
      <polygon points={pts([left, bottom, up(bottom, -SLAB), up(left, -SLAB)])} fill="#8a5b34" />
      <polygon points={pts([bottom, right, up(right, -SLAB), up(bottom, -SLAB)])} fill="#6e4426" />
      <g transform={matrix}>
        {regions.map((region, cell) => {
          const x = (cell % size) * S
          const y = Math.floor(cell / size) * S
          const style = styles[region] as number
          return (
            <g key={cell}>
              <rect x={x} y={y} width={S} height={S} fill={ALL_STYLES[style]?.color} data-region={region} />
              {colorblind && <rect x={x} y={y} width={S} height={S} fill={`url(#${patternId(style)})`} />}
            </g>
          )
        })}
      </g>
      <path d={lines.join(' ')} stroke="rgba(43,29,20,0.25)" strokeWidth={1} fill="none" />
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
