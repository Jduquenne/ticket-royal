import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { QUEEN } from '../../engine/play/game'
import { Board, type BoardView } from '../board/Board'
import { useGame } from '../board/useGame'
import { RedoIcon, RestartIcon, UndoIcon } from '../park/icons'
import { ParkStage } from '../park/ParkStage'
import { useCrowdReactions } from '../park/useCrowdMood'
import { Guide } from '../shared/ScreenParts'
import type { Loaded } from './useFreePlay'

interface FreeGameProps {
  loaded: Loaded
  colorblind: boolean
  autoCross: boolean
  view: BoardView
  /** The level is solved (the timer in the bar stops). */
  onWon(): void
}

/** One free play level: the board with its visitors, the mascot when it has something to say, the undo buttons. */
export function FreeGame({ loaded, colorblind, autoCross, view, onWon }: FreeGameProps) {
  const { t } = useTranslation()
  const game = useGame(loaded.level, autoCross)
  const queens = game.marks.filter((m) => m === QUEEN).length
  const mood = useCrowdReactions({ queens, mistakes: game.conflicts.size, won: game.won })
  // The mascot speaks only when it is useful (D-027): a conflict, the win.
  const say = game.won ? t('game.won') : mood === 'oops' ? t('game.say.oops') : null

  useEffect(() => {
    if (game.won) onWon()
  }, [game.won, onWon])

  return (
    <section className="game">
      <ParkStage mood={mood} paths={view !== 'iso'} below={<Guide mood={mood} text={say} />}>
        <Board
          level={loaded.level}
          marks={game.marks}
          conflicts={game.conflicts}
          dead={game.dead}
          colorblind={colorblind}
          view={view}
          mood={mood}
          disabled={game.won}
          onPress={game.press}
          onDragOver={game.dragOver}
          onRelease={game.release}
        />
      </ParkStage>
      <div className="big-actions">
        <button type="button" className="chunky" onClick={game.undo} disabled={!game.canUndo} aria-label={t('controls.undo')}>
          <UndoIcon />
        </button>
        <button type="button" className="chunky" onClick={game.redo} disabled={!game.canRedo} aria-label={t('controls.redo')}>
          <RedoIcon />
        </button>
        <button type="button" className="chunky" onClick={game.reset} aria-label={t('controls.reset')}>
          <RestartIcon />
        </button>
      </div>
    </section>
  )
}
