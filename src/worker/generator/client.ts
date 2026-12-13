import type { GenerateProgress, GenerateResult } from '../../engine/generate/generator'
import type { Pattern } from '../../engine/generate/pattern'
import type { GenerateRequest, GenerateResponse } from './messages'

export interface GenerationJob {
  /** Resolves with the result, or with null when cancelled. */
  result: Promise<GenerateResult | null>
  cancel(): void
}

/** Runs one generation in a fresh worker. Cancelling terminates the worker at once. */
export function startGeneration(
  size: number,
  seed: number,
  onProgress?: (p: GenerateProgress) => void,
  pattern?: Pattern,
  maxAttempts?: number,
): GenerationJob {
  const worker = new Worker(new URL('./generator.worker.ts', import.meta.url), { type: 'module' })
  let settle: (value: GenerateResult | null) => void = () => {}
  const result = new Promise<GenerateResult | null>((resolve, reject) => {
    settle = resolve
    worker.onmessage = (event: MessageEvent<GenerateResponse>) => {
      const message = event.data
      if (message.type === 'progress') {
        onProgress?.(message.progress)
      } else {
        worker.terminate()
        resolve(message.result)
      }
    }
    worker.onerror = (event) => {
      worker.terminate()
      reject(new Error(event.message))
    }
  })
  const request: GenerateRequest = { type: 'generate', size, seed, pattern, maxAttempts }
  worker.postMessage(request)
  return {
    result,
    cancel: () => {
      worker.terminate()
      settle(null)
    },
  }
}
