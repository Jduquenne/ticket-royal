import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { emptyMarks } from '../../engine/play/game'
import type { GenerateProgress } from '../../engine/generate/generator'
import { MAX_SIZE, MIN_SIZE, isRegionConnected, type Level } from '../../engine/core/level'
import type { LevelFileError } from '../../engine/io/levelFile'
import { validatePattern, type Pattern } from '../../engine/generate/pattern'
import { startGeneration, type GenerationJob } from '../../worker/generator/client'
import { Board, CELL } from '../board/Board'
import { downloadLevel } from '../shared/download'
import { floodCells, paintCells, rectCells, withMirror } from './drawTools'
import { MIN_SHAPE_SIZE, SHAPES, digitsTemplate, shapeTemplate, type Template } from '../../engine/generate/templates'
import { createdMatchesDrawing, emptyDraft, loadDraft, saveDraft } from './editorStorage'
import { REGION_STYLES, patternId } from '../board/palette'
import { PatternDefs } from '../board/Patterns'
import { randomSeedText, toSeed } from '../shared/seed'

const SIZES = Array.from({ length: MAX_SIZE - MIN_SIZE + 1 }, (_, i) => MIN_SIZE + i)
const ERASER = -1
type Tool = 'brush' | 'fill' | 'rect'
const TOOLS: Tool[] = ['brush', 'fill', 'rect']
/** Seeds tried one after the other before reporting that the drawing gives no level. */
const MAX_SEEDS = 20
/** "Faisable ?" check (D-015): one seed, few attempts, after the drawing rests this long. */
const CHECK_ATTEMPTS = 15
const CHECK_DELAY_MS = 700

type Feasibility = { key: string; state: 'checking' } | { key: string; state: 'easy'; ms: number } | { key: string; state: 'hard' | 'impossible' }
const NO_DEAD = { rows: [], cols: [], regions: [] }
const NO_CONFLICTS = new Set<number>()
const noop = () => {}

interface EditorProps {
  colorblind: boolean
  onPlay(level: Level, label: string): void
  onClose(): void
}

interface Generated {
  level: Level
  seed: string
}

/**
 * Pattern editor (D-012): paint regions with a brush, pick their color+pattern, generate a level
 * around the drawing (seeds are tried automatically, D-013), play it or export it. Zones are
 * numbered in creation order; empty zones are dropped and the rest renumbered when generating.
 * The drawing and the last created level are saved on every change (D-014).
 */
