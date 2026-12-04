/**
 * Akten: allt bankvyn visar om ett ärende, framräknat ur kundens svar och listkontrollerna.
 * Rena funktioner, ingen AI. Texterna byggs av mallar så att varje mening går att spåra
 * tillbaka till ett svar, en listkontroll eller en regel i src/data/mock-data.json.
 */
import { recommendationFor } from './assess'
import { formatKr, getQuestion, getRequirement, notAsked, questionRef } from './data'
import { buildFlags, type FlagSet } from './flags'
import { visibleQuestions } from './flow'
import type { Answers, Customer, NotAsked, Question, RiskLevel, ScreeningStatus } from './types'

export interface Reason {
  text: string
  risk: RiskLevel
  ruleIds: string[]
}

export interface ListCheck {
  id: 'pep' | 'hogrisk' | 'sanktioner'
  title: string
  text: string
  status: ScreeningStatus
  badge: string
}

export interface OpenItem {
  title: string
  text: string
  kind: 'Att utreda' | 'Saknas'
  questionId?: string
}

export interface FormField {
  questionId: string
  /** Frågans nummer i frågebanken, t.ex. "fråga 3" eller "K2" */
  ref: string
  label: string
  sentence: string
  ruleIds: string[]
  flagged: boolean
}

export interface FormSection {
  letter: string
  title: string
  fields: FormField[]
}

export interface CaseEvent {
  at: number
  actor: 'Kunden' | 'ÅKE' | 'Externt register' | 'Handläggare'
  title: string
  detail?: string
  ruleIds?: string[]
}

export interface CaseFile {
  customer: Customer
  caseNo: string
  firstName: string
  shortName: string
  answers: Answers
  questions: Question[]
  risk: RiskLevel
  recommendation: string
  reasons: Reason[]
  flags: number
  summary: string
  listChecks: ListCheck[]
  openItems: OpenItem[]
  sections: FormSection[]
  notAsked: NotAsked[]
  /** När kunden skickade in, som tidsstämpel */
  receivedAt: number
  events: CaseEvent[]
  /** Flaggorna överst i översikten */
  flagSet: FlagSet
}

const order: RiskLevel[] = ['Låg', 'Medel', 'Hög']
const higher = (a: RiskLevel, b: RiskLevel) => (order.indexOf(a) >= order.indexOf(b) ? a : b)
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function caseNumber(id: string) {
  return `KYC-2026-0${id}`
}

/** "Elin Bergström" → "Elin B." */
export function shortName(name: string) {
  const [first, ...rest] = name.split(' ')
  if (!rest.length || name.startsWith('Ny kund')) return name.startsWith('Ny kund') ? 'Ny kund' : name
  return `${first} ${rest[rest.length - 1][0]}.`
}

/** Vilken rad i sidomenyn och vilket märke ett ärende får */
export function flagCount(c: Customer) {
  return buildCase(c).flags
}

// ---------- Formulärets meningar, en mall per fråga ----------

const usageText: Record<string, string> = {
  vardag: 'lön och vardagsräkningar',
  spara: 'sparande',
  'utland-skicka': 'att skicka pengar utomlands',
  'utland-ta-emot': 'att ta emot pengar från utlandet',
}

const occupationText: Record<string, string> = {
  anstalld: 'är anställd',
  foretag: 'driver eget företag',
  studerar: 'studerar',
  pension: 'är pensionär',
  annat: 'har en annan sysselsättning',
}

const productText: Record<string, string> = {
  konto: 'ett bankkonto',
  kreditkort: 'ett kreditkort',
  bada: 'bankkonto och kreditkort',
}

const regionText: Record<string, string> = {
  norden: 'Norden',
  eu: 'EU och EES',
  'utanfor-eu': 'länder utanför EU',
  blandat: 'flera regioner, även utanför EU',
}

const fieldLabel: Record<string, string> = {
  'q-identity': 'Identitet',
  'q-own-behalf': 'Egen räkning',
  'q-product': 'Produkt',
  'q-usage': 'Huvudsakligt syfte',
  'q-monthly': 'Förväntade insättningar',
  'q-monthly-out': 'Förväntade uttag',
  'q-abroad-region': 'Region',
  'q-abroad-amount': 'Belopp per månad',
  'q-pep': 'PEP',
  'q-occupation': 'Sysselsättning',
  'q-business-type': 'Bransch',
  'q-business-cash': 'Kontanter',
  'q-side-income': 'Varifrån kommer pengarna',
  'q-credit-income': 'Inkomst före skatt',
}

