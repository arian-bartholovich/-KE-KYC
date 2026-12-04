/**
 * Gemensamma typer för ÅKE.
 * Motorn (src/engine) äger lagkrav, flöde och belöningar.
 * Spelen (src/games) ser bara typen GameProps längst ner.
 */

export type RuleType = 'Lag' | 'Myndighetsföreskrift' | 'Bankpolicy'
export type RuleLayer = 'EU-regler' | 'Svensk lag' | 'FI:s föreskrifter' | 'GDPR' | 'Bankpolicy'
export type RiskLevel = 'Låg' | 'Medel' | 'Hög'

export interface Rule {
  id: string
  /** Kort text på källa-chipet, t.ex. "PTL 3 kap. 7 §" */
  chip: string
  title: string
  type: RuleType
  layer: RuleLayer
  summary: string
  /** true = lagrummet är inte kontrollerat och visas med "att verifiera" */
  verify?: boolean
}

/** Villkor för att visa en fråga eller aktivera ett krav. En lista betyder att alla måste stämma. */
export type Condition =
  | { questionId: string; equals: string | number | boolean }
  | { questionId: string; in: Array<string | number | boolean> }
  | { questionId: string; answered: true }

export type ShowIf = Condition | Condition[] | null | undefined

export interface Requirement {
  id: string
  label: string
  mandatory: boolean
  ruleIds: string[]
  activeIf?: ShowIf
}

export interface QuestionOption {
  value: string
  label: string
  /** Valfri kort beskrivning under alternativet */
  hint?: string
}

export interface Question {
  id: string
  title: string
  /** "Varför frågar vi?" – en mening */
  why: string
  ruleId: string
  /** Vilket lagkrav frågan uppfyller (null = ingen lagkrav, t.ex. bankpolicy) */
  requirementId: string | null
  showIf?: ShowIf
  /** Visas överst när en följdfråga dyker upp */
  notice?: string
  /** Vilket spel som visar frågan. Okänt spel → standardkort. */
  gameType: string
  options?: QuestionOption[]
  settings?: Record<string, unknown>
}

/** Standardformatet som alla spel lämnar sina svar i. */
export interface Answer {
  questionId: string
  value: string | number | boolean
  /** Läsbar text för sammanfattningar, t.ex. "Driver företag" eller "25 000 kr" */
  label: string
  /** Extra information, t.ex. ÅKE:s tolkning av fritext */
  meta?: Record<string, unknown>
}

export type Answers = Record<string, Answer>

export interface Customer {
  id: string
  name: string
  product: string
  risk: RiskLevel
  onboardedMinutesAgo: number
  recommendation: string
  reasons: Array<{ text: string; risk: RiskLevel; ruleIds: string[] }>
  fulfilled: string[]
  active: string[]
  /** Kundens svar i frågeflödet */
  answers?: Answers
  /** Fiktivt personnummer, t.ex. "19870412-XXXX" */
  personalNumber?: string
  city?: string
  /** Vilken knapp i bankvyns demoväxel som öppnar kunden */
  demo?: 'flaggor' | 'lag'
  /** Kontroll mot externa listor. Hålls isär från kundens egna svar. */
  screening?: Screening
  /** Kundens val i kundvyn (nya flödet): ny eller befintlig kund, ärende och granskning */
  kyc?: { type: 'ny' | 'befintlig'; intentLabel: string; confirmed: number; changed: number }
}

export type ScreeningStatus = 'ingen' | 'mojlig' | 'traff'

export interface Screening {
  pep: { status: ScreeningStatus; note: string; match?: { name: string; born: string; city: string; role?: string } }
  sanctions: { status: ScreeningStatus; note: string }
}

/** Så ser en kund ut i mock-data.json: bara svar och listkontroller. Bedömningen räknas fram av assess(). */
export interface CustomerRecord {
  id: string
  name: string
  personalNumber: string
  city: string
  onboardedMinutesAgo: number
  demo?: 'flaggor' | 'lag'
  answers: Record<string, string | number | boolean | { value: string; interpretation?: string }>
  screening: Screening
}

export interface NotAsked {
  id: string
  title: string
  reason: string
  ruleIds: string[]
}

export interface Officer {
  name: string
  role: string
  initials: string
}

/**
 * Det enda ett spel får veta.
 * Spelet visar frågan och anropar onAnswer. Det vet inget om lagkrav, risk eller flödet.
 */
export interface GameQuestion {
  id: string
  title: string
  options: QuestionOption[]
  settings: Record<string, unknown>
}

export interface GameProps {
  question: GameQuestion
  /** Tidigare svar på samma fråga, om kunden backar */
  initialAnswer?: Answer
  onAnswer: (answer: Answer) => void
}
