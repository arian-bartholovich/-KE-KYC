import { useCallback, useMemo, useReducer } from 'react'
import {
  canFinish,
  newlyFulfilled,
  pruneHidden,
  requirementCounter,
  visibleQuestions,
  type FlowConfig,
} from './flow'
import { initialRewards, rewardForAnswering, rewardForGoingBack, type RewardState } from './rewards'
import { questions, requirements } from './data'
import type { Answer, Answers } from './types'

interface State {
  answers: Answers
  /** Position i listan över synliga frågor */
  index: number
  rewards: RewardState
  /** Krav som just blev uppfyllda (för bock-animationen) */
  justFulfilled: string[]
}

type Action =
  | { type: 'answer'; answer: Answer; cfg: FlowConfig }
  | { type: 'back' }
  | { type: 'restart' }

/** Frågan som visas just nu. Säkerhetsnät: har positionen passerat slutet men någon synlig
 * fråga saknar svar (t.ex. efter ett ändrat tidigare svar) visas den obesvarade frågan. */
function currentQuestion(answers: Answers, index: number, cfg: FlowConfig) {
  const visible = visibleQuestions(answers, cfg)
  return visible[index] ?? visible.find((q) => answers[q.id] === undefined)
}

const initial: State = { answers: {}, index: 0, rewards: initialRewards, justFulfilled: [] }

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'answer': {
      // Bara den fråga som visas just nu får besvaras. Ett dubbelklick på en fråga som
      // håller på att glida ut ignoreras, så att ingen fråga kan hoppas över.
      const currentId = currentQuestion(state.answers, state.index, action.cfg)?.id
      if (action.answer.questionId !== currentId) return state
      const merged = { ...state.answers, [action.answer.questionId]: action.answer }
      const answers = pruneHidden(merged, action.cfg)
      return {
        answers,
        index: state.index + 1,
        rewards: rewardForAnswering(state.rewards),
        justFulfilled: newlyFulfilled(state.answers, answers, action.cfg),
      }
    }
    case 'back':
      return {
        ...state,
        index: Math.max(0, state.index - 1),
        rewards: rewardForGoingBack(state.rewards),
        justFulfilled: [],
      }
    case 'restart':
      return initial
  }
}

/**
 * React-kroken som kundvyn använder. Spelen ser aldrig den här – de får bara frågan och onAnswer.
 */
const defaultCfg: FlowConfig = { questions, requirements }

export function useFlow(cfg: FlowConfig = defaultCfg) {
  const [state, dispatch] = useReducer(reducer, initial)

  const visible = useMemo(() => visibleQuestions(state.answers, cfg), [state.answers, cfg])
  const current = currentQuestion(state.answers, state.index, cfg)
  const counter = useMemo(() => requirementCounter(state.answers, cfg), [state.answers, cfg])
  const finished = state.index >= visible.length && canFinish(state.answers, cfg)

  const answer = useCallback((a: Answer) => dispatch({ type: 'answer', answer: a, cfg }), [cfg])
  const back = useCallback(() => dispatch({ type: 'back' }), [])
  const restart = useCallback(() => dispatch({ type: 'restart' }), [])

  return {
    answers: state.answers,
    current,
    step: Math.min(state.index + 1, visible.length),
    totalSteps: visible.length,
    progress: visible.length ? Math.min(state.index / visible.length, 1) : 0,
    counter,
    rewards: state.rewards,
    justFulfilled: state.justFulfilled,
    finished,
    answer,
    back,
    restart,
  }
}
