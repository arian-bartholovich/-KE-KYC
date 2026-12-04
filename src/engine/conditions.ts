import type { Answers, Condition, ShowIf } from './types'

function check(condition: Condition, answers: Answers): boolean {
  const answer = answers[condition.questionId]
  if ('answered' in condition) return answer !== undefined
  if (!answer) return false
  if ('equals' in condition) return answer.value === condition.equals
  return condition.in.includes(answer.value)
}

/** true om villkoret är uppfyllt (eller saknas). En lista betyder att alla villkor måste stämma. */
export function matches(showIf: ShowIf, answers: Answers): boolean {
  if (!showIf) return true
  const list = Array.isArray(showIf) ? showIf : [showIf]
  return list.every((c) => check(c, answers))
}
