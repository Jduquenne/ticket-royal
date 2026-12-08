import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  PALIER,
  afterHint,
  afterRestart,
  afterWin,
  afterWrongQueen,
  campaignStep,
  canBuyHint,
  isWrongQueen,
  type CampaignLevel,
  type Progress,
} from '../engine/campaign'
import type { Marks } from '../engine/game'
import { findHint, type Hint } from '../engine/hint'
import { campaignLevelCached } from '../worker/campaignClient'
import { Board } from './Board'
import { loadProgress, saveProgress } from './campaignStorage'
import { hintText } from './hintText'
import { Timer } from './Timer'
import { useGame, type QueenGuard } from './useGame'
import type { Prefs } from './usePrefs'

/** Owner's tests only: hints cost nothing with the dev server (`npm run dev`); never in a build. */
const FREE_HINTS = import.meta.env.DEV

interface CampaignProps {
  prefs: Prefs
  onClose(): void
}

/** Campaign mode (D-017): paliers of 10 levels, lives, win streak. */
export function Campaign({ prefs, onClose }: CampaignProps) {
  const { t } = useTranslation()
  const [progress, setProgress] = useState<Progress>(loadProgress)
  /** The level on screen; stays after a win until "next level". */
  const [shown, setShown] = useState<CampaignLevel | null>(null)
  const [failed, setFailed] = useState(false)
  /** Bumped on a restart so the board starts empty. */
  const [round, setRound] = useState(0)

  const save = (next: Progress) => {
    setProgress(next)
    saveProgress(next)
  }

  // Find the current level in a worker, then the next one ahead of time.
  useEffect(() => {
    if (shown) return
    let live = true
    campaignLevelCached(progress.level).then(
      (found) => {
        if (!live) return
        setShown(found)
        void campaignLevelCached(found.step.number + 1)
      },
      () => live && setFailed(true),
    )
    return () => {
      live = false
    }
  }, [shown, progress.level])

  const playing = shown !== null && shown.step.number === progress.level
  const blocked = useMemo(() => new Set(playing ? progress.blocked : []), [playing, progress.blocked])

  const header = (
    <div className="campaign-top">
      <h1>{t('campaign.title')}</h1>
      <button type="button" onClick={onClose}>
        {t('campaign.freePlay')}
      </button>
    </div>
  )

  if (failed) {
    return (
      <main className="app">
        {header}
        <p className="status error" role="alert">
          {t('campaign.failed')}
        </p>
      </main>
    )
  }
  if (!shown) {
    const step = campaignStep(progress.level)
    return (
      <main className="app">
        {header}
        <p className="status" role="status">
          {t('campaign.preparing', { number: step.number })}
        </p>
      </main>
    )
  }

  return (
    <main className="app">
      {header}
      <CampaignGame
        key={`${shown.step.number}-${round}`}
        found={shown}
        progress={progress}
        playing={playing}
        blocked={blocked}
        prefs={prefs}
        onWrong={(cell) => save(afterWrongQueen(progress, cell))}
        onHint={() => save(afterHint(progress))}
        onWon={() => save(afterWin(progress))}
        onRestart={() => {
          save(afterRestart(progress))
          setRound((r) => r + 1)
        }}
        onNext={() => setShown(null)}
      />
    </main>
  )
}

interface CampaignGameProps {
  found: CampaignLevel
  progress: Progress
  /** False once the level is won (progress has moved on to the next level). */
  playing: boolean
  blocked: ReadonlySet<number>
  prefs: Prefs
  onWrong(cell: number): void
  /** A hint was shown: costs a life. */
  onHint(): void
  onWon(): void
  onRestart(): void
  onNext(): void
}

