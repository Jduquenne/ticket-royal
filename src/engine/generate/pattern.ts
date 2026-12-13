import { MAX_SIZE, MIN_SIZE, isRegionConnected, orthogonalNeighbours } from '../core/level'
import type { Rng } from '../core/prng'
import type { Solution } from '../solve/solver'

/**
 * Regions painted by the owner (D-012): `cells[row * size + col]` is a painted region id
 * in 0..count-1, or -1 for a free cell that the generator fills.
 */
export interface Pattern {
  readonly size: number
  readonly cells: readonly number[]
}

export type PatternError =
  | 'size-out-of-range'
  | 'wrong-cell-count'
  | 'bad-region-id'
  | 'missing-region'
  | 'too-many-regions'
  | 'disconnected-region'
  | 'free-cells-without-room'

/** Number of painted regions. */
export function paintedCount(pattern: Pattern): number {
  return Math.max(-1, ...pattern.cells) + 1
}

/** Checks a drawing before generation. Returns null when the generator can try it. */
export function validatePattern(pattern: Pattern): PatternError | null {
  const { size, cells } = pattern
  if (!Number.isInteger(size) || size < MIN_SIZE || size > MAX_SIZE) return 'size-out-of-range'
  if (cells.length !== size * size) return 'wrong-cell-count'
  if (cells.some((id) => !Number.isInteger(id) || id < -1)) return 'bad-region-id'
  const count = paintedCount(pattern)
  if (count > size) return 'too-many-regions'
  for (let id = 0; id < count; id++) {
    if (!cells.includes(id)) return 'missing-region'
    if (!isRegionConnected({ size, regions: cells }, id)) return 'disconnected-region'
  }
  // Each group of free cells needs a free region, and each free region its own queen.
  if (freeGroups(pattern).count > size - count) return 'free-cells-without-room'
  return null
}

/**
 * Groups of free cells connected through free cells only. Free regions cannot cross painted
 * cells, so each group needs at least one queen of its own (an enclosed pocket, like the hole
 * of a "6", included). Returns the group of each free cell (-1 for painted) and the group count.
 */
export function freeGroups(pattern: Pattern): { group: number[]; count: number } {
  const { size, cells } = pattern
  const group = new Array<number>(size * size).fill(-1)
  let count = 0
  cells.forEach((id, start) => {
    if (id !== -1 || group[start] !== -1) return
    group[start] = count
    const stack = [start]
    while (stack.length > 0) {
      const cell = stack.pop() as number
      for (const nb of orthogonalNeighbours(size, cell)) {
        if (cells[nb] === -1 && group[nb] === -1) {
          group[nb] = count
          stack.push(nb)
        }
      }
    }
    count++
  })
  return { group, count }
}

/**
 * A random valid queen placement with exactly one queen in each painted region and at least one
 * in each free group (see freeGroups), by randomized backtracking. Null if none was found within
 * `maxNodes`.
 */
export function randomPatternSolution(pattern: Pattern, rng: Rng, maxNodes = 200_000): Solution | null {
  const { size, cells } = pattern
  const painted = paintedCount(pattern)
  const { group, count: groups } = freeGroups(pattern)
  // Units that must get a queen: painted regions (exactly one), then free groups (at least one).
  const unitOf = cells.map((id, cell) => (id >= 0 ? id : painted + (group[cell] as number)))
  const units = painted + groups
  // Cells of each unit, to check that a unit still without a queen can get one.
  const unitCells: number[][] = Array.from({ length: units }, () => [])
  unitOf.forEach((unit, cell) => unitCells[unit]!.push(cell))
  const cols = new Array<number>(size).fill(-1)
  const usedCol = new Uint8Array(size)
  const queensIn = new Uint8Array(units)
  const order = Array.from({ length: size }, (_, i) => i)
  let nodes = 0

  const place = (row: number): boolean => {
    if (row === size) return true
    let missingPainted = 0
    let missingGroups = 0
    for (let unit = 0; unit < units; unit++) {
      if (queensIn[unit]) continue
      // Dead end if none of its cells is on a row still to fill, in a column still free.
      if (!unitCells[unit]!.some((cell) => cell >= row * size && !usedCol[cell % size])) return false
      if (unit < painted) missingPainted++
      else missingGroups++
    }
    // Queens left for free cells; when they are just enough for the empty groups, each must
    // open a new group.
    const freeLeft = size - row - missingPainted
    if (freeLeft < missingGroups) return false
    for (const col of rng.shuffle([...order])) {
      if (nodes > maxNodes) return false
      if (usedCol[col]) continue
      if (row > 0 && Math.abs((cols[row - 1] as number) - col) <= 1) continue
      const unit = unitOf[row * size + col] as number
      if (unit < painted ? queensIn[unit] : freeLeft === 0 || (queensIn[unit] && freeLeft === missingGroups)) continue
      nodes++
      cols[row] = col
      usedCol[col] = 1
      queensIn[unit] = (queensIn[unit] as number) + 1
      if (place(row + 1)) return true
      usedCol[col] = 0
      queensIn[unit] = (queensIn[unit] as number) - 1
    }
    return false
  }
  return place(0) ? cols : null
}
