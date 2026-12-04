import { useSyncExternalStore } from 'react'
import type { KycRecord } from './engine'

/**
 * Senaste JSON-posten från kundflödet, i minnet. Används senare i handläggarvyn.
 * Ingen backend – försvinner när sidan laddas om.
 */
let latest: KycRecord | null = null
const listeners = new Set<() => void>()

export function saveKycRecord(record: KycRecord) {
  latest = record
  listeners.forEach((l) => l())
}

export function useKycRecord(): KycRecord | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => latest,
  )
}
