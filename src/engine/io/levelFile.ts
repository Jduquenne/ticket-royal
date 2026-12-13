import { validateLevel, type Level, type LevelError } from '../core/level'
import { solve } from '../solve/solver'

/**
 * Level file format (D-007): the grid only, never the solution nor the seed (the seed would
 * regenerate the solution). Regions are written row by row so the file stays readable.
 *
 * { "format": "queens-level", "version": 2, "size": 8, "regions": [[0, 0, 1, ...], ...], "styles": [3, 7] }
 *
 * Version 2 adds the optional "styles": the owner's color+pattern (0..11) for regions 0, 1, …
 * (painted regions, D-012), and the optional "background": "muted" (D-015). Version 1 files
 * (neither) are still read.
 */
export const FORMAT = 'queens-level'
export const VERSION = 2
const READABLE_VERSIONS: readonly unknown[] = [1, 2]
/** Number of color+pattern styles (see ui/palette.ts). */
export const STYLE_COUNT = 12

export type LevelFileError =
  | 'invalid-json'
  | 'wrong-format'
  | 'unsupported-version'
  | LevelError
  | 'no-solution'
  | 'several-solutions'
  | 'too-hard'
  | 'bad-styles'

export type UniquenessError = 'no-solution' | 'several-solutions' | 'too-hard'

/** Node cap for checks on files: far above what generated 16×16 levels need. */
const NODE_CAP = 2_000_000

/** Proves the level has exactly one solution. */
export function checkUnique(level: Level): UniquenessError | null {
  const result = solve(level, { limit: 2, maxNodes: NODE_CAP })
  if (!result.complete) return 'too-hard'
  if (result.solutions.length === 0) return 'no-solution'
  if (result.solutions.length > 1) return 'several-solutions'
  return null
}

/** Serializes a level, after proving it is well-formed and unique. */
export function exportLevel(level: Level): { ok: true; text: string } | { ok: false; error: LevelFileError } {
  const error = validateLevel(level) ?? stylesError(level) ?? checkUnique(level)
  if (error) return { ok: false, error }
  const rows: string[] = []
  for (let row = 0; row < level.size; row++) {
    rows.push(`    [${level.regions.slice(row * level.size, (row + 1) * level.size).join(', ')}]`)
  }
  const text = `{
  "format": "${FORMAT}",
  "version": ${VERSION},
  "size": ${level.size},
  "regions": [
${rows.join(',\n')}
  ]${level.styles?.length ? `,\n  "styles": [${level.styles.join(', ')}]` : ''}${level.background ? `,\n  "background": "${level.background}"` : ''}
}
`
  return { ok: true, text }
}

/** Parses a level file and proves the level is well-formed and unique before it can be played. */
export function importLevel(text: string): { ok: true; level: Level } | { ok: false; error: LevelFileError } {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false, error: 'invalid-json' }
  }
  if (typeof data !== 'object' || data === null) return { ok: false, error: 'wrong-format' }
  const file = data as Record<string, unknown>
  if (file.format !== FORMAT) return { ok: false, error: 'wrong-format' }
  if (!READABLE_VERSIONS.includes(file.version)) return { ok: false, error: 'unsupported-version' }
  const size = file.size
  const rows = file.regions
  if (typeof size !== 'number' || !Array.isArray(rows) || !rows.every(Array.isArray)) {
    return { ok: false, error: 'wrong-format' }
  }
  if (rows.length !== size || !rows.every((row: unknown[]) => row.length === size)) {
    return { ok: false, error: 'wrong-cell-count' }
  }
  const regions = (rows as unknown[][]).flat()
  if (!regions.every((id) => typeof id === 'number')) return { ok: false, error: 'bad-region-id' }
  const styles = file.styles
  if (styles !== undefined && (!Array.isArray(styles) || !styles.every((s) => typeof s === 'number'))) {
    return { ok: false, error: 'bad-styles' }
  }
  if (file.background !== undefined && file.background !== 'muted') return { ok: false, error: 'wrong-format' }
  const level: Level = {
    size,
    regions: regions as number[],
    ...(styles?.length ? { styles } : {}),
    ...(file.background === 'muted' ? { background: 'muted' as const } : {}),
  }
  const error = validateLevel(level) ?? stylesError(level) ?? checkUnique(level)
  if (error) return { ok: false, error }
  return { ok: true, level }
}

function stylesError(level: Level): 'bad-styles' | null {
  const styles = level.styles ?? []
  if (styles.length > level.size) return 'bad-styles'
  return styles.every((s) => Number.isInteger(s) && s >= 0 && s < STYLE_COUNT) ? null : 'bad-styles'
}
