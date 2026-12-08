import { Pixels } from './pixel'
import { INK, overlay, type Look, type Palette } from './sprites'

/**
 * Park visitors in old-school cartoon pixel art (14×18 pixels) and
 * their emote bubbles. Drawn for this game: no sprite of any existing game.
 */

const STAND = [
  '.....KKKK.....',
  '....KHHHHK....',
  '...KHHHHHHK...',
  '...KHSSSSHK...',
  '...KSESSESK...',
  '...KSSSSSSK...',
  '....KSMMSK....',
  '.....KSSK.....',
  '....KTTTTK....',
  '...KTTTTTTK...',
  '..KTKTTTTKTK..',
  '..KSKTTTTKSK..',
  '...KKPPPPKK...',
  '....KPPPPK....',
  '....KPKKPK....',
  '....KPKKPK....',
  '....KBKKBK....',
  '...KBBKKBBK...',
]

/** Second walking frame: legs apart. */
const STEP = overlay(STAND, [
  '', '', '', '', '', '', '', '', '', '', '', '', '', '',
  '...KPK..KPK...',
  '...KPK..KPK...',
  '...KBK..KBK...',
  '..KBBK..KBBK..',
])

/** Arms up, mouth open: screaming on a ride or cheering. */
const ARMS_UP = [
  '.KS..KKKK..SK.',
  '.KT.KHHHHK.TK.',
  '.KTKHHHHHHKTK.',
  '.KTKHSSSSHKTK.',
  '.KTKSESSESKTK.',
  '.KTKSSSSSSKTK.',
  '.KTKKSOOSKKTK.',
  '..KTKKSSKKTK..',
  '...KTTTTTTK...',
  '...KTTTTTTK...',
  '...KTTTTTTK...',
  '...KTTTTTTK...',
  ...STAND.slice(12),
]

/** Sick: green skin and a stream of green running down to a puddle. */
const SICK = overlay(STAND, [
  '', '', '', '',
  '...KSXSSXSK...',
  '',
  '....KSVVSK....',
  '......VV......',
  '......VV......',
  '.....VVV......',
  '......VV......',
  '.....VV.......',
  '......VV......',
  '......V.......',
  '.....VV.......',
  '......V.......',
  '.....VVV......',
  '..VVVVVVVVVV..',
])

const HATS: Record<string, readonly string[]> = {
  none: [],
  cap: ['....CCCCC.....', '...CCCCCCCC...'],
  sunhat: ['....CCCCCC....', '..CCCCCCCCCC..'],
  bun: ['.....HHH......', '....KHHHHK....'],
}

export type Pose = 'stand' | 'step' | 'up' | 'sick'

function palette(look: Look, pose: Pose): Palette {
  return {
    K: INK,
    H: look.hair,
    S: pose === 'sick' ? '#9fd36a' : look.skin,
    E: INK,
    M: '#a0402a',
    O: '#6a1a10',
    X: '#3a6a20',
    V: '#7cc83c',
    T: look.shirt,
    P: look.pants,
    B: look.shoes ?? '#3a2a1a',
    C: look.hatColor ?? '#e8453c',
  }
}

function rowsFor(look: Look, pose: Pose): string[] {
  const body = pose === 'up' ? ARMS_UP : pose === 'sick' ? SICK : pose === 'step' ? STEP : STAND
  const hat = HATS[look.hat ?? 'none'] ?? []
  return pose === 'up' ? body : overlay(body, hat)
}

/** A visitor inside an SVG, feet at (x, y). Walking alternates two frames. */
export function Visitor({ look, pose = 'stand', walking = false, x, y, px = 2 }: { look: Look; pose?: Pose; walking?: boolean; x: number; y: number; px?: number }) {
  const left = x - 7 * px
  const top = y - 18 * px
  if (walking && pose === 'stand') {
    return (
      <g>
        <g className="park-frame-a">
          <Pixels rows={rowsFor(look, 'stand')} palette={palette(look, 'stand')} px={px} x={left} y={top} />
        </g>
        <g className="park-frame-b">
          <Pixels rows={rowsFor(look, 'step')} palette={palette(look, 'step')} px={px} x={left} y={top} />
        </g>
      </g>
    )
  }
  return <Pixels rows={rowsFor(look, pose)} palette={palette(look, pose)} px={px} x={left} y={top} />
}

