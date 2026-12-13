import { useTranslation } from 'react-i18next'
import { PlayIcon } from '../park/icons'
import { LandScene } from '../park/LandScenes'
import { Mascot } from '../park/Mascot'
import { VisitorBadge } from '../park/people'
import { LOOKS } from '../park/sprites'

interface SplashProps {
  onPlay(): void
  /** Development only (D-028): free play and its tools. */
  onFreePlay?(): void
}

/**
 * Title screen shown when the app opens (D-031): the game's sign, the park with its mascot, one big
 * button to the campaign. Placeholder drawings, like the rest of the park (docs/art-guide.md).
 */
export function Splash({ onPlay, onFreePlay }: SplashProps) {
  const { t } = useTranslation()
  return (
    <main className="app splash">
      <header className="splash-sign">
        <h1 className="splash-title">{t('splash.title')}</h1>
        <p className="splash-tagline">{t('splash.tagline')}</p>
      </header>
      <div className="splash-scene">
        <LandScene theme="fair" label={t('splash.scene')} />
        <span className="splash-visitor splash-visitor-left" aria-hidden="true">
          <VisitorBadge look={LOOKS[0]!} emote="love" walking />
        </span>
        <span className="splash-mascot">
          <Mascot mood="happy" size={96} />
        </span>
        <span className="splash-visitor splash-visitor-right" aria-hidden="true">
          <VisitorBadge look={LOOKS[3]!} emote="laugh" walking />
        </span>
      </div>
      <button type="button" className="chunky chunky-green chunky-wide splash-play" onClick={onPlay}>
        <PlayIcon />
        {t('splash.play')}
      </button>
      {onFreePlay && (
        <button type="button" className="chunky splash-free" onClick={onFreePlay}>
          {t('campaign.freePlay')}
        </button>
      )}
    </main>
  )
}
