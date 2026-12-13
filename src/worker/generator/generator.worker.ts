import { generateLevel } from '../../engine/generate/generator'
import type { GenerateRequest, GenerateResponse } from './messages'

// The DOM lib types `self` as a Window; this file runs as a dedicated worker.
const scope = self as unknown as {
  onmessage: ((event: MessageEvent<GenerateRequest>) => void) | null
  postMessage(message: GenerateResponse): void
}

const PROGRESS_EVERY = 20 // checks between progress messages

scope.onmessage = (event) => {
  const { size, seed, pattern, maxAttempts } = event.data
  const result = generateLevel({
    size,
    seed,
    pattern,
    maxAttempts,
    onProgress: (progress) => {
      if (progress.checks % PROGRESS_EVERY === 0) scope.postMessage({ type: 'progress', progress })
    },
  })
  scope.postMessage({ type: 'done', result })
}
