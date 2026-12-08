import type { ReactNode } from 'react'
import { INK } from './sprites'

/**
 * The small scene of each Land card, drawn on a 96×32 pixel
 * canvas with rectangles only, so it scales up as chunky pixel art. A few parts move.
 */

const W = 96
const H = 32

function r(x: number, y: number, w: number, h: number, fill: string, key?: string | number) {
  return <rect key={key ?? `${x}-${y}-${w}-${h}-${fill}`} x={x} y={y} width={w} height={h} fill={fill} />
}

/** Pixel triangle (roof), optionally with vertical stripes. */
function roof(cx: number, top: number, h: number, a: string, b?: string): ReactNode[] {
  const out: ReactNode[] = []
  for (let i = 0; i < h; i++) {
    if (!b) out.push(r(cx - i, top + i, 2 * i + 1, 1, a, `roof-${cx}-${top}-${i}`))
    else for (let x = cx - i; x <= cx + i; x++) out.push(r(x, top + i, 1, 1, Math.floor((x - cx + 64) / 2) % 2 ? a : b, `roof-${cx}-${top}-${i}-${x}`))
  }
  return out
}

function Frame({ children, label }: { children: ReactNode; label: string }) {
  return (
    <svg className="park-scene" viewBox={`0 0 ${W} ${H}`} shapeRendering="crispEdges" role="img" aria-label={label} preserveAspectRatio="xMidYMid slice">
      {children}
    </svg>
  )
}

function FairgroundScene({ label }: { label: string }) {
  return (
    <Frame label={label}>
      {r(0, 0, W, H, '#9ed8f6')}
      {r(6, 4, 10, 2, '#ffffff')}
      {r(4, 5, 14, 2, '#ffffff')}
      {r(70, 3, 12, 2, '#ffffff')}
      {r(0, 24, W, 8, '#7cc35a')}
      {r(0, 24, W, 1, '#5fa845')}
      {/* Garland of flags */}
      {[...Array(12).keys()].map((i) => r(4 + i * 8, 8 + (i % 2), 3, 2, ['#e8453c', '#ffc93c', '#3f6fd1'][i % 3]!, `flag-${i}`))}
      {/* Big striped tent */}
      {roof(30, 9, 9, '#e8453c', '#fff7ea')}
      {r(22, 18, 17, 7, '#fff7ea')}
      {r(22, 18, 1, 7, INK)}
      {r(38, 18, 1, 7, INK)}
      {r(28, 20, 5, 5, '#4a2e1a')}
      {r(30, 6, 1, 3, INK)}
      {r(31, 6, 3, 2, '#ffc93c')}
      {/* Ferris wheel turning */}
      <g className="park-spin" style={{ transformOrigin: '70px 14px' }}>
        <circle cx={70} cy={14} r={9} fill="none" stroke="#e8453c" strokeWidth={1.4} />
        {[0, 45, 90, 135].map((a) => (
          <line key={a} x1={70 + 9 * Math.cos((a * Math.PI) / 180)} y1={14 + 9 * Math.sin((a * Math.PI) / 180)} x2={70 - 9 * Math.cos((a * Math.PI) / 180)} y2={14 - 9 * Math.sin((a * Math.PI) / 180)} stroke="#fff7ea" strokeWidth={0.6} />
        ))}
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => r(70 + 9 * Math.cos((i * Math.PI) / 4) - 1.5, 14 + 9 * Math.sin((i * Math.PI) / 4) - 1, 3, 2, ['#ffc93c', '#3f6fd1', '#2f8f3a', '#b05ad0'][i % 4]!, `cab-${i}`))}
      </g>
      {r(66, 14, 2, 11, '#8a5a33')}
      {r(72, 14, 2, 11, '#8a5a33')}
      {/* Candy stall */}
      {r(48, 19, 10, 6, '#ffd6e8')}
      {r(47, 17, 12, 2, '#ff7fa8')}
      {r(52, 21, 2, 4, '#4a2e1a')}
    </Frame>
  )
}

