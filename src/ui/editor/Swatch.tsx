import { REGION_STYLES, patternId } from '../board/palette'

/** A small square showing a style: color plus its pattern (always, to pick by pattern too). */
export function Swatch({ style }: { style: number }) {
  return (
    <svg className="swatch" viewBox="0 0 20 20" aria-hidden="true">
      <rect width={20} height={20} fill={REGION_STYLES[style]?.color} />
      <rect width={20} height={20} fill={`url(#${patternId(style)})`} />
    </svg>
  )
}
