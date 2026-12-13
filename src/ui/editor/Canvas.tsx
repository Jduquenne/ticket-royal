import { useMemo, useRef, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { CELL } from '../board/Board'
import { REGION_STYLES, patternId } from '../board/palette'
import { PatternDefs } from '../board/Patterns'

export interface CanvasProps {
  size: number
  cells: readonly number[]
  zoneStyles: readonly number[]
  colorblind: boolean
  /** Show the mirror axis. */
  mirror: boolean
  onStart(cell: number): void
  onMove(cell: number): void
  onEnd(): void
}

/** The drawing: free cells white, painted cells in their zone's style, thick lines between zones. */
export function Canvas({ size, cells, zoneStyles, colorblind, mirror, onStart, onMove, onEnd }: CanvasProps) {
  const { t } = useTranslation()
  const svgRef = useRef<SVGSVGElement>(null)
  const painting = useRef(false)
  const lastCell = useRef(-1)
  const stop = () => {
    if (!painting.current) return
    painting.current = false
    lastCell.current = -1
    onEnd()
  }
  const extent = size * CELL

  const borders = useMemo(() => {
    const parts: string[] = []
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        const cell = row * size + col
        if (col < size - 1 && cells[cell] !== cells[cell + 1]) parts.push(`M${(col + 1) * CELL},${row * CELL} V${(row + 1) * CELL}`)
        if (row < size - 1 && cells[cell] !== cells[cell + size]) parts.push(`M${col * CELL},${(row + 1) * CELL} H${(col + 1) * CELL}`)
      }
    }
    return parts.join(' ')
  }, [size, cells])

  const gridLines = useMemo(() => {
    const parts: string[] = []
    for (let i = 1; i < size; i++) parts.push(`M${i * CELL},0 V${extent} M0,${i * CELL} H${extent}`)
    return parts.join(' ')
  }, [size, extent])

  const cellAt = (event: PointerEvent<SVGSVGElement>): number => {
    const box = svgRef.current?.getBoundingClientRect()
    if (!box) return -1
    const col = Math.floor(((event.clientX - box.left) / box.width) * size)
    const row = Math.floor(((event.clientY - box.top) / box.height) * size)
    return row < 0 || row >= size || col < 0 || col >= size ? -1 : row * size + col
  }

  return (
    <svg
      ref={svgRef}
      className="board editor-board"
      viewBox={`-3 -3 ${extent + 6} ${extent + 6}`}
      role="img"
      aria-label={t('editor.canvas', { size })}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button > 0) return
        const cell = cellAt(event)
        if (cell < 0) return
        event.currentTarget.setPointerCapture(event.pointerId)
        painting.current = true
        lastCell.current = cell
        onStart(cell)
      }}
      onPointerMove={(event) => {
        if (!painting.current || !event.isPrimary) return
        const cell = cellAt(event)
        if (cell < 0 || cell === lastCell.current) return
        lastCell.current = cell
        onMove(cell)
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onContextMenu={(event) => event.preventDefault()}
    >
      {colorblind && <PatternDefs />}
      {cells.map((zone, cell) => {
        const x = (cell % size) * CELL
        const y = Math.floor(cell / size) * CELL
        const style = zone >= 0 ? (zoneStyles[zone] as number) : -1
        return (
          <g key={cell}>
            <rect x={x} y={y} width={CELL} height={CELL} fill={style >= 0 ? REGION_STYLES[style]?.color : '#ffffff'} data-zone={zone} />
            {colorblind && style >= 0 && <rect x={x} y={y} width={CELL} height={CELL} fill={`url(#${patternId(style)})`} />}
          </g>
        )
      })}
      <path d={gridLines} stroke="rgba(0, 0, 0, 0.28)" strokeWidth={1} fill="none" />
      <path d={borders} stroke="#161616" strokeWidth={4} strokeLinecap="square" fill="none" />
      <rect x={0} y={0} width={extent} height={extent} stroke="#161616" strokeWidth={5} fill="none" />
      {mirror && (
        <path d={`M${extent / 2},0 V${extent}`} stroke="#1f5fd1" strokeWidth={3} strokeDasharray="8 5" aria-hidden="true" />
      )}
    </svg>
  )
}
