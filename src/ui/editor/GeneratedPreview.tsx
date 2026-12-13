import { useTranslation } from 'react-i18next'
import type { Level } from '../../engine/core/level'
import { emptyMarks } from '../../engine/play/game'
import { Board } from '../board/Board'

const NO_DEAD = { rows: [], cols: [], regions: [] }
const NO_CONFLICTS = new Set<number>()
const noop = () => {}

export interface Generated {
  level: Level
  seed: string
}

interface GeneratedPreviewProps {
  generated: Generated
  size: number
  colorblind: boolean
  onPlay(): void
  onExport(): void
}

/** The level generated around the drawing, read-only, with play and export. */
export function GeneratedPreview({ generated, size, colorblind, onPlay, onExport }: GeneratedPreviewProps) {
  const { t } = useTranslation()
  return (
    <div className="game">
      <p className="level-info">{t('editor.result', { size, seed: generated.seed })}</p>
      <Board
        level={generated.level}
        marks={emptyMarks(generated.level)}
        conflicts={NO_CONFLICTS}
        dead={NO_DEAD}
        colorblind={colorblind}
        disabled
        onPress={noop}
        onDragOver={noop}
        onRelease={noop}
      />
      <div className="actions">
        <button type="button" onClick={onPlay}>
          {t('editor.play')}
        </button>
        <button type="button" onClick={onExport}>
          {t('files.export')}
        </button>
      </div>
    </div>
  )
}