function MineScene({ label }: { label: string }) {
  return (
    <Frame label={label}>
      {r(0, 0, W, H, '#f7c27a')}
      {r(78, 3, 6, 6, '#fff1b0')}
      {r(0, 10, 30, 14, '#c8703a')}
      {r(4, 7, 18, 3, '#c8703a')}
      {r(60, 12, 36, 12, '#b5602e')}
      {r(68, 9, 20, 3, '#b5602e')}
      {r(0, 24, W, 8, '#e2b06a')}
      {/* Wooden shed and water tower */}
      {r(36, 14, 20, 10, '#9a6538')}
      {roof(46, 8, 7, '#6b3f1f')}
      {r(42, 18, 4, 6, '#3a2414')}
      {r(49, 16, 4, 3, '#ffe066')}
      {r(14, 8, 8, 7, '#8a5a33')}
      {r(13, 7, 10, 2, '#6b3f1f')}
      {r(15, 15, 1, 9, '#6b3f1f')}
      {r(20, 15, 1, 9, '#6b3f1f')}
      {/* Rails and a mine cart going back and forth */}
      {r(0, 27, W, 1, '#6b3f1f')}
      {[...Array(16).keys()].map((i) => r(2 + i * 6, 28, 3, 1, '#8a5a33', `tie-${i}`))}
      <g className="park-cart">
        {r(58, 22, 10, 5, '#6a6a7a')}
        {r(58, 21, 10, 1, INK)}
        {r(60, 20, 2, 2, '#ffc93c')}
        {r(64, 19, 2, 3, '#ffc93c')}
        {r(59, 27, 2, 1, INK)}
        {r(65, 27, 2, 1, INK)}
      </g>
      {/* Cactus */}
      {r(86, 16, 3, 9, '#3f8a34')}
      {r(83, 18, 3, 2, '#3f8a34')}
      {r(83, 15, 2, 3, '#3f8a34')}
      {r(89, 19, 3, 2, '#3f8a34')}
      {r(91, 16, 2, 3, '#3f8a34')}
    </Frame>
  )
}

function GhostScene({ label }: { label: string }) {
  return (
    <Frame label={label}>
      {r(0, 0, W, H, '#3b2a5a')}
      {[[8, 4], [20, 9], [52, 3], [88, 8], [64, 6]].map(([x, y]) => r(x!, y!, 1, 1, '#fff1b0', `star-${x}`))}
      {r(74, 3, 7, 7, '#f5e9b0')}
      {r(76, 3, 5, 5, '#3b2a5a')}
      {r(0, 24, W, 8, '#3f4a2e')}
      {/* Haunted house with flickering windows */}
      {r(30, 12, 26, 12, '#6a4a8a')}
      {roof(43, 4, 9, '#3a2450')}
      {r(52, 6, 3, 6, '#3a2450')}
      {r(40, 17, 6, 7, '#1d1030')}
      <g className="park-flicker">
        {r(33, 15, 4, 4, '#ffe066')}
        {r(49, 15, 4, 4, '#ffe066')}
        {r(41, 8, 4, 3, '#ffe066')}
      </g>
      {/* Ghost train rails */}
      {r(0, 27, W, 1, '#2b1a10')}
      {r(8, 21, 12, 5, '#8a1a2a')}
      {r(9, 20, 3, 1, '#ffe066')}
      {r(22, 22, 8, 4, '#8a1a2a')}
      {/* Dead tree */}
      {r(68, 12, 2, 12, '#2b1a10')}
      {r(64, 14, 4, 1, '#2b1a10')}
      {r(70, 12, 5, 1, '#2b1a10')}
      {r(63, 12, 1, 2, '#2b1a10')}
      {/* Floating ghost */}
      <g className="park-hover">
        {r(80, 13, 8, 8, '#ffffff')}
        {r(81, 12, 6, 1, '#ffffff')}
        {r(80, 21, 2, 2, '#ffffff')}
        {r(83, 21, 2, 2, '#ffffff')}
        {r(86, 21, 2, 2, '#ffffff')}
        {r(82, 15, 1, 2, INK)}
        {r(85, 15, 1, 2, INK)}
        {r(83, 18, 2, 1, INK)}
      </g>
    </Frame>
  )
}

