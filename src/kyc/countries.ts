/** Alla länder (ISO 3166-1 alfa-2) med svenska namn. Alla länder behandlas exakt lika i gränssnittet. */
const codes =
  'AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BW BY BZ CA CD CF CG CH CI CK CL CM CN CO CR CU CV CW CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'.split(
    ' ',
  )

const names = new Intl.DisplayNames(['sv'], { type: 'region' })

export interface Country {
  code: string
  name: string
}

export const countries: Country[] = codes
  .map((code) => ({ code, name: names.of(code) ?? code }))
  .sort((a, b) => a.name.localeCompare(b.name, 'sv'))

/** Svenskt namn för en landskod. Tål även svar som inte är en landskod (t.ex. "statslos"). */
export const countryName = (code: string) => {
  if (code === 'statslos') return 'Statslös'
  try {
    return names.of(code) ?? code
  } catch {
    return code
  }
}

/** Sök på början av namnet först, sedan var som helst i namnet. */
export function searchCountries(query: string): Country[] {
  const q = query.trim().toLowerCase()
  if (!q) return countries
  const starts = countries.filter((c) => c.name.toLowerCase().startsWith(q))
  const contains = countries.filter((c) => !c.name.toLowerCase().startsWith(q) && c.name.toLowerCase().includes(q))
  return [...starts, ...contains]
}
