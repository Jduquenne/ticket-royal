import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MIN_SHAPE_SIZE, SHAPES, digitsTemplate, shapeTemplate, type Template } from '../../engine/generate/templates'

interface TemplateBarProps {
  size: number
  /** A ready-made drawing was chosen: shape or digits that fit the board. */
  onApply(template: Template): void
}

/** Ready-made drawings: shapes, and digits typed by the player. */
export function TemplateBar({ size, onApply }: TemplateBarProps) {
  const { t } = useTranslation()
  const [digits, setDigits] = useState('')
  const [digitsError, setDigitsError] = useState(false)

  const writeDigits = () => {
    const template = digitsTemplate(size, digits)
    setDigitsError(!template)
    if (template) onApply(template)
  }

  return (
    <>
      <div className="zones" role="toolbar" aria-label={t('editor.templates.title')}>
        <span>{t('editor.templates.title')}</span>
        {SHAPES.map((shape) => (
          <button
            key={shape}
            type="button"
            disabled={size < MIN_SHAPE_SIZE[shape]}
            title={size < MIN_SHAPE_SIZE[shape] ? t('editor.templates.tooSmall', { n: MIN_SHAPE_SIZE[shape] }) : undefined}
            onClick={() => {
              const template = shapeTemplate(size, shape)
              if (template) onApply(template)
            }}
          >
            {t(`editor.templates.${shape}`)}
          </button>
        ))}
        <form
          className="zones"
          onSubmit={(event) => {
            event.preventDefault()
            writeDigits()
          }}
        >
          <input
            className="digits"
            value={digits}
            inputMode="numeric"
            placeholder={t('editor.templates.digitsPlaceholder')}
            aria-label={t('editor.templates.digitsLabel')}
            onChange={(e) => {
              setDigits(e.target.value)
              setDigitsError(false)
            }}
          />
          <button type="submit">{t('editor.templates.write')}</button>
        </form>
      </div>
      {digitsError && (
        <p className="status error" role="alert">
          {t('editor.templates.digitsDontFit', { size })}
        </p>
      )}
    </>
  )
}
