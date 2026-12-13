import { useState } from 'react'
import { PalettePreview } from '../ui/board/PalettePreview'
import { Campaign } from '../ui/campaign/Campaign'
import { Editor } from '../ui/editor/Editor'
import { FreePlay } from '../ui/freePlay/FreePlay'
import { useFreePlay } from '../ui/freePlay/useFreePlay'
import { usePrefs } from '../ui/settings/usePrefs'

type View = 'game' | 'palette' | 'editor' | 'campaign'

/** The screen lives in the URL hash, so a page reload stays on it (D-014). */
const HASHES: Record<View, string> = { game: '', palette: '#couleurs', editor: '#editeur', campaign: '#parcours' }
const viewFromHash = (): View => (Object.keys(HASHES) as View[]).find((v) => v !== 'game' && HASHES[v] === location.hash) ?? 'game'

/** Chooses the screen; the free play level is kept here so it survives the other screens. */
export function App() {
  const [prefs, setPrefs] = usePrefs()
  const free = useFreePlay()
  const [view, setViewState] = useState<View>(viewFromHash)
  const setView = (next: View) => {
    setViewState(next)
    history.replaceState(null, '', HASHES[next] || location.pathname + location.search)
  }

  if (view === 'campaign') return <Campaign prefs={prefs} onPrefs={setPrefs} onClose={() => setView('game')} />
  if (view === 'palette') return <PalettePreview onClose={() => setView('game')} />
  if (view === 'editor') {
    return (
      <main className="app app-wide">
        <Editor
          colorblind={prefs.colorblind}
          onClose={() => setView('game')}
          onPlay={(level, label) => {
            free.play(level, label)
            setView('game')
          }}
        />
      </main>
    )
  }
  return <FreePlay free={free} prefs={prefs} onPrefs={setPrefs} onOpen={setView} />
}
