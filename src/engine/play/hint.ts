import { AUTO_CROSS, CROSS, QUEEN, type Marks } from './game'
import type { Level } from '../core/level'
import { Board, emptyState, nextDeduction, placeQueen, type Deduction, type Tier } from '../solve/logicSolver'
import type { Solution } from '../solve/solver'

/** A row, column or region, by its index (row and column from 0). */
export interface UnitRef {
  type: 'row' | 'col' | 'region'
  index: number
}

/**
 * A hint (D-018): the next deduction from the player's own board, never a random cell.
 * `focus`: cells that explain it (shown in blue); `targets`: cells to act on (circled);
 * `action`: what to do with the targets.
 */
export type Hint = { focus: number[]; targets: number[]; action: 'queen' | 'cross' | 'uncross' } & (
  | { kind: 'wrongCross' }
  | { kind: 'single'; unit: UnitRef }
  | { kind: 'confined'; unit: UnitRef; within: UnitRef }
  | { kind: 'emptiesUnit'; unit: UnitRef }
  | { kind: 'group'; units: UnitRef[]; within: UnitRef[] }
  | { kind: 'contradiction' }
  | { kind: 'reveal'; unit: UnitRef }
) & { tier?: Tier }

const ref = (board: Board, unit: number): UnitRef => ({
  type: (['row', 'col', 'region'] as const)[board.kind(unit)]!,
  index: unit % board.n,
})

/**
 * The hint for the player's board. Queens on the board are assumed right (the campaign refuses
 * wrong ones); a cross of the player's on a solution cell is pointed out first.
 */
export function findHint(level: Level, solution: Solution, marks: Marks): Hint {
  const n = level.size
  const isSolution = (cell: number) => solution[Math.floor(cell / n)] === cell % n
  const wrong = marks.findIndex((mark, cell) => mark === CROSS && isSolution(cell))
  if (wrong >= 0) return { kind: 'wrongCross', focus: [], targets: [wrong], action: 'uncross' }

  const board = new Board(level)
  const s = emptyState(board)
  marks.forEach((mark, cell) => {
    if (mark === QUEEN) placeQueen(board, s, cell)
  })
  marks.forEach((mark, cell) => {
    if (mark === CROSS || mark === AUTO_CROSS) s.cand[cell] = 0
  })
  const next = nextDeduction(board, s)
  if (next) return describe(board, s, next.deduction, next.tier)

  // Not expected (every campaign level is solved by deductions); unblock all the same.
  let row = -1
  for (let r = 0; r < n; r++) {
    if (s.done[r]) continue
    if (row < 0 || board.candidates(s, r).length < board.candidates(s, row).length) row = r
  }
  const cell = row * n + (solution[row] as number)
  return { kind: 'reveal', unit: { type: 'row', index: row }, focus: [], targets: [cell], action: 'queen' }
}

function describe(board: Board, s: ReturnType<typeof emptyState>, d: Deduction, tier: Tier): Hint {
  switch (d.kind) {
    case 'single':
      return { kind: 'single', tier, unit: ref(board, d.unit), focus: board.units[d.unit]!, targets: [d.cell], action: 'queen' }
    case 'confined':
      return {
        kind: 'confined',
        tier,
        unit: ref(board, d.unit),
        within: ref(board, d.within),
        focus: board.candidates(s, d.unit),
        targets: d.cross,
        action: 'cross',
      }
    case 'emptiesUnit':
      return { kind: 'emptiesUnit', tier, unit: ref(board, d.unit), focus: board.candidates(s, d.unit), targets: [d.cell], action: 'cross' }
    case 'group':
      return {
        kind: 'group',
        tier,
        units: d.units.map((u) => ref(board, u)),
        within: d.within.map((u) => ref(board, u)),
        focus: d.units.flatMap((u) => board.candidates(s, u)),
        targets: d.cross,
        action: 'cross',
      }
    case 'contradiction':
      return { kind: 'contradiction', tier, focus: [], targets: [d.cell], action: 'cross' }
  }
}