function SpaceScene({ label }: { label: string }) {
  return (
    <Frame label={label}>
      {r(0, 0, W, H, '#1d2550')}
      <g className="park-twinkle">
        {[[6, 3], [18, 10], [34, 4], [46, 12], [58, 2], [90, 5], [80, 14], [26, 16]].map(([x, y]) => r(x!, y!, 1, 1, '#ffffff', `s-${x}`))}
      </g>
      {/* Ringed planet */}
      <circle cx={80} cy={9} r={5} fill="#ff9a5a" />
      {r(72, 9, 16, 1, '#ffe0a0')}
      {r(0, 25, W, 7, '#6a7390')}
      {r(0, 25, W, 1, '#8a93b0')}
      {/* Launch tower and rocket */}
      {r(28, 6, 2, 19, '#c8c8d8')}
      {[...Array(6).keys()].map((i) => r(30, 8 + i * 3, 3, 1, '#c8c8d8', `arm-${i}`))}
      <g className="park-hover">
        {roof(40, 3, 4, '#e8453c')}
        {r(37, 7, 7, 13, '#f2f2f6')}
        {r(39, 10, 3, 3, '#3f9fe0')}
        {r(35, 16, 2, 5, '#e8453c')}
        {r(44, 16, 2, 5, '#e8453c')}
        {r(38, 20, 5, 2, '#ffc93c')}
      </g>
      {/* Space ride: little saucers on a pole */}
      {r(62, 14, 2, 11, '#c8c8d8')}
      <g className="park-spin" style={{ transformOrigin: '63px 14px' }}>
        {r(52, 13, 22, 1, '#c8c8d8')}
        {r(50, 12, 5, 3, '#4fbfa0')}
        {r(71, 12, 5, 3, '#ffc93c')}
      </g>
    </Frame>
  )
}

function WaterScene({ label }: { label: string }) {
  return (
    <Frame label={label}>
      {r(0, 0, W, H, '#b4e6fa')}
      {r(10, 4, 6, 6, '#fff1b0')}
      {r(0, 22, W, 10, '#4cb3e8')}
      <g className="park-wave">
        {[...Array(10).keys()].map((i) => r(4 + i * 10, 24 + (i % 2) * 3, 4, 1, '#bfeaff', `w-${i}`))}
      </g>
      {/* Water slide tower and curly slides */}
      {r(30, 6, 10, 16, '#e9cf8f')}
      {r(29, 5, 12, 2, '#e8862a')}
      {[0, 1, 2, 3, 4, 5].map((i) => r(40 + i * 3, 7 + i * 2, 4, 2, '#ffc93c', `sl-${i}`))}
      {[0, 1, 2, 3, 4].map((i) => r(56 - i * 2, 19 + i, 4, 2, '#ffc93c', `sl2-${i}`))}
      {[0, 1, 2, 3, 4, 5, 6].map((i) => r(28 - i * 3, 9 + i * 2, 4, 2, '#3f6fd1', `sb-${i}`))}
      {/* Palm tree */}
      {r(76, 10, 2, 13, '#9a6538')}
      {r(70, 8, 7, 2, '#3f9a3a')}
      {r(77, 8, 7, 2, '#3f9a3a')}
      {r(72, 6, 10, 2, '#5fb84a')}
      {r(68, 10, 3, 2, '#3f9a3a')}
      {r(83, 10, 3, 2, '#3f9a3a')}
      {/* Float ring */}
      {r(62, 25, 6, 1, '#e8453c')}
      {r(61, 26, 1, 2, '#e8453c')}
      {r(68, 26, 1, 2, '#e8453c')}
      {r(62, 28, 6, 1, '#e8453c')}
    </Frame>
  )
}

/** The scene of a Land theme. */
export function LandScene({ theme, label }: { theme: 'fair' | 'mine' | 'ghost' | 'space' | 'water'; label: string }) {
  if (theme === 'mine') return <MineScene label={label} />
  if (theme === 'ghost') return <GhostScene label={label} />
  if (theme === 'space') return <SpaceScene label={label} />
  if (theme === 'water') return <WaterScene label={label} />
  return <FairgroundScene label={label} />
}