function CampaignGame({ found, progress, playing, blocked, prefs, onWrong, onHint, onWon, onRestart, onNext }: CampaignGameProps) {
  const { t } = useTranslation()
  const { step, level, solution } = found
  const [startedAt] = useState(() => performance.now())
  const out = playing && progress.lives === 0
  const guard = useMemo<QueenGuard>(
    () => ({ isWrong: (cell) => isWrongQueen(level.size, solution, cell), blocked, onWrong }),
    [level.size, solution, blocked, onWrong],
  )
  const game = useGame(level, prefs.autoCross, guard)
  /** The hint shown, for the board it was asked on: any change to the board hides it. */
  const [hint, setHint] = useState<{ hint: Hint; marks: Marks } | null>(null)
  const shownHint = hint && hint.marks === game.marks ? hint.hint : null
  const askHint = () => {
    setHint({ hint: findHint(level, solution, game.marks), marks: game.marks })
    if (!FREE_HINTS) onHint()
  }

  // Saving the win is a side effect of the board reaching the solution.
  useEffect(() => {
    if (game.won && playing) onWon()
  }, [game.won, playing, onWon])

  const lives = playing ? progress.lives : 0
  return (
    <section className="game">
      <p className="level-info">
        {t('campaign.level', { number: step.number, palier: step.palier, size: level.size })}
        {' — '}
        <strong>{t(`campaign.tiers.${step.tier}`)}</strong>
        {prefs.timer && (
          <>
            {' — '}
            <Timer startedAt={startedAt} running={!game.won && !out} />
          </>
        )}
      </p>
      <ol className="palier" aria-label={t('campaign.palierLabel', { palier: step.palier })}>
        {PALIER.map((tier, index) => (
          <li
            key={index}
            className={`tier-${tier}${index === step.index ? ' current' : ''}${index < step.index ? ' done' : ''}`}
            title={t(`campaign.tiers.${tier}`)}
          >
            {index < step.index ? '✓' : t(`campaign.short.${tier}`)}
          </li>
        ))}
      </ol>
      <p className="campaign-stats">
        {!game.won && (
          <span className="lives" aria-label={t('campaign.lives', { count: lives })}>
            {'❤️'.repeat(lives)}
            {'🖤'.repeat(Math.max(0, step.lives - lives))}
          </span>
        )}{' '}
        {t('campaign.streak', { streak: progress.streak, best: progress.best })}
      </p>
      <Board
        level={level}
        marks={game.marks}
        conflicts={game.conflicts}
        dead={game.dead}
        colorblind={prefs.colorblind}
        disabled={game.won || out}
        blocked={blocked}
        hint={shownHint ?? undefined}
        onPress={game.press}
        onDragOver={game.dragOver}
        onRelease={game.release}
      />
      {game.won && (
        <div className="won" role="status">
          <p>{t('campaign.won', { number: step.number })}</p>
          <button type="button" onClick={onNext}>
            {t('campaign.next')}
          </button>
        </div>
      )}
      {out && (
        <div className="status error" role="alert">
          <p>{t('campaign.out')}</p>
          <button type="button" onClick={onRestart}>
            {t('campaign.restart')}
          </button>
        </div>
      )}
      {shownHint && (
        <p className="hint" role="status">
          {hintText(t, shownHint)}
        </p>
      )}
      <div className="actions">
        <button
          type="button"
          onClick={askHint}
          disabled={!playing || game.won || out || shownHint !== null || !(FREE_HINTS || canBuyHint(progress))}
          title={FREE_HINTS || canBuyHint(progress) ? undefined : t('hint.needLives')}
        >
          {t(FREE_HINTS ? 'hint.buttonFree' : 'hint.button')}
        </button>
        <button type="button" onClick={game.undo} disabled={!game.canUndo || out}>
          {t('controls.undo')}
        </button>
        <button type="button" onClick={game.redo} disabled={!game.canRedo || out}>
          {t('controls.redo')}
        </button>
        <button type="button" onClick={game.reset} disabled={out}>
          {t('controls.reset')}
        </button>
      </div>
      <p className="help">{t('campaign.help')}</p>
    </section>
  )
}
