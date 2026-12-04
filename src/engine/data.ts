import mock from '../data/mock-data.json'
import questionsJson from '../data/questions.json'
import type { Answer, Answers, CustomerRecord, NotAsked, Officer, Question, Requirement, Rule } from './types'

/** All data läses härifrån. Ingen backend – allt kommer från JSON-filerna i src/data/. */
export const rules = mock.rules as Rule[]
export const requirements = mock.requirements as Requirement[]
/** Hittepå-kunderna: bara svar och listkontroller. Bedömningen räknas fram i customers.ts. */
export const customerRecords = mock.customers as CustomerRecord[]
export const notAsked = mock.notAsked as NotAsked[]
export const officer = mock.officer as Officer
export const questions = questionsJson as Question[]

const ruleIndex = new Map(rules.map((r) => [r.id, r]))
const requirementIndex = new Map(requirements.map((r) => [r.id, r]))

export function getRule(id: string): Rule | undefined {
  return ruleIndex.get(id)
}

export function getRequirement(id: string): Requirement | undefined {
  return requirementIndex.get(id)
}

/** Kontroll vid start: varnar i konsolen om en fråga pekar på en regel eller ett krav som inte finns. */
export function validateData(): string[] {
  const problems: string[] = []
  for (const q of questions) {
    if (!ruleIndex.has(q.ruleId)) problems.push(`Frågan ${q.id} pekar på okänd regel ${q.ruleId}`)
    if (q.requirementId && !requirementIndex.has(q.requirementId))
      problems.push(`Frågan ${q.id} pekar på okänt krav ${q.requirementId}`)
  }
  for (const r of requirements)
    for (const id of r.ruleIds) if (!ruleIndex.has(id)) problems.push(`Kravet ${r.id} pekar på okänd regel ${id}`)
  return problems
}

const questionIndex = new Map(questions.map((q) => [q.id, q]))

export function getQuestion(id: string): Question | undefined {
  return questionIndex.get(id)
}

export const formatKr = (n: number) => `${new Intl.NumberFormat('sv-SE').format(n)} kr`

/** Gör om korta svar i mock-data.json till samma format som spelen lämnar. */
export function toAnswers(raw: CustomerRecord['answers']): Answers {
  const out: Answers = {}
  for (const [questionId, v] of Object.entries(raw)) {
    const q = questionIndex.get(questionId)
    let answer: Answer
    if (typeof v === 'object') {
      const empty = (q?.settings?.emptyLabel as string | undefined) ?? 'Inget att ange'
      answer = {
        questionId,
        value: v.value,
        label: v.value === '' ? empty : (v.interpretation ?? v.value),
        meta: { text: v.value, interpretation: v.interpretation },
      }
    } else if (typeof v === 'number') {
      answer = { questionId, value: v, label: formatKr(v) }
    } else {
      answer = { questionId, value: v, label: q?.options?.find((o) => o.value === v)?.label ?? String(v) }
    }
    out[questionId] = answer
  }
  return out
}

/**
 * Frågornas nummer i frågebanken (kundflödet), så att bankvyn hänvisar till samma nummer:
 * fråga 1–8 i scenerna, K1–K4 i budgetscenen (kreditkort), F1–F7 för följdfrågor.
 * Akten visar t.ex. "(fråga 3)" eller "(K2)".
 */
const questionRefs: Record<string, string> = {
  'q-product': 'startfrågan',
  'q-identity': 'BankID',
  'q-usage': 'fråga 1',
  'q-side-income': 'fråga 2',
  'q-monthly': 'fråga 3',
  'q-monthly-out': 'fråga 4',
  'q-business-cash': 'fråga 5',
  'q-own-behalf': 'fråga 6',
  'q-pep': 'fråga 7',
  'q-abroad-region': 'F2',
  'q-abroad-amount': 'F2',
  'q-occupation': 'K1',
  'q-business-type': 'K1',
  'q-credit-income': 'K2',
}

export function questionRef(id: string): string {
  return questionRefs[id] ?? 'fråga'
}

export function questionRefTitle(id: string): string {
  const r = questionRef(id)
  return r.charAt(0).toUpperCase() + r.slice(1)
}
