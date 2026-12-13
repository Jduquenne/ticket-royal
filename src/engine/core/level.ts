/** A puzzle: an N×N grid split into N regions. `regions[row * size + col]` is a region id in 0..size-1. */
export interface Level {
  readonly size: number
  readonly regions: readonly number[]
  /**
   * Color+pattern chosen by the owner for regions 0..styles.length-1 (painted regions, D-012),
   * as indexes into the 12 styles. Other regions are colored automatically.
   */
  readonly styles?: readonly number[]
  /** 'muted': regions without a chosen style use pale background styles (D-015). */
  readonly background?: 'muted'
}

export const MIN_SIZE = 4
export const MAX_SIZE = 16

export type LevelError =
  | 'size-out-of-range'
  | 'wrong-cell-count'
  | 'bad-region-id'
  | 'missing-region'
  | 'disconnected-region'

/** Checks the structure of a level (not its solution count). Returns null when the level is well-formed. */
export function validateLevel(level: Level): LevelError | null {
  const { size, regions } = level
  if (!Number.isInteger(size) || size < MIN_SIZE || size > MAX_SIZE) return 'size-out-of-range'
  if (regions.length !== size * size) return 'wrong-cell-count'
  const seen = new Array<boolean>(size).fill(false)
  for (const id of regions) {
    if (!Number.isInteger(id) || id < 0 || id >= size) return 'bad-region-id'
    seen[id] = true
  }
  if (seen.includes(false)) return 'missing-region'
  for (let id = 0; id < size; id++) {
    if (!isRegionConnected(level, id)) return 'disconnected-region'
  }
  return null
}

/** Orthogonal neighbours of a cell. */
export function orthogonalNeighbours(size: number, cell: number): number[] {
  const row = Math.floor(cell / size)
  const col = cell % size
  const out: number[] = []
  if (row > 0) out.push(cell - size)
  if (row < size - 1) out.push(cell + size)
  if (col > 0) out.push(cell - 1)
  if (col < size - 1) out.push(cell + 1)
  return out
}

/** The (up to 8) cells touching a cell, diagonals included. */
export function touchingCells(size: number, cell: number): number[] {
  const row = Math.floor(cell / size)
  const col = cell % size
  const out: number[] = []
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue
      const r = row + dr
      const c = col + dc
      if (r >= 0 && r < size && c >= 0 && c < size) out.push(r * size + c)
    }
  }
  return out
}

export function isRegionConnected(level: Level, id: number): boolean {
  const { size, regions } = level
  const start = regions.indexOf(id)
  if (start < 0) return false
  let total = 0
  for (const r of regions) if (r === id) total++
  const visited = new Uint8Array(size * size)
  const stack = [start]
  visited[start] = 1
  let reached = 0
  while (stack.length > 0) {
    const cell = stack.pop() as number
    reached++
    for (const next of orthogonalNeighbours(size, cell)) {
      if (!visited[next] && regions[next] === id) {
        visited[next] = 1
        stack.push(next)
      }
    }
  }
  return reached === total
}
