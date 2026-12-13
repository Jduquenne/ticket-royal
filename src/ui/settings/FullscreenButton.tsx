import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

/** Screen orientation lock: in Chrome on Android, only allowed while in fullscreen. */
type LockableOrientation = ScreenOrientation & { lock?: (orientation: 'landscape') => Promise<void> }

/**
 * Puts the page in fullscreen (hides the status bar, the address bar and the navigation bar) and
 * locks landscape, so the isometric board gets the whole phone screen (D-021). In the settings since
 * D-027: floating over the level it covered a button. Hidden where the browser has no fullscreen.
 */
export function FullscreenButton() {
  const { t } = useTranslation()
  const [on, setOn] = useState(() => document.fullscreenElement !== null)

  useEffect(() => {
    const update = () => setOn(document.fullscreenElement !== null)
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])

  if (!document.fullscreenEnabled) return null

  const toggle = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen() // also releases the orientation lock
        return
      }
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
      await (screen.orientation as LockableOrientation).lock?.('landscape')
    } catch {
      // Refused (no lock on this device, or the user said no): the page stays as it is.
    }
  }

  return (
    <button type="button" className="fullscreen-button" onClick={() => void toggle()}>
      {on ? t('fullscreen.exit') : t('fullscreen.enter')}
    </button>
  )
}
