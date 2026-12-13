import type { Pattern } from '@/engine/generate/pattern'

// Test drawings for the pattern generator (D-012): digits and Easter eggs, centred.

/** 3×5 digits, '#' = painted. Each digit is one connected region. */
const DIGITS: Record<string, string[]> = {
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['###', '..#', '###', '#..', '###'],
  '5': ['###', '#..', '###', '..#', '###'],
  '6': ['###', '#..', '###', '#.#', '###'],
}

/** A number drawn with the 3×5 font, scaled by `scale`, one region per digit, centred. */
export function digitsPattern(size: number, text: string, scale = 1): Pattern {
  const cells = new Array<number>(size * size).fill(-1)
  const width = (text.length * 4 - 1) * scale
  const height = 5 * scale
  const left = Math.floor((size - width) / 2)
  const top = Math.floor((size - height) / 2)
  ;[...text].forEach((char, id) => {
    const rows = DIGITS[char]
    if (!rows) throw new Error(`no glyph for ${char}`)
    rows.forEach((line, r) => {
      ;[...line].forEach((mark, c) => {
        if (mark !== '#') return
        for (let dr = 0; dr < scale; dr++) {
          for (let dc = 0; dc < scale; dc++) {
            cells[(top + r * scale + dr) * size + left + id * 4 * scale + c * scale + dc] = id
          }
        }
      })
    })
  })
  return { size, cells }
}

/** An egg (ellipse, a bit wider at the bottom) filling about half the board, cut in `bands` horizontal bands. */
export function eggPattern(size: number, bands: number): Pattern {
  const cells = new Array<number>(size * size).fill(-1)
  const cy = (size - 1) / 2
  const cx = (size - 1) / 2
  const ry = size * 0.36
  const rx = size * 0.27
  const inside: number[] = []
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const y = (row - cy) / ry
      const widen = y > 0 ? 1.1 : 0.9 // flatter bottom, pointier top
      const x = (col - cx) / (rx * widen)
      if (x * x + y * y <= 1) inside.push(row * size + col)
    }
  }
  const top = Math.floor((inside[0] as number) / size)
  const bottom = Math.floor((inside[inside.length - 1] as number) / size)
  const span = bottom - top + 1
  for (const cell of inside) cells[cell] = Math.min(bands - 1, Math.floor(((Math.floor(cell / size) - top) * bands) / span))
  return { size, cells }
}
