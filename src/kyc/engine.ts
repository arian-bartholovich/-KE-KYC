/**
 * Regelmotorn för kundflödet. Rena funktioner, ingen React och ingen AI.
 * Bestämmer vilka skärmar och följdfrågor som visas, och bygger JSON-posten till handläggaren.
 * Spelen vet ingenting om det här.
 */
import config from './config.json'
import { countryName } from './countries'
import { lookFor } from './look'
import data from './questions.json'
import type { Condition, GameInput, KycAnswers, QuestionDef, Scene, SceneId, Thresholds, TriggeredFollowUp } from './types'

/** Scenerna. Färgerna här är scenens första nyans; KycApp byter till varje skärms egen nyans. */
export const scenes: Scene[] = (data.scenes as unknown as Array<Omit<Scene, 'color' | 'tint' | 'soft'>>).map((s) => {
  const l = lookFor(s.shades[0])
  return { ...s, color: l.bg, tint: l.tint, soft: l.soft }
})
export const questions = data.questions as unknown as QuestionDef[]
const thresholds = config.thresholds as Thresholds
const highRisk = new Set(config.highRiskCountries)

const byId = new Map(questions.map((q) => [q.id, q]))
export const getQuestion = (id: string) => byId.get(id)
export const getScene = (id: SceneId) => scenes.find((s) => s.id === id)!

/** Scener som gäller för kunden. Valet av kreditkort görs på startskärmen och ändras inte senare. */
export function activeScenes(creditCard: boolean): Scene[] {
  return scenes.filter((s) => !s.creditOnly || creditCard)
}

function check(c: Condition, answers: KycAnswers): string[] | null {
  const a = answers[c.questionId]
  if (!a) return null
  if ('anyOf' in c) {
    const hit = a.answer.filter((x) => c.anyOf.includes(x))
    return hit.length ? hit : null
  }
  if ('atLeast' in c) {
    const q = byId.get(c.questionId)
    const opt = q?.options.find((o) => o.id === a.answer[0])
    return opt?.min !== undefined && opt.min >= thresholds[c.atLeast] ? a.answer : null
  }
  const hit = a.answer.filter((x) => highRisk.has(x))
  return hit.length ? hit : null
}

/** Vilka villkor som utlöste en följdfråga, eller null om den inte ska visas. */
export function triggers(q: QuestionDef, answers: KycAnswers): TriggeredFollowUp['triggeredBy'] | null {
  if (!q.showIf) return []
  const hits = q.showIf.map((c) => ({ c, hit: check(c, answers) })).filter((x) => x.hit)
  if (!hits.length) return null
  return hits.map(({ c, hit }) => ({ questionId: c.questionId, answer: hit! }))
}

export interface Screen {
  id: string
  scene: SceneId
  questions: QuestionDef[]
}

/** Skärmarna som visas just nu, i ordning. Följdfrågor dyker upp direkt efter frågan som utlöser dem. */
export function visibleScreens(answers: KycAnswers, creditCard: boolean): Screen[] {
  const sceneIds = new Set(activeScenes(creditCard).map((s) => s.id))
  const out: Screen[] = []
  const shown = new Set<string>()
  for (const q of questions) {
    if (!sceneIds.has(q.scene) || triggers(q, answers) === null) continue
    if (q.skipIfShown && shown.has(q.skipIfShown)) continue
    shown.add(q.id)
    const key = q.screen ?? q.id
    const last = out[out.length - 1]
    if (last && last.id === key) last.questions.push(q)
    else out.push({ id: key, scene: q.scene, questions: [q] })
  }
  return out
}

/** Tar bort svar på frågor som inte längre visas (t.ex. om kunden ändrar ett tidigare svar). */
export function prune(answers: KycAnswers, creditCard: boolean): KycAnswers {
  let current = answers
  for (let i = 0; i < questions.length; i++) {
    const visible = new Set(visibleScreens(current, creditCard).flatMap((s) => s.questions.map((q) => q.id)))
    const next = Object.fromEntries(Object.entries(current).filter(([id]) => visible.has(id)))
    if (Object.keys(next).length === Object.keys(current).length) return current
    current = next
  }
  return current
}

/**
 * Det spelet får veta. Vissa spel behöver tidigare svar som inställning (t.ex. vilka länder
 * skattenumret gäller). Motorn räknar fram det här, så att spelet inte behöver läsa andra svar.
 */
