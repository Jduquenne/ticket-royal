import { describe, expect, it } from 'vitest'
import { startProgress, type Progress } from '@/engine/campaign/progress'
import { appRoute, campaignRoute, formatRoute, parseRoute, type Route } from '@/router/routes'

const at = (level: number): Progress => ({ ...startProgress(), level, seenRules: true })

describe('addresses (D-030)', () => {
  const routes: Route[] = [
    { name: 'home' },
    { name: 'free' },
    { name: 'editor' },
    { name: 'palette' },
    { name: 'lands' },
    { name: 'land', land: 2 },
    { name: 'level', number: 49 },
    { name: 'rules' },
  ]

  it('reads back every address it writes', () => {
    for (const route of routes) expect(parseRoute(formatRoute(route))).toEqual(route)
  })

  it('accepts a trailing slash', () => {
    expect(parseRoute('/parcours/niveau/14/')).toEqual({ name: 'level', number: 14 })
  })

  it('refuses anything that is not a plain positive number or a known screen', () => {
    for (const path of [
      '/parcours/niveau/0',
      '/parcours/niveau/-3',
      '/parcours/niveau/014',
      '/parcours/niveau/1e2',
      '/parcours/niveau/2.5',
      '/parcours/niveau/abc',
      '/parcours/niveau/9999999',
      '/parcours/niveau',
      '/parcours/land/',
      '/parcours/niveau/3/plus',
      '/parcours/autre/3',
      '/land/1/level/3',
      '/inconnu',
    ]) {
      expect(parseRoute(path), path).toBeNull()
    }
  })
})

describe('where an address leads in the app (D-028, D-030)', () => {
  it('sends unknown addresses to the title screen (D-031)', () => {
    expect(parseRoute('/')).toEqual({ name: 'home' })
    expect(appRoute(null, true)).toEqual({ name: 'home' })
    expect(appRoute(null, false)).toEqual({ name: 'home' })
    expect(appRoute({ name: 'home' }, false)).toEqual({ name: 'home' })
  })

  it('keeps free play and its tools out of production', () => {
    for (const name of ['free', 'editor', 'palette'] as const) {
      expect(appRoute({ name }, false)).toEqual({ name: 'home' })
      expect(appRoute({ name }, true)).toEqual({ name })
    }
  })
})

describe('what the progress lets an address show (D-030)', () => {
  it('never opens a level not reached yet', () => {
    expect(campaignRoute({ name: 'level', number: 49 }, at(12))).toEqual({ name: 'land', land: 1 })
    expect(campaignRoute({ name: 'level', number: 13 }, at(12))).toEqual({ name: 'land', land: 1 })
    expect(campaignRoute({ name: 'level', number: 60 }, at(55))).toEqual({ name: 'land', land: 2 })
  })

  it('opens the current level and earlier ones (replays)', () => {
    expect(campaignRoute({ name: 'level', number: 12 }, at(12))).toEqual({ name: 'level', number: 12 })
    expect(campaignRoute({ name: 'level', number: 3 }, at(12))).toEqual({ name: 'level', number: 3 })
  })

  it('opens a Land once its first level is reached', () => {
    expect(campaignRoute({ name: 'land', land: 1 }, at(1))).toEqual({ name: 'land', land: 1 })
    expect(campaignRoute({ name: 'land', land: 2 }, at(50))).toEqual({ name: 'land', land: 1 })
    expect(campaignRoute({ name: 'land', land: 2 }, at(51))).toEqual({ name: 'land', land: 2 })
    expect(campaignRoute({ name: 'land', land: 40 }, at(51))).toEqual({ name: 'land', land: 2 })
  })

  it('shows the rules first, whatever the address, until they were seen', () => {
    const fresh = startProgress()
    for (const route of [{ name: 'lands' }, { name: 'land', land: 1 }, { name: 'level', number: 1 }] as Route[]) {
      expect(campaignRoute(route, fresh)).toEqual({ name: 'rules' })
    }
  })

  it('leads a screen that is not the campaign to the Land select', () => {
    expect(campaignRoute({ name: 'editor' }, at(5))).toEqual({ name: 'lands' })
  })
})
