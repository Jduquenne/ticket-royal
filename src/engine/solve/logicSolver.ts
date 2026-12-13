import { touchingCells, type Level } from '../core/level'
import type { Solution } from './solver'

/**
 * Human-like solver (D-016): solves step by step with deductions in four tiers, always using the
 * easiest one available, and never guesses. The rating of a level is the hardest tier it needed.
 * Each deduction is described before it is applied, so hints (D-018) can explain it.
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

/**
 * Units: rows 0..n-1, columns n..2n-1, regions 2n..3n-1.
 * - single: `unit` has one possible cell left, `cell` gets the queen.
 * - confined: every possible cell of `unit` lies in `within` (another kind): the rest of `within` is ruled out.
 * - emptiesUnit: a queen on `cell` would rule out every possible cell of `unit`: `cell` is ruled out.
 * - group: the possible cells of `units` (one kind) lie in as many units `within` (another kind):
 *   the rest of `within` is ruled out.
 * - contradiction: a queen on `cell` leads, by tiers 1–3, to a unit with no possible cell.
 */
export type Deduction =
  | { kind: 'single'; unit: number; cell: number }
  | { kind: 'confined'; unit: number; within: number; cross: number[] }
  | { kind: 'emptiesUnit'; cell: number; unit: number }
  | { kind: 'group'; units: number[]; within: number[]; cross: number[] }
  | { kind: 'contradiction'; cell: number }

/** Largest group size for tier 3; tier 4 adds groups of this size + 1. */
const HARD_GROUP = 3

export interface LogicState {
  /** 1 = a queen is still possible on the cell. */
  cand: Uint8Array
  queen: Uint8Array
  /** 1 = the unit has its queen. */
  done: Uint8Array
}

/** Rows, columns and regions of a level, and what a queen on each cell rules out. */
export class Board {
  readonly n: number
  readonly units: number[][]
  /** Row, column and region unit of each cell. */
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

  /** 0 row, 1 column, 2 region. */
  kind(unit: number): number {
    return Math.floor(unit / this.n)
  }

  /** Candidate cells of a unit. */
  candidates(s: LogicState, unit: number): number[] {
    return this.units[unit]!.filter((cell) => s.cand[cell])
  }
}

export function emptyState(board: Board): LogicState {
  const cells = board.n * board.n
  return { cand: new Uint8Array(cells).fill(1), queen: new Uint8Array(cells), done: new Uint8Array(3 * board.n) }
}

const copy = (s: LogicState): LogicState => ({ cand: s.cand.slice(), queen: s.queen.slice(), done: s.done.slice() })

export function placeQueen(board: Board, s: LogicState, cell: number): void {
  s.queen[cell] = 1
  s.cand[cell] = 0
  for (const other of board.attacks[cell]!) s.cand[other] = 0
  for (const u of board.unitsOf[cell]!) s.done[u] = 1
}

/** A unit without its queen and without any possible cell: the state is impossible. */
function broken(board: Board, s: LogicState): boolean {
  for (let u = 0; u < board.units.length; u++) if (!s.done[u] && !board.units[u]!.some((cell) => s.cand[cell])) return true
  return false
}

/** Applies a deduction to the state. */
export function applyDeduction(board: Board, s: LogicState, d: Deduction): void {
  if (d.kind === 'single') placeQueen(board, s, d.cell)
  else if (d.kind === 'confined' || d.kind === 'group') for (const cell of d.cross) s.cand[cell] = 0
  else s.cand[d.cell] = 0
}

// ---- Tier 1: a unit with a single possible cell gets the queen.
function findSingle(board: Board, s: LogicState): Deduction | null {
  for (let u = 0; u < board.units.length; u++) {
    if (s.done[u]) continue
    const c = board.candidates(s, u)
    if (c.length === 1) return { kind: 'single', unit: u, cell: c[0] as number }
  }
  return null
}

// ---- Tier 2a: a unit whose possible cells all lie in one unit of another kind clears the rest of it.
function findConfined(board: Board, s: LogicState): Deduction | null {
  for (let u = 0; u < board.units.length; u++) {
    if (s.done[u]) continue
    const c = board.candidates(s, u)
    if (c.length === 0) continue
    for (let k = 0; k < 3; k++) {
      if (k === board.kind(u)) continue
      const target = board.unitsOf[c[0] as number]![k] as number
      if (!c.every((cell) => board.unitsOf[cell]![k] === target)) continue
      const inside = new Set(c)
      const cross = board.candidates(s, target).filter((cell) => !inside.has(cell))
      if (cross.length > 0) return { kind: 'confined', unit: u, within: target, cross }
    }
  }
  return null
}