// Emote icons, 9×9 pixels, shown in a speech bubble.
const ICONS: Record<string, { rows: readonly string[]; palette: Palette }> = {
  sick: {
    rows: ['..GGGGG..', '.GGGGGGG.', 'GGKGGGKGG', 'GGGGGGGGG', 'GGGKKKGGG', 'GGGKVKGGG', '.GGGVGGG.', '..GGVGG..', '....V....'],
    palette: { G: '#9fd36a', K: INK, V: '#4a9a20' },
  },
  scream: {
    rows: ['.R..R..R.', '.R..R..R.', '.R..R..R.', '.R..R..R.', '.R..R..R.', '.........', '.R..R..R.', '.........', '.........'],
    palette: { R: '#e8302a' },
  },
  dizzy: {
    rows: ['..PPPPP..', '.P.....P.', 'P..PPP..P', 'P.P...P.P', 'P.P.P.P.P', 'P.P..PP.P', 'P..P....P', '.P..PPPP.', '..PP.....'],
    palette: { P: '#8a4bc4' },
  },
  love: {
    rows: ['.........', '.RR...RR.', 'RWRR.RRRR', 'RRRRRRRRR', '.RRRRRRR.', '..RRRRR..', '...RRR...', '....R....', '.........'],
    palette: { R: '#e8302a', W: '#ffb3a8' },
  },
  angry: {
    rows: ['.R.....R.', 'RR.....RR', '..R...R..', '.........', '.........', '.........', '..R...R..', 'RR.....RR', '.R.....R.'],
    palette: { R: '#e8302a' },
  },
  hungry: {
    rows: ['....BBB..', '...BBBBB.', '..BBLBBB.', '..BBBBBB.', '...BBBB..', '..WW.....', '.WW......', 'WWW......', 'W........'],
    palette: { B: '#b86a2a', L: '#e8a060', W: '#fff7ea' },
  },
  sleepy: {
    rows: ['....ZZZZ.', '......Z..', '.....Z...', '....ZZZZ.', 'ZZZ......', '..Z......', '.Z.......', 'ZZZ......', '.........'],
    palette: { Z: '#3f6fd1' },
  },
  laugh: {
    rows: ['..YYYYY..', '.YYYYYYY.', 'YKKYYYKKY', 'BYYYYYYYB', 'BYKKKKKYB', 'YYKRRRKYY', '.YYKKKYY.', '..YYYYY..', '.........'],
    palette: { Y: '#ffc93c', K: INK, B: '#5cb8e4', R: '#e8453c' },
  },
}

export type EmoteKind = keyof typeof ICONS

const BUBBLE = [
  '.KKKKKKKKKKK.',
  'KWWWWWWWWWWWK',
  'KWWWWWWWWWWWK',
  'KWWWWWWWWWWWK',
  'KWWWWWWWWWWWK',
  'KWWWWWWWWWWWK',
  'KWWWWWWWWWWWK',
  'KWWWWWWWWWWWK',
  'KWWWWWWWWWWWK',
  'KWWWWWWWWWWWK',
  'KWWWWWWWWWWWK',
  '.KKKKWWKKKKK.',
  '....KWK......',
  '....KK.......',
]

/** Emote bubble whose tail points at (x, y). */
export function Emote({ kind, x, y, px = 2, className }: { kind: EmoteKind; x: number; y: number; px?: number; className?: string }) {
  const icon = ICONS[kind]!
  const left = x - 5 * px
  const top = y - 14 * px
  return (
    <g className={className} style={{ transformOrigin: `${x}px ${y}px` }}>
      <Pixels rows={BUBBLE} palette={{ K: INK, W: '#ffffff' }} px={px} x={left} y={top} />
      <Pixels rows={icon.rows} palette={icon.palette} px={px} x={left + 2 * px} y={top + 1.5 * px} />
    </g>
  )
}

/** Visitor and optional emote as a small standalone SVG (for HTML screens). */
export function VisitorBadge({ look, pose = 'stand', walking = false, emote, px = 2, className }: { look: Look; pose?: Pose; walking?: boolean; emote?: EmoteKind; px?: number; className?: string }) {
  const w = 22 * px
  const h = 34 * px
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className={className} aria-hidden="true" overflow="visible">
      <Visitor look={look} pose={pose} walking={walking} x={7 * px} y={h} px={px} />
      {emote && <Emote kind={emote} x={10 * px} y={h - 19 * px} px={px} className="park-emote-loop" />}
    </svg>
  )
}
