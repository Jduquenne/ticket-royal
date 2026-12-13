import type { GenerateProgress, GenerateResult } from '../../engine/generate/generator'
import type { Pattern } from '../../engine/generate/pattern'

export interface GenerateRequest {
  type: 'generate'
  size: number
  seed: number
  pattern?: Pattern
  maxAttempts?: number
}

export type GenerateResponse =
  | { type: 'progress'; progress: GenerateProgress }
  | { type: 'done'; result: GenerateResult }