function sentence(id: string, a: Answers): string {
  const v = a[id]?.value
  const label = a[id]?.label ?? ''
  const kr = typeof v === 'number' ? formatKr(v) : label
  switch (id) {
    case 'q-identity':
      return 'Kunden har legitimerat sig med BankID. Identiteten är kontrollerad mot en oberoende källa.'
    case 'q-own-behalf':
      return v === 'nej'
        ? 'Kunden öppnar kontot för någon annans räkning. Den verkliga huvudmannen är inte identifierad.'
        : 'Kunden öppnar kontot för egen räkning och är själv verklig huvudman.'
    case 'q-product':
      return `Kunden ansöker om ${productText[String(v)] ?? lower(label)}.`
    case 'q-usage':
      return `Kontot ska främst användas till ${usageText[String(v)] ?? lower(label)}.`
    case 'q-monthly':
      return `Kunden förväntar sig insättningar om cirka ${kr} per månad.`
    case 'q-monthly-out':
      return `Kunden förväntar sig uttag om cirka ${kr} per månad.`
    case 'q-abroad-region':
      return `Utlandsbetalningarna gäller främst ${regionText[String(v)] ?? label}.`
    case 'q-abroad-amount': {
      const dir = a['q-usage']?.value === 'utland-skicka' ? 'skickas till' : 'tas emot från'
      return `Cirka ${kr} per månad förväntas ${dir} utlandet.`
    }
    case 'q-pep':
      return v === 'ja'
        ? 'Kunden har uppgett att kunden själv eller en närstående har en hög politisk eller statlig position.'
        : 'Kunden har intygat att varken kunden själv, en familjemedlem eller en känd medarbetare har en politiskt utsatt ställning.'
    case 'q-occupation':
      return `Kunden ${occupationText[String(v)] ?? lower(label)}.`
    case 'q-business-type':
      return `Företaget är verksamt inom ${lower(label)}.`
    case 'q-business-cash':
      return v === 'ja' ? 'Företaget hanterar kontanter.' : 'Företaget hanterar inte kontanter.'
    case 'q-side-income': {
      // Inte en egen fritextfråga i akten: ett svar under "Varifrån kommer pengarna"
      const main = a['q-occupation']?.value === 'foretag' ? 'Eget företag' : a['q-occupation']?.value === 'studerar' ? 'Studiemedel' : a['q-occupation']?.value === 'pension' ? 'Pension' : 'Lön'
      const text = String(a[id]?.meta?.text ?? v ?? '')
      if (!text) return `${main}.`
      return `${main} och ${lower(label)}. Kundens egna ord: "${text}".`
    }
    case 'q-credit-income':
      return `Kunden har uppgett en månadsinkomst om ${kr} före skatt.`
    default:
      return label
  }
}

const sectionPlan: Array<{ letter: string; title: string; ids: string[] }> = [
  { letter: 'A', title: 'Identitet och egen räkning', ids: ['q-identity', 'q-own-behalf'] },
  { letter: 'B', title: 'Produkt, syfte och omfattning', ids: ['q-product', 'q-usage', 'q-monthly', 'q-monthly-out', 'q-side-income'] },
  { letter: 'C', title: 'Utlandsbetalningar', ids: ['q-abroad-region', 'q-abroad-amount'] },
  { letter: 'D', title: 'Politiskt utsatt ställning', ids: ['q-pep'] },
  { letter: 'E', title: 'Inkomst och sysselsättning', ids: ['q-occupation', 'q-business-type', 'q-business-cash', 'q-credit-income'] },
]

/** Regeln frågan bygger på, plus lagkravets regel om det är en annan (högst två). */
export function fieldRules(q: Question): string[] {
  const req = q.requirementId ? getRequirement(q.requirementId) : undefined
  return [...new Set([q.ruleId, ...(req?.ruleIds ?? [])])].slice(0, 2)
}

// ---------- Hela akten ----------

