import type { Identity } from '@/types/experiment'

/**
 * Only identifiers are persisted, never experiment state. sessionStorage survives
 * refreshes but is scoped per tab, so several tabs can join as different participants.
 */
const KEY = 'gde.identity'

export function loadIdentity(): Identity | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<Identity>
    if (parsed.sessionId && parsed.participantId && parsed.displayName) return parsed as Identity
  } catch {
    // Corrupt entry; treat as signed out.
  }
  return null
}

export function saveIdentity(identity: Identity) {
  sessionStorage.setItem(KEY, JSON.stringify(identity))
}

export function clearIdentity() {
  sessionStorage.removeItem(KEY)
}
