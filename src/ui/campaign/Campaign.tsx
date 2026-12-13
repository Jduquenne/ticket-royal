import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { landOf } from '../../engine/campaign/lands'
import type { CampaignLevel } from '../../engine/campaign/levels'
import { GATE_STARS, afterReplayWin, afterRestart, afterWin, lockedBy, palierStars, withRun, type Progress } from '../../engine/campaign/progress'
import { LIVES, MAX_STARS, canHint, hintsAreFree, isWrongQueen, newRun, runHint, runWrongQueen, starsFor, type Run } from '../../engine/campaign/run'
import { QUEEN, type Marks } from '../../engine/play/game'
import { findHint, type Hint } from '../../engine/play/hint'
import type { Tier } from '../../engine/solve/logicSolver'
import { campaignLevelCached } from '../../worker/campaign/client'
import { Board } from '../board/Board'
import { loadProgress, saveProgress } from './campaignStorage'
import { hintText } from './hintText'
import { LandSelect } from './LandSelect'
import { LevelGrid } from './LevelGrid'
import { BulbIcon, PixelStar, RedoIcon, RestartIcon, UndoIcon } from '../park/icons'
import { ParkStage } from '../park/ParkStage'
import { useCrowdReactions } from '../park/useCrowdMood'
import { Guide, LivesPill, StarsPill, TopBar } from '../shared/ScreenParts'
import { Settings } from '../settings/Settings'
import { Timer } from '../shared/Timer'
import { useGame, type QueenGuard } from '../board/useGame'
import { useLandName } from './useLandName'
import type { Prefs } from '../settings/usePrefs'
import { Victory } from './Victory'

/** Owner's tests only: hints cost nothing with the dev server (`npm run dev`); never in a build. */
const FREE_HINTS = import.meta.env.DEV

/** The visitors cheer for a moment before the victory screen comes up. */
const VICTORY_DELAY_MS = 1400

/** Tiers that come with a tip the first time. */
type NewTier = Exclude<Tier, 'easy'>

const starText = (stars: number) => 'â˜…'.repeat(stars) + 'â˜†'.repeat(MAX_STARS - stars)

interface CampaignProps {
  prefs: Prefs
  onPrefs(change: Partial<Prefs>): void
  onClose(): void
}

/** An earlier level played again for more stars (D-019): its own run, kept in memory only. */
interface Replay {
  number: number
  run: Run
}

/**
 * Campaign mode (D-017, D-019): Lands, level grid, then the level (D-023), laid out as in the park
 * mockup (D-025). Paliers of 10 levels, lives, stars, win streak.
 */
