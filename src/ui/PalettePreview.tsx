import { useTranslation } from 'react-i18next'
import { CELL } from './Board'
import { Cross } from './Cross'
import { REGION_STYLES, patternId } from './palette'
import { PatternDefs } from './Patterns'
import { Queen } from './Queen'

/** The 12 color + pattern pairs side by side, with a cross and a queen on each, for a visual check. */
export function PalettePreview({ onClose }: { onClose(): void }) {
  const { t } = useTranslation()
  const w = CELL * 4
  return (
    <section className="palette">
      <header className="palette-header">
        <h2>{t('palette.title')}</h2>
        <button type="button" onClick={onClose}>
          {t('palette.close')}
        </button>
      </header>
      <p>{t('palette.help')}</p>
      <div className="palette-grid">
        {REGION_STYLES.map((style, index) => (
          <figure key={index} className="palette-item">
            <svg viewBox={`0 0 ${w} ${CELL * 2}`} role="img" aria-label={t(`patterns.${style.pattern}`)}>
              <PatternDefs />
              <rect x={0} y={0} width={w / 2} height={CELL * 2} fill={style.color} />
              <rect x={w / 2} y={0} width={w / 2} height={CELL * 2} fill={style.color} />
              <rect x={w / 2} y={0} width={w / 2} height={CELL * 2} fill={`url(#${patternId(index)})`} />
              <path d={`M${w / 2},0 V${CELL * 2}`} stroke="#161616" strokeWidth={2} />
              <Cross x={CELL * 2} y={0} />
              <Queen x={CELL * 3} y={0} />
              <Cross x={0} y={CELL} />
              <Queen x={CELL} y={CELL} />
            </svg>
            <figcaption>
              {index + 1}. {t(`colors.${style.name}`)} — {t(`patterns.${style.pattern}`)}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}
