/**
 * Spelregistret: kopplar ett gameType (från questions.json) till en spelkomponent.
 *
 * Lägga till ett nytt spel:
 *   1. Skapa en ny fil i src/games/, t.ex. MittSpel.tsx, som tar emot GameProps.
 *   2. Lägg till en rad i listan nedan.
 *   3. Sätt "gameType": "mitt-spel" på en fråga i src/data/questions.json.
 *
 * Saknas ett gameType i registret visas Standardkort i stället, så appen kraschar aldrig.
 */
import type { ComponentType } from 'react'
import type { GameProps, GameQuestion } from '../engine/types'
import StandardCards from './StandardCards'
import YesNo from './YesNo'
import Slider from './Slider'
import FreeText from './FreeText'

export interface GameDefinition {
  /** Matchar fältet gameType i questions.json */
  type: string
  /** Namn som visas i /spelbibliotek */
  name: string
  description: string
  component: ComponentType<GameProps>
  /** Exempelfråga för att testa spelet i /spelbibliotek */
  example: GameQuestion
}

export const games: GameDefinition[] = [
  {
    type: 'cards',
    name: 'Standardkort',
    description: 'Klickbara svarskort. Används också som reserv om ett spel saknas.',
    component: StandardCards,
    example: {
      id: 'exempel-cards',
      title: 'Vad gör du till vardags?',
      options: [
        { value: 'anstalld', label: 'Anställd' },
        { value: 'foretag', label: 'Driver företag' },
        { value: 'studerar', label: 'Studerar' },
      ],
      settings: {},
    },
  },
  {
    type: 'yesno',
    name: 'Ja/Nej-kort',
    description: 'Två lika stora kort. Samma utseende på båda så att inget svar ser bättre ut.',
    component: YesNo,
    example: {
      id: 'exempel-yesno',
      title: 'Öppnar du kontot för din egen räkning?',
      options: [
        { value: 'ja', label: 'Ja, för mig själv' },
        { value: 'nej', label: 'Nej, för någon annan' },
      ],
      settings: {},
    },
  },
  {
    type: 'slider',
    name: 'Reglage med stor siffra',
    description: 'Dra i reglaget – den stora siffran rullar fram. Inställningar: min, max, step, unit, caption, initial.',
    component: Slider,
    example: {
      id: 'exempel-slider',
      title: 'Hur mycket sätts in på kontot per månad?',
      options: [],
      settings: { min: 0, max: 100000, step: 2500, unit: 'kr', caption: 'kronor per månad', initial: 25000 },
    },
  },
  {
    type: 'freetext',
    name: 'Fritext med AI-tolkning',
    description: 'Kunden skriver fritt, ÅKE föreslår en tolkning och kunden svarar Stämmer eller Ändra.',
    component: FreeText,
    example: {
      id: 'exempel-freetext',
      title: 'Har du några sidoinkomster?',
      options: [],
      settings: {
        placeholder: 'T.ex. säljer begagnat på nätet ibland…',
        allowEmpty: true,
        emptyLabel: 'Inga sidoinkomster',
        interpretations: [
          { keywords: ['säljer', 'tradera', 'blocket', 'vinted'], label: 'Liten sidoverksamhet' },
          { keywords: ['hyr', 'airbnb'], label: 'Uthyrningsinkomst' },
        ],
        fallbackLabel: 'Liten sidoverksamhet',
      },
    },
  },
]

const index = new Map(games.map((g) => [g.type, g]))

export const fallbackGame = games[0]
const warned = new Set<string>()

/** Hämtar spelet för ett gameType. Okänt gameType → Standardkort. */
export function getGame(type: string): GameDefinition {
  const game = index.get(type)
  if (!game && import.meta.env.DEV && !warned.has(type)) {
    warned.add(type)
    console.info(`[ÅKE] Spelet "${type}" finns inte i registret än – visar Standardkort i stället.`)
  }
  return game ?? fallbackGame
}
