import { useMemo, useRef, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { regionStyles } from '../engine/coloring'
import { AUTO_CROSS, CROSS, QUEEN, type DeadUnits, type Marks } from '../engine/game'
import type { Level } from '../engine/level'
import { Cross } from './Cross'
import { FullscreenButton } from './FullscreenButton'
import { IsoBoard } from './IsoBoard'
import { ALL_STYLES, REGION_STYLES, patternId } from './palette'
import { PatternDefs } from './Patterns'
import { Queen } from './Queen'
import { OVERHANG, SPRITE_LEFT, SPRITE_WIDTH, TopPavilion } from './TopPavilion'

export const CELL = 40

interface BoardProps {
  level: Level
  marks: Marks
  conflicts: ReadonlySet<number>
  dead: DeadUnits
  colorblind: boolean
  disabled: boolean
  /** Cells where a wrong queen was played (campaign, D-017). */
  blocked?: ReadonlySet<number>
  /** Hint (D-018): cells that explain it (blue) and cells to act on (circled). */
  hint?: { focus: readonly number[]; targets: readonly number[] }
  /** Experiment (D-021): flat grid with crowns, isometric board, or square cells with 3/4 pavilions. */
  view?: BoardView
  onPress(cell: number): void
  onDragOver(cell: number): void
  onRelease(): void
}

export type BoardView = 'flat' | 'iso' | 'top'

/** The grid, flat or isometric (experiment). */
export function Board(props: BoardProps) {
  if (props.view !== 'iso') return <FlatBoard {...props} />
  return (
    <>
      <IsoBoard {...props} />
      <FullscreenButton />
    </>
  )
}

/** The grid as one SVG: region colors (+ patterns), thin cell lines, thick region borders, marks. */
function FlatBoard({ level, marks, conflicts, dead, colorblind, disabled, blocked, hint, view, onPress, onDragOver, onRelease }: BoardProps) {
  const pavilions = view === 'top'
  const { t } = useTranslation()
  const { size, regions } = level
  const svgRef = useRef<SVGSVGElement>(null)
  const lastCell = useRef(-1)
  const styles = useMemo(() => regionStyles(level, REGION_STYLES.length), [level])
  const extent = size * CELL

  const borders = useMemo(() => {
    const parts: string[] = []
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        const cell = row * size + col
        if (col < size - 1 && regions[cell] !== regions[cell + 1]) {
          parts.push(`M${(col + 1) * CELL},${row * CELL} V${(row + 1) * CELL}`)
        }
        if (row < size - 1 && regions[cell] !== regions[cell + size]) {
          parts.push(`M${col * CELL},${(row + 1) * CELL} H${(col + 1) * CELL}`)
        }
      }
    }
    return parts.join(' ')
  }, [size, regions])

  // Each dead unit as its list of cells, outlined and badged on its first cell.
  const deadCells = useMemo(() => {
    const units: number[][] = []
    const all = Array.from({ length: size * size }, (_, cell) => cell)
    for (const row of dead.rows) units.push(all.filter((cell) => Math.floor(cell / size) === row))
    for (const col of dead.cols) units.push(all.filter((cell) => cell % size === col))
    for (const region of dead.regions) units.push(all.filter((cell) => regions[cell] === region))
    return units
  }, [dead, size, regions])

  const gridLines = useMemo(() => {
    const parts: string[] = []
    for (let i = 1; i < size; i++) parts.push(`M${i * CELL},0 V${extent} M0,${i * CELL} H${extent}`)
    return parts.join(' ')
  }, [size, extent])

  const cellAt = (event: PointerEvent<SVGSVGElement>): number => {
    const ctm = svgRef.current?.getScreenCTM()
    if (!ctm) return -1
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(ctm.inverse())
    const col = Math.floor(p.x / CELL)
    const row = Math.floor(p.y / CELL)
    if (pavilions && row >= -1 && row < size - 1 && col >= 0 && col < size) {
      // A pavilion's roof overhangs the cell above it: touching the roof means the pavilion's cell.
      const below = (row + 1) * size + col
      const inX = p.x - col * CELL
      if (marks[below] === QUEEN && p.y >= (row + 1) * CELL - OVERHANG && inX >= SPRITE_LEFT && inX <= SPRITE_LEFT + SPRITE_WIDTH) return below
    }
    if (row < 0 || row >= size || col < 0 || col >= size) return -1
    return row * size + col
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

  return (
    <svg
      ref={svgRef}
      className="board"
      viewBox={pavilions ? `-3 ${-3 - OVERHANG} ${extent + 6} ${extent + 6 + OVERHANG}` : `-3 -3 ${extent + 6} ${extent + 6}`}
      role="grid"
      aria-label={t('board.label', { size })}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerCancel={handleUp}
      onContextMenu={(event) => event.preventDefault()}
    >
      {colorblind && <PatternDefs />}
      {regions.map((region, cell) => {
        const x = (cell % size) * CELL
        const y = Math.floor(cell / size) * CELL
        const style = styles[region] as number
        return (
          <g key={cell}>
            <rect x={x} y={y} width={CELL} height={CELL} fill={ALL_STYLES[style]?.color} data-region={region} />
            {colorblind && <rect x={x} y={y} width={CELL} height={CELL} fill={`url(#${patternId(style)})`} />}
          </g>
        )
      })}
      <path d={gridLines} stroke="rgba(0, 0, 0, 0.28)" strokeWidth={1} fill="none" />
      <path d={borders} stroke="#161616" strokeWidth={4} strokeLinecap="square" fill="none" />
      <rect x={0} y={0} width={extent} height={extent} stroke="#161616" strokeWidth={5} fill="none" />
      {marks.map((mark, cell) => {
        const x = (cell % size) * CELL
        const y = Math.floor(cell / size) * CELL
        if (blocked?.has(cell)) return <Cross key={cell} x={x} y={y} wrong />
        if (mark === CROSS) return <Cross key={cell} x={x} y={y} />
        if (mark === AUTO_CROSS) return <Cross key={cell} x={x} y={y} faint />
        if (mark !== QUEEN) return null
        const conflict = conflicts.has(cell)
        return (
          <g key={cell}>
            {conflict && <ConflictMarker x={x} y={y} />}
            {pavilions ? (
              <TopPavilion x={x} y={y} cell={cell} conflict={conflict} roof={ALL_STYLES[styles[regions[cell] as number] as number]?.color ?? '#c4474b'} />
            ) : (
              <Queen x={x} y={y} />
            )}
          </g>
        )
      })}
      {hint?.focus.map((cell) => (
        <g key={`focus-${cell}`} aria-hidden="true" data-hint="focus">
          <rect x={(cell % size) * CELL + 5} y={Math.floor(cell / size) * CELL + 5} width={CELL - 10} height={CELL - 10} rx={3} fill="none" stroke="#fff" strokeWidth={7} />
          <rect x={(cell % size) * CELL + 5} y={Math.floor(cell / size) * CELL + 5} width={CELL - 10} height={CELL - 10} rx={3} fill="none" stroke="#0047d6" strokeWidth={4} />
        </g>
      ))}
      {hint?.targets.map((cell) => (
        <g key={`target-${cell}`} aria-hidden="true" data-hint="target">
          <circle cx={(cell % size) * CELL + CELL / 2} cy={Math.floor(cell / size) * CELL + CELL / 2} r={16} fill="none" stroke="#fff" strokeWidth={7} />
          <circle cx={(cell % size) * CELL + CELL / 2} cy={Math.floor(cell / size) * CELL + CELL / 2} r={16} fill="none" stroke="#e05a00" strokeWidth={4} strokeDasharray="6 3" />
        </g>
      ))}
      {deadCells.map((cells) => (
        <DeadMarker key={cells.join(',')} cells={cells} size={size} />
      ))}
    </svg>
  )
}

