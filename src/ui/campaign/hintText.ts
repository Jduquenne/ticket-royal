import type { TFunction } from 'i18next'
import type { Hint, UnitRef } from '../../engine/play/hint'

/** "1, 3 et 5". */
function list(items: (string | number)[], and: string): string {
  return items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} ${and} ${items[items.length - 1]}`
}

function one(t: TFunction, unit: UnitRef): string {
  return unit.type === 'region' ? t('hint.region') : t(`hint.${unit.type}`, { n: unit.index + 1 })
}

function many(t: TFunction, units: UnitRef[], within: boolean): string {
  const type = units[0]!.type
  if (type === 'region') return t(within ? 'hint.regionsWithin' : 'hint.regions', { count: units.length })
  const numbers = units.map((u) => u.index + 1).sort((a, b) => a - b)
  return t(type === 'row' ? 'hint.rows' : 'hint.cols', { list: list(numbers, t('hint.and')) })
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** The sentence explaining a hint (D-018). */
export function hintText(t: TFunction, hint: Hint): string {
  switch (hint.kind) {
    case 'wrongCross':
      return t('hint.wrongCross')
    case 'single':
      return t('hint.single', { unit: one(t, hint.unit) })
    case 'confined':
      return hint.within.type === 'region'
        ? t('hint.confinedInRegion', { unit: one(t, hint.unit) })
        : t('hint.confined', { unit: one(t, hint.unit), within: one(t, hint.within) })
    case 'emptiesUnit':
      return t('hint.emptiesUnit', { unit: one(t, hint.unit) })
    case 'group':
      return capital(
        t('hint.group', { units: many(t, hint.units, false), within: many(t, hint.within, true), count: hint.units.length }),
      )
    case 'contradiction':
      return t('hint.contradiction')
    case 'reveal':
      return t('hint.reveal', { unit: one(t, hint.unit) })
  }
}
