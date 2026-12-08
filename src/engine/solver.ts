import { touchingCells, type Level } from './level'

/** A solution: `solution[row]` is the column of the queen in that row. */
export type Solution = number[]

export interface SolveOptions {
  /** Stop after this many solutions. 2 is enough to prove (non-)uniqueness. Default 2. */
  limit?: number
  /** Give up after this many search nodes (result `complete: false`). Default: no cap. */
  maxNodes?: number
}

export interface SolveResult {
  /** Solutions found, at most `limit`. */
  solutions: Solution[]
  /** True when the search finished (or hit `limit`); false when `maxNodes` stopped it. */
  complete: boolean
  /** Search nodes visited (one per queen placement tried). */
  nodes: number
}

/**
 * Backtracking solver with constraint propagation.
 *
 * State: which cells can still hold a queen. Units are the N rows, N columns and N regions;
 * each must receive exactly one queen. Placing a queen removes every cell of its row, column,
 * region and the 8 touching cells ("attacked" cells; the relation is symmetric).
 *
 * Propagation, run to a fixpoint after every change: for each open unit U, a cell outside U
 * that attacks every remaining candidate of U cannot hold a queen (it would leave U empty).
 * This one rule covers the classic deductions ("this region lies in one row, so the rest of
 * the row is empty"). Bitsets make it cheap.
 *
 * Search: branch on the open unit with the fewest candidates.
 */
