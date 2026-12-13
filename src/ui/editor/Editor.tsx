import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MAX_SIZE, MIN_SIZE, isRegionConnected, type Level } from '../../engine/core/level'
import type { GenerateProgress } from '../../engine/generate/generator'
import { validatePattern } from '../../engine/generate/pattern'
import type { Template } from '../../engine/generate/templates'
import type { LevelFileError } from '../../engine/io/levelFile'
import { startGeneration, type GenerationJob } from '../../worker/generator/client'
import { REGION_STYLES } from '../board/palette'
import { PatternDefs } from '../board/Patterns'
import { downloadLevel } from '../shared/download'
import { randomSeedText, toSeed } from '../shared/seed'
import { Canvas } from './Canvas'
import { floodCells, paintCells, rectCells, withMirror } from './drawTools'
import { compactPattern, usedStyles, withLook } from './editorLevel'
import { createdMatchesDrawing, emptyDraft, loadDraft, saveDraft } from './editorStorage'
import { GeneratedPreview, type Generated } from './GeneratedPreview'
import { TemplateBar } from './TemplateBar'
import { useFeasibility } from './useFeasibility'
import { ERASER, ZoneBar } from './ZoneBar'

const SIZES = Array.from({ length: MAX_SIZE - MIN_SIZE + 1 }, (_, i) => MIN_SIZE + i)
type Tool = 'brush' | 'fill' | 'rect'
const TOOLS: Tool[] = ['brush', 'fill', 'rect']
/** Seeds tried one after the other before reporting that the drawing gives no level. */
const MAX_SEEDS = 20

interface EditorProps {
  colorblind: boolean
  onPlay(level: Level, label: string): void
  onClose(): void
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
  const [fileError, setFileError] = useState<LevelFileError | null>(null)
  const job = useRef<GenerationJob | null>(null)

  useEffect(() => () => job.current?.cancel(), [])
  // Saving syncs with an external store (localStorage), hence the effect.
  useEffect(() => saveDraft({ size, cells, zoneStyles, muted, created }), [size, cells, zoneStyles, muted, created])

  const compact = useMemo(() => compactPattern(size, cells, zoneStyles), [size, cells, zoneStyles])
  const patternError = validatePattern(compact.pattern)
  const patternKey = `${size}:${compact.pattern.cells.join(',')}`
  const checkable = !patternError && compact.styles.length > 0
  const { feasibility, shown: shownFeasibility } = useFeasibility(patternKey, checkable)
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

  /** Replaces the drawing with a ready-made one, after confirmation if something is drawn. */
  const applyTemplate = (template: Template) => {
    if (cells.some((zone) => zone >= 0) && !window.confirm(t('editor.templates.replace'))) return
    setCells(template.cells)
    setZoneStyles(template.zoneStyles)
    setBrush(0)
    edited()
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
    recolor({ styles: usedStyles(cells, zoneStyles, zone, style) })
  }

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
      <TemplateBar size={size} onApply={applyTemplate} />
      <ZoneBar
        size={size}
        zoneStyles={zoneStyles}
        brush={brush}
        onBrush={setBrush}
        onAddZone={addZone}
        onStyle={setStyle}
        onDeleteZone={deleteZone}
      />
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
        <GeneratedPreview
          generated={generated}
          size={size}
          colorblind={colorblind}
          onPlay={() => onPlay(generated.level, t('editor.levelLabel', { size, seed: generated.seed }))}
          onExport={() => setFileError(downloadLevel(generated.level))}
        />
      )}
    </section>
  )
}
