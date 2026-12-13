import { appendFileSync, writeFileSync } from 'node:fs'
import { describe, it } from 'vitest'
import { campaignLevel, drawingFor } from '@/engine/campaign/levels'

const drawable = (n: number) => drawingFor(n) !== null

// Run with `npm run bench`. Time to find each campaign level (D-017): first two paliers,
// then a sample of later ones. Result: bench/campaign-last-run.md.

const LEVELS = [...Array.from({ length: 20 }, (_, i) => i + 1), 45, 50, 95, 100, 101, 105, 110, 205, 210, 1000]

describe('campaign benchmark', () => {
  it('finds each level', () => {
    const lines = ['| level | tier | size | drawn | rating found | seeds tried | ms |', '|---|---|---|---|---|---|---|']
    for (const n of LEVELS) {
      const t0 = performance.now()
      const found = campaignLevel(n)
      const ms = performance.now() - t0
      lines.push(`| ${n} | ${found.step.tier} | ${found.step.size} | ${found.step.text ?? ''} | ${found.tier} | ${found.tries} | ${ms.toFixed(0)} |`)
      writeFileSync('bench/campaign-last-run.md', lines.join('\n') + '\n')
    }
  })
})

describe('campaign drawings', () => {
  it('counts multiples of 5 that can be drawn', () => {
    const lines: string[] = []
    for (const [from, to] of [[5, 95], [100, 995], [1000, 2000]] as const) {
      let drawn = 0
      let total = 0
      for (let n = from; n <= to; n += 5) {
        total++
        // campaignLevel is too slow for all; check the drawing step only.
        if (drawable(n)) drawn++
      }
      lines.push(`levels ${from}–${to}: number drawn on ${drawn} of ${total}`)
    }
    appendFileSync('bench/campaign-last-run.md', '\n' + lines.join('\n') + '\n')
  })
})
