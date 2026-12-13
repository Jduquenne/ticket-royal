import { touchingCells, type Level } from '../core/level'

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
 *
 * A negative region id marks an unassigned cell (used while the generator builds a level):
 * it can never hold a queen.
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
    unitOf[cell * 3 + 2] = region >= 0 ? 2 * n + region : -1
    unitCellsList[row]!.push(cell)
    unitCellsList[n + col]!.push(cell)
    if (region >= 0) unitCellsList[2 * n + region]!.push(cell)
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
    if ((unitOf[cell * 3 + 2] as number) < 0) continue // unassigned cells never hold a queen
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
  const available = new Uint8Array(cellCount)
  for (let cell = 0; cell < cellCount; cell++) available[cell] = (level.regions[cell] as number) >= 0 ? 1 : 0
  const availBits = new Uint32Array(words)
  for (let cell = 0; cell < cellCount; cell++) if (available[cell]) setBit(availBits, 0, cell)
  const count = new Int32Array(unitCount)
  for (let u = 0; u < unitCount; u++) {
    for (const cell of unitCells[u] as Int32Array) if (available[cell]) count[u]!++
  }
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
      if (!changed && usePigeonhole) {
        const result = confine()
        if (result < 0) return false
        changed = result > 0
      }
    }
    return true
  }

  // Pigeonhole rule, for each pair of unit kinds (rows, columns, regions): if k open units of
  // kind S have all their candidates inside the same k units of kind T, those k queens fill
  // the k T-units, so every other candidate of those T-units goes. More than k: contradiction.
  // Groups are seeded from single units and overlapping pairs, which catches the common cases cheaply.
  // Masks hold one bit per unit, so this needs size <= 31.
  const usePigeonhole = n <= 31
  // Groups of up to 4 units: larger caps cost more per node without fewer nodes (measured, D-010).
  const MAX_GROUP = 4
  const kindMasks = new Int32Array(9 * n)
  const confine = (): number => {
    kindMasks.fill(0)
    for (let cell = 0; cell < cellCount; cell++) {
      if (!available[cell]) continue
      for (let s = 0; s < 3; s++) {
        const si = (unitOf[cell * 3 + s] as number) - s * n
        for (let t = 0; t < 3; t++) {
          if (t === s) continue
          kindMasks[(s * 3 + t) * n + si]! |= 1 << ((unitOf[cell * 3 + t] as number) - t * n)
        }
      }
    }
    let changed = 0
    for (let s = 0; s < 3; s++) {
      for (let t = 0; t < 3; t++) {
        if (t === s) continue
        const base = (s * 3 + t) * n
        for (let i = 0; i < n; i++) {
          if (done[s * n + i]) continue
          for (let j = i; j < n; j++) {
            if (done[s * n + j]) continue
            const mi = kindMasks[base + i] as number
            const mj = kindMasks[base + j] as number
            if (i !== j && (mi & mj) === 0) continue
            const m = mi | mj
            const slots = popcount(m)
            if (slots > MAX_GROUP) continue
            let group = 0
            let size = 0
            for (let k = 0; k < n; k++) {
              if (done[s * n + k]) continue
              if (((kindMasks[base + k] as number) & ~m) === 0) {
                group |= 1 << k
                size++
              }
            }
            if (size > slots) return -1
            if (size < slots) continue
            let bits = m
            while (bits !== 0) {
              const low = bits & -bits
              bits ^= low
              const cells = unitCells[t * n + (31 - Math.clz32(low))] as Int32Array
              for (let c = 0; c < cells.length; c++) {
                const cell = cells[c] as number
                if (!available[cell]) continue
                if (group & (1 << ((unitOf[cell * 3 + s] as number) - s * n))) continue
                remove(cell)
                changed = 1
              }
            }
          }
        }
      }
    }
    return changed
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

function popcount(x: number): number {
  let v = x - ((x >>> 1) & 0x55555555)
  v = (v & 0x33333333) + ((v >>> 2) & 0x33333333)
  return (Math.imul((v + (v >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24)
}
