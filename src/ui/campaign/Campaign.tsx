import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { landOf } from '../../engine/campaign/lands'
import type { CampaignLevel } from '../../engine/campaign/levels'
import { GATE_STARS, afterReplayWin, afterRestart, afterWin, lockedBy, palierStars, withRun, type Progress } from '../../engine/campaign/progress'
import { MAX_STARS, newRun, starsFor, type Run } from '../../engine/campaign/run'
import { goBack, goBackOr, navigate } from '../../router/router'
import { campaignRoute, formatRoute, sameRoute, type Route } from '../../router/routes'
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
  /** The address asked for; the campaign shows it only if the progress allows it (D-030). */
  route: Route
  prefs: Prefs
  onPrefs(change: Partial<Prefs>): void
  /** Back to the title screen (D-031). */
  onClose(): void
}

/** The level being played; `replay` is its own run when it is an earlier level played again for
 * more stars (D-019), kept in memory only. */
interface Session {
  number: number
  replay: Run | null
}

const startSession = (number: number, progress: Progress): Session => ({ number, replay: number < progress.level ? newRun() : null })

/**
 * Campaign mode (D-017, D-019): Lands, level grid, then the level (D-023), laid out as in the park
 * mockup (D-025). Paliers of 10 levels, lives, stars, win streak. The screen comes from the address
 * (D-030).
 */
export function Campaign({ route: asked, prefs, onPrefs, onClose }: CampaignProps) {
  const { t } = useTranslation()
  const landName = useLandName()
  const [progress, setProgress] = useState<Progress>(loadProgress)
  /** Kept while the address stays on its level: a win moves the progress past it. */
  const [session, setSession] = useState<Session | null>(null)
  /** The level on screen; stays after a win until "next level". */
  const [shown, setShown] = useState<CampaignLevel | null>(null)
  const [failed, setFailed] = useState(false)
  /** Bumped on a restart so the board starts empty. */
  const [round, setRound] = useState(0)
  /** Stars of the win on screen. */
  const [wonStars, setWonStars] = useState<number | null>(null)
  /** The screen the settings were opened over: another screen closes them. */
  const [settingsOver, setSettingsOver] = useState<string | null>(null)

  // Typing an address never opens more than the buttons would (D-030).
  const route = campaignRoute(asked, progress)
  const redirect = !sameRoute(asked, route)
  useEffect(() => {
    if (redirect) navigate(route, { replace: true })
  }, [redirect, route])
  const path = formatRoute(route)
  // Another screen closes them: coming back later does not open them again.
  if (settingsOver !== null && settingsOver !== path) setSettingsOver(null)
  const settingsOpen = settingsOver === path

  const show = (next: Session) => {
    setSession(next)
    setShown((old) => (old?.step.number === next.number ? old : null))
    setFailed(false)
    setWonStars(null)
    setRound((r) => r + 1)
  }
  // Reached by an address or the history: the level's session starts here.
  if (route.name === 'level' && session?.number !== route.number) show(startSession(route.number, progress))
  const replay = session?.replay ?? null

  const save = (next: Progress) => {
    setProgress(next)
    saveProgress(next)
  }

  const wanted = session?.number ?? progress.level
  // Find the level in a worker, then the next one ahead of time.
  useEffect(() => {
    if (shown) return
    let live = true
    campaignLevelCached(wanted).then(
      (found) => {
        if (!live) return
        setShown(found)
        void campaignLevelCached(progress.level + (wanted < progress.level ? 0 : 1))
      },
      () => live && setFailed(true),
    )
    return () => {
      live = false
    }
  }, [shown, wanted, progress.level])

  const closeRules = () => {
    if (progress.seenRules) return goBackOr({ name: 'lands' })
    // First visit: the rules stood in for the screen asked for, so go on to the Lands rather than
    // back to where the player came from (the title screen).
    save({ ...progress, seenRules: true })
    navigate({ name: 'lands' }, { replace: true })
  }

  const toGrid = () => goBack({ name: 'land', land: landOf(wanted) })
  const toLevel = (number: number) => navigate({ name: 'level', number }, { replace: true })

  const openSettings = () => setSettingsOver(path)
  const page = (top: ReactNode, body: ReactNode) => (
    <main className="app">
      {top}
      {body}
      {settingsOpen && (
        <Settings prefs={prefs} onChange={onPrefs} onClose={() => setSettingsOver(null)}>
          <button
            type="button"
            onClick={() => navigate({ name: 'rules' })}
          >
            {t('campaign.rules.open')}
          </button>
        </Settings>
      )}
    </main>
  )
  const levelTitle = (number: number) => t('campaign.levelTitle', { number })

  if (route.name === 'rules') return page(<TopBar title={t('campaign.rules.title')} />, <Rules onClose={closeRules} />)
  if (route.name === 'lands') {
    const total = progress.stars.reduce((sum, s) => sum + s, 0)
    return page(
      <TopBar
        title={t('campaign.title')}
        onBack={onClose}
        backLabel={t('ui.home')}
        onSettings={openSettings}
        end={
          <div className="pill" role="img" aria-label={t('ui.starsLabel', { count: total })}>
            <PixelStar size={22} />
            <span className="num">{total}</span>
          </div>
        }
      />,
      <LandSelect progress={progress} onOpen={(land) => navigate({ name: 'land', land })} />,
    )
  }
  if (route.name === 'land') {
    return page(
      <TopBar title={landName(route.land)} onBack={() => goBack({ name: 'lands' })} backLabel={t('campaign.grid.backLabel')} onSettings={openSettings} />,
      <LevelGrid
        land={route.land}
        progress={progress}
        replaying={replay && session ? session.number : null}
        onPlay={(number) => {
          // From the grid a level always starts afresh, even the one played just before.
          show(startSession(number, progress))
          navigate({ name: 'level', number })
        }}
      />,
    )
  }
  if (route.name !== 'level' || !session) return null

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
  const run = replay ?? progress.run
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
      onRun={(next) => (replay ? setSession({ ...session, replay: next }) : save(withRun(progress, next)))}
      onWon={() => {
        setWonStars(starsFor(run))
        save(replay ? afterReplayWin(progress, step.number, run) : afterWin(progress))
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
        if (replay) setSession({ ...session, replay: newRun() })
        else save(afterRestart(progress))
        setRound((r) => r + 1)
      }}
      onNext={() => toLevel(progress.level)}
      onReplayLevel={() => show({ number: step.number, replay: newRun() })}
    />,
  )
}
