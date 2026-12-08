import { useTranslation } from 'react-i18next'
import { GATE_STARS, MAX_STARS, PALIER_LENGTH, landFirst, lockedBy, medalFor, palierStars, type Progress } from '../engine/campaign'
import { useLandName } from './useLandName'
import { PixelLock, PixelMedal, PixelStar } from './park/icons'
import { landLook } from './park/lands'
import { VisitorBadge } from './park/people'
import { LOOKS } from './park/sprites'

const PALIERS_PER_LAND = 5

interface LevelGridProps {
  land: number
  progress: Progress
  /** Level being replayed, if any. */
  replaying: number | null
  onBack(): void
  onPlay(number: number): void
}

/**
 * The 50 levels of a Land (D-023) under a striped awning, by paliers of 10 with their stars and
 * medal. Won levels show their stars and can be replayed; the current level bounces; later levels
 * are locked. The current level behind a palier gate (D-020) shows a padlock but still opens, to
 * explain what is missing.
 */
export function LevelGrid({ land, progress, replaying, onBack, onPlay }: LevelGridProps) {
  const { t } = useTranslation()
  const landName = useLandName()
  const look = landLook(land)
  const gated = lockedBy(progress) !== null
  const firstPalier = (land - 1) * PALIERS_PER_LAND + 1

  return (
    <section className="level-grid-screen" style={{ background: look.bg }}>
      <div className="grid-top">
        <button type="button" onClick={onBack} aria-label={t('campaign.grid.backLabel')}>
          {t('campaign.grid.back')}
        </button>
        <h2>{landName(land)}</h2>
      </div>
      <div className="grid-tent" style={{ borderColor: look.dark }}>
        <div className="grid-awning" style={{ ['--stripe' as string]: look.accent }} aria-hidden="true" />
        {Array.from({ length: PALIERS_PER_LAND }, (_, i) => firstPalier + i).map((palier) => {
          const first = landFirst(land) + (palier - firstPalier) * PALIER_LENGTH
          const total = palierStars(progress.stars, palier)
          const finished = progress.level > first + PALIER_LENGTH - 1
          const medal = finished ? medalFor(total) : null
          return (
            <section key={palier} className="grid-palier">
              <h3 className="grid-palier-title">
                <span>
                  {t('campaign.grid.palier')} <span className="num">{palier}</span>
                </span>
                <span className="grid-palier-stars">
                  <PixelStar size={14} /> {total} / {PALIER_LENGTH * MAX_STARS}
                </span>
                <PixelMedal kind={medal ?? 'none'} size={20} />
                {medal && <span className="visually-hidden">{t(`campaign.medals.${medal}`)}</span>}
              </h3>
              <div className="grid-tiles">
                {Array.from({ length: PALIER_LENGTH }, (_, k) => first + k).map((number) => {
                  const won = number < progress.level
                  const current = number === progress.level
                  const stars = progress.stars[number - 1] ?? 0
                  const state = won ? 'done' : current ? 'current' : 'locked'
                  const label = won
                    ? t('campaign.replayLabel', { number })
                    : current
                      ? gated
                        ? t('campaign.grid.gateLocked', { number, gate: GATE_STARS })
                        : t('campaign.grid.play', { number })
                      : t('campaign.grid.lockedLevel', { number })
                  return (
                    <button
                      key={number}
                      type="button"
                      className={`grid-tile grid-tile-${state}${replaying === number ? ' grid-tile-replaying' : ''}`}
                      disabled={state === 'locked'}
                      aria-label={label}
                      onClick={() => onPlay(number)}
                    >
                      {state === 'locked' || (current && gated) ? <PixelLock size={16} /> : <span className="grid-tile-number">{number}</span>}
                      {won && (
                        <span className="grid-tile-stars">
                          {Array.from({ length: MAX_STARS }, (_, s) => (
                            <PixelStar key={s} filled={s < stars} size={11} />
                          ))}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </section>
          )
        })}
        <span className="grid-visitor grid-visitor-a" aria-hidden="true">
          <VisitorBadge look={LOOKS[6]!} emote="love" walking />
        </span>
        <span className="grid-visitor grid-visitor-b" aria-hidden="true">
          <VisitorBadge look={LOOKS[2]!} emote="hungry" />
        </span>
      </div>
    </section>
  )
}
