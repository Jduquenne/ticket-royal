import type { GenerateProgress, GenerateResult } from '../engine/generator'

export interface GenerateRequest {
  type: 'generate'
  size: number
  seed: number
}

export type GenerateResponse =
  | { type: 'progress'; progress: GenerateProgress }
  | { type: 'done'; result: GenerateResult }
