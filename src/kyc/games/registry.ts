import type { ComponentType } from 'react'
import type { GameProps } from '../types'
import BigDial from './BigDial'
import Bubbles from './Bubbles'
import GearShift from './GearShift'
import IconTiles from './IconTiles'
import People from './People'
import CountryPicker from './CountryPicker'
import DayGrid from './DayGrid'
import DeliberateCard from './DeliberateCard'
import FlowLanes from './FlowLanes'
import FreeTextInterpret from './FreeTextInterpret'
import OriginStack from './OriginStack'
import PlaceInput from './PlaceInput'
import TaxNumbers from './TaxNumbers'
import WorldGlobe from './WorldGlobe'
import PillPile from './PillPile'
import TapList from './TapList'
import YesNo from './YesNo'

/** gameType i questions.json → spelkomponent. Okänt spel → TapList. */
const games: Record<string, ComponentType<GameProps>> = {
  pills: PillPile,
  dial: BigDial,
  days: DayGrid,
  yesno: YesNo,
  // Ensam swipe-fråga (t.ex. när en fråga ändras) visas som ja/nej. Flera blir SwipeDeck.
  swipe: YesNo,
  taplist: TapList,
  countries: WorldGlobe,
  countrylist: CountryPicker,
  place: PlaceInput,
  tin: TaxNumbers,
  stack: OriginStack,
  deliberate: DeliberateCard,
  freetext: FreeTextInterpret,
  lanes: FlowLanes,
  bubbles: Bubbles,
  tiles: IconTiles,
  gear: GearShift,
  people: People,
}

export function getKycGame(type: string): ComponentType<GameProps> {
  if (!games[type]) console.warn(`[ÅKE] Okänt spel "${type}", visar TapList i stället.`)
  return games[type] ?? TapList
}