// ---- Tier 2b: a cell whose queen would leave some unit with no possible cell is ruled out.
function findEmptiesUnit(board: Board, s: LogicState): Deduction | null {
  for (let cell = 0; cell < s.cand.length; cell++) {
    if (!s.cand[cell]) continue
    const hit = board.attacks[cell]!
    for (let u = 0; u < board.units.length; u++) {
      if (s.done[u] || board.unitsOf[cell]!.includes(u)) continue
      const c = board.candidates(s, u)
      if (c.length > 0 && c.every((other) => hit.has(other))) return { kind: 'emptiesUnit', cell, unit: u }
    }
  }
  return null
}

// ---- Tiers 3 and 4: k units of one kind whose possible cells lie within k units of another kind.
function findGroup(board: Board, s: LogicState, k: number): Deduction | null {
  const n = board.n
  for (let from = 0; from < 3; from++) {
    const open: number[] = []
    for (let i = 0; i < n; i++) if (!s.done[from * n + i]) open.push(from * n + i)
    if (open.length <= k) continue
    for (let to = 0; to < 3; to++) {
      if (to === from) continue
      // Units of kind `to` covering each open unit's possible cells.
      const cover = new Map<number, Set<number>>()
      for (const u of open) cover.set(u, new Set(board.candidates(s, u).map((cell) => board.unitsOf[cell]![to] as number)))
      const pick: number[] = []
      const tryGroups = (start: number): Deduction | null => {
        if (pick.length === k) {
          const union = new Set<number>()
          for (const u of pick) for (const t of cover.get(u)!) union.add(t)
          if (union.size !== k) return null
          const inside = new Set(pick.flatMap((u) => board.candidates(s, u)))
          const cross: number[] = []
          for (const t of union) for (const cell of board.units[t]!) if (s.cand[cell] && !inside.has(cell)) cross.push(cell)
          return cross.length > 0 ? { kind: 'group', units: [...pick], within: [...union], cross } : null
        }
        for (let i = start; i < open.length; i++) {
          const u = open[i] as number
          if (cover.get(u)!.size > k) continue
          pick.push(u)
          const found = tryGroups(i + 1)
          if (found) return found
          pick.pop()
        }
        return null
      }
      const found = tryGroups(0)
      if (found) return found
    }
  }
  return null
}

/** Tiers 1–3 until stuck; returns false on a contradiction. */
function propagate(board: Board, s: LogicState): boolean {
  for (;;) {
    if (broken(board, s)) return false
    let d = findSingle(board, s) ?? findConfined(board, s) ?? findEmptiesUnit(board, s)
    for (let k = 2; k <= HARD_GROUP && !d; k++) d = findGroup(board, s, k)
    if (!d) return !broken(board, s)
    applyDeduction(board, s, d)
  }
}

// ---- Tier 4b: a cell whose queen leads, by tiers 1–3, to a contradiction is ruled out.
function findContradiction(board: Board, s: LogicState): Deduction | null {
  for (let cell = 0; cell < s.cand.length; cell++) {
    if (!s.cand[cell]) continue
    const trial = copy(s)
    placeQueen(board, trial, cell)
    if (!propagate(board, trial)) return { kind: 'contradiction', cell }
  }
  return null
}

/** The easiest deduction available and its tier, or null when stuck. */
export function nextDeduction(board: Board, s: LogicState): { tier: Tier; deduction: Deduction } | null {
  const single = findSingle(board, s)
  if (single) return { tier: 'easy', deduction: single }
  const medium = findConfined(board, s) ?? findEmptiesUnit(board, s)
  if (medium) return { tier: 'medium', deduction: medium }
  for (let k = 2; k <= HARD_GROUP; k++) {
    const group = findGroup(board, s, k)
    if (group) return { tier: 'hard', deduction: group }
  }
  const expert = findGroup(board, s, HARD_GROUP + 1) ?? findContradiction(board, s)
  return expert ? { tier: 'expert', deduction: expert } : null
}

/** Solves like a player would, easiest deduction first. */
export function solveLogically(level: Level): LogicResult {
  const board = new Board(level)
  const s = emptyState(board)
  const steps: Record<Tier, number> = { easy: 0, medium: 0, hard: 0, expert: 0 }
  const n = board.n
  const solved = () => s.queen.reduce((a, b) => a + b, 0) === n

  while (!solved()) {
    if (broken(board, s)) break
    const next = nextDeduction(board, s)
    if (!next) break
    applyDeduction(board, s, next.deduction)
    steps[next.tier]++
  }

  if (!solved()) return { tier: null, steps, solution: null }
  const solution: Solution = []
  for (let row = 0; row < n; row++) solution.push(board.units[row]!.findIndex((cell) => s.queen[cell]))
  const hardest = [...TIERS].reverse().find((t) => steps[t] > 0) ?? 'easy'
  return { tier: hardest, steps, solution }
}
