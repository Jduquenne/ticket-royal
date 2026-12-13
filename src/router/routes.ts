import { landFirst, landOf } from '../engine/campaign/lands'
import type { Progress } from '../engine/campaign/progress'

/** Every screen with its own address (D-030). The settings are drawn over a screen and have none. */
export type Route =
  | { name: 'home' }
  | { name: 'free' }
  | { name: 'editor' }
  | { name: 'palette' }
  | { name: 'lands' }
  | { name: 'land'; land: number }
  | { name: 'level'; number: number }
  | { name: 'rules' }

/** Screens that exist in development only (D-028). */
const DEV_ONLY: ReadonlySet<Route['name']> = new Set(['free', 'editor', 'palette'])

/** A positive whole number written plainly ("14", not "014", "1e1" or "-2"). */
const count = (text: string | undefined): number | null => (text !== undefined && /^[1-9]\d{0,5}$/.test(text) ? Number(text) : null)

/** The route of a path (without the app's base), or null for an unknown one. */
export function parseRoute(path: string): Route | null {
  const parts = path.split('/').filter(Boolean)
  const [first, second, third, extra] = parts
  if (extra !== undefined) return null
  if (first === undefined) return { name: 'home' }
  if (second === undefined) {
    if (first === 'jeu-libre') return { name: 'free' }
    if (first === 'editeur') return { name: 'editor' }
    if (first === 'couleurs') return { name: 'palette' }
    if (first === 'parcours') return { name: 'lands' }
    if (first === 'regles') return { name: 'rules' }
    return null
  }
  if (first !== 'parcours' || third === undefined) return null
  const n = count(third)
  if (n === null) return null
  if (second === 'land') return { name: 'land', land: n }
  if (second === 'niveau') return { name: 'level', number: n }
  return null
}

/** The path of a route (without the app's base). */
export function formatRoute(route: Route): string {
  switch (route.name) {
    case 'home':
      return '/'
    case 'free':
      return '/jeu-libre'
    case 'editor':
      return '/editeur'
    case 'palette':
      return '/couleurs'
    case 'lands':
      return '/parcours'
    case 'land':
      return `/parcours/land/${route.land}`
    case 'level':
      return `/parcours/niveau/${route.number}`
    case 'rules':
      return '/regles'
  }
}

/** Where an address leads before the campaign is looked at: unknown and dev-only addresses go to
 * the title screen (D-031). */
export function appRoute(route: Route | null, dev: boolean): Route {
  const home: Route = { name: 'home' }
  if (!route) return home
  return !dev && DEV_ONLY.has(route.name) ? home : route
}

/**
 * The campaign screen an address may show for this progress (D-030): typing an address never opens
 * more than the buttons would. Rules first until seen; a Land opens once its first level is
 * reached; a level once it is reached (earlier ones are replays). Anything else falls back to the
 * current level's Land. The palier gate stays the level screen's business, as from the grid.
 */
export function campaignRoute(route: Route, progress: Progress): Route {
  if (!progress.seenRules) return { name: 'rules' }
  const current: Route = { name: 'land', land: landOf(progress.level) }
  switch (route.name) {
    case 'land':
      return landFirst(route.land) <= progress.level ? route : current
    case 'level':
      return route.number <= progress.level ? route : current
    case 'lands':
    case 'rules':
      return route
    default:
      return { name: 'lands' }
  }
}

export const sameRoute = (a: Route, b: Route): boolean => formatRoute(a) === formatRoute(b)