export function Editor({ colorblind, onPlay, onClose }: EditorProps) {
  const { t } = useTranslation()
  const [draft] = useState(() => loadDraft() ?? emptyDraft())
  const [size, setSize] = useState(draft.size)
  const [cells, setCells] = useState<number[]>(draft.cells)
  const [zoneStyles, setZoneStyles] = useState<number[]>(draft.zoneStyles)
  const [muted, setMuted] = useState(draft.muted)
  const [brush, setBrush] = useState(0)
  const [tool, setTool] = useState<Tool>('brush')
  const [mirror, setMirror] = useState(false)
  /** Rectangle being dragged: its first corner and the drawing before it. */
  const rectStart = useRef<{ anchor: number; before: number[] } | null>(null)
  const [seedTry, setSeedTry] = useState(0)
  const [progress, setProgress] = useState<GenerateProgress | null>(null)
  /** Preview of the level generated from the current drawing (cleared when the drawing changes). */
  const [generated, setGenerated] = useState<Generated | null>(() => (createdMatchesDrawing(draft) ? draft.created : null))
  /** Last level created, kept until the next generation: what "Jouer ma grille créée" plays. */
  const [created, setCreated] = useState<Generated | null>(draft.created)
  const [failed, setFailed] = useState<false | 'seeds' | 'impossible'>(false)
  const [feasibility, setFeasibility] = useState<Feasibility | null>(null)
  const [fileError, setFileError] = useState<LevelFileError | null>(null)
  const job = useRef<GenerationJob | null>(null)

  useEffect(() => () => job.current?.cancel(), [])
  // Saving syncs with an external store (localStorage), hence the effect.
  useEffect(() => saveDraft({ size, cells, zoneStyles, muted, created }), [size, cells, zoneStyles, muted, created])

  // Pattern as the generator sees it: zones without cells dropped, ids renumbered in order.
  const compact = useMemo(() => {
    const used = zoneStyles.map((_, zone) => zone).filter((zone) => cells.includes(zone))
    const newId = new Map(used.map((zone, id) => [zone, id]))
    const pattern: Pattern = { size, cells: cells.map((zone) => (zone < 0 ? -1 : (newId.get(zone) as number))) }
    return { pattern, styles: used.map((zone) => zoneStyles[zone] as number) }
  }, [size, cells, zoneStyles])
  const patternError = validatePattern(compact.pattern)
  const patternKey = `${size}:${compact.pattern.cells.join(',')}`
  const checkable = !patternError && compact.styles.length > 0

  // Quick trial generation once the drawing rests; cancelled as soon as it changes again, so it
  // never piles up work. Starting a worker syncs with an external system, hence the effect.
  useEffect(() => {
    if (!checkable) return
    let trial: GenerationJob | null = null
    const timer = setTimeout(() => {
      setFeasibility({ key: patternKey, state: 'checking' })
      const [sizeText, cellsText] = patternKey.split(':') as [string, string]
      const pattern: Pattern = { size: Number(sizeText), cells: cellsText.split(',').map(Number) }
      const started = performance.now()
      trial = startGeneration(pattern.size, 1, undefined, pattern, CHECK_ATTEMPTS)
      void trial.result.then((result) => {
        if (!result) return
        if (result.ok) setFeasibility({ key: patternKey, state: 'easy', ms: performance.now() - started })
        else setFeasibility({ key: patternKey, state: result.reason === 'no-queen-placement' ? 'impossible' : 'hard' })
      })
    }, CHECK_DELAY_MS)
    return () => {
      clearTimeout(timer)
      trial?.cancel()
    }
  }, [patternKey, checkable])
  const shownFeasibility = checkable ? (feasibility?.key === patternKey ? feasibility.state : 'checking') : null
  // Name the split zone, in the editor's own numbering.
  const splitZone =
    patternError === 'disconnected-region'
      ? zoneStyles.findIndex((_, zone) => cells.includes(zone) && !isRegionConnected({ size, regions: cells }, zone))
      : -1

  /** The drawing changed: a generation still running is for the old drawing, so it is dropped. */
  const edited = () => {
    cancel()
    setGenerated(null)
    setFailed(false)
    setFileError(null)
  }

  /** Paints `targets` (and their mirror images) with the current brush, on top of `base`. */
  const paint = (targets: number[], base?: number[]) => {
    const list = withMirror(size, targets, mirror)
    if (!base && list.every((cell) => cells[cell] === brush)) return
    // Without a base, paint on the latest drawing: fast drags may outrun renders.
    setCells((current) => paintCells(base ?? current, list, brush))
    edited()
  }

  const strokeStart = (cell: number) => {
    if (tool === 'brush') paint([cell])
    else if (tool === 'fill') paint(floodCells(size, cells, cell))
    else {
      rectStart.current = { anchor: cell, before: cells }
      paint([cell])
    }
  }
  const strokeMove = (cell: number) => {
    if (tool === 'brush') paint([cell])
    else if (tool === 'rect' && rectStart.current) {
      const { anchor, before } = rectStart.current
      paint(rectCells(size, anchor, cell), before)
    }
  }
  const strokeEnd = () => {
    rectStart.current = null
  }

  const [digits, setDigits] = useState('')
  const [digitsError, setDigitsError] = useState(false)

  /** Replaces the drawing with a ready-made one, after confirmation if something is drawn. */
  const applyTemplate = (template: Template) => {
    if (cells.some((zone) => zone >= 0) && !window.confirm(t('editor.templates.replace'))) return
    setCells(template.cells)
    setZoneStyles(template.zoneStyles)
    setBrush(0)
    edited()
  }

  const writeDigits = () => {
    const template = digitsTemplate(size, digits)
    setDigitsError(!template)
    if (template) applyTemplate(template)
  }

  /** Back to a blank drawing: cells, zones and their colors (one fresh zone 1). */
  const clearAll = () => {
    setCells(new Array<number>(size * size).fill(-1))
    setZoneStyles([0])
    setBrush(0)
    edited()
  }

  const resize = (next: number) => {
    setSize(next)
    setCells(new Array<number>(next * next).fill(-1))
    edited()
  }

  const addZone = () => {
    const used = new Set(zoneStyles)
    const style = REGION_STYLES.findIndex((_, s) => !used.has(s))
    setZoneStyles([...zoneStyles, style < 0 ? zoneStyles.length % REGION_STYLES.length : style])
    setBrush(zoneStyles.length)
  }

  const deleteZone = (zone: number) => {
    setCells(cells.map((id) => (id === zone ? -1 : id > zone ? id - 1 : id)))
    setZoneStyles(zoneStyles.filter((_, z) => z !== zone))
    setBrush(ERASER)
    edited()
  }

  /** Colors only: the grid stays, the preview and the created level are recolored. */
  const recolor = (change: Partial<Level>) => {
    if (!generated) return
    const recolored = { ...generated, level: withLook({ ...generated.level, ...change }) }
    setGenerated(recolored)
    setCreated(recolored)
  }

  const toggleMuted = (on: boolean) => {
    setMuted(on)
    recolor({ background: on ? 'muted' : undefined })
  }

  const setStyle = (zone: number, style: number) => {
    setZoneStyles(zoneStyles.map((s, z) => (z === zone ? style : s)))
    recolor({ styles: compactStyles(zone, style) })
  }
  const compactStyles = (zone: number, style: number) =>
    zoneStyles
      .map((s, z) => (z === zone ? style : s))
      .filter((_, z) => cells.includes(z))

  const cancel = () => {
    job.current?.cancel()
    job.current = null
    setProgress(null)
  }

  /** Tries random seeds until one gives a level (the seed has no value for the owner here). */
  const generate = async () => {
    if (patternError) return
    cancel()
    edited()
    for (let seedTry = 1; seedTry <= MAX_SEEDS; seedTry++) {
      const seed = randomSeedText()
      setSeedTry(seedTry)
      setProgress({ attempt: 1, maxAttempts: 0, checks: 0 })
      const current = startGeneration(size, toSeed(seed), setProgress, compact.pattern)
      job.current = current
      const result = await current.result
      if (job.current !== current) return // cancelled or superseded
      job.current = null
      if (!result) return
      if (!result.ok && result.reason === 'no-queen-placement') {
        setProgress(null)
        setFailed('impossible')
        return
      }
      if (result.ok) {
        setProgress(null)
        const level = withLook({ ...result.level, styles: compact.styles, background: muted ? 'muted' : undefined })
        setGenerated({ level, seed })
        setCreated({ level, seed })
        return
      }
    }
    setProgress(null)
    setFailed('seeds')
  }

  // With the eraser, the style row stays in place (hidden) so the canvas does not jump.
  const selected = brush >= 0 ? brush : (zoneStyles.length > 0 ? 0 : null)

  return (
    <section className="editor">
      {/* Pattern definitions for the swatches, which always show their pattern. */}
      <svg className="defs" aria-hidden="true">
        <PatternDefs />
      </svg>
      <header className="palette-header">
        <h2>{t('editor.title')}</h2>
        <button type="button" onClick={onClose}>
          {t('editor.close')}
        </button>
      </header>
      <p className="help">{t('editor.help')}</p>
      <div className="controls">
        <label>
          {t('controls.size')}
          <select value={size} onChange={(e) => resize(Number(e.target.value))}>
            {SIZES.map((s) => (
              <option key={s} value={s}>
                {s} × {s}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={clearAll}>
          {t('editor.clear')}
        </button>
      </div>
      <div className="zones" role="toolbar" aria-label={t('editor.templates.title')}>
        <span>{t('editor.templates.title')}</span>
        {SHAPES.map((shape) => (
          <button
            key={shape}
            type="button"
            disabled={size < MIN_SHAPE_SIZE[shape]}
            title={size < MIN_SHAPE_SIZE[shape] ? t('editor.templates.tooSmall', { n: MIN_SHAPE_SIZE[shape] }) : undefined}
            onClick={() => {
              const template = shapeTemplate(size, shape)
              if (template) applyTemplate(template)
            }}
          >
            {t(`editor.templates.${shape}`)}
          </button>
        ))}
        <form
          className="zones"
          onSubmit={(event) => {
            event.preventDefault()
            writeDigits()
          }}
        >
          <input
            className="digits"
            value={digits}
            inputMode="numeric"
            placeholder={t('editor.templates.digitsPlaceholder')}
            aria-label={t('editor.templates.digitsLabel')}
            onChange={(e) => {
              setDigits(e.target.value)
              setDigitsError(false)
            }}
          />
          <button type="submit">{t('editor.templates.write')}</button>
        </form>
      </div>
      {digitsError && (
        <p className="status error" role="alert">
          {t('editor.templates.digitsDontFit', { size })}
        </p>
      )}
      <div className="zones" role="toolbar" aria-label={t('editor.brush')}>
        {zoneStyles.map((style, zone) => (
          <button
            key={zone}
            type="button"
            className="zone-button"
            aria-pressed={brush === zone}
            onClick={() => setBrush(zone)}
          >
            <Swatch style={style} />
            {t('editor.zone', { n: zone + 1 })}
          </button>
        ))}
        <button type="button" onClick={addZone} disabled={zoneStyles.length >= size}>
          {t('editor.newZone')}
        </button>
        <button type="button" className="zone-button" aria-pressed={brush === ERASER} onClick={() => setBrush(ERASER)}>
          {t('editor.eraser')}
        </button>
      </div>
      {selected !== null && (
        <div
          className="styles"
          role="radiogroup"
          aria-label={t('editor.style', { n: selected + 1 })}
          style={brush === ERASER ? { visibility: 'hidden' } : undefined}
        >
          <span>{t('editor.style', { n: selected + 1 })}</span>
          {REGION_STYLES.map((style, index) => (
            <button
              key={index}
              type="button"
              role="radio"
              aria-checked={zoneStyles[selected] === index}
              className="style-button"
              title={`${t(`colors.${style.name}`)} — ${t(`patterns.${style.pattern}`)}`}
              aria-label={`${t(`colors.${style.name}`)} — ${t(`patterns.${style.pattern}`)}`}
              onClick={() => setStyle(selected, index)}
            >
              <Swatch style={index} />
            </button>
          ))}
          <button type="button" onClick={() => deleteZone(selected)}>
            {t('editor.deleteZone')}
          </button>
        </div>
      )}
      <label className="prefs">
        <input type="checkbox" checked={muted} onChange={(e) => toggleMuted(e.target.checked)} />
        {t('editor.muted')}
      </label>
      <div className="zones" role="toolbar" aria-label={t('editor.tools')}>
        {TOOLS.map((name) => (
          <button key={name} type="button" className="zone-button" aria-pressed={tool === name} onClick={() => setTool(name)}>
            {t(`editor.tool.${name}`)}
          </button>
        ))}
        <label>
          <input type="checkbox" checked={mirror} onChange={(e) => setMirror(e.target.checked)} />
          {t('editor.mirror')}
        </label>
      </div>
      <Canvas
        size={size}
        cells={cells}
        zoneStyles={zoneStyles}
        colorblind={colorblind}
        mirror={mirror}
        onStart={strokeStart}
        onMove={strokeMove}
        onEnd={strokeEnd}
      />
      {patternError && (
        <p className="status error" role="alert">
          {splitZone >= 0 ? t('editor.splitZone', { n: splitZone + 1 }) : t(`editor.errors.${patternError}`, { size })}
        </p>
      )}
      {shownFeasibility && (
        <p className={`status${shownFeasibility === 'impossible' ? ' error' : ''}`} role="status">
          {shownFeasibility === 'easy' && feasibility?.state === 'easy'
            ? t('editor.feasibility.easy', { time: (feasibility.ms / 1000).toFixed(1) })
            : t(`editor.feasibility.${shownFeasibility}`, { maxSeeds: MAX_SEEDS, time: 0 })}
        </p>
      )}
      <div className="controls">
        <button type="button" disabled={patternError !== null || progress !== null} onClick={() => void generate()}>
          {generated ? t('editor.generateAnother') : t('editor.generate')}
        </button>
      </div>
      {progress && (
        <p className="status" role="status">
          {t('editor.searching', { seedTry, maxSeeds: MAX_SEEDS, attempt: progress.attempt, checks: progress.checks })}{' '}
          <button type="button" onClick={cancel}>
            {t('controls.cancel')}
          </button>
        </p>
      )}
      {failed && (
        <p className="status error" role="alert">
          {failed === 'impossible' ? t('editor.feasibility.impossible') : t('editor.failed', { maxSeeds: MAX_SEEDS })}
        </p>
      )}
      {fileError && (
        <p className="status error" role="alert">
          {t(`files.errors.${fileError}`)}
        </p>
      )}
      {generated && (
        <div className="game">
          <p className="level-info">{t('editor.result', { size, seed: generated.seed })}</p>
          <Board
            level={generated.level}
            marks={emptyMarks(generated.level)}
            conflicts={NO_CONFLICTS}
            dead={NO_DEAD}
            colorblind={colorblind}
            disabled
            onPress={noop}
            onDragOver={noop}
            onRelease={noop}
          />
          <div className="actions">
            <button type="button" onClick={() => onPlay(generated.level, t('editor.levelLabel', { size, seed: generated.seed }))}>
              {t('editor.play')}
            </button>
            <button type="button" onClick={() => setFileError(downloadLevel(generated.level))}>
              {t('files.export')}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

/** A small square showing a style: color plus its pattern (always, to pick by pattern too). */
function Swatch({ style }: { style: number }) {
  return (
    <svg className="swatch" viewBox="0 0 20 20" aria-hidden="true">
      <rect width={20} height={20} fill={REGION_STYLES[style]?.color} />
      <rect width={20} height={20} fill={`url(#${patternId(style)})`} />
    </svg>
  )
}

interface CanvasProps {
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
function Canvas({ size, cells, zoneStyles, colorblind, mirror, onStart, onMove, onEnd }: CanvasProps) {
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

/** Drops empty look fields, so a level without chosen colors or muted background stays minimal. */
function withLook(level: Level): Level {
  const { styles, background, ...rest } = level
  return { ...rest, ...(styles?.length ? { styles } : {}), ...(background ? { background } : {}) }
}
