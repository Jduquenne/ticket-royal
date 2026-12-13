import { useTranslation } from 'react-i18next'
import { LAND_LENGTH, landFirst, landOf, landStars } from '../../engine/campaign/lands'
import type { Progress } from '../../engine/campaign/progress'
import { MAX_STARS } from '../../engine/campaign/run'
import { PixelLock, PixelStar } from '../park/icons'
import { LandScene } from '../park/LandScenes'
import { landLook, LAND_LOOKS } from '../park/lands'
import { useLandName } from './useLandName'
import { VisitorBadge, type EmoteKind } from '../park/people'
import { LOOKS } from '../park/sprites'

/** A visitor leaning on each card, with a mood that suits the Land. */
const CARD_VISITORS: readonly { look: number; emote: EmoteKind; side: 'left' | 'right' }[] = [
  { look: 0, emote: 'love', side: 'right' },
  { look: 3, emote: 'hungry', side: 'right' },
  { look: 2, emote: 'scream', side: 'right' },
  { look: 4, emote: 'dizzy', side: 'left' },
  { look: 5, emote: 'sleepy', side: 'right' },
]

/**
 * Land select (D-023): one card per Land, with its scene, stars and progress. A Land opens when
 * its first level is reached. Shows the five themed Lands, and more once the player gets there.
 */
export function LandSelect({ progress, onOpen }: { progress: Progress; onOpen(land: number): void }) {
  const { t } = useTranslation()
  const landName = useLandName()
  const count = Math.max(LAND_LOOKS.length, landOf(progress.level))
  const max = LAND_LENGTH * MAX_STARS
  return (
    <section className="lands">
      <h2 className="lands-banner">{t('campaign.lands.title')}</h2>
      <ul className="land-list">
        {Array.from({ length: count }, (_, i) => i + 1).map((land) => {
          const look = landLook(land)
          const open = landFirst(land) <= progress.level
          const stars = landStars(progress.stars, land)
          const name = landName(land)
          const visitor = CARD_VISITORS[(land - 1) % CARD_VISITORS.length]!
          return (
            <li key={land} className="land-item" style={{ animationDelay: `${Math.min(land - 1, 5) * 0.08}s` }}>
              <button
                type="button"
                className={open ? 'land-card' : 'land-card land-card-locked'}
                style={{ background: look.bg, borderColor: look.dark }}
                disabled={!open}
                onClick={() => onOpen(land)}
              >
                <LandScene theme={look.theme} label={name} />
                <span className="land-info">
                  <span className="land-name" style={{ background: look.dark }}>
                    {name}
                  </span>
                  <span className="land-stars">
                    <PixelStar size={18} />
                    <span>{t('campaign.lands.progress', { stars, max })}</span>
                  </span>
                  <span className="land-bar" aria-hidden="true">
                    <span style={{ width: `${(stars / max) * 100}%`, background: look.accent }} />
                  </span>
                </span>
                {!open && (
                  <span className="land-lock">
                    <PixelLock size={20} />
                    <span>{t('campaign.lands.locked')}</span>
                  </span>
                )}
              </button>
              {open && (
                <span className={`land-visitor land-visitor-${visitor.side}`} aria-hidden="true">
                  <VisitorBadge look={LOOKS[visitor.look]!} emote={visitor.emote} walking />
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
