import { campaignLevel, type CampaignLevel } from '../../engine/campaign/levels'

// The DOM lib types `self` as a Window; this file runs as a dedicated worker.
const scope = self as unknown as {
  onmessage: ((event: MessageEvent<{ number: number }>) => void) | null
  postMessage(message: CampaignLevel): void
}

scope.onmessage = (event) => {
  scope.postMessage(campaignLevel(event.data.number))
}
