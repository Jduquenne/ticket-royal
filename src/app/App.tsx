import { useEffect } from 'react'
import { goBack, navigate, useRoute } from '../router/router'
import { appRoute, sameRoute, type Route } from '../router/routes'
import { PalettePreview } from '../ui/board/PalettePreview'
import { Campaign } from '../ui/campaign/Campaign'
import { Editor } from '../ui/editor/Editor'
import { FreePlay } from '../ui/freePlay/FreePlay'
import { useFreePlay } from '../ui/freePlay/useFreePlay'
import { usePrefs } from '../ui/settings/usePrefs'

/** The route to show; an unknown or forbidden address is replaced in the address bar. */
function useAppRoute(dev: boolean): Route {
  const asked = useRoute()
  const route = appRoute(asked, dev)
  const redirect = !asked || !sameRoute(asked, route)
  useEffect(() => {
    if (redirect) navigate(route, { replace: true })
  }, [redirect, route])
  return route
}

/** Production: the campaign only (D-028). */
function CampaignApp() {
  const [prefs, setPrefs] = usePrefs()
  const route = useAppRoute(false)
  return <Campaign route={route} prefs={prefs} onPrefs={setPrefs} />
}

/**
 * Development (`npm run dev`): free play first, with its tools (pattern editor, colors, import and
 * export) and the campaign. The free play level is kept here so it survives the other screens.
 */
function DevApp() {
  const [prefs, setPrefs] = usePrefs()
  const free = useFreePlay()
  const route = useAppRoute(true)
  const home: Route = { name: 'free' }

  switch (route.name) {
    case 'free':
      return <FreePlay free={free} prefs={prefs} onPrefs={setPrefs} onOpen={(name) => navigate({ name })} />
    case 'palette':
      return <PalettePreview onClose={() => goBack(home)} />
    case 'editor':
      return (
        <main className="app app-wide">
          <Editor
            colorblind={prefs.colorblind}
            onClose={() => goBack(home)}
            onPlay={(level, label) => {
              free.play(level, label)
              goBack(home)
            }}
          />
        </main>
      )
    default:
      return <Campaign route={route} prefs={prefs} onPrefs={setPrefs} onClose={() => goBack(home)} />
  }
}

/**
 * Free play and its tools exist only in development (D-028): `import.meta.env.DEV` is false in a
 * build, so the build drops DevApp and everything only it uses (free play, editor, generator worker).
 */
export const App = import.meta.env.DEV ? DevApp : CampaignApp
