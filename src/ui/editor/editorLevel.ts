import type { Level } from '../../engine/core/level'
import type { Pattern } from '../../engine/generate/pattern'

export interface CompactPattern {
  pattern: Pattern
  /** Style of each zone of the pattern, in the pattern's numbering. */
  styles: number[]
}

/** The pattern as the generator sees it: zones without cells dropped, ids renumbered in order. */
export function compactPattern(size: number, cells: readonly number[], zoneStyles: readonly number[]): CompactPattern {
  const used = zoneStyles.map((_, zone) => zone).filter((zone) => cells.includes(zone))
  const newId = new Map(used.map((zone, id) => [zone, id]))
  const pattern: Pattern = { size, cells: cells.map((zone) => (zone < 0 ? -1 : (newId.get(zone) as number))) }
  return { pattern, styles: used.map((zone) => zoneStyles[zone] as number) }
}

/** The styles of the zones that have cells, once zone `zone` takes style `style`. */
export function usedStyles(cells: readonly number[], zoneStyles: readonly number[], zone: number, style: number): number[] {
  return zoneStyles.map((s, z) => (z === zone ? style : s)).filter((_, z) => cells.includes(z))
}

/** Drops empty look fields, so a level without chosen colors or muted background stays minimal. */
export function withLook(level: Level): Level {
  const { styles, background, ...rest } = level
  return { ...rest, ...(styles?.length ? { styles } : {}), ...(background ? { background } : {}) }
}
