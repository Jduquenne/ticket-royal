import { touchingCells, type Level } from './level'

/** What the player put on a cell. */
export const EMPTY = 0
export const CROSS = 1
export const QUEEN = 2
export type Mark = typeof EMPTY | typeof CROSS | typeof QUEEN

/** One mark per cell, row-major. */
export type Marks = readonly Mark[]

export function emptyMarks(level: Level): Mark[] {
  return new Array<Mark>(level.size * level.size).fill(EMPTY)
}

/** Queens that break a rule: two in a row, column or region, or two touching. */
export function conflictingQueens(level: Level, marks: Marks): Set<number> {
  const { size, regions } = level
  const queens: number[] = []
  marks.forEach((mark, cell) => {
    if (mark === QUEEN) queens.push(cell)
  })
  const conflicts = new Set<number>()
  for (let i = 0; i < queens.length; i++) {
    const a = queens[i] as number
    for (let j = i + 1; j < queens.length; j++) {
      const b = queens[j] as number
      const sameRow = Math.floor(a / size) === Math.floor(b / size)
      const sameCol = a % size === b % size
      const sameRegion = regions[a] === regions[b]
      const touching = touchingCells(size, a).includes(b)
      if (sameRow || sameCol || sameRegion || touching) {
        conflicts.add(a)
        conflicts.add(b)
      }
    }
  }
  return conflicts
}

/** Won: N queens and no conflict (any such placement is the solution, since it is unique). */
export function isWon(level: Level, marks: Marks): boolean {
  let queens = 0
  for (const mark of marks) if (mark === QUEEN) queens++
  return queens === level.size && conflictingQueens(level, marks).size === 0
}
