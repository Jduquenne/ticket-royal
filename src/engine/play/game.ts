import { touchingCells, type Level } from '../core/level'

/** What the player put on a cell. */
export const EMPTY = 0
export const CROSS = 1
export const QUEEN = 2
/** A cross put by the auto-cross option around a queen (D-011): removed again with that queen. */
export const AUTO_CROSS = 3
export type Mark = typeof EMPTY | typeof CROSS | typeof QUEEN | typeof AUTO_CROSS

/** One mark per cell, row-major. */
export type Marks = readonly Mark[]

export function emptyMarks(level: Level): Mark[] {
  return new Array<Mark>(level.size * level.size).fill(EMPTY)
}

const isCross = (mark: Mark | undefined) => mark === CROSS || mark === AUTO_CROSS

/** Two distinct cells that cannot both hold a queen: same row, column or region, or touching. */
function attacks(level: Level, a: number, b: number): boolean {
  const { size, regions } = level
  if (a === b) return false
  return (
    Math.floor(a / size) === Math.floor(b / size) ||
    a % size === b % size ||
    regions[a] === regions[b] ||
    touchingCells(size, a).includes(b)
  )
}

/** Queens that break a rule: two in a row, column or region, or two touching. */
export function conflictingQueens(level: Level, marks: Marks): Set<number> {
  const queens: number[] = []
  marks.forEach((mark, cell) => {
    if (mark === QUEEN) queens.push(cell)
  })
  const conflicts = new Set<number>()
  for (let i = 0; i < queens.length; i++) {
    const a = queens[i] as number
    for (let j = i + 1; j < queens.length; j++) {
      const b = queens[j] as number
      if (attacks(level, a, b)) {
        conflicts.add(a)
        conflicts.add(b)
      }
    }
  }
  return conflicts
}

/** Auto-cross every empty cell the queen on `queen` rules out (row, column, region, touching). */
export function addAutoCrosses(level: Level, marks: Marks, queen: number): Mark[] {
  return marks.map((mark, cell) => (mark === EMPTY && attacks(level, queen, cell) ? AUTO_CROSS : mark))
}

/** Empty the auto-crosses that no remaining queen rules out (after a queen was removed). */
export function pruneAutoCrosses(level: Level, marks: Marks): Mark[] {
  const queens: number[] = []
  marks.forEach((mark, cell) => {
    if (mark === QUEEN) queens.push(cell)
  })
  return marks.map((mark, cell) =>
    mark === AUTO_CROSS && !queens.some((queen) => attacks(level, queen, cell)) ? EMPTY : mark,
  )
}

/** Rows, columns and regions left without any possible queen: every cell crossed (D-011). */
export interface DeadUnits {
  rows: number[]
  cols: number[]
  regions: number[]
}

export function deadUnits(level: Level, marks: Marks): DeadUnits {
  const { size, regions } = level
  // A unit stays alive while one of its cells holds a queen or is still empty.
  const rowAlive = new Array<boolean>(size).fill(false)
  const colAlive = new Array<boolean>(size).fill(false)
  const regionAlive = new Array<boolean>(size).fill(false)
  marks.forEach((mark, cell) => {
    if (isCross(mark)) return
    rowAlive[Math.floor(cell / size)] = true
    colAlive[cell % size] = true
    regionAlive[regions[cell] as number] = true
  })
  const dead = (alive: boolean[]) => alive.flatMap((ok, unit) => (ok ? [] : [unit]))
  return { rows: dead(rowAlive), cols: dead(colAlive), regions: dead(regionAlive) }
}

/** Won: N queens and no conflict (any such placement is the solution, since it is unique). */
export function isWon(level: Level, marks: Marks): boolean {
  let queens = 0
  for (const mark of marks) if (mark === QUEEN) queens++
  return queens === level.size && conflictingQueens(level, marks).size === 0
}