export function toGameInput(q: QuestionDef, answers: KycAnswers = {}): GameInput {
  const settings: Record<string, unknown> = { ...(q.settings ?? {}), multi: !!q.multi }
  const from = settings.countriesFrom as string | undefined
  const extra = settings.addCountry as { questionId: string; equals: string; country: string } | undefined
  if (from || extra) {
    const list = [...(from ? (answers[from]?.answer ?? []) : [])]
    if (extra && answers[extra.questionId]?.answer[0] === extra.equals && !list.includes(extra.country)) list.push(extra.country)
    settings.countries = list
  }
  return { id: q.id, title: q.question, options: q.options, settings }
}

const labelOf = (q: QuestionDef, id: string) =>
  q.game === 'countries' ? (id === 'statslos' ? 'Statslös' : countryName(id)) : (q.options.find((o) => o.id === id)?.label ?? id)

/** Läsbar text för ett svar, t.ex. "Lön, Sparande" */
export function answerLabel(questionId: string, answers: KycAnswers, countryName?: (code: string) => string): string {
  const q = byId.get(questionId)
  const a = answers[questionId]
  if (!q || !a) return ''
  if (q.game === 'countries' && countryName) return a.answer.map(countryName).join(', ')
  return a.answer.map((id) => labelOf(q, id)).join(', ')
}

/**
 * JSON-posten som sparas och senare används i handläggarvyn.
 * Innehåller svar, utlösta följdfrågor (och vilket svar som utlöste dem) och lagrum per fråga.
 * Ingen beteendedata: inga tider, inga ändringar, ingen tvekan.
 */
export function buildRecord(answers: KycAnswers, creditCard: boolean, meta: RecordMeta = { customerType: 'ny', intent: creditCard ? 'konto-kredit' : 'konto' }) {
  const screens = visibleScreens(answers, creditCard)
  const shown = screens.flatMap((s) => s.questions).filter((q) => answers[q.id])
  const followUps: TriggeredFollowUp[] = shown
    .filter((q) => q.showIf)
    .map((q) => {
      const by = triggers(q, answers) ?? []
      return {
        questionId: q.id,
        triggeredBy: by,
        reason: by
          .map((t) => `Svaret "${t.answer.map((x) => labelOf(byId.get(t.questionId)!, x)).join(', ')}" på "${byId.get(t.questionId)?.question}"`)
          .join(' eller '),
      }
    })
  return {
    version: 1,
    product: { account: meta.intent !== 'kreditkort' || meta.customerType === 'ny', creditCard },
    /** Kundens val på startskärmarna: ny eller befintlig kund, och vad kunden ville göra */
    customer: { type: meta.customerType, intent: meta.intent, intentLabel: intentLabels[meta.intent] },
    /** Befintlig kund: vilka sparade svar som bekräftades och vilka som ändrades */
    review: meta.review,
    identity: { source: 'BankID och SPAR (simulerat)', ...config.demoPerson },
    screening: { pep: 'Körd i bakgrunden (simulerat)', sanctions: 'Körd i bakgrunden (simulerat)' },
    answers: shown.map((q) => ({
      ...answers[q.id],
      scene: q.scene,
      question: q.question,
      labels: answers[q.id].answer.map((id) => labelOf(q, id)),
      law: q.law,
    })),
    followUps,
  }
}

export type KycRecord = ReturnType<typeof buildRecord>
export { config }

// ---------- Startskärmarna: ny eller befintlig kund ----------

export type CustomerType = 'ny' | 'befintlig'
export type Intent = 'konto' | 'konto-kredit' | 'uppdatera' | 'kreditkort'

export const intentLabels: Record<Intent, string> = {
  konto: 'Bankkonto',
  'konto-kredit': 'Konto + kreditkort',
  uppdatera: 'Uppdatera uppgifter',
  kreditkort: 'Ansök om kreditkort',
}

export interface RecordMeta {
  customerType: CustomerType
  intent: Intent
  review?: Record<string, 'stämmer' | 'ändrad'>
}

/** Befintlig kunds sparade svar (demodata i config.json), i samma format som spelen lämnar. */
export function savedAnswers(): KycAnswers {
  const raw = config.existingCustomer.answers as Record<string, string[] | { answer: string[]; freeText?: string }>
  return Object.fromEntries(
    Object.entries(raw).map(([questionId, v]) => [questionId, Array.isArray(v) ? { questionId, answer: v } : { questionId, ...v }]),
  )
}
