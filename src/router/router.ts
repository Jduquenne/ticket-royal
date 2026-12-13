import { useMemo, useSyncExternalStore } from 'react'
import { formatRoute, parseRoute, type Route } from './routes'

/**
 * A small router on the browser's History API (D-030): the screen lives in the path, the browser's
 * back button walks back through the screens. Each history entry remembers the path it was opened
 * from, so an in-app back button can go back in history when that is where it leads, instead of
 * piling up entries.
 */

/** The app's base path from Vite's `base`, without its last slash ('' at the root). */
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

interface Entry {
  /** Path of the entry this one was opened from. */
  from?: string
}

const listeners = new Set<() => void>()
const emit = () => listeners.forEach((listener) => listener())

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  window.addEventListener('popstate', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('popstate', listener)
  }
}

/** The current path without the base. */
function currentPath(): string {
  const path = location.pathname
  return (BASE && path.startsWith(BASE) ? path.slice(BASE.length) : path) || '/'
}

const entry = (): Entry => (history.state as Entry | null) ?? {}

/** The route of the address bar, or null for an unknown address. */
export function useRoute(): Route | null {
  const path = useSyncExternalStore(subscribe, currentPath)
  return useMemo(() => parseRoute(path), [path])
}

/** Shows a route: a new history entry, or in place of the current one (`replace`). */
export function navigate(route: Route, { replace = false } = {}): void {
  const path = formatRoute(route)
  const here = currentPath()
  if (path === here) return
  if (replace) history.replaceState(entry(), '', BASE + path)
  else history.pushState({ from: here } satisfies Entry, '', BASE + path)
  emit()
}

/**
 * An in-app back button to `target`: back in history when the current screen was opened from it,
 * else `target` in place of the current screen (an address typed or shared).
 */
export function goBack(target: Route): void {
  if (entry().from === formatRoute(target)) history.back()
  else navigate(target, { replace: true })
}

/** Back to the screen this one was opened from, or `fallback` when it was opened directly. */
export function goBackOr(fallback: Route): void {
  const from = entry().from
  if (from !== undefined && parseRoute(from)) history.back()
  else navigate(fallback, { replace: true })
}
