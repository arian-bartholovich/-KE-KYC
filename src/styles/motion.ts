import type { Transition } from 'framer-motion'

/*
 * Rörelser i editorial-stilen: korta, hårda och typografiska. Inga studsiga fjädrar.
 * (De gamla namnen `spring`, `sheetSpring` och `pressable` finns kvar tills alla skärmar
 * är omgjorda, men de ger nu också hårda övergångar.)
 */

/** Skarp ease-out för allt. */
export const hardEase = [0.2, 0.8, 0.1, 1] as const

export const hard: Transition = { type: 'tween', ease: hardEase, duration: 0.42 }
export const hardFast: Transition = { type: 'tween', ease: hardEase, duration: 0.24 }

/** Äldre namn – pekar nu på hårda övergångar. */
export const spring: Transition = hard
export const sheetSpring: Transition = hard

/** Knappar trycks ner en aning, utan studs. */
export const pressable = {
  whileTap: { scale: 0.98 },
  transition: hardFast,
} as const

/** Frågor byts med en hård glidning i sidled. */
export const slideInOut = {
  initial: { opacity: 0, x: 48 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -48 },
  transition: hard,
} as const
