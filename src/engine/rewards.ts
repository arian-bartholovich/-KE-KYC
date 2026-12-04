/**
 * Spelifiering utan nudging.
 *
 * Regeln "belöna att man svarar, aldrig vad man svarar" är inbyggd i typerna:
 * funktionerna här får aldrig se själva svaret, bara ATT en fråga besvarades.
 * Därför kan inget spel ge olika poäng för olika svar.
 */

export const POINTS_PER_ANSWER = 10

export interface RewardState {
  points: number
  /** Antal frågor besvarade i rad utan att backa */
  streak: number
  answeredCount: number
}

export const initialRewards: RewardState = { points: 0, streak: 0, answeredCount: 0 }

/** Anropas när en fråga besvaras. Får medvetet INTE svaret som argument. */
export function rewardForAnswering(state: RewardState): RewardState {
  return {
    points: state.points + POINTS_PER_ANSWER,
    streak: state.streak + 1,
    answeredCount: state.answeredCount + 1,
  }
}

/** Att backa är helt okej och kostar inga poäng; serien börjar bara om. */
export function rewardForGoingBack(state: RewardState): RewardState {
  return { ...state, streak: 0 }
}
