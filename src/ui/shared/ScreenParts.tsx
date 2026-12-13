import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { CrowdMood } from '../park/Crowd'
import { BackIcon, GearIcon, PixelHeart, PixelStar } from '../park/icons'
import { Mascot } from '../park/Mascot'

/** Pieces shared by the park screens (D-025), laid out as in the mockup. */

interface TopBarProps {
  title: ReactNode
  onBack?: () => void
  backLabel?: string
  onSettings?: () => void
  /** Pills shown between the title and the gear. */
  children?: ReactNode
}

/** Round back button, title, then the gear that opens the settings. */
export function TopBar({ title, onBack, backLabel, onSettings, children }: TopBarProps) {
  const { t } = useTranslation()
  return (
    <header className="top-bar">
      {onBack ? (
        <button type="button" className="round" onClick={onBack} aria-label={backLabel ?? t('ui.back')}>
          <BackIcon />
        </button>
      ) : (
        <span className="round-spacer" />
      )}
      <h1 className="top-title">{title}</h1>
      {children}
      {onSettings ? (
        <button type="button" className="round" onClick={onSettings} aria-label={t('settings.title')}>
          <GearIcon />
        </button>
      ) : (
        <span className="round-spacer" />
      )}
    </header>
  )
}

/** The mascot and its speech bubble; the bubble pops again when its text changes. */
export function Guide({ mood, text, children }: { mood: CrowdMood; text: string; children?: ReactNode }) {
  return (
    <div className="guide">
      <Mascot mood={mood} size={64} />
      <div key={text} className="bubble" role="status">
        <p>{text}</p>
        {children}
      </div>
    </div>
  )
}

export function LivesPill({ lives, max }: { lives: number; max: number }) {
  const { t } = useTranslation()
  return (
    <div className="pill" role="img" aria-label={t('campaign.lives', { count: lives })}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={i < lives ? 'pill-icon' : 'pill-icon lost'}>
          <PixelHeart full={i < lives} size={24} />
        </span>
      ))}
    </div>
  )
}

export function StarsPill({ stars, max }: { stars: number; max: number }) {
  const { t } = useTranslation()
  return (
    <div className="pill" role="img" aria-label={t('ui.starsLabel', { count: stars })}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={i < stars ? 'pill-icon' : 'pill-icon lost'}>
          <PixelStar filled={i < stars} size={22} />
        </span>
      ))}
    </div>
  )
}
