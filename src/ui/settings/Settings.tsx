import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { BoardView } from '../board/Board'
import { TopBar } from '../shared/ScreenParts'
import { FullscreenButton } from './FullscreenButton'
import type { Prefs } from './usePrefs'

type Toggle = 'colorblind' | 'autoCross' | 'timer'
const TOGGLES: readonly Toggle[] = ['colorblind', 'autoCross', 'timer']
const VIEWS: readonly BoardView[] = ['flat', 'iso']

interface SettingsProps {
  prefs: Prefs
  onChange(change: Partial<Prefs>): void
  onClose(): void
  /** Extra buttons of the screen that opened the settings (rules, tools). */
  children?: ReactNode
}

/**
 * Settings screen (D-025), drawn over the screen that opened it so a level in progress stays as it
 * is: board view with a small picture of each, then switches.
 */
export function Settings({ prefs, onChange, onClose, children }: SettingsProps) {
  const { t } = useTranslation()
  return (
    <div className="overlay settings">
      <TopBar title={t('settings.title')} onBack={onClose} />
      <section className="card">
        <h2 className="card-label">{t('settings.board')}</h2>
        <div className="segment" role="radiogroup" aria-label={t('settings.board')}>
          {VIEWS.map((view) => (
            <button
              key={view}
              type="button"
              role="radio"
              aria-checked={prefs.view === view}
              className={prefs.view === view ? 'seg seg-on' : 'seg'}
              onClick={() => onChange({ view })}
            >
              <ViewPreview iso={view === 'iso'} />
              <span>{t(`settings.views.${view}`)}</span>
            </button>
          ))}
        </div>
        <FullscreenButton />
      </section>
      <section className="card switch-list">
        {TOGGLES.map((key) => (
          <label key={key} className="switch-row">
            <span>{t(`settings.${key}`)}</span>
            <input type="checkbox" className="switch" checked={prefs[key]} onChange={(e) => onChange({ [key]: e.target.checked })} />
          </label>
        ))}
      </section>
      {children && <section className="card settings-more">{children}</section>}
    </div>
  )
}

/** Tiny picture of each board view. */
function ViewPreview({ iso }: { iso: boolean }) {
  const colors = ['#8fcf5f', '#f0d593', '#e3876a', '#b3c4d6']
  const ink = '#4a2e1a'
  return (
    <svg width={64} height={44} viewBox="0 0 64 44" aria-hidden="true">
      {iso ? (
        <g>
          <polygon points="32,40 60,26 60,30 32,44 4,30 4,26" fill="#8a5a33" />
          {colors.map((c, i) => {
            const r = Math.floor(i / 2)
            const col = i % 2
            const x = 32 + (col - r) * 14
            const y = 12 + (col + r) * 7
            return <polygon key={c} points={`${x},${y} ${x + 14},${y + 7} ${x},${y + 14} ${x - 14},${y + 7}`} fill={c} stroke={ink} strokeWidth={1} />
          })}
          <polygon points="32,10 38,14 32,4" fill="#e8453c" stroke={ink} strokeWidth={1} />
        </g>
      ) : (
        <g>
          {colors.map((c, i) => (
            <rect key={c} x={14 + (i % 2) * 18} y={4 + Math.floor(i / 2) * 18} width={18} height={18} fill={c} stroke={ink} strokeWidth={1} />
          ))}
          <circle cx={23} cy={13} r={6.5} fill="#e8453c" stroke={ink} strokeWidth={1.2} />
          <path d="M23,13 L23,6.5 M23,13 L29.5,13 M23,13 L23,19.5 M23,13 L16.5,13" stroke="#fff7ea" strokeWidth={2} />
          <circle cx={23} cy={13} r={1.6} fill="#ffc93c" />
        </g>
      )}
    </svg>
  )
}
