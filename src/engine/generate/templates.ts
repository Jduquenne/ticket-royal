import { orthogonalNeighbours } from '../core/level'
import { validatePattern } from './pattern'

/**
 * Ready-made drawings for the editor (D-015), computed for the board size: zones (index per cell,
 * -1 free) and a style per zone. The owner retouches them afterwards.
 */
export interface Template {
  cells: number[]
  zoneStyles: number[]
}

export type ShapeName = 'heart' | 'star' | 'egg' | 'tree' | 'face'
export const SHAPES: ShapeName[] = ['heart', 'star', 'egg', 'tree', 'face']
/** Smallest board where the shape still reads and gives a valid drawing. */
export const MIN_SHAPE_SIZE: Record<ShapeName, number> = { heart: 8, star: 8, egg: 8, tree: 8, face: 10 }

// Style indexes (see ui/palette.ts; engine only keeps the indexes).
const AMBER = 0
const BLUE = 1
const PURPLE = 3
const MINT = 4
const RED = 5
const SKY = 6
const GREEN = 7
const PINK = 8
const BROWN = 9
const TEAL = 11

/** 3×5 digits, '#' painted. Each digit is connected edge to edge. */
const DIGITS: Record<string, string[]> = {
  '0': ['###', '#.#', '#.#', '#.#', '###'],
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['###', '..#', '###', '#..', '###'],
  '3': ['###', '..#', '###', '..#', '###'],
  '4': ['#.#', '#.#', '###', '..#', '..#'],
  '5': ['###', '#..', '###', '..#', '###'],
  '6': ['###', '#..', '###', '#.#', '###'],
  '7': ['###', '..#', '..#', '..#', '..#'],
  '8': ['###', '#.#', '###', '#.#', '###'],
  '9': ['###', '#.#', '###', '..#', '###'],
}
const DIGIT_STYLES = [RED, BLUE, GREEN, AMBER, PURPLE, TEAL, PINK, BROWN]

/** Digits of `text` (others ignored), one zone each, as large as fits, centred. Null if they do not fit. */
export function digitsTemplate(size: number, text: string): Template | null {
  const digits = [...text].filter((c) => c in DIGITS)
  if (digits.length === 0 || digits.length > size) return null
  // As large as fits with a one-cell margin; without the margin if that is the only way to fit.
  const fit = (room: number) => Math.min(Math.floor(room / (digits.length * 4 - 1)), Math.floor(room / 5))
  const scale = fit(size - 2) || fit(size)
  if (scale < 1) return null
  const width = (digits.length * 4 - 1) * scale
  const left = Math.floor((size - width) / 2)
  const top = Math.floor((size - 5 * scale) / 2)
  const cells = new Array<number>(size * size).fill(-1)
  digits.forEach((digit, zone) => {
    ;(DIGITS[digit] as string[]).forEach((line, r) => {
      ;[...line].forEach((mark, c) => {
        if (mark !== '#') return
        for (let dr = 0; dr < scale; dr++) {
          for (let dc = 0; dc < scale; dc++) {
            cells[(top + r * scale + dr) * size + left + zone * 4 * scale + c * scale + dc] = zone
          }
        }
      })
    })
  })
  return finish(size, { cells, zoneStyles: digits.map((_, i) => DIGIT_STYLES[i % DIGIT_STYLES.length] as number) })
}

