/**
 * ÅKE:s riskbedömning av en ny kund – vanlig, förutsägbar kod.
 *
 * Viktigt för rättvisan: funktionen får BARA svaren. Namn, kön eller ursprung finns inte
 * som indata, så två kunder med samma svar får alltid exakt samma bedömning.
 * Varje skäl pekar på regler i src/data/mock-data.json.
 */
import { checklist } from './flow'
import type { Answers, Customer, RiskLevel } from './types'

export type Assessment = Omit<Customer, 'id' | 'name' | 'onboardedMinutesAgo'>

const order: RiskLevel[] = ['Låg', 'Medel', 'Hög']
const max = (a: RiskLevel, b: RiskLevel) => (order.indexOf(a) >= order.indexOf(b) ? a : b)
const kr = (n: number) => `${new Intl.NumberFormat('sv-SE').format(n)} kr`

/** ÅKE:s rekommendation för en risknivå. Handläggaren fattar alltid beslutet. */
export function recommendationFor(risk: RiskLevel): string {
  if (risk === 'Hög') return 'Eskalera för skärpt granskning innan beslut.'
  if (risk === 'Medel') return 'Utred punkterna nedan. Godkänn sedan med tätare uppföljning, eller begär mer information.'
  return 'Godkänn. Alla obligatoriska krav är uppfyllda.'
}

export function assess(answers: Answers): Assessment {
  const v = (id: string) => answers[id]?.value
  const label = (id: string) => answers[id]?.label ?? ''
  const reasons: Customer['reasons'] = []

  // Utlandsbetalningar
  const usage = v('q-usage')
  if (usage === 'utland-skicka' || usage === 'utland-ta-emot') {
    const amount = Number(v('q-abroad-amount') ?? 0)
    const region = v('q-abroad-region')
    const riktning = usage === 'utland-skicka' ? 'skicka' : 'ta emot'
    if (region === 'utanfor-eu' || region === 'blandat') {
      reasons.push({
        text: `Kunden vill ${riktning} cirka ${kr(amount)}/mån, ${region === 'blandat' ? 'i flera regioner, även utanför EU' : 'utanför EU'}. Ta reda på varifrån pengarna kommer.`,
        risk: 'Hög',
        ruleIds: ['ptl-3-16', 'eu-amld-18'],
      })
    } else {
      reasons.push({
        text: `Kunden vill ${riktning} cirka ${kr(amount)}/mån inom ${label('q-abroad-region') || 'EU'}.`,
        risk: amount > 20000 ? 'Medel' : 'Låg',
        ruleIds: amount > 20000 ? ['bp-15', 'ptl-3-12'] : ['ptl-3-12'],
      })
    }
  }

  // Egen verksamhet
  if (v('q-occupation') === 'foretag') {
    const cash = v('q-business-cash') === 'ja' || v('q-business-type') === 'restaurang'
    reasons.push({
      text: cash
        ? `Egen verksamhet (${label('q-business-type').toLowerCase()}) med kontanthantering. Följ upp tätare enligt intern policy.`
        : `Egen verksamhet (${label('q-business-type').toLowerCase()}) utan kontanthantering.`,
      risk: cash ? 'Medel' : 'Låg',
      ruleIds: cash ? ['bp-12', 'ptl-2-3'] : ['ptl-2-3'],
    })
  }

  // PEP
  if (v('q-pep') === 'ja') {
    reasons.push({
      text: 'Kunden har uppgett en hög politisk eller statlig position (själv eller närstående). Skärpta åtgärder krävs.',
      risk: 'Hög',
      ruleIds: ['ptl-3-21', 'ptl-3-16'],
    })
  }

  // Verklig huvudman
  if (v('q-own-behalf') === 'nej') {
    reasons.push({
      text: 'Kontot öppnas för någon annans räkning. Verklig huvudman måste identifieras innan beslut.',
      risk: 'Hög',
      ruleIds: ['ptl-3-8', 'eu-amld-13'],
    })
  }

  // Omfattning
  const monthly = Number(v('q-monthly') ?? 0)
  if (monthly > 75000) {
    reasons.push({
      text: `Förväntade insättningar över ${kr(75000)}/mån (uppgett ${kr(monthly)}).`,
      risk: 'Medel',
      ruleIds: ['ptl-3-12'],
    })
  }

  // Insättningar i förhållande till uppgiven inkomst
  const income = Number(v('q-credit-income') ?? 0)
  if (income > 0 && monthly > income * 2) {
    const ratio = new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 1 }).format(monthly / income)
    reasons.push({
      text: `Insättningarna är cirka ${ratio} gånger den uppgivna inkomsten. Ta reda på varifrån pengarna kommer.`,
      risk: 'Medel',
      ruleIds: ['ptl-2-3', 'ptl-3-12'],
    })
  }

  // Kreditkort
  const product = v('q-product')
  if (product === 'kreditkort' || product === 'bada') {
    reasons.push({
      text:
        income < 15000
          ? `Kreditkort ansökt med uppgiven inkomst ${kr(income)}/mån. Kreditprövningen behöver kompletteras.`
          : `Kreditkort ansökt. Uppgiven inkomst ${kr(income)}/mån ger underlag för kreditprövning.`,
      risk: income < 15000 ? 'Medel' : 'Låg',
      ruleIds: ['kkl-12'],
    })
  }

  // Sidoinkomst
  const side = answers['q-side-income']
  if (side && side.value !== '') {
    reasons.push({
      text: `Sidoinkomst tolkad som "${side.label}". Förklarar mindre insättningar utöver huvudinkomsten.`,
      risk: 'Låg',
      ruleIds: ['fffs-2017-11'],
    })
  }

  // Grundkontroller
  reasons.push({
    text: `Identitet kontrollerad med BankID${v('q-pep') === 'ja' ? '' : ' och ingen PEP-koppling uppgiven'}.`,
    risk: 'Låg',
    ruleIds: v('q-pep') === 'ja' ? ['ptl-3-7'] : ['ptl-3-7', 'ptl-3-21'],
  })

  reasons.sort((a, b) => order.indexOf(b.risk) - order.indexOf(a.risk))
  const risk = reasons.reduce<RiskLevel>((acc, r) => max(acc, r.risk), 'Låg')

  const list = checklist(answers)
  const productLabel = product === 'bada' ? 'Bankkonto + kreditkort' : label('q-product') || 'Bankkonto'

  return {
    product: productLabel,
    risk,
    recommendation: recommendationFor(risk),
    reasons,
    fulfilled: list.filter((i) => i.fulfilled).map((i) => i.requirement.id),
    active: list.map((i) => i.requirement.id),
  }
}
