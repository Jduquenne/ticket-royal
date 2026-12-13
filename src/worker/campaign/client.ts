import type { CampaignLevel } from '../../engine/campaign/levels'

/** Finds campaign level `number` (D-017) in a fresh worker. */
export function findCampaignLevel(number: number): Promise<CampaignLevel> {
  const worker = new Worker(new URL('./campaign.worker.ts', import.meta.url), { type: 'module' })
  return new Promise<CampaignLevel>((resolve, reject) => {
    worker.onmessage = (event: MessageEvent<CampaignLevel>) => {
      worker.terminate()
      resolve(event.data)
    }
    worker.onerror = (event) => {
      worker.terminate()
      reject(new Error(event.message))
    }
    worker.postMessage({ number })
  })
}

const found = new Map<number, Promise<CampaignLevel>>()

/**
 * Level `number`, searched once per visit: asking again (or asking ahead, to have the next level
 * ready when the current one is won) reuses the same search.
 */
export function campaignLevelCached(number: number): Promise<CampaignLevel> {
  let level = found.get(number)
  if (!level) {
    level = findCampaignLevel(number)
    level.catch(() => found.delete(number))
    found.set(number, level)
  }
  return level
}
