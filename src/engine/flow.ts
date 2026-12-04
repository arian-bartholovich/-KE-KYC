/**
 * Flödesmotorn. Rena funktioner utan React, så de är lätta att testa och kan återanvändas
 * i en framtida mobilversion.
 *
 * Här bestäms:
 *  - vilka frågor som visas (showIf)
 *  - vilka lagkrav som gäller och vilka som är uppfyllda
 *  - om flödet får avslutas (juridiska checklistan: aldrig förrän alla obligatoriska krav är uppfyllda)
 */
import { matches } from './conditions'
import { questions as allQuestions, requirements as allRequirements } from './data'
import type { Answers, Question, Requirement } from './types'

export interface FlowConfig {
  questions: Question[]
  requirements: Requirement[]
}

const defaultConfig: FlowConfig = { questions: allQuestions, requirements: allRequirements }

/** Frågor som ska visas just nu, i ordning, utifrån svaren. */
export function visibleQuestions(answers: Answers, cfg: FlowConfig = defaultConfig): Question[] {
  return cfg.questions.filter((q) => matches(q.showIf, answers))
}

/** Tar bort svar på frågor som inte längre visas (t.ex. om kunden ändrar ett tidigare svar). */
export function pruneHidden(answers: Answers, cfg: FlowConfig = defaultConfig): Answers {
  let current = answers
  // Upprepa tills inget ändras, eftersom en dold fråga kan styra andra följdfrågor.
  for (let i = 0; i < cfg.questions.length; i++) {
    const visible = new Set(visibleQuestions(current, cfg).map((q) => q.id))
    const next = Object.fromEntries(Object.entries(current).filter(([id]) => visible.has(id)))
    if (Object.keys(next).length === Object.keys(current).length) return current
    current = next
  }
  return current
}

/** Lagkrav som gäller för den här kunden (t.ex. kreditprövning bara vid kreditkort). */
export function activeRequirements(answers: Answers, cfg: FlowConfig = defaultConfig): Requirement[] {
  return cfg.requirements.filter((r) => matches(r.activeIf, answers))
}

/**
 * Ett krav är uppfyllt när det finns minst en synlig fråga för kravet och alla synliga frågor
 * för kravet är besvarade.
 */
export function isRequirementFulfilled(reqId: string, answers: Answers, cfg: FlowConfig = defaultConfig): boolean {
  const related = visibleQuestions(answers, cfg).filter((q) => q.requirementId === reqId)
  return related.length > 0 && related.every((q) => answers[q.id] !== undefined)
}

export interface ChecklistItem {
  requirement: Requirement
  fulfilled: boolean
}

/** Den juridiska checklistan. Vanlig kod – ingen AI. */
export function checklist(answers: Answers, cfg: FlowConfig = defaultConfig): ChecklistItem[] {
  return activeRequirements(answers, cfg).map((requirement) => ({
    requirement,
    fulfilled: isRequirementFulfilled(requirement.id, answers, cfg),
  }))
}

export function requirementCounter(answers: Answers, cfg: FlowConfig = defaultConfig) {
  const mandatory = checklist(answers, cfg).filter((i) => i.requirement.mandatory)
  return { fulfilled: mandatory.filter((i) => i.fulfilled).length, total: mandatory.length, items: mandatory }
}

/** Flödet får avslutas först när alla obligatoriska krav är uppfyllda och alla synliga frågor besvarade. */
export function canFinish(answers: Answers, cfg: FlowConfig = defaultConfig): boolean {
  const allMandatoryMet = checklist(answers, cfg).every((i) => !i.requirement.mandatory || i.fulfilled)
  const allAnswered = visibleQuestions(answers, cfg).every((q) => answers[q.id] !== undefined)
  return allMandatoryMet && allAnswered
}

/** Krav som blev uppfyllda mellan två lägen – används för bocken som flyger in i räknaren. */
export function newlyFulfilled(before: Answers, after: Answers, cfg: FlowConfig = defaultConfig): string[] {
  const was = new Set(checklist(before, cfg).filter((i) => i.fulfilled).map((i) => i.requirement.id))
  return checklist(after, cfg)
    .filter((i) => i.fulfilled && !was.has(i.requirement.id))
    .map((i) => i.requirement.id)
}
