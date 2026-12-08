import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { GenerateProgress } from '../engine/generator'
import { MAX_SIZE, MIN_SIZE, type Level } from '../engine/level'
import { importLevel, type LevelFileError } from '../engine/levelFile'
import { startGeneration, type GenerationJob } from '../worker/generatorClient'
import { Board, type BoardView } from './Board'
import { Campaign } from './Campaign'
import { downloadLevel } from './download'
import { Editor } from './Editor'
import { loadDraft } from './editorStorage'
import { PalettePreview } from './PalettePreview'
import { ParkStage } from './park/ParkStage'
import { randomSeedText, toSeed } from './seed'
import { Timer } from './Timer'
import { useGame } from './useGame'
import { usePrefs } from './usePrefs'

const VIEWS: readonly BoardView[] = ['flat', 'iso']
const SIZES = Array.from({ length: MAX_SIZE - MIN_SIZE + 1 }, (_, i) => MIN_SIZE + i)

interface Loaded {
  level: Level
  label: string
  startedAt: number
}

type View = 'game' | 'palette' | 'editor' | 'campaign'

/** The screen lives in the URL hash, so a page reload stays on it (D-014). */
const HASHES: Record<View, string> = { game: '', palette: '#couleurs', editor: '#editeur', campaign: '#parcours' }
const viewFromHash = (): View => (Object.keys(HASHES) as View[]).find((v) => v !== 'game' && HASHES[v] === location.hash) ?? 'game'

