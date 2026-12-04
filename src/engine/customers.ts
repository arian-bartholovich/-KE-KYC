import { useMemo } from 'react'
import { assess } from './assess'
import { customerRecords, toAnswers } from './data'
import { useLatestOnboarding } from './session'
import { useKycRecord } from '../kyc/session'
import { kycToCustomer } from './fromKyc'
import type { Customer, RiskLevel } from './types'

/** Hittepå-kunderna får sin bedömning från samma assess() som riktiga kunder. Namnet skickas aldrig in. */
const mockCustomers: Customer[] = customerRecords.map(({ answers: raw, ...rest }) => {
  const answers = toAnswers(raw)
  return { ...rest, answers, ...assess(answers) }
})

const riskOrder: Record<RiskLevel, number> = { Hög: 0, Medel: 1, Låg: 2 }

/** Alla kunder i kön: hittepå-kunderna plus den som just gick igenom kundvyn. */
export function useCustomers(): Customer[] {
  const latest = useLatestOnboarding()
  // Kunden som just gick igenom det nya kundflödet
  const kyc = useKycRecord()
  return useMemo(() => {
    const list = [...mockCustomers]
    if (latest) {
      list.push({
        id: latest.customerId,
        name: 'Ny kund (från kundvyn)',
        onboardedMinutesAgo: Math.max(0, Math.round((Date.now() - latest.completedAt) / 60000)),
        answers: latest.answers,
        city: 'Från kundvyn',
        screening: {
          pep: { status: 'ingen', note: 'Ingen träff på namn eller födelsedatum.' },
          sanctions: { status: 'ingen', note: 'Ingen träff på namn eller födelsedatum.' },
        },
        ...assess(latest.answers),
      })
    }
    if (kyc) {
      const fresh = kycToCustomer(kyc)
      const i = list.findIndex((x) => x.id === fresh.id)
      if (i >= 0) list.splice(i, 1)
      list.push(fresh)
    }
    // Hög risk först, sedan nyast först
    return list.sort((a, b) => riskOrder[a.risk] - riskOrder[b.risk] || a.onboardedMinutesAgo - b.onboardedMinutesAgo)
  }, [latest, kyc])
}

export function timeAgo(minutes: number) {
  if (minutes < 1) return 'Just nu'
  if (minutes < 60) return `${minutes} min sedan`
  const h = Math.floor(minutes / 60)
  return `${h} tim sedan`
}
