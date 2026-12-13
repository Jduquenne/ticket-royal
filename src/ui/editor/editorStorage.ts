import { MAX_SIZE, MIN_SIZE, validateLevel, type Level } from '../../engine/core/level'
import { STYLE_COUNT, checkUnique } from '../../engine/io/levelFile'

/**
 * The editor's work, kept in localStorage so a page reload (or a dev-server update) loses nothing:
 * the drawing and the last level generated from it (D-014).
 */
export interface EditorDraft {
  size: number
  /** Zone index per cell, -1 for free. */
  cells: number[]
  /** Style per zone. */
  zoneStyles: number[]
  /** Muted background around the drawing (D-015). */
  muted: boolean
  created: { level: Level; seed: string } | null
}

const KEY = 'queens.editor'

export function emptyDraft(size = 10): EditorDraft {
  return { size, cells: new Array<number>(size * size).fill(-1), zoneStyles: [0], muted: true, created: null }
}

const isInt = (v: unknown, min: number, max: number) => Number.isInteger(v) && (v as number) >= min && (v as number) <= max

/** The saved draft, or null when there is none or it is damaged. The saved level is re-proven unique. */
export function loadDraft(): EditorDraft | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const data = JSON.parse(raw) as Partial<EditorDraft>
    const { size, cells, zoneStyles } = data
    if (!isInt(size, MIN_SIZE, MAX_SIZE) || !Array.isArray(cells) || !Array.isArray(zoneStyles)) return null
    const n = size as number
    if (zoneStyles.length > n || !zoneStyles.every((s) => isInt(s, 0, STYLE_COUNT - 1))) return null
    if (cells.length !== n * n || !cells.every((z) => isInt(z, -1, zoneStyles.length - 1))) return null
    let created: EditorDraft['created'] = null
    const level = data.created?.level
    if (level && typeof data.created?.seed === 'string' && !validateLevel(level) && !checkUnique(level)) {
      created = { level, seed: data.created.seed }
    }
    return { size: n, cells, zoneStyles, muted: data.muted !== false, created }
  } catch {
    return null
  }
}

export function saveDraft(draft: EditorDraft): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(draft))
  } catch {
    // Storage unavailable (private mode): the drawing lasts for this visit only.
  }
}

/** Whether the created level was generated from this exact drawing (zones renumbered as the editor does). */
export function createdMatchesDrawing(draft: EditorDraft): boolean {
  const level = draft.created?.level
  if (!level || level.size !== draft.size) return false
  const used = draft.zoneStyles.map((_, zone) => zone).filter((zone) => draft.cells.includes(zone))
  const newId = new Map(used.map((zone, id) => [zone, id]))
  return draft.cells.every((zone, cell) => {
    const region = level.regions[cell] as number
    return zone < 0 ? region >= used.length : region === newId.get(zone)
  })
}