export function Campaign({ prefs, onPrefs, onClose }: CampaignProps) {
  const { t } = useTranslation()
  const landName = useLandName()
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
  const [settingsOpen, setSettingsOpen] = useState(false)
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

  const toGrid = () => {
    setLand(landOf(shown?.step.number ?? wanted))
    setScreen('grid')
  }

  const openSettings = () => setSettingsOpen(true)
  const page = (top: ReactNode, body: ReactNode) => (
    <main className="app">
      {top}
      {body}
      {settingsOpen && (
        <Settings prefs={prefs} onChange={onPrefs} onClose={() => setSettingsOpen(false)}>
          <button
            type="button"
            onClick={() => {
              setSettingsOpen(false)
              setRulesOpen(true)
            }}
          >
            {t('campaign.rules.open')}
          </button>
        </Settings>
      )}
    </main>
  )
  const levelTitle = (number: number) => t('campaign.levelTitle', { number })

  if (rulesOpen) return page(<TopBar title={t('campaign.rules.title')} />, <Rules onClose={closeRules} />)
  if (screen === 'lands') {
    const total = progress.stars.reduce((sum, s) => sum + s, 0)
    return page(
      <TopBar title={t('campaign.title')} onBack={onClose} backLabel={t('campaign.freePlay')} onSettings={openSettings}>
        <div className="pill" role="img" aria-label={t('ui.starsLabel', { count: total })}>
          <PixelStar size={22} />
          <span className="num">{total}</span>
        </div>
      </TopBar>,
      <LandSelect
        progress={progress}
        onOpen={(next) => {
          setLand(next)
          setScreen('grid')
        }}
      />,
    )
  }
  if (screen === 'grid') {
    return page(
      <TopBar title={landName(land)} onBack={() => setScreen('lands')} backLabel={t('campaign.grid.backLabel')} onSettings={openSettings} />,
      <LevelGrid
        land={land}
        progress={progress}
        replaying={replay?.number ?? null}
        onPlay={(number) => {
          show(number === progress.level ? null : { number, run: newRun() })
          setScreen('level')
        }}
      />,
    )
  }

  const backToGrid = { onBack: toGrid, backLabel: t('campaign.grid.toGrid'), onSettings: openSettings }
  if (failed) {
    return page(
      <TopBar title={t('campaign.title')} {...backToGrid} />,
      <p className="status error" role="alert">
        {t('campaign.failed')}
      </p>,
    )
  }
  const locked = replay ? null : lockedBy(progress)
  if (locked !== null && (!shown || shown.step.number === progress.level)) {
    const stars = palierStars(progress.stars, locked)
    return page(
      <TopBar title={levelTitle(progress.level)} {...backToGrid} />,
      <section className="tip locked" role="alert">
        <h2>{t('campaign.locked.title', { next: locked + 1 })}</h2>
        <p>{t('campaign.locked.text', { gate: GATE_STARS, palier: locked, stars })}</p>
        <button type="button" className="primary" onClick={toGrid}>
          {t('campaign.locked.toGrid')}
        </button>
      </section>,
    )
  }
  if (!shown) {
    return page(
      <TopBar title={levelTitle(wanted)} {...backToGrid} />,
      <p className="status" role="status">
        {t('campaign.preparing', { number: wanted })}
      </p>,
    )
  }

  const step = shown.step
  const active = wonStars === null
  const run = replay ? replay.run : progress.run
  const tip: NewTier | null =
    !replay && step.tier !== 'easy' && !progress.seenTips.includes(step.tier) ? step.tier : null
  const palierTotal = palierStars(progress.stars, step.palier)

  return page(
    <TopBar title={levelTitle(step.number)} {...backToGrid} />,
    <CampaignGame
      key={`${replay ? 'replay' : 'main'}-${step.number}-${round}`}
      found={shown}
      run={run}
      active={active}
      replaying={replay !== null}
      tip={tip}
      onTipSeen={() => tip && save({ ...progress, seenTips: [...progress.seenTips, tip] })}
      gateGoal={step.palier >= 2 && palierTotal < GATE_STARS}
      prefs={prefs}
      onRun={(next) => (replay ? setReplay({ ...replay, run: next }) : save(withRun(progress, next)))}
      onWon={() => {
        setWonStars(starsFor(run))
        save(replay ? afterReplayWin(progress, replay.number, run) : afterWin(progress))
      }}
      victory={
        wonStars === null
          ? null
          : {
              title: replay ? t('campaign.victory.replayTitle', { number: step.number }) : t('campaign.victory.title', { number: step.number }),
              stars: wonStars,
              lines: replay
                ? [t('campaign.victory.best', { stars: starText(progress.stars[step.number - 1] ?? 0) })]
                : [t('campaign.streak', { streak: progress.streak, best: progress.best })],
              nextText: replay ? t('campaign.backToLevel', { number: progress.level }) : t('campaign.next'),
            }
      }
      onRestart={() => {
        if (replay) setReplay({ ...replay, run: newRun() })
        else save(afterRestart(progress))
        setRound((r) => r + 1)
      }}
      onNext={() => show(null)}
      onReplayLevel={() => show({ number: step.number, run: newRun() })}
    />,
  )
}

