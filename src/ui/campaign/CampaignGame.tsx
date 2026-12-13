import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { CampaignLevel } from '../../engine/campaign/levels'
import { GATE_STARS } from '../../engine/campaign/progress'
import { LIVES, MAX_STARS, canHint, hintsAreFree, isWrongQueen, runHint, runWrongQueen, starsFor, type Run } from '../../engine/campaign/run'
import { QUEEN, type Marks } from '../../engine/play/game'
import { findHint, type Hint } from '../../engine/play/hint'
import type { Tier } from '../../engine/solve/logicSolver'
import { Board } from '../board/Board'
import { useGame, type QueenGuard } from '../board/useGame'
import { BulbIcon, RedoIcon, RestartIcon, UndoIcon } from '../park/icons'
import { ParkStage } from '../park/ParkStage'
import { useCrowdReactions } from '../park/useCrowdMood'
import type { Prefs } from '../settings/usePrefs'
import { Guide, LivesPill, StarsPill } from '../shared/ScreenParts'
import { Timer } from '../shared/Timer'
import { hintText } from './hintText'
import { Victory } from './Victory'

/** Owner's tests only: hints cost nothing with the dev server (`npm run dev`); never in a build. */
const FREE_HINTS = import.meta.env.DEV

/** The visitors cheer for a moment before the victory screen comes up. */
const VICTORY_DELAY_MS = 1400

/** Tiers that come with a tip the first time. */
export type NewTier = Exclude<Tier, 'easy'>

export interface VictoryInfo {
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

/** One campaign level being played: lives, stars, board, mascot, hint and the victory screen. */
export function CampaignGame(props: CampaignGameProps) {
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
