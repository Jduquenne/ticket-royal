import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { GenerateProgress } from '../engine/generate/generator'
import { MAX_SIZE, MIN_SIZE, type Level } from '../engine/core/level'
import { importLevel, type LevelFileError } from '../engine/io/levelFile'
import { startGeneration, type GenerationJob } from '../worker/generator/client'
import { QUEEN } from '../engine/play/game'
import { Board, type BoardView } from './Board'
import { Campaign } from './Campaign'
import { downloadLevel } from './download'
import { Editor } from './Editor'
import { loadDraft } from './editorStorage'
import { PalettePreview } from './PalettePreview'
import { PlayIcon, RedoIcon, RestartIcon, UndoIcon } from './park/icons'
import { ParkStage } from './park/ParkStage'
import { useCrowdReactions } from './park/useCrowdMood'
import { Guide, TopBar } from './ScreenParts'
import { randomSeedText, toSeed } from './seed'
import { Settings } from './Settings'
import { Timer } from './Timer'
import { useGame } from './useGame'
import { usePrefs } from './usePrefs'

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
  const [settingsOpen, setSettingsOpen] = useState(false)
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

  if (view === 'campaign') return <Campaign prefs={prefs} onPrefs={setPrefs} onClose={() => setView('game')} />
  if (view === 'palette') return <PalettePreview onClose={() => setView('game')} />
  if (view === 'editor') {
    return (
      <main className="app app-wide">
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
      <TopBar title={t('campaign.freePlay')} onSettings={() => setSettingsOpen(true)} />
      <button type="button" className="chunky chunky-green chunky-wide" onClick={() => setView('campaign')}>
        <PlayIcon />
        <span>{t('campaign.open')}</span>
      </button>
      <form
        className="controls free-controls"
        onSubmit={(event) => {
          event.preventDefault()
          void generate(size, seedText)
        }}
      >
        <label>
          <span className="visually-hidden">{t('controls.size')}</span>
          <select value={size} onChange={(e) => setSize(Number(e.target.value))}>
            {SIZES.map((s) => (
              <option key={s} value={s}>
                {s} × {s}
              </option>
            ))}
          </select>
        </label>
        <label className="seed">
          <span className="visually-hidden">{t('controls.seed')}</span>
          <input value={seedText} placeholder={t('controls.seedPlaceholder')} onChange={(e) => setSeedText(e.target.value)} />
        </label>
        <button type="submit">{t('controls.generate')}</button>
        <button type="button" onClick={() => void generate(size, '')} aria-label={t('controls.random')}>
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
      {settingsOpen && (
        // Free play tools sit in the settings; each one closes them.
        <Settings prefs={prefs} onChange={setPrefs} onClose={() => setSettingsOpen(false)}>
          <button
            type="button"
            disabled={!created}
            onClick={() => {
              setSettingsOpen(false)
              if (created) play(created.level, t('editor.levelLabel', { size: created.level.size, seed: created.seed }))
            }}
          >
            {t('editor.playCreated')}
          </button>
          <button
            type="button"
            disabled={!loaded}
            onClick={() => {
              setSettingsOpen(false)
              if (loaded) download(loaded.level)
            }}
          >
            {t('files.export')}
          </button>
          <button
            type="button"
            onClick={() => {
              setSettingsOpen(false)
              fileInput.current?.click()
            }}
          >
            {t('files.import')}
          </button>
          <button
            type="button"
            onClick={() => {
              setSettingsOpen(false)
              setView('palette')
            }}
          >
            {t('controls.palette')}
          </button>
          <button
            type="button"
            onClick={() => {
              setSettingsOpen(false)
              setView('editor')
            }}
          >
            {t('editor.open')}
          </button>
        </Settings>
      )}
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
  const queens = game.marks.filter((m) => m === QUEEN).length
  const mood = useCrowdReactions({ queens, mistakes: game.conflicts.size, won: game.won })
  const say = game.won
    ? t('game.won')
    : mood === 'oops'
      ? t('game.say.oops')
      : mood === 'happy'
        ? t('game.say.good')
        : `${loaded.label}. ${t('game.help')}`

  return (
    <section className="game">
      {showTimer && (
        <div className="hud">
          <div className="pill num">
            <Timer startedAt={loaded.startedAt} running={!game.won} />
          </div>
        </div>
      )}
      <ParkStage mood={mood} paths={view !== 'iso'}>
        <Board
          level={loaded.level}
          marks={game.marks}
          conflicts={game.conflicts}
          dead={game.dead}
          colorblind={colorblind}
          view={view}
          mood={mood}
          disabled={game.won}
          onPress={game.press}
          onDragOver={game.dragOver}
          onRelease={game.release}
        />
      </ParkStage>
      <Guide mood={mood} text={say} />
      <div className="big-actions">
        <button type="button" className="chunky" onClick={game.undo} disabled={!game.canUndo} aria-label={t('controls.undo')}>
          <UndoIcon />
        </button>
        <button type="button" className="chunky" onClick={game.redo} disabled={!game.canRedo} aria-label={t('controls.redo')}>
          <RedoIcon />
        </button>
        <button type="button" className="chunky" onClick={game.reset} aria-label={t('controls.reset')}>
          <RestartIcon />
        </button>
      </div>
    </section>
  )
}
