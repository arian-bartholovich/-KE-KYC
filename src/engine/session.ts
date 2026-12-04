import { useSyncExternalStore } from 'react'
import type { Answers } from './types'

/**
 * Enkel sessionslagring i minnet: senaste kundens svar från kundvyn,
 * så att "Se vad banken ser →" kan öppna just den kunden i bankvyn.
 * Ingen backend – allt försvinner när sidan laddas om.
 */
export interface Onboarding {
  customerId: string
  answers: Answers
  completedAt: number
}

let latest: Onboarding | null = null
const listeners = new Set<() => void>()

export function saveOnboarding(answers: Answers): Onboarding {
  latest = { customerId: '1060', answers, completedAt: Date.now() }
  listeners.forEach((l) => l())
  return latest
}

export function useLatestOnboarding(): Onboarding | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => latest,
  )
}
