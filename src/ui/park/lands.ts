/**
 * Look of each Land (D-023): card and panel colors. Names are in the i18n strings
 * (campaign.lands.names). Lands after the fifth reuse these looks in the same order.
 */

export type LandTheme = 'fair' | 'mine' | 'ghost' | 'space' | 'water'

export interface LandLook {
  theme: LandTheme
  /** Background, darker shade (borders, name tag), bright accent (progress, awning). */
  bg: string
  dark: string
  accent: string
}

export const LAND_LOOKS: readonly LandLook[] = [
  { theme: 'fair', bg: '#ffd6e0', dark: '#c2456a', accent: '#ff7fa8' },
  { theme: 'mine', bg: '#f6d9a8', dark: '#9a5a2a', accent: '#e8862a' },
  { theme: 'ghost', bg: '#d9cdf0', dark: '#5a3a8a', accent: '#8a6fd6' },
  { theme: 'space', bg: '#cdd6f6', dark: '#2b3a7a', accent: '#5a7ae0' },
  { theme: 'water', bg: '#c8ecf8', dark: '#1f7aa0', accent: '#3fb0e0' },
]

/** Look of Land `land` (from 1). */
export const landLook = (land: number): LandLook => LAND_LOOKS[(land - 1) % LAND_LOOKS.length]!
