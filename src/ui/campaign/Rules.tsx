import { useTranslation } from 'react-i18next'

/** The rules of the campaign, shown once at the start and again from the settings. */
export function Rules({ onClose }: { onClose(): void }) {
  const { t } = useTranslation()
  const items = ['goal', 'touch', 'gestures', 'logic', 'paliers', 'lives', 'hints', 'stars', 'frame'] as const
  return (
    <section className="rules">
      <ul>
        {items.map((item) => (
          <li key={item}>{t(`campaign.rules.${item}`)}</li>
        ))}
      </ul>
      <button type="button" className="primary" onClick={onClose}>
        {t('campaign.rules.close')}
      </button>
    </section>
  )
}
