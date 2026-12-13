import { useTranslation } from 'react-i18next'
import { landLook, LAND_LOOKS } from '../park/lands'

/** Name of Land `land`: its theme's name, with a number after the fifth Land. */
export function useLandName(): (land: number) => string {
  const { t } = useTranslation()
  return (land) => {
    const name = t(`campaign.lands.names.${landLook(land).theme}`)
    return land <= LAND_LOOKS.length ? name : t('campaign.lands.again', { name, round: Math.ceil(land / LAND_LOOKS.length) })
  }
}
