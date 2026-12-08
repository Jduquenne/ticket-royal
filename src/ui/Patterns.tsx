import type { ReactNode } from 'react'
import { REGION_STYLES, patternId, type PatternKind } from './palette'

/** Pattern tile size in board units (a cell is CELL = 40 units). */
const T = 10

/**
 * SVG <pattern> definitions, one per region style. Thin, low-contrast strokes so they never
 * compete with the cross and the queen, which are drawn bold with a halo.
 */
export function PatternDefs() {
  return (
    <defs>
      {REGION_STYLES.map((style, index) => (
        <pattern key={index} id={patternId(index)} width={T} height={T} patternUnits="userSpaceOnUse">
          <g stroke={style.ink} fill="none" strokeWidth={1.2}>
            {shape(style.pattern, style.ink)}
          </g>
        </pattern>
      ))}
    </defs>
  )
}

function shape(kind: PatternKind, ink: string): ReactNode {
  switch (kind) {
    case 'diagonalUp':
      return <path d={`M0,${T} L${T},0 M-2,2 L2,-2 M${T - 2},${T + 2} L${T + 2},${T - 2}`} />
    case 'diagonalDown':
      return <path d={`M0,0 L${T},${T} M${T - 2},-2 L${T + 2},2 M-2,${T - 2} L2,${T + 2}`} />
    case 'horizontal':
      return <path d={`M0,${T / 2} H${T}`} />
    case 'vertical':
      return <path d={`M${T / 2},0 V${T}`} />
    case 'dots':
      return <circle cx={T / 2} cy={T / 2} r={1.6} fill={ink} stroke="none" />
    case 'rings':
      return <circle cx={T / 2} cy={T / 2} r={2.6} />
    case 'grid':
      return <path d={`M0,0.5 H${T} M0.5,0 V${T}`} strokeWidth={0.9} />
    case 'checker':
      return <path d={`M0,0 H${T / 2} V${T / 2} H0 Z M${T / 2},${T / 2} H${T} V${T} H${T / 2} Z`} fill={ink} stroke="none" opacity={0.55} />
    case 'waves':
      return <path d={`M0,${T / 2} Q${T / 4},${T / 2 - 3} ${T / 2},${T / 2} T${T},${T / 2}`} />
    case 'zigzag':
      return <path d={`M0,${T * 0.7} L${T / 2},${T * 0.3} L${T},${T * 0.7}`} />
    case 'triangles':
      return <path d={`M${T / 2},${T * 0.25} L${T * 0.8},${T * 0.75} L${T * 0.2},${T * 0.75} Z`} fill={ink} stroke="none" />
    case 'bricks':
      return <path d={`M0,0.5 H${T} M0,${T / 2 + 0.5} H${T} M${T / 2},0.5 V${T / 2 + 0.5} M0.5,${T / 2 + 0.5} V${T}`} strokeWidth={0.9} />
  }
}
