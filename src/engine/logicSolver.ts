import { touchingCells, type Level } from './level'
import type { Solution } from './solver'

/**
 * Human-like solver (D-016): solves step by step with deductions in four tiers, always using the
 * easiest one available, and never guesses. The rating of a level is the hardest tier it needed.
 */

export const TIERS = ['easy', 'medium', 'hard', 'expert'] as const
export type Tier = (typeof TIERS)[number]

export interface LogicResult {
  /** Hardest tier needed, or null when the deductions get stuck (the level needs guessing). */
  tier: Tier | null
  /** Deduction steps used per tier (a step places a queen or rules out cells). */
  steps: Record<Tier, number>
  /** The solution, when solved. */
  solution: Solution | null
}

/** Largest group size for tier 3; tier 4 adds groups of this size + 1. */
const HARD_GROUP = 3

interface State {
  /** 1 = a queen is still possible on the cell. */
  cand: Uint8Array
  queen: Uint8Array
  /** 1 = the unit has its queen. */
  done: Uint8Array
}

/**
 * Units: rows 0..n-1, columns n..2n-1, regions 2n..3n-1. `unitsOf[cell]` = its row, column and
 * region unit; `kind(u)` = 0 row, 1 column, 2 region.
 */
class Board {
  readonly n: number
  readonly units: number[][]
  readonly unitsOf: [number, number, number][]
  /** Cells that a queen on the cell rules out (row, column, region, touching), itself excluded. */
  readonly attacks: Set<number>[]

  constructor(level: Level) {
    const n = level.size
    this.n = n
    this.units = Array.from({ length: 3 * n }, () => [])
    this.unitsOf = []
    for (let cell = 0; cell < n * n; cell++) {
      const row = Math.floor(cell / n)
      const col = cell % n
      const region = level.regions[cell] as number
      const own: [number, number, number] = [row, n + col, 2 * n + region]
      this.unitsOf.push(own)
      for (const u of own) this.units[u]!.push(cell)
    }
    this.attacks = []
    for (let cell = 0; cell < n * n; cell++) {
      const set = new Set<number>()
      for (const u of this.unitsOf[cell]!) for (const other of this.units[u]!) set.add(other)
      for (const other of touchingCells(n, cell)) set.add(other)
      set.delete(cell)
      this.attacks.push(set)
    }
  }

  kind(unit: number): number {
    return Math.floor(unit / this.n)
  }
}

function initial(board: Board): State {
  const cells = board.n * board.n
  return { cand: new Uint8Array(cells).fill(1), queen: new Uint8Array(cells), done: new Uint8Array(3 * board.n) }
}

const copy = (s: State): State => ({ cand: s.cand.slice(), queen: s.queen.slice(), done: s.done.slice() })

function place(board: Board, s: State, cell: number): void {
  s.queen[cell] = 1
  s.cand[cell] = 0
  for (const other of board.attacks[cell]!) s.cand[other] = 0
  for (const u of board.unitsOf[cell]!) s.done[u] = 1
}

/** Candidate cells of a unit. */
function candidates(board: Board, s: State, unit: number): number[] {
  return board.units[unit]!.filter((cell) => s.cand[cell])
}

/** A unit without its queen and without any possible cell: the state is impossible. */
function broken(board: Board, s: State): boolean {
  for (let u = 0; u < board.units.length; u++) if (!s.done[u] && !board.units[u]!.some((cell) => s.cand[cell])) return true
  return false
}

/** Rules out `cells`; true if any was still possible. */
function eliminate(s: State, cells: Iterable<number>): boolean {
  let changed = false
  for (const cell of cells) {
    if (s.cand[cell]) {
      s.cand[cell] = 0
      changed = true
    }
  }
  return changed
}

// ---- Tier 1: a unit with a single possible cell gets the queen.
function singles(board: Board, s: State): boolean {
  for (let u = 0; u < board.units.length; u++) {
    if (s.done[u]) continue
    const c = candidates(board, s, u)
    if (c.length === 1) {
      place(board, s, c[0] as number)
      return true
    }
  }
  return false
}

// ---- Tier 2a: a unit whose possible cells all lie in one unit of another kind clears the rest of it.
function confinement(board: Board, s: State): boolean {
  for (let u = 0; u < board.units.length; u++) {
    if (s.done[u]) continue
    const c = candidates(board, s, u)
    if (c.length === 0) continue
    for (let k = 0; k < 3; k++) {
      if (k === board.kind(u)) continue
      const target = board.unitsOf[c[0] as number]![k] as number
      if (!c.every((cell) => board.unitsOf[cell]![k] === target)) continue
      const inside = new Set(c)
      if (eliminate(s, board.units[target]!.filter((cell) => !inside.has(cell)))) return true
    }
  }
  return false
}

