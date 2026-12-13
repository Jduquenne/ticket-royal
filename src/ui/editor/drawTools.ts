import { orthogonalNeighbours } from '../../engine/core/level'

// Drawing tools of the pattern editor (D-015). A drawing is one zone index per cell, -1 for free.

/** The cell seen in a left-right mirror. */
export function mirrorCell(size: number, cell: number): number {
  const row = Math.floor(cell / size)
  return row * size + (size - 1 - (cell % size))
}

/** The cells, plus their mirror images when `mirror` is on. */
export function withMirror(size: number, cells: readonly number[], mirror: boolean): number[] {
  return mirror ? [...new Set([...cells, ...cells.map((cell) => mirrorCell(size, cell))])] : [...cells]
}

/** Paint-bucket area: the cells connected to `start` (edge to edge) holding the same value. */
export function floodCells(size: number, drawing: readonly number[], start: number): number[] {
  const value = drawing[start]
  const seen = new Set([start])
  const stack = [start]
  while (stack.length > 0) {
    const cell = stack.pop() as number
    for (const nb of orthogonalNeighbours(size, cell)) {
      if (!seen.has(nb) && drawing[nb] === value) {
        seen.add(nb)
        stack.push(nb)
      }
    }
  }
  return [...seen]
}

/** The filled rectangle with corners `a` and `b`. */
export function rectCells(size: number, a: number, b: number): number[] {
  const [r0, r1] = [Math.floor(a / size), Math.floor(b / size)].sort((x, y) => x - y) as [number, number]
  const [c0, c1] = [a % size, b % size].sort((x, y) => x - y) as [number, number]
  const out: number[] = []
  for (let row = r0; row <= r1; row++) for (let col = c0; col <= c1; col++) out.push(row * size + col)
  return out
}

/** A copy of the drawing with `cells` set to `value`. */
export function paintCells(drawing: readonly number[], cells: readonly number[], value: number): number[] {
  const next = [...drawing]
  for (const cell of cells) next[cell] = value
  return next
}
