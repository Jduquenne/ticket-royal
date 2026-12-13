import { seedFromText } from '../../engine/core/prng'

/** A typed seed: a number is used as is, any other text is hashed. */
export function toSeed(text: string): number {
  return /^\d+$/.test(text) ? Number(text) >>> 0 : seedFromText(text)
}

export const randomSeedText = () => String(Math.floor(Math.random() * 1_000_000))
