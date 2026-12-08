import { useMemo, useRef, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { regionStyles } from '../engine/coloring'
import { CROSS, QUEEN, type Marks } from '../engine/game'
import type { Level } from '../engine/level'
import { Cross } from './Cross'
import { REGION_STYLES, patternId } from './palette'
import { PatternDefs } from './Patterns'
import { Queen } from './Queen'

export const CELL = 40

interface BoardProps {
  level: Level
  marks: Marks
  conflicts: ReadonlySet<number>
  colorblind: boolean
  disabled: boolean
  onPress(cell: number): void
  onDragOver(cell: number): void
  onRelease(): void
}

/** The grid as one SVG: region colors (+ patterns), thin cell lines, thick region borders, marks. */
export function Board({ level, marks, conflicts, colorblind, disabled, onPress, onDragOver, onRelease }: BoardProps) {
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

  const gridLines = useMemo(() => {
    const parts: string[] = []
    for (let i = 1; i < size; i++) parts.push(`M${i * CELL},0 V${extent} M0,${i * CELL} H${extent}`)
    return parts.join(' ')
  }, [size, extent])

  const cellAt = (event: PointerEvent<SVGSVGElement>): number => {
    const svg = svgRef.current
    if (!svg) return -1
    const box = svg.getBoundingClientRect()
    const col = Math.floor(((event.clientX - box.left) / box.width) * size)
    const row = Math.floor(((event.clientY - box.top) / box.height) * size)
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
      viewBox={`-3 -3 ${extent + 6} ${extent + 6}`}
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
            <rect x={x} y={y} width={CELL} height={CELL} fill={REGION_STYLES[style]?.color} data-region={region} />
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
        if (mark === CROSS) return <Cross key={cell} x={x} y={y} />
        if (mark !== QUEEN) return null
        const conflict = conflicts.has(cell)
        return (
          <g key={cell}>
            {conflict && <ConflictMarker x={x} y={y} />}
            <Queen x={x} y={y} />
          </g>
        )
      })}
    </svg>
  )
}

/**
 * Conflict: dashed red frame plus a "!" badge, so it does not rely on color alone.
 */
function ConflictMarker({ x, y }: { x: number; y: number }) {
  return (
    <g aria-hidden="true">
      <rect x={x + 3} y={y + 3} width={CELL - 6} height={CELL - 6} fill="rgba(255, 255, 255, 0.55)" stroke="#d00000" strokeWidth={3} strokeDasharray="5 3" />
      <circle cx={x + CELL - 8} cy={y + 8} r={6} fill="#d00000" stroke="#fff" strokeWidth={1.5} />
      <path d={`M${x + CELL - 8},${y + 4.5} V${y + 9}`} stroke="#fff" strokeWidth={2} strokeLinecap="round" />
      <circle cx={x + CELL - 8} cy={y + 11.5} r={1.1} fill="#fff" />
    </g>
  )
}
