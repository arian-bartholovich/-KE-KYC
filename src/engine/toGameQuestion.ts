import type { GameQuestion, Question } from './types'

/**
 * Skalar bort allt om lagkrav, regler och flöde innan frågan lämnas till ett spel.
 * Så kan inget spel påverka risk, krav eller checklista.
 */
export function toGameQuestion(q: Question): GameQuestion {
  return {
    id: q.id,
    title: q.title,
    options: q.options ?? [],
    settings: q.settings ?? {},
  }
}
