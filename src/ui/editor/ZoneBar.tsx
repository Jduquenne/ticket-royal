import { useTranslation } from 'react-i18next'
import { REGION_STYLES } from '../board/palette'
import { Swatch } from './Swatch'

/** The brush that clears cells. */
export const ERASER = -1

interface ZoneBarProps {
  size: number
  zoneStyles: readonly number[]
  /** A zone number, or ERASER. */
  brush: number
  onBrush(brush: number): void
  onAddZone(): void
  onStyle(zone: number, style: number): void
  onDeleteZone(zone: number): void
}

/** The zones to paint with (and the eraser), then the color and pattern of the selected zone. */
export function ZoneBar({ size, zoneStyles, brush, onBrush, onAddZone, onStyle, onDeleteZone }: ZoneBarProps) {
  const { t } = useTranslation()
  // With the eraser, the style row stays in place (hidden) so the canvas does not jump.
  const selected = brush >= 0 ? brush : (zoneStyles.length > 0 ? 0 : null)

  return (
    <>
      <div className="zones" role="toolbar" aria-label={t('editor.brush')}>
        {zoneStyles.map((style, zone) => (
          <button
            key={zone}
            type="button"
            className="zone-button"
            aria-pressed={brush === zone}
            onClick={() => onBrush(zone)}
          >
            <Swatch style={style} />
            {t('editor.zone', { n: zone + 1 })}
          </button>
        ))}
        <button type="button" onClick={onAddZone} disabled={zoneStyles.length >= size}>
          {t('editor.newZone')}
        </button>
        <button type="button" className="zone-button" aria-pressed={brush === ERASER} onClick={() => onBrush(ERASER)}>
          {t('editor.eraser')}
        </button>
      </div>
      {selected !== null && (
        <div
          className="styles"
          role="radiogroup"
          aria-label={t('editor.style', { n: selected + 1 })}
          style={brush === ERASER ? { visibility: 'hidden' } : undefined}
        >
          <span>{t('editor.style', { n: selected + 1 })}</span>
          {REGION_STYLES.map((style, index) => (
            <button
              key={index}
              type="button"
              role="radio"
              aria-checked={zoneStyles[selected] === index}
              className="style-button"
              title={`${t(`colors.${style.name}`)} — ${t(`patterns.${style.pattern}`)}`}
              aria-label={`${t(`colors.${style.name}`)} — ${t(`patterns.${style.pattern}`)}`}
              onClick={() => onStyle(selected, index)}
            >
              <Swatch style={index} />
            </button>
          ))}
          <button type="button" onClick={() => onDeleteZone(selected)}>
            {t('editor.deleteZone')}
          </button>
        </div>
      )}
    </>
  )
}
