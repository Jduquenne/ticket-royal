import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LIVES,
  MAX_STARS,
  PALIER,
  afterReplayWin,
  afterRestart,
  afterWin,
  canHint,
  hintsAreFree,
  GATE_STARS,
  lockedBy,
  medalFor,
  palierStars,
  isWrongQueen,
  landOf,
  newRun,
  runHint,
  runWrongQueen,
  starsFor,
  withRun,
  type CampaignLevel,
  type Progress,
  type Run,
} from '../engine/campaign'
import type { Marks } from '../engine/game'
import { findHint, type Hint } from '../engine/hint'
import type { Tier } from '../engine/logicSolver'
import { campaignLevelCached } from '../worker/campaignClient'
import { Board } from './Board'
import { loadProgress, saveProgress } from './campaignStorage'
import { hintText } from './hintText'
import { LandSelect } from './LandSelect'
import { LevelGrid } from './LevelGrid'
import { ParkStage } from './park/ParkStage'
import { Timer } from './Timer'
import { useGame, type QueenGuard } from './useGame'
import type { Prefs } from './usePrefs'

/** Owner's tests only: hints cost nothing with the dev server (`npm run dev`); never in a build. */
const FREE_HINTS = import.meta.env.DEV

const starText = (stars: number) => '★'.repeat(stars) + '☆'.repeat(MAX_STARS - stars)

interface CampaignProps {
  prefs: Prefs
  onClose(): void
}

/** An earlier level played again for more stars (D-019): its own run, kept in memory only. */
interface Replay {
  number: number
  run: Run
}

/** Campaign mode (D-017, D-019): paliers of 10 levels, lives, stars, win streak. */
export function Campaign({ prefs, onClose }: CampaignProps) {
  const { t } = useTranslation()
  const [progress, setProgress] = useState<Progress>(loadProgress)
  const [replay, setReplay] = useState<Replay | null>(null)
  /** The level on screen; stays after a win until "next level". */
  const [shown, setShown] = useState<CampaignLevel | null>(null)
  const [failed, setFailed] = useState(false)
  /** Bumped on a restart so the board starts empty. */
  const [round, setRound] = useState(0)
  /** Stars of the win on screen. */
  const [wonStars, setWonStars] = useState<number | null>(null)
  const [rulesOpen, setRulesOpen] = useState(!progress.seenRules)
  /** Land select, then a Land's level grid, then the level (D-023). */
  const [screen, setScreen] = useState<'lands' | 'grid' | 'level'>('lands')
  const [land, setLand] = useState(() => landOf(progress.level))

  const save = (next: Progress) => {
    setProgress(next)
    saveProgress(next)
  }

  const wanted = replay ? replay.number : progress.level
  // Find the level in a worker, then the next one ahead of time.
  useEffect(() => {
    if (shown) return
    let live = true
    campaignLevelCached(wanted).then(
      (found) => {
        if (!live) return
        setShown(found)
        void campaignLevelCached(progress.level + (replay ? 0 : 1))
      },
      () => live && setFailed(true),
    )
    return () => {
      live = false
    }
  }, [shown, wanted, progress.level, replay])

  const show = (next: Replay | null) => {
    setReplay(next)
    setShown(null)
    setWonStars(null)
    setRound((r) => r + 1)
  }

  const closeRules = () => {
    setRulesOpen(false)
    if (!progress.seenRules) save({ ...progress, seenRules: true })
  }

  const header = (
    <div className="campaign-top">
      <h1>{t('campaign.title')}</h1>
      {screen === 'level' && (
        <button
          type="button"
          onClick={() => {
            setLand(landOf(shown?.step.number ?? wanted))
            setScreen('grid')
          }}
        >
          {t('campaign.grid.toGrid')}
        </button>
      )}
      <button type="button" onClick={() => setRulesOpen(true)}>
        {t('campaign.rules.open')}
      </button>
      <button type="button" onClick={onClose}>
        {t('campaign.freePlay')}
      </button>
    </div>
  )

  if (rulesOpen) {
    return (
      <main className="app">
        {header}
        <Rules onClose={closeRules} />
      </main>
    )
  }
  if (screen === 'lands') {
    return (
      <main className="app">
        {header}
        <LandSelect
          progress={progress}
          onOpen={(next) => {
            setLand(next)
            setScreen('grid')
          }}
        />
      </main>
    )
  }
  if (screen === 'grid') {
    return (
      <main className="app">
        <LevelGrid
          land={land}
          progress={progress}
          replaying={replay?.number ?? null}
          onBack={() => setScreen('lands')}
          onPlay={(number) => {
            show(number === progress.level ? null : { number, run: newRun() })
            setScreen('level')
          }}
        />
      </main>
    )
  }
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
  const locked = replay ? null : lockedBy(progress)
  if (locked !== null && (!shown || shown.step.number === progress.level)) {
    const stars = palierStars(progress.stars, locked)
    return (
      <main className="app">
        {header}
        <section className="tip locked" role="alert">
          <h2>{t('campaign.locked.title', { next: locked + 1 })}</h2>
          <p>{t('campaign.locked.text', { gate: GATE_STARS, palier: locked, stars })}</p>
        </section>
        <LevelList progress={progress} only={locked} current={null} onReplay={(n) => show({ number: n, run: newRun() })} />
      </main>
    )
  }
  if (!shown) {
    return (
      <main className="app">
        {header}
        <p className="status" role="status">
          {t('campaign.preparing', { number: wanted })}
        </p>
      </main>
    )
  }

  const step = shown.step
  const active = wonStars === null
  const run = replay ? replay.run : progress.run
  const tip: Tier | null =
    !replay && step.tier !== 'easy' && !progress.seenTips.includes(step.tier) ? step.tier : null

  return (
    <main className="app">
      {header}
      {replay && <p className="status">{t('campaign.replaying', { number: replay.number })}</p>}
      {tip && (
        <div className="tip" role="note">
          <p>
            <strong>{t(`campaign.tips.${tip}.title`)}</strong> {t(`campaign.tips.${tip}.text`)}
          </p>
          <button type="button" onClick={() => save({ ...progress, seenTips: [...progress.seenTips, tip] })}>
            {t('campaign.tips.gotIt')}
          </button>
        </div>
      )}
      <CampaignGame
        key={`${replay ? 'replay' : 'main'}-${step.number}-${round}`}
        found={shown}
        run={run}
        active={active}
        streak={progress.streak}
        best={progress.best}
        starsOf={(n) => progress.stars[n - 1] ?? 0}
        palierTotal={palierStars(progress.stars, step.palier)}
        reached={progress.level}
        prefs={prefs}
        onRun={(next) => (replay ? setReplay({ ...replay, run: next }) : save(withRun(progress, next)))}
        onWon={() => {
          setWonStars(starsFor(run))
          save(replay ? afterReplayWin(progress, replay.number, run) : afterWin(progress))
        }}
        wonText={
          wonStars === null
            ? ''
            : replay
              ? t('campaign.replayWon', { number: step.number, stars: starText(wonStars), best: starText(progress.stars[step.number - 1] ?? 0) })
              : t('campaign.won', { number: step.number, stars: starText(wonStars) })
        }
        nextText={replay ? t('campaign.backToLevel', { number: progress.level }) : t('campaign.next')}
        onRestart={() => {
          if (replay) setReplay({ ...replay, run: newRun() })
          else save(afterRestart(progress))
          setRound((r) => r + 1)
        }}
        onNext={() => show(null)}
      />
    </main>
  )
}

