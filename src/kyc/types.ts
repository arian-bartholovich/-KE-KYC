/**
 * Typer för det nya kundflödet (scener + spel).
 * Spelen ser bara GameInput och lämnar GameResult. De vet inget om risk eller lag.
 */

export type SceneId = 'kontot' | 'flodet' | 'omdig' | 'varld' | 'budget'

export interface Scene {
  id: SceneId
  title: string
  /** Andra raden i scenintrots rubrik. Tom = titelns sista ord. */
  subtitle?: string
  /** Mättade nyanser. Varje fråga får en egen nyans längs listan (se look.ts). */
  shades: string[]
  /** Nuvarande skärms bakgrund. Sätts av KycApp för varje skärm. */
  color: string
  /** Liten sekundärtext på nuvarande bakgrund (minst 4,5:1). Sätts av KycApp. */
  tint: string
  /** Mörkare ton av nuvarande bakgrund (globen). Sätts av KycApp. */
  soft: string
  /** true = studsiga rörelser tillåtna (Kontot, Flödet). false = lugn stil. */
  bouncy: boolean
  /** Visas bara om kunden valt kreditkort */
  creditOnly?: boolean
}

export interface OptionDef {
  id: string
  label: string
  /** Kort etikett, t.ex. "15–30k" på ratten */
  short?: string
  /** Undre gräns i kronor för intervall. Används av trösklarna i config.json. */
  min?: number
}

/** Villkor för följdfrågor. En lista i anyOf betyder att något av villkoren räcker. */
export type Condition =
  | { questionId: string; anyOf: string[] }
  | { questionId: string; atLeast: keyof Thresholds }
  | { questionId: string; inList: 'highRiskCountries' }

export interface Thresholds {
  depositsPerMonth: number
  cashPerMonth: number
  abroadPerYear: number
}

export interface QuestionDef {
  id: string
  scene: SceneId
  /** Frågor med samma screen visas tillsammans (t.ex. två ja/nej-kort) */
  screen?: string
  /** Jättestor rubrik, t.ex. "Insättningar" */
  title: string
  /** Undertitel i tonad färg, t.ex. "Per månad" */
  subtitle: string
  /** Själva frågan i klartext */
  question: string
  why: string
  /** Lagrum (regel-id i mock-data.json) */
  law: string[]
  game: string
  multi?: boolean
  options: OptionDef[]
  settings?: Record<string, unknown>
  /** Följdfråga: visas om något av villkoren stämmer */
  showIf?: Condition[]
  /** Visas inte om den här andra frågan redan visas (t.ex. samma ursprungsfråga i en tidigare scen) */
  skipIfShown?: string
}

/** Det enda ett spel får veta. */
export interface GameInput {
  id: string
  title: string
  options: OptionDef[]
  settings: Record<string, unknown>
}

/** Standardformatet som alla spel lämnar. */
export interface GameResult {
  questionId: string
  answer: string[]
  freeText?: string
  inputMethod?: 'tap' | 'drag' | 'keyboard'
}

export interface GameProps {
  question: GameInput
  /** Tidigare svar om kunden backar eller ändrar */
  value?: GameResult
  /** Anropas vid varje ändring. null = inget aktivt val (Fortsätt är låst). */
  onChange: (result: GameResult | null) => void
  /** Scenens färger, så att spelet passar bakgrunden */
  scene: Scene
}

export type KycAnswers = Record<string, GameResult>

export interface TriggeredFollowUp {
  questionId: string
  triggeredBy: Array<{ questionId: string; answer: string[] }>
  reason: string
}
