import { PALIER_LENGTH } from './levels'

/** Levels per Land (D-023): 5 paliers of 10. */
export const LAND_LENGTH = 5 * PALIER_LENGTH

/** The Land (from 1) of level `number`. */
export const landOf = (number: number): number => Math.floor((number - 1) / LAND_LENGTH) + 1

/** First level of Land `land`. */
export const landFirst = (land: number): number => (land - 1) * LAND_LENGTH + 1

/** Stars won in Land `land` (from 1). */
export function landStars(stars: readonly number[], land: number): number {
  return stars.slice((land - 1) * LAND_LENGTH, land * LAND_LENGTH).reduce((a, b) => a + b, 0)
}
