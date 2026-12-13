import { writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { generateLevel } from '@/engine/generate/generator'
import { validatePattern, type Pattern } from '@/engine/generate/pattern'
import { SHAPES, shapeTemplate } from '@/engine/generate/templates'
import { digitsPattern, eggPattern } from './patternShapes'

// Run with `npm run bench`. Pattern generation (D-012): success rate and time per drawing over
// SEEDS seeds, default limits. Result: bench/patterns-last-run.md.

const SEEDS = 20

const CASES: [string, Pattern][] = []
for (const size of [10, 12, 14, 16]) {
  CASES.push([`"16" ${size}×${size}`, digitsPattern(size, '16')])
  CASES.push([`"25" ${size}×${size}`, digitsPattern(size, '25')])
}
CASES.push([`"16" ×2 16×16`, digitsPattern(16, '16', 2)])
for (const size of [8, 12, 16]) {
  CASES.push([`egg ${size}×${size}`, eggPattern(size, 1)])
  CASES.push([`egg 3 bands ${size}×${size}`, eggPattern(size, 3)])
}

// The editor templates (D-015).
for (const size of [10, 12, 16]) {
  for (const shape of SHAPES) CASES.push([`template ${shape} ${size}×${size}`, { size, cells: shapeTemplate(size, shape)!.cells }])
}

describe('pattern generator benchmark', () => {
  it('measures success and time per drawing', () => {
    const lines = ['| drawing | painted cells | ok | median ms | max ms | mean attempts |', '|---|---|---|---|---|---|']
    for (const [name, pattern] of CASES) {
      expect(validatePattern(pattern), name).toBeNull()
      const times: number[] = []
      let ok = 0
      let attempts = 0
      for (let seed = 1; seed <= SEEDS; seed++) {
        const t0 = performance.now()
        const result = generateLevel({ size: pattern.size, seed, pattern })
        times.push(performance.now() - t0)
        if (result.ok) ok++
        attempts += result.attempts
      }
      times.sort((a, b) => a - b)
      const painted = pattern.cells.filter((id) => id >= 0).length
      lines.push(
        `| ${name} | ${painted} | ${ok}/${SEEDS} | ${(times[SEEDS >> 1] as number).toFixed(0)} | ${(times[SEEDS - 1] as number).toFixed(0)} | ${(attempts / SEEDS).toFixed(1)} |`,
      )
      writeFileSync('bench/patterns-last-run.md', lines.join('\n') + '\n') // partial results survive a stop
    }
  })
})