// ---- Tier 2b: a cell whose queen would leave some unit with no possible cell is ruled out.
function attackers(board: Board, s: State): boolean {
  for (let cell = 0; cell < s.cand.length; cell++) {
    if (!s.cand[cell]) continue
    const hit = board.attacks[cell]!
    for (let u = 0; u < board.units.length; u++) {
      if (s.done[u] || board.unitsOf[cell]!.includes(u)) continue
      const c = candidates(board, s, u)
      if (c.length > 0 && c.every((other) => hit.has(other))) {
        s.cand[cell] = 0
        return true
      }
    }
  }
  return false
}

// ---- Tiers 3 and 4: k units of one kind whose possible cells lie within k units of another kind.
function groups(board: Board, s: State, k: number): boolean {
  const n = board.n
  for (let from = 0; from < 3; from++) {
    const open: number[] = []
    for (let i = 0; i < n; i++) if (!s.done[from * n + i]) open.push(from * n + i)
    if (open.length <= k) continue
    for (let to = 0; to < 3; to++) {
      if (to === from) continue
      // Units of kind `to` covering each open unit's possible cells.
      const cover = new Map<number, Set<number>>()
      for (const u of open) cover.set(u, new Set(candidates(board, s, u).map((cell) => board.unitsOf[cell]![to] as number)))
      const pick: number[] = []
      const tryGroups = (start: number): boolean => {
        if (pick.length === k) {
          const union = new Set<number>()
          for (const u of pick) for (const t of cover.get(u)!) union.add(t)
          if (union.size !== k) return false
          const inside = new Set(pick.flatMap((u) => candidates(board, s, u)))
          const outside: number[] = []
          for (const t of union) for (const cell of board.units[t]!) if (!inside.has(cell)) outside.push(cell)
          return eliminate(s, outside)
        }
        for (let i = start; i < open.length; i++) {
          const u = open[i] as number
          if (cover.get(u)!.size > k) continue
          pick.push(u)
          if (tryGroups(i + 1)) return true
          pick.pop()
        }
        return false
      }
      if (tryGroups(0)) return true
    }
  }
  return false
}

/** Tiers 1–3 until stuck; returns false on a contradiction. */
function propagate(board: Board, s: State): boolean {
  for (;;) {
    if (broken(board, s)) return false
    if (singles(board, s) || confinement(board, s) || attackers(board, s)) continue
    let grouped = false
    for (let k = 2; k <= HARD_GROUP && !grouped; k++) grouped = groups(board, s, k)
    if (!grouped) return !broken(board, s)
  }
}

// ---- Tier 4b: a cell whose queen leads, by tiers 1–3, to a contradiction is ruled out.
function hypothesis(board: Board, s: State): boolean {
  for (let cell = 0; cell < s.cand.length; cell++) {
    if (!s.cand[cell]) continue
    const trial = copy(s)
    place(board, trial, cell)
    if (!propagate(board, trial)) {
      s.cand[cell] = 0
      return true
    }
  }
  return false
}

/** Solves like a player would, easiest deduction first. */
export function solveLogically(level: Level): LogicResult {
  const board = new Board(level)
  const s = initial(board)
  const steps: Record<Tier, number> = { easy: 0, medium: 0, hard: 0, expert: 0 }
  const n = board.n
  const solved = () => s.queen.reduce((a, b) => a + b, 0) === n

  while (!solved()) {
    if (broken(board, s)) break
    let tier: Tier | null = null
    if (singles(board, s)) tier = 'easy'
    else if (confinement(board, s) || attackers(board, s)) tier = 'medium'
    else {
      for (let k = 2; k <= HARD_GROUP && !tier; k++) if (groups(board, s, k)) tier = 'hard'
      if (!tier && (groups(board, s, HARD_GROUP + 1) || hypothesis(board, s))) tier = 'expert'
    }
    if (!tier) break
    steps[tier]++
  }

  if (!solved()) return { tier: null, steps, solution: null }
  const solution: Solution = []
  for (let row = 0; row < n; row++) solution.push(board.units[row]!.findIndex((cell) => s.queen[cell]))
  const hardest = [...TIERS].reverse().find((t) => steps[t] > 0) ?? 'easy'
  return { tier: hardest, steps, solution }
}