function Rules({ onClose }: { onClose(): void }) {
  const { t } = useTranslation()
  const items = ['goal', 'touch', 'gestures', 'logic', 'paliers', 'lives', 'hints', 'stars', 'frame'] as const
  return (
    <section className="rules">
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

interface VictoryInfo {
  title: string
  stars: number
  lines: readonly string[]
  nextText: string
}

interface CampaignGameProps {
  found: CampaignLevel
  run: Run
  /** False once the level is won. */
  active: boolean
  replaying: boolean
  /** Tip for a tier seen for the first time, told by the mascot. */
  tip: NewTier | null
  onTipSeen(): void
  /** The palier still misses stars to open the next one (D-020). */
  gateGoal: boolean
  prefs: Prefs
  /** A wrong queen or a hint changed the run. */
  onRun(run: Run): void
  onWon(): void
  /** Set once the win is saved. */
  victory: VictoryInfo | null
  onRestart(): void
  onNext(): void
  onReplayLevel(): void
}

function CampaignGame(props: CampaignGameProps) {
  const { found, run, active, replaying, tip, onTipSeen, gateGoal, prefs, onRun, onWon, victory, onRestart, onNext, onReplayLevel } = props
  const { t } = useTranslation()
  const { step, level, solution } = found
  const [startedAt] = useState(() => performance.now())
  const out = active && run.lives === 0
  const free = FREE_HINTS || hintsAreFree(step)
  const blocked = useMemo(() => new Set(run.blocked), [run.blocked])
  const guard = useMemo<QueenGuard>(
    () => ({ isWrong: (cell) => isWrongQueen(level.size, solution, cell), blocked, onWrong: (cell) => onRun(runWrongQueen(run, cell)) }),
    [level.size, solution, blocked, onRun, run],
  )
  const game = useGame(level, prefs.autoCross, guard)
  const queens = game.marks.filter((m) => m === QUEEN).length
  const mood = useCrowdReactions({ queens, mistakes: run.blocked.length, won: game.won })
  /** The hint shown, for the board it was asked on: any change to the board hides it. */
  const [hint, setHint] = useState<{ hint: Hint; marks: Marks } | null>(null)
  const shownHint = hint && hint.marks === game.marks ? hint.hint : null
  const hintAllowed = canHint(run, free)
  const askHint = () => {
    setHint({ hint: findHint(level, solution, game.marks), marks: game.marks })
    onRun(runHint(run, free))
  }
  const [celebrate, setCelebrate] = useState(false)

  // Saving the win is a side effect of the board reaching the solution.
  useEffect(() => {
    if (game.won && active) onWon()
  }, [game.won, active, onWon])

  // The victory screen comes up once the visitors have cheered.
  useEffect(() => {
    if (!game.won) return
    const id = window.setTimeout(() => setCelebrate(true), VICTORY_DELAY_MS)
    return () => window.clearTimeout(id)
  }, [game.won])

  // What the mascot says: the most pressing thing first.
  const tier = t(`campaign.tiers.${step.tier}`)
  const say = out
    ? t('campaign.out')
    : game.won
      ? t('campaign.say.won')
      : shownHint
        ? hintText(t, shownHint)
        : tip
          ? `${t(`campaign.tips.${tip}.title`)} ${t(`campaign.tips.${tip}.text`)}`
          : mood === 'oops'
            ? t(run.lives === 1 ? 'campaign.say.last' : 'campaign.say.oops')
            : mood === 'happy'
              ? t('campaign.say.good')
              : replaying
                ? t('campaign.replaying', { number: step.number })
                : t('campaign.say.hello', { tier, size: level.size }) + (gateGoal ? ` ${t('campaign.say.gate', { gate: GATE_STARS, palier: step.palier })}` : '')
  const mascotMood = out ? 'oops' : mood !== 'idle' ? mood : shownHint || tip ? 'talk' : 'idle'
  const hintCost = FREE_HINTS ? 'hint.costFree' : free ? 'hint.costLearning' : 'hint.cost'

  return (
    <section className="game">
      <div className="hud">
        <LivesPill lives={active ? run.lives : LIVES} max={LIVES} />
        {prefs.timer && (
          <div className="pill num">
            <Timer startedAt={startedAt} running={!game.won && !out} />
          </div>
        )}
        <StarsPill stars={active ? starsFor(run) : (victory?.stars ?? 0)} max={MAX_STARS} />
      </div>
      <ParkStage mood={mood} paths={prefs.view !== 'iso'}>
        <Board
          level={level}
          marks={game.marks}
          conflicts={game.conflicts}
          dead={game.dead}
          colorblind={prefs.colorblind}
          view={prefs.view}
          mood={mood}
          disabled={game.won || out}
          blocked={blocked}
          hint={shownHint ?? undefined}
          onPress={game.press}
          onDragOver={game.dragOver}
          onRelease={game.release}
        />
      </ParkStage>
      <Guide mood={mascotMood} text={say}>
        {tip && !shownHint && !out && !game.won && mood === 'idle' && (
          <button type="button" onClick={onTipSeen}>
            {t('campaign.tips.gotIt')}
          </button>
        )}
      </Guide>
      {out ? (
        <div className="big-actions">
          <button type="button" className="chunky chunky-green chunky-wide" onClick={onRestart}>
            <RestartIcon />
            <span>{t('campaign.restart')}</span>
          </button>
        </div>
      ) : (
        <div className="big-actions">
          <button
            type="button"
            className="chunky chunky-yellow chunky-wide"
            onClick={askHint}
            disabled={!active || game.won || shownHint !== null || !hintAllowed}
          >
            <BulbIcon />
            <span>
              {t('hint.button')}
              <small>{t(hintCost)}</small>
            </span>
          </button>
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
      )}
      {active && !out && !game.won && !hintAllowed && <p className="small-note">{t('hint.needLives')}</p>}
      {active && !FREE_HINTS && free && <p className="small-note">{t('campaign.freeHintNote')}</p>}
      {celebrate && victory && (
        <Victory
          title={victory.title}
          stars={victory.stars}
          lines={victory.lines}
          nextText={victory.nextText}
          onNext={onNext}
          onReplay={onReplayLevel}
        />
      )}
    </section>
  )
}
