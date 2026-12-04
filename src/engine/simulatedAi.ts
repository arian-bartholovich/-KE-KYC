/**
 * Simulerad AI. Ingen riktig modell – bara fördröjningar och enkla nyckelord,
 * så att prototypen känns levande.
 */

export function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms))
}

export interface InterpretationRule {
  keywords: string[]
  label: string
}

/** "Jag tolkar det som: …" – hittar första regeln vars nyckelord finns i texten. */
export async function interpretFreeText(
  text: string,
  rules: InterpretationRule[],
  fallbackLabel: string,
  delayMs = 900,
): Promise<string> {
  await wait(delayMs)
  const lower = text.toLowerCase()
  const hit = rules.find((r) => r.keywords.some((k) => lower.includes(k.toLowerCase())))
  return hit?.label ?? fallbackLabel
}