/** A shape drawn by testing each cell centre in coordinates where the board spans -1..1. */
export function shapeTemplate(size: number, shape: ShapeName): Template | null {
  if (size < MIN_SHAPE_SIZE[shape]) return null
  const cells = new Array<number>(size * size).fill(-1)
  const draw = (zoneAt: (x: number, y: number) => number) => {
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        const x = ((col + 0.5) / size) * 2 - 1
        const y = 1 - ((row + 0.5) / size) * 2 // up is positive
        cells[row * size + col] = zoneAt(x, y)
      }
    }
  }
  let zoneStyles: number[]
  switch (shape) {
    case 'heart': {
      draw((x, y) => {
        const [u, v] = [x / 0.55, (y + 0.1) / 0.55]
        return (u * u + v * v - 1) ** 3 - u * u * v ** 3 <= 0 ? 0 : -1
      })
      zoneStyles = [RED]
      break
    }
    case 'star': {
      const points = Array.from({ length: 10 }, (_, i) => {
        const angle = Math.PI / 2 + (i * Math.PI) / 5
        const r = i % 2 === 0 ? 0.85 : 0.38
        return [r * Math.cos(angle), r * Math.sin(angle) - 0.05] as const
      })
      draw((x, y) => (insidePolygon(x, y, points) ? 0 : -1))
      zoneStyles = [AMBER]
      break
    }
    case 'egg': {
      draw((x, y) => {
        const widen = y < 0 ? 1.1 : 0.9
        const u = x / (0.55 * widen)
        const v = y / 0.75
        if (u * u + v * v > 1) return -1
        return y > 0.25 ? 0 : y > -0.25 ? 1 : 2 // three bands
      })
      zoneStyles = [PINK, SKY, MINT]
      break
    }
    case 'tree': {
      draw((x, y) => {
        const top = 0.75
        const bottom = -0.45
        if (y <= top && y >= bottom && Math.abs(x) <= ((top - y) / (top - bottom)) * 0.7 + 0.02) return 0
        if (y < bottom && y >= -0.8 && Math.abs(x) <= 0.13) return 1
        // Top star wider than the trunk: on odd sizes both would be one cell wide in the same
        // column, and their two queens cannot share it.
        if (y > top && y <= 0.95 && Math.abs(x) <= 0.24) return 2
        return -1
      })
      zoneStyles = [GREEN, BROWN, AMBER]
      break
    }
    case 'face': {
      // Drawn in cells for control: an outline for the head (the inside is left to the generator,
      // a filled head is too large to give a unique solution), eyes two rows tall (two queens
      // cannot share a row), a smile.
      const mid = (size - 1) / 2
      // A margin all round, so the outside stays one free area.
      const radius = size * 0.42
      const inDisc = (row: number, col: number) =>
        row >= 0 && col >= 0 && row < size && col < size && Math.hypot(row - mid, col - mid) <= radius
      // Head: the disc cells touching the outside (8 directions). This edge of a solid disc
      // is one cell thick and always connected edge to edge.
      for (let row = 0; row < size; row++) {
        for (let col = 0; col < size; col++) {
          if (!inDisc(row, col)) continue
          const edge = [-1, 0, 1].some((dr) => [-1, 0, 1].some((dc) => !inDisc(row + dr, col + dc)))
          if (edge) cells[row * size + col] = 0
        }
      }
      // Eyes and mouth only on free cells inside the head.
      const put = (row: number, col: number, zone: number) => {
        if (inDisc(row, col) && cells[row * size + col] === -1) cells[row * size + col] = zone
      }
      const eyeTop = Math.round(mid - size * 0.17)
      const eyeWidth = size >= 13 ? 2 : 1
      const eyeRight = Math.floor(mid - Math.max(1.5, size * 0.14)) // inner column of the left eye
      for (let row = eyeTop; row <= eyeTop + 1; row++) {
        for (let col = eyeRight - eyeWidth + 1; col <= eyeRight; col++) {
          put(row, col, 1)
          put(row, size - 1 - col, 2)
        }
      }
      const mouthRow = Math.round(mid + size * 0.2)
      const half = Math.max(1, Math.round(size * 0.14))
      const left = Math.ceil(mid) - half
      const right = size - 1 - left
      for (let col = left; col <= right; col++) put(mouthRow, col, 3)
      // Smile corners, unless they would fall in the eye columns.
      if (left < eyeRight - eyeWidth + 1 || left > eyeRight) {
        put(mouthRow - 1, left, 3)
        put(mouthRow - 1, right, 3)
      }
      zoneStyles = [AMBER, BROWN, BROWN, RED]
      break
    }
  }
  return finish(size, { cells, zoneStyles })
}

function insidePolygon(x: number, y: number, points: readonly (readonly [number, number])[]): boolean {
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i] as readonly [number, number]
    const [xj, yj] = points[j] as readonly [number, number]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

/**
 * Makes a template valid: each zone keeps only its largest connected piece, empty zones are
 * dropped. Null if the result is still not a valid drawing (board too small for the shape).
 */
function finish(size: number, template: Template): Template | null {
  const cells = [...template.cells]
  template.zoneStyles.forEach((_, zone) => {
    const pieces: number[][] = []
    const seen = new Set<number>()
    cells.forEach((z, start) => {
      if (z !== zone || seen.has(start)) return
      const piece = [start]
      seen.add(start)
      for (let i = 0; i < piece.length; i++) {
        for (const nb of orthogonalNeighbours(size, piece[i] as number)) {
          if (cells[nb] === zone && !seen.has(nb)) {
            seen.add(nb)
            piece.push(nb)
          }
        }
      }
      pieces.push(piece)
    })
    pieces.sort((a, b) => b.length - a.length)
    for (const piece of pieces.slice(1)) for (const cell of piece) cells[cell] = -1
  })
  const kept = template.zoneStyles.map((_, zone) => zone).filter((zone) => cells.includes(zone))
  const newId = new Map(kept.map((zone, id) => [zone, id]))
  const result: Template = {
    cells: cells.map((z) => (z < 0 ? -1 : (newId.get(z) as number))),
    zoneStyles: kept.map((zone) => template.zoneStyles[zone] as number),
  }
  return result.zoneStyles.length > 0 && !validatePattern({ size, cells: result.cells }) ? result : null
}
