/**
 * Bankvyns sessionsdata i minnet: inloggning, beslut och logg.
 * Ingen backend – allt nollställs när sidan laddas om.
 */
import { useSyncExternalStore } from 'react'
import { officer } from './data'
import type { MarkValue } from './flags'

export type Decision = 'Godkänd' | 'Mer info begärd' | 'Eskalerad'

export interface LogEntry {
  id: number
  at: number
  who: string
  role: string
  customerId: string
  decision: Decision
  /** ÅKE:s rekommendation när beslutet fattades */
  recommendation: string
  ruleIds: string[]
  /** Handläggarens egen riskklass och motivering */
  ownRisk?: string
  motivation?: string
}

interface BankState {
  loggedIn: boolean
  decisions: Record<string, { decision: Decision; at: number }>
  log: LogEntry[]
  /** Kunder vars analys redan har skrivits ut tecken för tecken */
  analysed: string[]
  /** Handläggarens ställningstagande per flagga: kund-id → flagg-id → klar/utreds */
  marks: Record<string, Record<string, MarkValue>>
  /** Meddelanden till kunden (simulerade) */
  messages: Array<{ customerId: string; flagId: string; text: string; at: number }>
}

let state: BankState = { loggedIn: false, decisions: {}, log: [], analysed: [], marks: {}, messages: [] }
const listeners = new Set<() => void>()

function set(next: Partial<BankState>) {
  state = { ...state, ...next }
  listeners.forEach((l) => l())
}

export function useBank(): BankState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => state,
  )
}

export const bank = {
  login: () => set({ loggedIn: true }),
  /** Handläggaren tar ställning till en flagga (eller ångrar med null) */
  mark(customerId: string, flagId: string, value: MarkValue | null) {
    const current = { ...(state.marks[customerId] ?? {}) }
    if (value) current[flagId] = value
    else delete current[flagId]
    set({ marks: { ...state.marks, [customerId]: current } })
  },
  sendMessage(customerId: string, flagId: string, text: string) {
    set({ messages: [...state.messages, { customerId, flagId, text, at: Date.now() }] })
  },
  markAnalysed: (id: string) => {
    if (!state.analysed.includes(id)) set({ analysed: [...state.analysed, id] })
  },
  decide(customerId: string, decision: Decision, recommendation: string, ruleIds: string[], ownRisk?: string, motivation?: string) {
    const at = Date.now()
    set({
      decisions: { ...state.decisions, [customerId]: { decision, at } },
      log: [
        {
          id: state.log.length + 1,
          at,
          who: officer.name,
          role: officer.role,
          customerId,
          decision,
          recommendation,
          ownRisk,
          motivation,
          // Mänsklig tillsyn (AI-förordningen art. 14) gäller varje beslut
          ruleIds: [...new Set([...ruleIds, 'eu-aiact-14'])],
        },
        ...state.log,
      ],
    })
  },
}