export function buildCase(c: Customer): CaseFile {
  const answers = c.answers ?? {}
  const v = (id: string) => answers[id]?.value
  const questions = visibleQuestions(answers).filter((q) => answers[q.id] !== undefined)

  const monthly = Number(v('q-monthly') ?? 0)
  const income = Number(v('q-credit-income') ?? 0)
  const credit = v('q-product') === 'kreditkort' || v('q-product') === 'bada'
  const region = v('q-abroad-region')
  const abroad = v('q-usage') === 'utland-skicka' || v('q-usage') === 'utland-ta-emot'
  const outsideEu = region === 'utanfor-eu' || region === 'blandat'
  const screening = c.screening ?? {
    pep: { status: 'ingen' as const, note: 'Ingen träff på namn eller födelsedatum.' },
    sanctions: { status: 'ingen' as const, note: 'Ingen träff på namn eller födelsedatum.' },
  }

  // Skäl: ÅKE:s bedömning av svaren, plus listkontrollerna (som hålls isär från svaren)
  const reasons: Reason[] = [...c.reasons]
  if (screening.pep.status === 'mojlig') {
    reasons.push({
      text: `Möjlig namnträff på en PEP-lista, trots att kunden svarade ${answers['q-pep']?.label ?? 'Nej'}. Utred om det är samma person.`,
      risk: 'Medel',
      ruleIds: ['ptl-3-21'],
    })
  } else if (screening.pep.status === 'traff' && v('q-pep') !== 'ja') {
    reasons.push({ text: 'Träff på en PEP-lista, trots att kunden svarade Nej. Skärpta åtgärder krävs.', risk: 'Hög', ruleIds: ['ptl-3-21', 'ptl-3-16'] })
  }
  if (screening.sanctions.status !== 'ingen') {
    reasons.push({ text: 'Möjlig träff på en sanktionslista. Inget beslut innan träffen är utredd.', risk: 'Hög', ruleIds: ['ptl-2-3'] })
  }
  reasons.sort((a, b) => order.indexOf(b.risk) - order.indexOf(a.risk))
  const risk = reasons.reduce<RiskLevel>((acc, r) => higher(acc, r.risk), 'Låg')

  // Kontroll mot listor
  const listChecks: ListCheck[] = [
    {
      id: 'pep',
      title: 'PEP, politiskt utsatt ställning',
      text: `Kunden svarade ${answers['q-pep']?.label ?? 'Nej'}. ${screening.pep.note}`,
      status: screening.pep.status,
      badge: screening.pep.status === 'ingen' ? 'Klar' : 'Att utreda',
    },
    {
      id: 'hogrisk',
      title: 'Högrisktredjeländer',
      text: !abroad
        ? 'Kunden har inte uppgett några utlandsbetalningar.'
        : outsideEu
          ? 'Betalningarna gäller länder utanför EU. Kontrollera landet mot EU:s lista över högrisktredjeländer.'
          : `${upper(regionText[String(region)] ?? 'Regionen')} finns inte på EU:s lista över högrisktredjeländer.`,
      status: outsideEu ? 'mojlig' : 'ingen',
      badge: outsideEu ? 'Att utreda' : 'Klar',
    },
    {
      id: 'sanktioner',
      title: 'Sanktionslistor (EU, FN)',
      text: screening.sanctions.note,
      status: screening.sanctions.status,
      badge: screening.sanctions.status === 'ingen' ? 'Klar' : 'Saknas',
    },
  ]

  // Saknas eller osäkert
  const openItems: OpenItem[] = []
  if (credit && income > 0 && income < 15000) {
    openItems.push({
      title: 'Underlag för kreditprövning',
      text: `Uppgiven inkomst ${formatKr(income)} per månad räcker inte som underlag. Begär inkomstuppgift.`,
      kind: 'Saknas',
      questionId: 'q-credit-income',
    })
  }
  if (v('q-own-behalf') === 'nej') {
    openItems.push({ title: 'Verklig huvudman', text: 'Kontot öppnas för någon annans räkning. Personen är inte identifierad.', kind: 'Saknas', questionId: 'q-own-behalf' })
  }
  for (const id of c.active.filter((id) => !c.fulfilled.includes(id))) {
    const req = getRequirement(id)
    if (req) openItems.push({ title: req.label, text: 'Lagkravet är inte uppfyllt av kundens svar.', kind: 'Saknas' })
  }

  const flags = reasons.filter((r) => r.risk !== 'Låg').length + openItems.length

  // Vilka fält som är markerade i formuläret
  const flaggedIds = new Set<string>(openItems.map((o) => o.questionId).filter((x): x is string => !!x))
  if (screening.pep.status !== 'ingen' || v('q-pep') === 'ja') flaggedIds.add('q-pep')
  if (monthly > 75000 || (income > 0 && monthly > income * 2)) flaggedIds.add('q-monthly')
  if (income > 0 && monthly > income * 2) flaggedIds.add('q-credit-income')
  if (outsideEu) flaggedIds.add('q-abroad-region')
  if (Number(v('q-abroad-amount') ?? 0) > 20000) flaggedIds.add('q-abroad-amount')
  if (v('q-business-cash') === 'ja') flaggedIds.add('q-business-cash')

  const sections: FormSection[] = sectionPlan
    .map(({ letter, title, ids }) => ({
      letter,
      title,
      fields: ids
        .filter((id) => answers[id] !== undefined)
        .map((id) => ({
          questionId: id,
          ref: questionRef(id),
          label: fieldLabel[id] ?? getQuestion(id)?.title ?? id,
          sentence: sentence(id, answers),
          ruleIds: fieldRules(getQuestion(id)!),
          flagged: flaggedIds.has(id),
        })),
    }))
    .filter((s) => s.fields.length > 0)
    .map((s, i) => ({ ...s, letter: String.fromCharCode(65 + i) }))

  // Sammanfattningen överst
  const first = c.name.startsWith('Ny kund') ? 'Kunden' : c.name.split(' ')[0]
  const occ = v('q-occupation') === 'foretag' && answers['q-business-type']
    ? `driver eget företag inom ${lower(answers['q-business-type'].label)}`
    : (occupationText[String(v('q-occupation'))] ?? 'har uppgett sin sysselsättning')
  const purpose = usageText[String(v('q-usage'))]
  let summary = `${first} ${occ} och vill ha ${productText[String(v('q-product'))] ?? 'ett bankkonto'}${purpose ? ` för ${purpose}` : ''}. Identiteten är kontrollerad med BankID.`
  const parts: string[] = []
  if (income > 0 && monthly > income * 2) parts.push('insättningarna är betydligt större än inkomsten förklarar')
  else if (monthly > 75000) parts.push('de förväntade insättningarna är höga')
  if (abroad && !outsideEu && parts.length) parts[parts.length - 1] += `, delvis från ${regionText[String(region)]}`
  if (outsideEu) parts.push('betalningar utanför EU behöver utredas')
  if (v('q-business-cash') === 'ja') parts.push('företaget hanterar kontanter')
  if (v('q-pep') === 'ja') parts.push('kunden har uppgett en PEP-koppling, vilket kräver skärpta åtgärder')
  if (screening.pep.status === 'mojlig') parts.push('en möjlig namnträff på en PEP-lista behöver utredas')
  if (v('q-own-behalf') === 'nej') parts.push('kontot öppnas för någon annans räkning')
  if (credit && income > 0 && income < 15000) parts.push('underlaget för kreditprövningen behöver kompletteras')
  if (parts.length) {
    const joined = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')}, och ${parts[parts.length - 1]}`
    summary += ` ${upper(joined)}.`
  } else {
    summary += ' Inget i svaren eller listkontrollerna avviker, och alla obligatoriska krav är uppfyllda.'
  }

  // Loggen: när saker hände
  const receivedAt = Date.now() - c.onboardedMinutesAgo * 60_000
  const startedAt = receivedAt - (questions.length * 25 + 40) * 1000
  const events: CaseEvent[] = [
    { at: startedAt, actor: 'Kunden', title: 'Startade ansökan i bankens app', detail: 'Exempelbanken, vitmärkt frågeflöde från ÅKE' },
    ...questions.map((q, i) => {
      const a = answers[q.id]
      const interp = q.id === 'q-side-income' && a.meta?.interpretation
      return {
        at: startedAt + (i + 1) * 25_000,
        actor: 'Kunden' as const,
        title: `Svarade på ${questionRef(q.id)}: ${q.title}`,
        detail: interp ? `"${a.meta?.text}" → ÅKE:s tolkning "${a.label}", bekräftad av kunden` : a.label,
        ruleIds: [q.ruleId],
      }
    }),
    { at: receivedAt - 20_000, actor: 'Kunden', title: 'Signerade med BankID', detail: 'Alla obligatoriska lagkrav uppfyllda i flödet' },
    { at: receivedAt - 10_000, actor: 'Externt register', title: 'Kontroll mot PEP- och sanktionslistor', detail: `PEP: ${listChecks[0].badge}. Sanktioner: ${listChecks[2].badge}.`, ruleIds: ['ptl-3-21'] },
    { at: receivedAt, actor: 'ÅKE', title: `Bedömning klar: ${risk.toLowerCase()} risk`, detail: recommendationFor(risk), ruleIds: ['ptl-2-3', 'eu-aiact-14'] },
  ]

  return {
    customer: c,
    caseNo: caseNumber(c.id),
    firstName: first,
    shortName: shortName(c.name),
    answers,
    questions,
    risk,
    recommendation: recommendationFor(risk),
    reasons,
    flags,
    summary,
    listChecks,
    openItems,
    sections,
    notAsked,
    receivedAt,
    events,
    flagSet: buildFlags(c),
  }
}
