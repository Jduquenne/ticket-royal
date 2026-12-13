import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { landOf } from '../../engine/campaign/lands'
import type { CampaignLevel } from '../../engine/campaign/levels'
import { GATE_STARS, afterReplayWin, afterRestart, afterWin, lockedBy, palierStars, withRun, type Progress } from '../../engine/campaign/progress'
import { MAX_STARS, newRun, starsFor, type Run } from '../../engine/campaign/run'
import { campaignLevelCached } from '../../worker/campaign/client'
import { PixelStar } from '../park/icons'
import { Settings } from '../settings/Settings'
import type { Prefs } from '../settings/usePrefs'
import { TopBar } from '../shared/ScreenParts'
import { CampaignGame, type NewTier } from './CampaignGame'
import { loadProgress, saveProgress } from './campaignStorage'
import { LandSelect } from './LandSelect'
import { LevelGrid } from './LevelGrid'
import { Rules } from './Rules'
import { useLandName } from './useLandName'

const starText = (stars: number) => '★'.repeat(stars) + '☆'.repeat(MAX_STARS - stars)

interface CampaignProps {
  prefs: Prefs
  onPrefs(change: Partial<Prefs>): void
  /** Back to free play; absent in production, where the campaign is the whole game (D-028). */
  onClose?(): void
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
      <TopBar
        title={t('campaign.title')}
        onBack={onClose}
        backLabel={t('campaign.freePlay')}
        onSettings={openSettings}
        end={
          <div className="pill" role="img" aria-label={t('ui.starsLabel', { count: total })}>
            <PixelStar size={22} />
            <span className="num">{total}</span>
          </div>
        }
      />,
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
  // The level draws its own bar: hearts and stars sit in it (D-027).
  return page(
    null,
    <CampaignGame
      bar={{ title: levelTitle(step.number), ...backToGrid }}
      key={`${replay ? 'replay' : 'main'}-${step.number}-${round}`}
      found={shown}
      run={run}
      active={active}
      replaying={replay !== null}
      tip={tip}
      onTipSeen={() => tip && save({ ...progress, seenTips: [...progress.seenTips, tip] })}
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