/** Red disc with a white "!" centred on (cx, cy). */
function Badge({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g aria-hidden="true">
      <circle cx={cx} cy={cy} r={6} fill="#d00000" stroke="#fff" strokeWidth={1.5} />
      <path d={`M${cx},${cy - 3.5} V${cy + 1}`} stroke="#fff" strokeWidth={2} strokeLinecap="round" />
      <circle cx={cx} cy={cy + 3.5} r={1.1} fill="#fff" />
    </g>
  )
}

/**
 * Dead unit (a row, column or region with every cell crossed): dashed red outline of its cells,
 * over a white halo, plus a "!" badge on its first cell. Shape and badge, not color alone.
 */
function DeadMarker({ cells, size }: { cells: number[]; size: number }) {
  const inUnit = new Set(cells)
  const parts: string[] = []
  for (const cell of cells) {
    const row = Math.floor(cell / size)
    const col = cell % size
    const x = col * CELL
    const y = row * CELL
    if (row === 0 || !inUnit.has(cell - size)) parts.push(`M${x},${y} H${x + CELL}`)
    if (row === size - 1 || !inUnit.has(cell + size)) parts.push(`M${x},${y + CELL} H${x + CELL}`)
    if (col === 0 || !inUnit.has(cell - 1)) parts.push(`M${x},${y} V${y + CELL}`)
    if (col === size - 1 || !inUnit.has(cell + 1)) parts.push(`M${x + CELL},${y} V${y + CELL}`)
  }
  const first = cells[0] as number
  const d = parts.join(' ')
  return (
    <g aria-hidden="true" data-dead="true">
      <path d={d} stroke="#fff" strokeWidth={6} strokeLinecap="square" fill="none" />
      <path d={d} stroke="#d00000" strokeWidth={4} strokeDasharray="7 4" fill="none" />
      <Badge cx={(first % size) * CELL + 8} cy={Math.floor(first / size) * CELL + 8} />
    </g>
  )
}

/**
 * Conflict: dashed red frame plus a "!" badge, so it does not rely on color alone.
 */
function ConflictMarker({ x, y }: { x: number; y: number }) {
  return (
    <g aria-hidden="true">
      <rect x={x + 3} y={y + 3} width={CELL - 6} height={CELL - 6} fill="rgba(255, 255, 255, 0.55)" stroke="#d00000" strokeWidth={3} strokeDasharray="5 3" />
      <Badge cx={x + CELL - 8} cy={y + 8} />
    </g>
  )
}
