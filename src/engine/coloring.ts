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

/**
 * Picks a style (color + pattern) index in 0..styleCount-1 for each region.
 * Up to `styleCount` regions: one unique style each. Beyond: styles are reused, never by two
 * neighbouring regions (greedy coloring, most connected regions first, least used style first).
 * Region maps are planar, so 4 styles always suffice in theory; greedy with 12 never fails in practice,
 * and if it did the function throws rather than show two touching regions alike.
 * Styles chosen by the owner (`level.styles`, D-012) are kept as is; the other regions avoid them
 * when there are few regions, and avoid their neighbours' styles otherwise.
 */
export function regionStyles(level: Level, styleCount = 12): number[] {
  const n = level.size
  const chosen = level.styles ?? []
  const style = new Array<number>(n).fill(-1)
  const used = new Array<number>(styleCount).fill(0)
  chosen.forEach((s, r) => {
    style[r] = s
    used[s]!++
  })
  if (n <= styleCount) {
    // One unique style per region: free styles in order.
    const free = Array.from({ length: styleCount }, (_, s) => s).filter((s) => !used[s])
    for (let r = chosen.length; r < n; r++) style[r] = free.shift() ?? r % styleCount
    return style
  }
  const neighbours = regionNeighbours(level)
  const order = Array.from({ length: n }, (_, r) => r)
    .filter((r) => r >= chosen.length)
    .sort((a, b) => neighbours[b]!.size - neighbours[a]!.size || a - b)
  for (const r of order) {
    const taken = new Set([...neighbours[r]!].map((nb) => style[nb]))
    let best = -1
    for (let s = 0; s < styleCount; s++) {
      if (taken.has(s)) continue
      if (best < 0 || (used[s] as number) < (used[best] as number)) best = s
    }
    if (best < 0) throw new Error('regionStyles: no free style')
    style[r] = best
    used[best]!++
  }
  return style
}
