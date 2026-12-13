import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Level } from '../../engine/core/level'
import type { GenerateProgress } from '../../engine/generate/generator'
import { importLevel, type LevelFileError } from '../../engine/io/levelFile'
import { startGeneration, type GenerationJob } from '../../worker/generator/client'
import { downloadLevel } from '../shared/download'
import { randomSeedText, toSeed } from '../shared/seed'

export interface Loaded {
  level: Level
  label: string
  startedAt: number
}

/**
 * Free play state: the level being played, its generation and files. Held by the App so the level
 * survives a visit to another screen (campaign, editor, palette).
 */
export function useFreePlay() {
  const { t } = useTranslation()
  const [size, setSize] = useState(8)
  const [seedText, setSeedText] = useState('')
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [progress, setProgress] = useState<GenerateProgress | null>(null)
  const [failed, setFailed] = useState(false)
  const [fileError, setFileError] = useState<LevelFileError | null>(null)
  const job = useRef<GenerationJob | null>(null)

  const generate = useCallback(async (size: number, seedText: string) => {
    job.current?.cancel()
    const text = seedText.trim() || randomSeedText()
    setSeedText(text)
    setFailed(false)
    setFileError(null)
    setProgress({ attempt: 1, maxAttempts: 0, checks: 0 })
    const current = startGeneration(size, toSeed(text), setProgress)
    job.current = current
    const result = await current.result
    if (job.current !== current) return // superseded or cancelled
    job.current = null
    setProgress(null)
    if (!result) return
    if (!result.ok) {
      setFailed(true)
      return
    }
    setLoaded({ level: result.level, label: t('game.levelInfo', { size, seed: text }), startedAt: performance.now() })
  }, [t])

  const cancel = () => {
    job.current?.cancel()
    job.current = null
    setProgress(null)
  }

  const play = (level: Level, label: string) => {
    cancel()
    setFailed(false)
    setFileError(null)
    setLoaded({ level, label, startedAt: performance.now() })
  }

  const upload = async (file: File) => {
    cancel()
    const imported = importLevel(await file.text())
    if (!imported.ok) {
      setFileError(imported.error)
      return
    }
    setFileError(null)
    setFailed(false)
    const size = imported.level.size
    setLoaded({ level: imported.level, label: t('files.imported', { size }), startedAt: performance.now() })
  }

  const download = (level: Level) => setFileError(downloadLevel(level))

  // First level on load. Starting the worker syncs with an external system, hence the effect.
  useEffect(() => {
    // eslint-disable-next-line react/set-state-in-effect
    void generate(8, '')
    return () => job.current?.cancel()
  }, [generate])

  return { size, setSize, seedText, setSeedText, loaded, progress, failed, fileError, generate, cancel, play, upload, download }
}

export type FreePlayState = ReturnType<typeof useFreePlay>
