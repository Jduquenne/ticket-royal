import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { CrowdMood } from '../park/Crowd'
import { BackIcon, GearIcon, PixelHeart, PixelStar } from '../park/icons'
import { Mascot } from '../park/Mascot'

/** Pieces shared by the park screens (D-025), laid out as in the mockup. */

interface TopBarProps {
  title: ReactNode
  /** Small line under the title: level facts, timer. */
  subtitle?: ReactNode
  onBack?: () => void
  backLabel?: string
  onSettings?: () => void
  /** Next to the back button (a level: the hearts). */
  start?: ReactNode
  /** Next to the gear (a level: the stars; the Land select: total stars). */
  end?: ReactNode
}

/**
 * One row: back button, what belongs to the left, the title, what belongs to the right, the gear.
 * On a level the hearts and stars sit in it, so the board gets their row (D-027). The two sides
 * get the same width, so the title is centered on the column whatever they hold.
 */
export function TopBar({ title, subtitle, onBack, backLabel, onSettings, start, end }: TopBarProps) {
  const { t } = useTranslation()
  return (
    <header className="top-bar">
      <div className="top-side">
        {onBack ? (
          <button type="button" className="round" onClick={onBack} aria-label={backLabel ?? t('ui.back')}>
            <BackIcon />
          </button>
        ) : (
          <span className="round-spacer" />
        )}
        {start}
      </div>
      <div className="top-heading">
        <h1 className="top-title">{title}</h1>
        {subtitle && <p className="top-subtitle num">{subtitle}</p>}
      </div>
      <div className="top-side top-side-end">
        {end}
        {onSettings ? (
          <button type="button" className="round" onClick={onSettings} aria-label={t('settings.title')}>
            <GearIcon />
          </button>
        ) : (
          <span className="round-spacer" />
        )}
      </div>
    </header>
  )
}

/**
 * The mascot speaks only when it has something useful to say (D-027): a hint, a tip, a mistake.
 * Drawn over the bottom of the play area, so it never takes room from the board nor moves it.
 * The bubble pops again when its text changes.
 */
export function Guide({ mood, text, children }: { mood: CrowdMood; text: string | null; children?: ReactNode }) {
  return (
    <div className="guide-slot">
      {text && (
        <div className="guide">
          <Mascot mood={mood} size={44} />
          <div key={text} className="bubble" role="status">
            <p>{text}</p>
            {children}
          </div>
        </div>
      )}
    </div>
  )
}

export function LivesPill({ lives, max }: { lives: number; max: number }) {
  const { t } = useTranslation()
  return (
    <div className="pill pill-compact" role="img" aria-label={t('campaign.lives', { count: lives })}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={i < lives ? 'pill-icon' : 'pill-icon lost'}>
          <PixelHeart full={i < lives} size={18} />
        </span>
      ))}
    </div>
  )
}

export function StarsPill({ stars, max }: { stars: number; max: number }) {
  const { t } = useTranslation()
  return (
    <div className="pill pill-compact" role="img" aria-label={t('ui.starsLabel', { count: stars })}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={i < stars ? 'pill-icon' : 'pill-icon lost'}>
          <PixelStar filled={i < stars} size={17} />
        </span>
      ))}
    </div>
  )
}
