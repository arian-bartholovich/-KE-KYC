/**
 * Översätter JSON-posten från det nya kundflödet (src/kyc) till bankvyns kundmodell,
 * så att samma bedömning, flaggor och akt kan visas för kunden som just gick igenom kundvyn.
 * Intervall blir sitt mittvärde (uppskattning). Inga nya lagkrav eller regler läggs till här.
 */
import type { KycRecord } from '../kyc/engine'
import { assess } from './assess'
import { toAnswers } from './data'
import type { Customer, CustomerRecord } from './types'

const nordic = new Set(['SE', 'NO', 'DK', 'FI', 'IS'])
const euEes = new Set(['AT', 'BE', 'BG', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR', 'HU', 'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK', 'IS', 'LI', 'NO'])

/** Intervallets mittvärde, t.ex. "15000-30000" → 22 500. "over-100000" → 125 000. */
function mid(id?: string): number {
  if (!id) return 0
  if (id.startsWith('over-')) return Math.round(Number(id.slice(5)) * 1.25)
  const [a, b] = id.split('-').map(Number)
  return Number.isFinite(a) && Number.isFinite(b) ? Math.round((a + b) / 2) : 0
}

export function kycToCustomer(r: KycRecord): Customer {
  const get = (qid: string) => r.answers.find((a) => a.questionId === qid)?.answer ?? []
  const one = (qid: string) => get(qid)[0]

  const k1 = one('k1-occupation')
  const source = get('q-source')
  const occupation = k1
    ? ({ tillsvidare: 'anstalld', visstid: 'anstalld', foretag: 'foretag', student: 'studerar', pension: 'pension' } as Record<string, string>)[k1] ?? 'annat'
    : source.includes('foretag')
      ? 'foretag'
      : source.includes('pension')
        ? 'pension'
        : source.includes('studiemedel')
          ? 'studerar'
          : 'anstalld'

  const abroad = one('q-abroad') === 'ja' || source.includes('konto-utland')
  const countries = get('f2-countries')
  const region = !countries.length ? 'blandat' : countries.every((c) => nordic.has(c)) ? 'norden' : countries.every((c) => euEes.has(c)) ? 'eu' : 'utanfor-eu'
  const purpose = get('q-purpose')

  const raw: CustomerRecord['answers'] = {
    'q-product': r.customer.intent === 'konto-kredit' ? 'bada' : r.customer.intent === 'kreditkort' ? 'kreditkort' : 'konto',
    'q-identity': 'bankid',
    'q-occupation': occupation,
    'q-side-income': { value: '' },
    'q-usage': abroad ? (one('f2-direction') === 'skicka' ? 'utland-skicka' : 'utland-ta-emot') : purpose.includes('spara') && !purpose.includes('vardag') && !purpose.includes('lon') ? 'spara' : 'vardag',
    'q-monthly': mid(one('q-in-amount')),
    'q-monthly-out': mid(one('q-out-amount')),
    'q-pep': one('q-pep') === 'nej' ? 'nej' : 'ja',
    'q-own-behalf': one('q-own-behalf') === 'ja' ? 'ja' : 'nej',
  }
  if (abroad) {
    raw['q-abroad-region'] = region
    raw['q-abroad-amount'] = Math.round(mid(one('f2-yearly-amount')) / 12 / 1000) * 1000
  }
  if (occupation === 'foretag') {
    raw['q-business-type'] = 'annat'
    raw['q-business-cash'] = one('q-cash') === 'ja' ? 'ja' : 'nej'
  }
  if (one('k2-income')) raw['q-credit-income'] = mid(one('k2-income'))

  const answers = toAnswers(raw)
  const city = r.identity.address.split(' ').pop() ?? ''
  const review = r.review ? Object.values(r.review) : []
  return {
    id: '1060',
    name: r.identity.name,
    personalNumber: r.identity.personalNumber,
    city,
    onboardedMinutesAgo: 0,
    answers,
    screening: {
      pep: { status: 'ingen', note: 'Ingen träff på namn eller födelsedatum.' },
      sanctions: { status: 'ingen', note: 'Ingen träff på namn eller födelsedatum.' },
    },
    kyc: {
      type: r.customer.type,
      intentLabel: r.customer.intentLabel,
      confirmed: review.filter((v) => v === 'stämmer').length,
      changed: review.filter((v) => v === 'ändrad').length,
    },
    ...assess(answers),
  }
}
