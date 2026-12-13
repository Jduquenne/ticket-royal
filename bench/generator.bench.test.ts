import { writeFileSync } from 'node:fs'
import { describe, it } from 'vitest'
import { generateLevel } from '@/engine/generate/generator'

// Run with `npm run bench`. Generation time per size over SEEDS seeds. Result: bench/generator-last-run.md.

const SIZES = [4, 6, 8, 10, 12, 14, 16]
const SEEDS = 20

describe('generator benchmark', () => {
  it('measures generation time per size', () => {
    const lines = ['| size | ok | median ms | max ms | mean attempts | mean checks |', '|---|---|---|---|---|---|']
    for (const size of SIZES) {
      const times: number[] = []
      let ok = 0
      let attempts = 0
      let checks = 0
      for (let seed = 1; seed <= SEEDS; seed++) {
        const t0 = performance.now()
        const result = generateLevel({ size, seed })
        times.push(performance.now() - t0)
        if (result.ok) ok++
        attempts += result.attempts
        checks += result.checks
      }
      times.sort((a, b) => a - b)
      lines.push(
        `| ${size} | ${ok}/${SEEDS} | ${(times[SEEDS >> 1] as number).toFixed(0)} | ${(times[SEEDS - 1] as number).toFixed(0)} | ${(attempts / SEEDS).toFixed(1)} | ${(checks / SEEDS).toFixed(0)} |`,
      )
    }
    writeFileSync('bench/generator-last-run.md', lines.join('\n') + '\n')
  })
})
