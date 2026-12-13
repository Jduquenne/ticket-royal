import { useCallback, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MAX_SIZE, MIN_SIZE } from '../../engine/core/level'
import { loadDraft } from '../editor/editorStorage'
import { PlayIcon } from '../park/icons'
import { Settings } from '../settings/Settings'
import type { Prefs } from '../settings/usePrefs'
import { TopBar } from '../shared/ScreenParts'
import { Timer } from '../shared/Timer'
import { FreeGame } from './FreeGame'
import type { FreePlayState } from './useFreePlay'

const SIZES = Array.from({ length: MAX_SIZE - MIN_SIZE + 1 }, (_, i) => MIN_SIZE + i)

interface FreePlayProps {
  free: FreePlayState
  prefs: Prefs
  onPrefs: (prefs: Prefs) => void
  /** Opens another screen. */
  onOpen: (screen: 'lands' | 'editor' | 'palette') => void
  /** Back to the title screen (D-031). */
  onHome: () => void
}

/** The home screen: free play with a size and a seed, the campaign button, tools in the settings. */
export function FreePlay({ free, prefs, onPrefs, onOpen, onHome }: FreePlayProps) {
  const { t } = useTranslation()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const { size, seedText, loaded, progress, failed, fileError } = free
  /** The level solved, by its start time: the timer stops for it only. */
  const [wonAt, setWonAt] = useState<number | null>(null)
  const won = loaded !== null && wonAt === loaded.startedAt
  const startedAt = loaded?.startedAt
  const markWon = useCallback(() => setWonAt(startedAt ?? null), [startedAt])

  // Last level created in the editor, read again each time this screen shows.
  const created = useMemo(() => loadDraft()?.created ?? null, [])

  return (
    <main className="app">
      <TopBar
        title={t('campaign.freePlay')}
        onBack={onHome}
        backLabel={t('ui.home')}
        subtitle={
          loaded && (
            <>
              {loaded.label}
              {prefs.timer && (
                <>
                  {' · '}
                  <Timer startedAt={loaded.startedAt} running={!won} />
                </>
              )}
            </>
          )
        }
        onSettings={() => setSettingsOpen(true)}
      />
      <button type="button" className="chunky chunky-green chunky-wide" onClick={() => onOpen('lands')}>
        <PlayIcon />
        <span>{t('campaign.open')}</span>
      </button>
      <form
        className="controls free-controls"
        onSubmit={(event) => {
          event.preventDefault()
          void free.generate(size, seedText)
        }}
      >
        <label>
          <span className="visually-hidden">{t('controls.size')}</span>
          <select value={size} onChange={(e) => free.setSize(Number(e.target.value))}>
            {SIZES.map((s) => (
              <option key={s} value={s}>
                {s} × {s}
              </option>
            ))}
          </select>
        </label>
        <label className="seed">
          <span className="visually-hidden">{t('controls.seed')}</span>
          <input value={seedText} placeholder={t('controls.seedPlaceholder')} onChange={(e) => free.setSeedText(e.target.value)} />
        </label>
        <button type="submit">{t('controls.generate')}</button>
        <button type="button" onClick={() => void free.generate(size, '')} aria-label={t('controls.random')}>
          🎲
        </button>
      </form>
      {progress && (
        <p className="status" role="status">
          {t('controls.generating', { attempt: progress.attempt, checks: progress.checks })}{' '}
          <button type="button" onClick={free.cancel}>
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
      {loaded && <FreeGame key={loaded.startedAt} loaded={loaded} colorblind={prefs.colorblind} autoCross={prefs.autoCross} view={prefs.view} onWon={markWon} />}
      <input
        ref={fileInput}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) void free.upload(file)
        }}
      />
      {settingsOpen && (
        // Free play tools sit in the settings; each one closes them.
        <Settings prefs={prefs} onChange={onPrefs} onClose={() => setSettingsOpen(false)}>
          <p className="settings-help">{t('game.help')}</p>
          <button
            type="button"
            disabled={!created}
            onClick={() => {
              setSettingsOpen(false)
              if (created) free.play(created.level, t('editor.levelLabel', { size: created.level.size, seed: created.seed }))
            }}
          >
            {t('editor.playCreated')}
          </button>
          <button
            type="button"
            disabled={!loaded}
            onClick={() => {
              setSettingsOpen(false)
              if (loaded) free.download(loaded.level)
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
              onOpen('palette')
            }}
          >
            {t('controls.palette')}
          </button>
          <button
            type="button"
            onClick={() => {
              setSettingsOpen(false)
              onOpen('editor')
            }}
          >
            {t('editor.open')}
          </button>
        </Settings>
      )}
    </main>
  )
}
