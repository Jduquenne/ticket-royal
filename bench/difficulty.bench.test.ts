import { writeFileSync } from 'node:fs'
import { describe, it } from 'vitest'
import { generateLevel } from '@/engine/generate/generator'
import { TIERS, solveLogically } from '@/engine/solve/logicSolver'

// Run with `npm run bench`. Difficulty (D-016) of generated levels: how many fall in each tier,
// and how long rating takes, per size over SEEDS seeds. Result: bench/difficulty-last-run.md.

const SIZES = [6, 8, 10, 12, 14, 16]
const SEEDS = 100

describe('difficulty benchmark', () => {
  it('rates generated levels per size', () => {
    const lines = [
      '| size | easy | medium | hard | expert | needs guessing | rating median ms | rating max ms | mean steps |',
      '|---|---|---|---|---|---|---|---|---|',
    ]
    for (const size of SIZES) {
      const counts: Record<string, number> = { easy: 0, medium: 0, hard: 0, expert: 0, none: 0 }
      const times: number[] = []
      let steps = 0
      for (let seed = 1; seed <= SEEDS; seed++) {
        const result = generateLevel({ size, seed })
        if (!result.ok) continue
        const t0 = performance.now()
        const logic = solveLogically(result.level)
        times.push(performance.now() - t0)
        counts[logic.tier ?? 'none']!++
        steps += Object.values(logic.steps).reduce((a, b) => a + b, 0)
      }
      times.sort((a, b) => a - b)
      lines.push(
        `| ${size} | ${TIERS.map((t) => counts[t]).join(' | ')} | ${counts.none} | ${(times[times.length >> 1] as number).toFixed(0)} | ${(times[times.length - 1] as number).toFixed(0)} | ${(steps / times.length).toFixed(0)} |`,
      )
      writeFileSync('bench/difficulty-last-run.md', lines.join('\n') + '\n') // partial results survive a stop
    }
  })
})
