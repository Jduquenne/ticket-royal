import { useTranslation } from 'react-i18next'
import { MAX_STARS } from '../../engine/campaign/run'
import { PixelStar, PlayIcon, RestartIcon } from '../park/icons'
import { Mascot } from '../park/Mascot'
import { VisitorBadge } from '../park/people'
import { LOOKS } from '../park/sprites'

const CONFETTI_COLORS = ['#e8453c', '#ffc93c', '#3f6fd1', '#2f8f3a', '#8a4bc4', '#ff7fa8']
const BURSTS: readonly [number, number, string, number][] = [
  [70, 70, '#ff7fa8', 0],
  [290, 60, '#ffc93c', 0.6],
  [180, 40, '#5cb8e4', 1.2],
  [110, 130, '#8a4bc4', 1.8],
  [260, 140, '#2f8f3a', 2.4],
]

interface VictoryProps {
  title: string
  stars: number
  /** Lines under the stars: streak, best stars of a replayed level. */
  lines: readonly string[]
  nextText: string
  onNext(): void
  onReplay(): void
}

/**
 * Level complete (D-025): stars pop in one by one, fireworks, falling confetti, visitors cheering.
 * Drawn over the level. Positions come from the index, not from Math.random, so the render stays
 * pure.
 */
export function Victory({ title, stars, lines, nextText, onNext, onReplay }: VictoryProps) {
  const { t } = useTranslation()
  return (
    <div className="overlay victory" role="dialog" aria-modal="true" aria-label={title}>
      <div className="victory-rays" aria-hidden="true" />
      <div className="victory-confetti" aria-hidden="true">
        {Array.from({ length: 36 }, (_, i) => (
          <span
            key={i}
            style={{
              left: `${(i * 37) % 100}%`,
              background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
              animationDelay: `${((i * 13) % 30) / 10}s`,
              animationDuration: `${2.6 + ((i * 7) % 15) / 10}s`,
              width: i % 3 === 0 ? 6 : 9,
            }}
          />
        ))}
      </div>
      <svg className="victory-fireworks" viewBox="0 0 360 200" aria-hidden="true">
        {BURSTS.map(([x, y, color, delay]) => (
          <g key={`${x}-${y}`} className="victory-burst" style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${delay}s` }}>
            {Array.from({ length: 12 }, (_, k) => {
              const a = (k / 12) * Math.PI * 2
              return (
                <line
                  key={k}
                  x1={x + Math.cos(a) * 8}
                  y1={y + Math.sin(a) * 8}
                  x2={x + Math.cos(a) * 26}
                  y2={y + Math.sin(a) * 26}
                  stroke={color}
                  strokeWidth={3}
                  strokeLinecap="round"
                />
              )
            })}
          </g>
        ))}
      </svg>

      <div className="card victory-card">
        <h1 className="victory-title">{title}</h1>
        <div className="victory-stars" role="img" aria-label={t('ui.starsLabel', { count: stars })}>
          {Array.from({ length: MAX_STARS }, (_, i) => (
            <span key={i} className="victory-star" style={{ animationDelay: `${0.3 + i * 0.35}s` }}>
              <PixelStar filled={i < stars} size={i === 1 ? 74 : 60} />
            </span>
          ))}
        </div>
        {lines.map((line) => (
          <p key={line} className="victory-line">
            {line}
          </p>
        ))}
        <div className="victory-crowd" aria-hidden="true">
          {LOOKS.slice(0, 6).map((look, i) => (
            <span key={i} className="victory-cheer" style={{ animationDelay: `${i * 0.12}s` }}>
              <VisitorBadge look={look} pose="up" />
            </span>
          ))}
        </div>
        <div className="guide guide-center">
          <Mascot mood="happy" size={56} />
          <p className="bubble">{t('campaign.victory.visitors')}</p>
        </div>
        <div className="big-actions">
          <button type="button" className="chunky" onClick={onReplay} aria-label={t('campaign.victory.replay')}>
            <RestartIcon />
          </button>
          <button type="button" className="chunky chunky-green chunky-wide" onClick={onNext}>
            <PlayIcon />
            <span>{nextText}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
