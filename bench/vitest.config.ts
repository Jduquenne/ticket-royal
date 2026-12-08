import { defineConfig } from 'vitest/config'

// Benchmarks are slow on purpose: kept out of `npm test`, run with `npm run bench`.
export default defineConfig({
  test: {
    include: ['bench/**/*.bench.test.ts'],
    testTimeout: 600_000,
  },
})