export function solve(level: Level, options: SolveOptions = {}): SolveResult {
  const limit = options.limit ?? 2
  const maxNodes = options.maxNodes ?? Number.POSITIVE_INFINITY
  const n = level.size
  const cellCount = n * n
  const unitCount = 3 * n
  const words = Math.ceil(cellCount / 32)

  // Static tables.
  const unitOf = new Int32Array(cellCount * 3) // [row unit, col unit, region unit] per cell
  const unitCellsList: number[][] = Array.from({ length: unitCount }, () => [])
  for (let cell = 0; cell < cellCount; cell++) {
    const row = Math.floor(cell / n)
    const col = cell % n
    const region = level.regions[cell] as number
    unitOf[cell * 3] = row
    unitOf[cell * 3 + 1] = n + col
    unitOf[cell * 3 + 2] = 2 * n + region
    unitCellsList[row]!.push(cell)
    unitCellsList[n + col]!.push(cell)
    unitCellsList[2 * n + region]!.push(cell)
  }
  const unitCells = unitCellsList.map((cells) => Int32Array.from(cells))
  // Bitsets: attacks[cell] = cells attacked by a queen on `cell` (itself included);
  // outside[unit] = complement of the unit's cells.
  const attacks = new Uint32Array(cellCount * words)
  const setBit = (bits: Uint32Array, base: number, cell: number) => {
    bits[base + (cell >>> 5)]! |= 1 << (cell & 31)
  }
  for (let cell = 0; cell < cellCount; cell++) {
    const base = cell * words
    for (let k = 0; k < 3; k++) {
      for (const other of unitCells[unitOf[cell * 3 + k] as number] as Int32Array) setBit(attacks, base, other)
    }
    for (const other of touchingCells(n, cell)) setBit(attacks, base, other)
  }
  const outside = new Uint32Array(unitCount * words)
  for (let u = 0; u < unitCount; u++) {
    const base = u * words
    for (let w = 0; w < words; w++) outside[base + w] = 0xffffffff
    for (const cell of unitCells[u] as Int32Array) outside[base + (cell >>> 5)]! &= ~(1 << (cell & 31))
  }

  // Dynamic state.
  const available = new Uint8Array(cellCount).fill(1)
  const availBits = new Uint32Array(words)
  for (let cell = 0; cell < cellCount; cell++) setBit(availBits, 0, cell)
  const count = new Int32Array(unitCount)
  for (let u = 0; u < unitCount; u++) count[u] = (unitCells[u] as Int32Array).length
  const done = new Uint8Array(unitCount)
  const trail = new Int32Array(cellCount) // removed cells, undone on backtrack
  let trailTop = 0
  const queenCol = new Int32Array(n)
  const scratch = new Uint32Array(words)

  const solutions: Solution[] = []
  let nodes = 0
  let aborted = false

  const remove = (cell: number) => {
    if (!available[cell]) return
    available[cell] = 0
    availBits[cell >>> 5]! &= ~(1 << (cell & 31))
    count[unitOf[cell * 3] as number]!--
    count[unitOf[cell * 3 + 1] as number]!--
    count[unitOf[cell * 3 + 2] as number]!--
    trail[trailTop++] = cell
  }
  const undoTo = (mark: number) => {
    while (trailTop > mark) {
      const cell = trail[--trailTop] as number
      available[cell] = 1
      availBits[cell >>> 5]! |= 1 << (cell & 31)
      count[unitOf[cell * 3] as number]!++
      count[unitOf[cell * 3 + 1] as number]!++
      count[unitOf[cell * 3 + 2] as number]!++
    }
  }

  /** Applies the elimination rule until nothing changes. False on contradiction (an empty open unit). */
  const propagate = (): boolean => {
    let changed = true
    while (changed) {
      changed = false
      for (let u = 0; u < unitCount; u++) {
        if (done[u]) continue
        if (count[u] === 0) return false
        // scratch = available cells outside u that attack every candidate of u.
        const outBase = u * words
        let any = 0
        for (let w = 0; w < words; w++) {
          const v = (availBits[w] as number) & (outside[outBase + w] as number)
          scratch[w] = v
          any |= v
        }
        const cells = unitCells[u] as Int32Array
        for (let i = 0; i < cells.length && any !== 0; i++) {
          const cell = cells[i] as number
          if (!available[cell]) continue
          const base = cell * words
          any = 0
          for (let w = 0; w < words; w++) {
            const v = (scratch[w] as number) & (attacks[base + w] as number)
            scratch[w] = v
            any |= v
          }
        }
        if (any === 0) continue
        for (let w = 0; w < words; w++) {
          let bits = scratch[w] as number
          while (bits !== 0) {
            const low = bits & -bits
            bits ^= low
            remove((w << 5) | (31 - Math.clz32(low)))
          }
        }
        changed = true
      }
    }
    return true
  }

  const search = (placed: number): boolean => {
    if (placed === n) {
      solutions.push(Array.from(queenCol))
      return solutions.length >= limit
    }
    // Most constrained open unit.
    let best = -1
    let bestCount = Number.POSITIVE_INFINITY
    for (let u = 0; u < unitCount; u++) {
      if (done[u]) continue
      const c = count[u] as number
      if (c < bestCount) {
        bestCount = c
        best = u
        if (c <= 1) break
      }
    }
    if (bestCount === 0) return false

    const cells = unitCells[best] as Int32Array
    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i] as number
      if (!available[cell]) continue
      if (++nodes > maxNodes) {
        aborted = true
        return true
      }
      const rowU = unitOf[cell * 3] as number
      const colU = unitOf[cell * 3 + 1] as number
      const regU = unitOf[cell * 3 + 2] as number
      const mark = trailTop
      const base = cell * words
      for (let w = 0; w < words; w++) {
        let bits = (attacks[base + w] as number) & (availBits[w] as number)
        while (bits !== 0) {
          const low = bits & -bits
          bits ^= low
          remove((w << 5) | (31 - Math.clz32(low)))
        }
      }
      done[rowU] = 1
      done[colU] = 1
      done[regU] = 1
      queenCol[rowU] = colU - n
      const stop = propagate() && search(placed + 1)
      done[rowU] = 0
      done[colU] = 0
      done[regU] = 0
      undoTo(mark)
      if (stop) return true
      // No (more) solutions with a queen here in this branch: drop the cell and deduce again.
      remove(cell)
      if (!propagate()) return false
    }
    return false
  }

  const mark = trailTop
  if (propagate()) search(0)
  undoTo(mark)
  return { solutions, complete: !aborted, nodes }
}

/** Convenience: exactly one solution? Returns it, or null. */
export function uniqueSolution(level: Level): Solution | null {
  const result = solve(level, { limit: 2 })
  return result.solutions.length === 1 ? (result.solutions[0] as Solution) : null
}
