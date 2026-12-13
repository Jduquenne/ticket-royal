import { orthogonalNeighbours, type Level } from './level'

/** Region adjacency: neighbours[r] = regions sharing an edge with r. */
export function regionNeighbours(level: Level): Set<number>[] {
  const { size, regions } = level
  const neighbours = Array.from({ length: size }, () => new Set<number>())
  regions.forEach((r, cell) => {
    for (const nb of orthogonalNeighbours(size, cell)) {
      const other = regions[nb] as number
      if (other !== r) neighbours[r]!.add(other)
    }
  })
  return neighbours
}

/** Muted background styles (D-015) come right after the vivid ones: indexes styleCount..styleCount+5. */
export const BACKGROUND_STYLE_COUNT = 6

/**
 * Picks a style (color + pattern) index for each region.
 * Up to `styleCount` regions: one unique style each. Beyond: styles are reused, never by two
 * neighbouring regions (greedy coloring, most connected regions first, least used style first).
 * Region maps are planar, so 4 styles always suffice in theory; greedy with 12 never fails in practice,
 * and if it did the function throws rather than show two touching regions alike.
 * Styles chosen by the owner (`level.styles`, D-012) are kept as is; the other regions avoid them
 * when there are few regions, and avoid their neighbours' styles otherwise.
 * With `level.background === 'muted'` (D-015), the other regions take the muted styles
 * (styleCount..styleCount+5) and every region gets its own style (two far-apart regions alike read
 * as one region): once the six are used, vivid styles unused by the owner are the fallback
 * (6 + 12 styles always cover 16 regions).
 */
export function regionStyles(level: Level, styleCount = 12): number[] {
  const n = level.size
  const chosen = level.styles ?? []
  const style = new Array<number>(n).fill(-1)
  const used = new Array<number>(styleCount + BACKGROUND_STYLE_COUNT).fill(0)
  chosen.forEach((s, r) => {
    style[r] = s
    used[s]!++
  })
  const vivid = Array.from({ length: styleCount }, (_, s) => s)
  if (level.background !== 'muted' && n <= styleCount) {
    // One unique style per region: free styles in order.
    const free = vivid.filter((s) => !used[s])
    for (let r = chosen.length; r < n; r++) style[r] = free.shift() ?? r % styleCount
    return style
  }
  const neighbours = regionNeighbours(level)
  const order = Array.from({ length: n }, (_, r) => r)
    .filter((r) => r >= chosen.length)
    .sort((a, b) => neighbours[b]!.size - neighbours[a]!.size || a - b)
  const muted = Array.from({ length: BACKGROUND_STYLE_COUNT }, (_, i) => styleCount + i)
  const ownerStyles = new Set(chosen)
  const tiers = level.background === 'muted' ? [muted, vivid.filter((s) => !ownerStyles.has(s)), vivid] : [vivid]
  const distinct = level.background === 'muted'
  for (const r of order) {
    const taken = new Set(distinct ? style : [...neighbours[r]!].map((nb) => style[nb]))
    let best = -1
    for (const tier of tiers) {
      for (const s of tier) {
        if (taken.has(s)) continue
        if (best < 0 || (used[s] as number) < (used[best] as number)) best = s
      }
      if (best >= 0) break
    }
    if (best < 0) throw new Error('regionStyles: no free style')
    style[r] = best
    used[best]!++
  }
  return style
}