export function App() {
  const { t } = useTranslation()
  const [prefs, setPrefs] = usePrefs()
  const [view, setViewState] = useState<View>(viewFromHash)
  const setView = (next: View) => {
    setViewState(next)
    history.replaceState(null, '', HASHES[next] || location.pathname + location.search)
  }
  const [size, setSize] = useState(8)
  const [seedText, setSeedText] = useState('')
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [progress, setProgress] = useState<GenerateProgress | null>(null)
  const [failed, setFailed] = useState(false)
  const [fileError, setFileError] = useState<LevelFileError | null>(null)
  const job = useRef<GenerationJob | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const generate = useCallback(async (size: number, seedText: string) => {
    job.current?.cancel()
    const text = seedText.trim() || randomSeedText()
    setSeedText(text)
    setFailed(false)
    setFileError(null)
    setProgress({ attempt: 1, maxAttempts: 0, checks: 0 })
    const current = startGeneration(size, toSeed(text), setProgress)
    job.current = current
    const result = await current.result
    if (job.current !== current) return // superseded or cancelled
    job.current = null
    setProgress(null)
    if (!result) return
    if (!result.ok) {
      setFailed(true)
      return
    }
    setLoaded({ level: result.level, label: t('game.levelInfo', { size, seed: text }), startedAt: performance.now() })
  }, [t])

  const download = (level: Level) => setFileError(downloadLevel(level))

  // Last level created in the editor, read again each time the game screen shows.
  const created = useMemo(() => (view === 'game' ? (loadDraft()?.created ?? null) : null), [view])

  const play = (level: Level, label: string) => {
    cancel()
    setFailed(false)
    setFileError(null)
    setLoaded({ level, label, startedAt: performance.now() })
    setView('game')
  }

  const upload = async (file: File) => {
    cancel()
    const imported = importLevel(await file.text())
    if (!imported.ok) {
      setFileError(imported.error)
      return
    }
    setFileError(null)
    setFailed(false)
    const size = imported.level.size
    setLoaded({ level: imported.level, label: t('files.imported', { size }), startedAt: performance.now() })
  }

  const cancel = () => {
    job.current?.cancel()
    job.current = null
    setProgress(null)
  }

  // First level on load. Starting the worker syncs with an external system, hence the effect.
  useEffect(() => {
    // eslint-disable-next-line react/set-state-in-effect
    void generate(8, '')
    return () => job.current?.cancel()
  }, [generate])

  if (view === 'campaign') return <Campaign prefs={prefs} onClose={() => setView('game')} />
  if (view === 'palette') return <PalettePreview onClose={() => setView('game')} />
  if (view === 'editor') {
    return (
      <main className="app">
        <Editor
          colorblind={prefs.colorblind}
          onClose={() => setView('game')}
          onPlay={play}
        />
      </main>
    )
  }

  return (
    <main className="app">
      <div className="campaign-top">
        <h1>{t('app.title')}</h1>
        <button type="button" className="primary" onClick={() => setView('campaign')}>
          {t('campaign.open')}
        </button>
      </div>
      <form
        className="controls"
        onSubmit={(event) => {
          event.preventDefault()
          void generate(size, seedText)
        }}
      >
        <label>
          {t('controls.size')}
          <select value={size} onChange={(e) => setSize(Number(e.target.value))}>
            {SIZES.map((s) => (
              <option key={s} value={s}>
                {s} × {s}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('controls.seed')}
          <input value={seedText} placeholder={t('controls.seedPlaceholder')} onChange={(e) => setSeedText(e.target.value)} />
        </label>
        <button type="submit">{t('controls.generate')}</button>
        <button type="button" onClick={() => void generate(size, '')}>
          🎲
        </button>
      </form>
      {progress && (
        <p className="status" role="status">
          {t('controls.generating', { attempt: progress.attempt, checks: progress.checks })}{' '}
          <button type="button" onClick={cancel}>
            {t('controls.cancel')}
          </button>
        </p>
      )}
      {failed && (
        <p className="status error" role="alert">
          {t('controls.failed')}
        </p>
      )}
      {fileError && (
        <p className="status error" role="alert">
          {t(`files.errors.${fileError}`)}
        </p>
      )}
      {loaded && <Game key={loaded.startedAt} loaded={loaded} colorblind={prefs.colorblind} showTimer={prefs.timer} autoCross={prefs.autoCross} view={prefs.view} />}
      <div className="files">
        <button
          type="button"
          disabled={!created}
          onClick={() => created && play(created.level, t('editor.levelLabel', { size: created.level.size, seed: created.seed }))}
        >
          {t('editor.playCreated')}
        </button>
        <button type="button" disabled={!loaded} onClick={() => loaded && download(loaded.level)}>
          {t('files.export')}
        </button>
        <button type="button" onClick={() => fileInput.current?.click()}>
          {t('files.import')}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) void upload(file)
          }}
        />
      </div>
      <div className="prefs">
        <label>
          <input type="checkbox" checked={prefs.colorblind} onChange={(e) => setPrefs({ colorblind: e.target.checked })} />
          {t('controls.colorblind')}
        </label>
        <label>
          <input type="checkbox" checked={prefs.timer} onChange={(e) => setPrefs({ timer: e.target.checked })} />
          {t('controls.timer')}
        </label>
        <label>
          <input type="checkbox" checked={prefs.autoCross} onChange={(e) => setPrefs({ autoCross: e.target.checked })} />
          {t('controls.autoCross')}
        </label>
        <label>
          {t('controls.view')}
          <select value={prefs.view} onChange={(e) => setPrefs({ view: e.target.value as BoardView })}>
            {VIEWS.map((v) => (
              <option key={v} value={v}>
                {t(`controls.views.${v}`)}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={() => setView('palette')}>
          {t('controls.palette')}
        </button>
        <button type="button" onClick={() => setView('editor')}>
          {t('editor.open')}
        </button>
      </div>
    </main>
  )
}

interface GameProps {
  loaded: Loaded
  colorblind: boolean
  showTimer: boolean
  autoCross: boolean
  view: BoardView
}

function Game({ loaded, colorblind, showTimer, autoCross, view }: GameProps) {
  const { t } = useTranslation()
  const game = useGame(loaded.level, autoCross)

  return (
    <section className="game">
      <p className="level-info">
        {loaded.label}
        {showTimer && (
          <>
            {' — '}
            <Timer startedAt={loaded.startedAt} running={!game.won} />
          </>
        )}
      </p>
      <ParkStage marks={game.marks} mistakes={game.conflicts.size} won={game.won}>
        <Board
          level={loaded.level}
          marks={game.marks}
          conflicts={game.conflicts}
          dead={game.dead}
          colorblind={colorblind}
          view={view}
          disabled={game.won}
          onPress={game.press}
          onDragOver={game.dragOver}
          onRelease={game.release}
        />
      </ParkStage>
      {game.won && (
        <p className="won" role="status">
          {t('game.won')}
        </p>
      )}
      <div className="actions">
        <button type="button" onClick={game.undo} disabled={!game.canUndo}>
          {t('controls.undo')}
        </button>
        <button type="button" onClick={game.redo} disabled={!game.canRedo}>
          {t('controls.redo')}
        </button>
        <button type="button" onClick={game.reset}>
          {t('controls.reset')}
        </button>
      </div>
      <p className="help">{t('game.help')}</p>
    </section>
  )
}
