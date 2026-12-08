/**
 * The 12 region styles. Colors vary in lightness as well as hue (light / mid / dark mixed),
 * so neighbours differ even without hue perception. `ink` is the pattern stroke: dark on
 * light colors, light on dark colors. Patterns are only drawn in colorblind mode.
 */
export interface RegionStyle {
  /** Key of the color name in the i18n strings (colors.*). */
  name: ColorName
  color: string
  ink: string
  pattern: PatternKind
}

export type PatternKind =
  | 'diagonalUp'
  | 'diagonalDown'
  | 'horizontal'
  | 'vertical'
  | 'dots'
  | 'rings'
  | 'grid'
  | 'checker'
  | 'waves'
  | 'zigzag'
  | 'triangles'
  | 'bricks'

export type ColorName =
  | 'amber'
  | 'blue'
  | 'paleYellow'
  | 'purple'
  | 'mint'
  | 'red'
  | 'sky'
  | 'green'
  | 'pink'
  | 'brown'
  | 'lightGrey'
  | 'teal'
  | 'mutedGrey'
  | 'mutedCream'
  | 'mutedBlue'
  | 'mutedGreen'
  | 'mutedPink'
  | 'mutedLilac'

export const patternId = (style: number) => `region-pattern-${style}`

const DARK_INK = 'rgba(0, 0, 0, 0.38)'
const LIGHT_INK = 'rgba(255, 255, 255, 0.5)'

export const REGION_STYLES: readonly RegionStyle[] = [
  { name: 'amber', color: '#e8a33d', ink: DARK_INK, pattern: 'diagonalUp' }, // amber, mid-light
  { name: 'blue', color: '#3f6fa8', ink: LIGHT_INK, pattern: 'dots' }, // blue, dark
  { name: 'paleYellow', color: '#f3e7a0', ink: DARK_INK, pattern: 'vertical' }, // pale yellow, very light
  { name: 'purple', color: '#74489a', ink: LIGHT_INK, pattern: 'horizontal' }, // purple, dark
  { name: 'mint', color: '#9fd4a6', ink: DARK_INK, pattern: 'rings' }, // mint, light
  { name: 'red', color: '#c4474b', ink: LIGHT_INK, pattern: 'diagonalDown' }, // red, mid-dark
  { name: 'sky', color: '#acd0f0', ink: DARK_INK, pattern: 'checker' }, // sky, light
  { name: 'green', color: '#4f8034', ink: LIGHT_INK, pattern: 'waves' }, // green, mid-dark
  { name: 'pink', color: '#f5bccb', ink: DARK_INK, pattern: 'grid' }, // pink, light
  { name: 'brown', color: '#80603a', ink: LIGHT_INK, pattern: 'zigzag' }, // brown, dark
  { name: 'lightGrey', color: '#d8d8d8', ink: DARK_INK, pattern: 'triangles' }, // light grey, light
  { name: 'teal', color: '#2b8a8a', ink: LIGHT_INK, pattern: 'bricks' }, // teal, dark
]

const MUTED_INK = 'rgba(0, 0, 0, 0.22)'

/**
 * Muted background styles (D-015): pale tints for the regions around an owner's drawing, so the
 * drawing stands out. Same order as the engine's indexes 12..17. Neighbours never share one; in
 * colorblind mode their patterns tell them apart.
 */
export const BACKGROUND_STYLES: readonly RegionStyle[] = [
  { name: 'mutedGrey', color: '#e6e6e6', ink: MUTED_INK, pattern: 'dots' },
  { name: 'mutedCream', color: '#f4ecd6', ink: MUTED_INK, pattern: 'diagonalUp' },
  { name: 'mutedBlue', color: '#dfe9f4', ink: MUTED_INK, pattern: 'horizontal' },
  { name: 'mutedGreen', color: '#e2efdd', ink: MUTED_INK, pattern: 'grid' },
  { name: 'mutedPink', color: '#f5e3e8', ink: MUTED_INK, pattern: 'rings' },
  { name: 'mutedLilac', color: '#e9e2f3', ink: MUTED_INK, pattern: 'vertical' },
]

/** Every style by engine index: the 12 vivid ones, then the 6 muted ones. */
export const ALL_STYLES: readonly RegionStyle[] = [...REGION_STYLES, ...BACKGROUND_STYLES]
