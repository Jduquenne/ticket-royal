/** Pixel sprite data of the park theme (D-023), shared by the sprite components. */

export type Palette = Readonly<Record<string, string>>

export const INK = '#2b1a10'

/** Replaces the cells of `base` where `over` is not '.', so poses and hats are small overlays. */
export function overlay(base: readonly string[], over: readonly string[]): string[] {
  return base.map((row, y) => {
    const top = over[y]
    if (!top) return row
    return [...row].map((ch, x) => (top[x] && top[x] !== '.' ? top[x] : ch)).join('')
  })
}

export interface Look {
  hair: string
  skin: string
  shirt: string
  pants: string
  shoes?: string
  hat?: 'none' | 'cap' | 'sunhat' | 'bun'
  hatColor?: string
}

export const LOOKS: readonly Look[] = [
  { hair: '#5a3418', skin: '#f2c49b', shirt: '#e8453c', pants: '#2f5fb0', hat: 'cap', hatColor: '#2f8f3a' },
  { hair: '#e8b040', skin: '#f6d3b0', shirt: '#3f9fe0', pants: '#6a4a2a', hat: 'bun' },
  { hair: '#2b1a10', skin: '#a8714a', shirt: '#ffc93c', pants: '#3a3a5a' },
  { hair: '#c8c8c8', skin: '#f2c49b', shirt: '#4fbfa0', pants: '#c9a46a', hat: 'sunhat', hatColor: '#e6d29a' },
  { hair: '#8a3a1a', skin: '#f6d3b0', shirt: '#b05ad0', pants: '#2b4a8a' },
  { hair: '#2b1a10', skin: '#7a4a2a', shirt: '#ff8a3d', pants: '#2f5fb0', hat: 'cap', hatColor: '#e8453c' },
  { hair: '#5a3418', skin: '#f2c49b', shirt: '#ffffff', pants: '#e8453c' },
]