interface LevelListProps {
  progress: Progress
  /** Show one palier only, or every palier reached. */
  only: number | null
  current: number | null
  onReplay(number: number): void
}

/** Levels won, by palier, with stars and medals; a level can be replayed for more stars. */
function LevelList({ progress, only, current, onReplay }: LevelListProps) {
  const { t } = useTranslation()
  const lastWon = progress.level - 1
  const paliers = only ? [only] : Array.from({ length: Math.ceil(lastWon / PALIER.length) }, (_, i) => i + 1)
  return (
    <div className="level-list">
      {paliers.map((palier) => {
        const total = palierStars(progress.stars, palier)
        const medal = medalFor(total)
        const first = (palier - 1) * PALIER.length + 1
        const numbers = Array.from({ length: PALIER.length }, (_, i) => first + i).filter((n) => n <= lastWon)
        return (
          <section key={palier}>
            <h3>
              {t('campaign.palierStars', { palier, stars: total })}
              {medal && <> — {t(`campaign.medals.${medal}`)}</>}
            </h3>
            <div className="level-grid">
              {numbers.map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-label={t('campaign.replayLabel', { number: n })}
                  className={current === n ? 'current' : undefined}
                  onClick={() => onReplay(n)}
                >
                  <span>{n}</span>
                  <span className="stars">{starText(progress.stars[n - 1] ?? 0)}</span>
                </button>
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}

function Rules({ onClose }: { onClose(): void }) {
  const { t } = useTranslation()
  const items = ['goal', 'touch', 'gestures', 'logic', 'paliers', 'lives', 'hints', 'stars', 'frame'] as const
  return (
    <section className="rules">
      <h2>{t('campaign.rules.title')}</h2>
      <ul>
        {items.map((item) => (
          <li key={item}>{t(`campaign.rules.${item}`)}</li>
        ))}
      </ul>
      <button type="button" className="primary" onClick={onClose}>
        {t('campaign.rules.close')}
      </button>
    </section>
  )
}

interface CampaignGameProps {
  found: CampaignLevel
  run: Run
  /** False once the level is won. */
  active: boolean
  streak: number
  best: number
  /** Best stars of a level won (0 if none). */
  starsOf(number: number): number
  /** Stars won so far in this level's palier. */
  palierTotal: number
  /** Levels below this one are won. */
  reached: number
  prefs: Prefs
  /** A wrong queen or a hint changed the run. */
  onRun(run: Run): void
  onWon(): void
  wonText: string
  nextText: string
  onRestart(): void
  onNext(): void
}

function CampaignGame(props: CampaignGameProps) {
  const { found, run, active, streak, best, starsOf, palierTotal, reached, prefs, onRun, onWon, wonText, nextText, onRestart, onNext } = props
  const { t } = useTranslation()
  const { step, level, solution } = found
  const [startedAt] = useState(() => performance.now())
  const out = active && run.lives === 0
  const medal = medalFor(palierTotal)
  const free = FREE_HINTS || hintsAreFree(step)
  const blocked = useMemo(() => new Set(run.blocked), [run.blocked])
  const guard = useMemo<QueenGuard>(
    () => ({ isWrong: (cell) => isWrongQueen(level.size, solution, cell), blocked, onWrong: (cell) => onRun(runWrongQueen(run, cell)) }),
    [level.size, solution, blocked, onRun, run],
  )
  const game = useGame(level, prefs.autoCross, guard)
  /** The hint shown, for the board it was asked on: any change to the board hides it. */
  const [hint, setHint] = useState<{ hint: Hint; marks: Marks } | null>(null)
  const shownHint = hint && hint.marks === game.marks ? hint.hint : null
  const hintAllowed = canHint(run, free)
  const askHint = () => {
    setHint({ hint: findHint(level, solution, game.marks), marks: game.marks })
    onRun(runHint(run, free))
  }

  // Saving the win is a side effect of the board reaching the solution.
  useEffect(() => {
    if (game.won && active) onWon()
  }, [game.won, active, onWon])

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
        {PALIER.map((tier, index) => {
          const number = (step.palier - 1) * PALIER.length + index + 1
          const stars = starsOf(number)
          const won = number < reached
          return (
            <li
              key={index}
              className={`tier-${tier}${index === step.index ? ' current' : ''}${won && index !== step.index ? ' done' : ''}`}
            >
              <span>{t(`campaign.short.${tier}`)}</span>
              {won && <span className="stars">{stars > 0 ? starText(stars) : '✓'}</span>}
            </li>
          )
        })}
      </ol>
      <p className="palier-stars">
        {t('campaign.palierStars', { palier: step.palier, stars: palierTotal })}
        {medal && <> — {t(`campaign.medals.${medal}`)}</>}
        {step.palier >= 2 && palierTotal < GATE_STARS && <> — {t('campaign.gateGoal', { gate: GATE_STARS, next: step.palier + 1 })}</>}
      </p>
      <p className="campaign-stats">
        {active && (
          <span className="lives" aria-label={t('campaign.lives', { count: run.lives })}>
            {'❤️'.repeat(run.lives)}
            {'🖤'.repeat(Math.max(0, LIVES - run.lives))}
          </span>
        )}{' '}
        {active && <span className="stars">{starText(starsFor(run))}</span>}{' '}
        {t('campaign.streak', { streak, best })}
      </p>
      <ParkStage marks={game.marks} mistakes={run.blocked.length} won={game.won}>
        <Board
          level={level}
          marks={game.marks}
          conflicts={game.conflicts}
          dead={game.dead}
          colorblind={prefs.colorblind}
          view={prefs.view}
          disabled={game.won || out}
          blocked={blocked}
          hint={shownHint ?? undefined}
          onPress={game.press}
          onDragOver={game.dragOver}
          onRelease={game.release}
        />
      </ParkStage>
      {game.won && wonText && (
        <div className="won" role="status">
          <p>{wonText}</p>
          <button type="button" onClick={onNext}>
            {nextText}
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
        <button type="button" onClick={askHint} disabled={!active || game.won || out || shownHint !== null || !hintAllowed}>
          {t(FREE_HINTS ? 'hint.buttonFree' : free ? 'hint.buttonLearning' : 'hint.button')}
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
      {active && !out && !game.won && !hintAllowed && <p className="help">{t('hint.needLives')}</p>}
      {active && !FREE_HINTS && free && <p className="help">{t('campaign.freeHintNote')}</p>}
    </section>
  )
}
