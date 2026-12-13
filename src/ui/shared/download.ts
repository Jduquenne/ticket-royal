import type { Level } from '../../engine/core/level'
import { exportLevel, type LevelFileError } from '../../engine/io/levelFile'

/** Saves the level as a JSON file (after the uniqueness proof). Returns the error if refused. */
export function downloadLevel(level: Level): LevelFileError | null {
  const exported = exportLevel(level)
  if (!exported.ok) return exported.error
  const url = URL.createObjectURL(new Blob([exported.text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `queens-${level.size}x${level.size}.json`
  link.click()
  URL.revokeObjectURL(url)
  return null
}
