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
 */
export function regionStyles(level: Level, styleCount = 12): number[] {
  const n = level.size
  if (n <= styleCount) return Array.from({ length: n }, (_, r) => r)
  const neighbours = regionNeighbours(level)
  const order = Array.from({ length: n }, (_, r) => r).sort((a, b) => neighbours[b]!.size - neighbours[a]!.size || a - b)
  const style = new Array<number>(n).fill(-1)
  const used = new Array<number>(styleCount).fill(0)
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
