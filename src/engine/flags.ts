/**
 * Flaggorna i ett ärende: det handläggaren måste ta ställning till.
 * Varje flagga har exakt ett av tre statusord (Klar, Att utreda, Saknas), en kedja
 * "kundens svar → regel → slutsats", ett konkret nästa steg och ett färdigt meddelande till kunden.
 * Varje påstående pekar på numrerade källor (kundens svar, regelregistret eller ett externt register).
 * Rena funktioner, ingen AI.
 */
import { officer, formatKr, getQuestion, getRule, questionRef, questionRefTitle } from './data'
import type { Customer } from './types'

export type FlagStatus = 'Klar' | 'Att utreda' | 'Saknas'

export interface Source {
  n: number
  kind: 'svar' | 'regel' | 'lista'
  /** Källans namn, t.ex. "Fråga 8: Hur mycket sätts in…" eller "PTL 2 kap. 3 §" */
  title: string
  /** Lagrum (regel-id) som visas överst i panelen */
  ruleId?: string
  text: string
  /** Ord som fetmarkeras i källtexten */
  keywords: string[]
  /** För kundens svar: vilken fråga, så att panelen kan öppna formulärvyn */
  questionId?: string
}

/** En del av en mening, med källhänvisningar efter. */
export interface Cited {
  text: string
  cite: number[]
}

/** Handläggarens ställningstagande till en flagga. Bara "klar" gör flaggan Klar. */
export type MarkValue = 'klar' | 'utreds' | 'eskalerad' | 'samma'

export interface FlagResolution {
  id: MarkValue
  label: string
  /** true = öppnar ett färdigt meddelande till kunden (t.ex. "Begär underlag") */
  message?: boolean
}

export interface Flag {
  id: string
  /** Rubrik i vardagsord, t.ex. "Pengarnas ursprung" */
  title: string
  /** Lagrum (regel-id) som liten grå etikett efter rubriken */
  law: string[]
  status: FlagStatus
  /** Kedjan: kundens svar → regel → slutsats */
  answers: Cited[]
  rule: Cited
  conclusion: string
  /** Konkret nästa steg för handläggaren */
  nextStep?: string
  /** Färdigt, redigerbart meddelande till kunden */
  message?: string
  /** Osäkerhet i ord, t.ex. vid namnträff */
  uncertain?: string
  /** Namnträff: kunden mot listpersonen */
  compare?: {
    customer: { name: string; born: string; city: string }
    list: { name: string; born: string; city: string; role?: string; source: number }
  }
  /** Knappar för att ta ställning (tre val) */
  resolutions?: FlagResolution[]
  /** Fyndet i en mening, som stor rubrik: "Insättningar 2,8 × inkomsten" */
  headline: string
  /** Staplar för pengarnas ursprung: inkomst mot insättningar */
  bars?: { income: number; deposits: number }
}

const order: Record<FlagStatus, number> = { Saknas: 0, 'Att utreda': 1, Klar: 2 }

export interface FlagSet {
  flags: Flag[]
  sources: Source[]
  /** Kort sammanfattning i två meningar */
  summary: string
}

/** Kunden föddes … (läses ur det fiktiva personnumret, t.ex. 19870412-XXXX) */
function birthYear(pnr?: string) {
  return pnr?.slice(0, 4) ?? '–'
}

export function buildFlags(c: Customer): FlagSet {
  const answers = c.answers ?? {}
  const v = (id: string) => answers[id]?.value
  const label = (id: string) => answers[id]?.label ?? ''
  const first = c.name.startsWith('Ny kund') ? 'kunden' : c.name.split(' ')[0]
  const firstCap = first.charAt(0).toUpperCase() + first.slice(1)

  // ---- Källor, numrerade i den ordning de först används ----
  const sources: Source[] = []
  const keyOf = new Map<string, number>()
  const add = (key: string, s: Omit<Source, 'n'>) => {
    if (!keyOf.has(key)) {
      sources.push({ ...s, n: sources.length + 1 })
      keyOf.set(key, sources.length)
    }
    return keyOf.get(key)!
  }
  const ans = (id: string, keywords: string[] = []) =>
    add(`svar:${id}`, {
      kind: 'svar',
      title: `${questionRefTitle(id)}: ${getQuestion(id)?.title ?? ''}`,
      text: `Kundens svar: ${label(id)}.`,
      keywords: [label(id), ...keywords],
      questionId: id,
    })
  const reg = (id: string, keywords: string[]) =>
    add(`regel:${id}`, { kind: 'regel', title: getRule(id)?.chip ?? id, ruleId: id, text: getRule(id)?.summary ?? '', keywords })

  const flags: Flag[] = []
  const screening = c.screening

  // ---- Pengarnas ursprung ----
  const monthly = Number(v('q-monthly') ?? 0)
  const income = Number(v('q-credit-income') ?? 0)
  const ratio = income > 0 ? monthly / income : 0
  const ratioText = new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 1 }).format(ratio)
  const sideText = String(answers['q-side-income']?.meta?.text ?? '')
  if (answers['q-monthly']) {
    const high = ratio > 2 || monthly > 75000
    const parts: Cited[] = [{ text: `Insättningar ${formatKr(monthly)}/mån (${questionRef('q-monthly')})`, cite: [ans('q-monthly')] }]
    if (income) parts.push({ text: `inkomst ${formatKr(income)} (${questionRef('q-credit-income')})`, cite: [ans('q-credit-income')] })
    flags.push({
      headline: '',
      id: 'ursprung',
      title: 'Pengarnas ursprung',
      law: ['ptl-2-3', 'ptl-3-12'],
      status: high ? 'Att utreda' : 'Klar',
      answers: parts,
      rule: { text: 'banken ska veta var pengarna kommer ifrån', cite: [reg('ptl-2-3', ['var pengarna kommer ifrån'])] },
      conclusion: high
        ? ratio > 2
          ? `${ratioText} gånger inkomsten → utred pengarnas ursprung`
          : 'höga insättningar → utred pengarnas ursprung'
        : 'i nivå med uppgifterna → inget att utreda',
      nextStep: high
        ? sideText
          ? 'Be kunden om kontoutdrag för de senaste tre månaderna eller hyresavtal för uthyrningen.'
          : 'Be kunden om kontoutdrag för de senaste tre månaderna.'
        : undefined,
      message: high
        ? `Hej ${firstCap}!\n\nTack för din ansökan. För att kunna öppna kontot behöver vi förstå varifrån insättningarna kommer. Du har uppgett insättningar på cirka ${formatKr(monthly)} i månaden.\n\nKan du skicka kontoutdrag för de senaste tre månaderna${sideText ? ', eller ett hyresavtal för uthyrningen' : ''}? Du kan svara direkt i appen.\n\nVänliga hälsningar\n${officer.name}\nExempelbanken`
        : undefined,
      resolutions: high ? [{ id: 'klar', label: 'Kontrollerat' }, { id: 'utreds', label: 'Utred' }] : undefined,
    })
  }

  // ---- Politiskt utsatt ställning ----
  if (answers['q-pep']) {
    const listHit = screening?.pep.status === 'mojlig' || screening?.pep.status === 'traff'
    const said = v('q-pep') === 'ja'
    const pepAns = ans('q-pep')
    const listSrc = listHit
      ? add('lista:pep', { kind: 'lista', title: 'PEP-lista (externt register)', text: screening!.pep.note, keywords: ['samma namn', screening!.pep.match?.born ?? ''].filter(Boolean) })
      : 0
    const m = screening?.pep.match
    flags.push({
      headline: '',
      id: 'pep',
      title: 'Politiskt utsatt ställning (PEP)',
      law: ['ptl-3-21'],
      status: said || listHit ? 'Att utreda' : 'Klar',
      answers: [
        { text: `Kunden svarade ${label('q-pep')} (${questionRef('q-pep')})`, cite: [pepAns] },
        ...(listHit ? [{ text: screening!.pep.status === 'traff' ? 'träff på PEP-listan' : 'möjlig namnträff på PEP-listan', cite: [listSrc] }] : []),
      ],
      rule: { text: 'banken ska ta reda på om kunden har en hög politisk position', cite: [reg('ptl-3-21', ['hög politisk eller statlig position'])] },
      conclusion: said
        ? 'skärpta åtgärder krävs'
        : listHit
          ? 'avgör om det är samma person'
          : 'ingen träff → inget att utreda',
      uncertain: listHit && !said ? 'ÅKE är osäker – kontrollera.' : undefined,
      nextStep: said
        ? 'Ta reda på varifrån kundens pengar och tillgångar kommer.'
        : undefined,
      message: said
        ? `Hej ${firstCap}!\n\nTack för din ansökan. Eftersom du har uppgett en koppling till en viktig offentlig funktion behöver vi veta lite mer om varifrån dina pengar och tillgångar kommer.\n\nKan du kort beskriva det och skicka underlag, till exempel lönebesked eller kontoutdrag? Du kan svara direkt i appen.\n\nVänliga hälsningar\n${officer.name}\nExempelbanken`
        : undefined,
      compare:
        listHit && m
          ? {
              customer: { name: c.name, born: birthYear(c.personalNumber), city: c.city ?? '–' },
              list: { name: m.name, born: m.born, city: m.city, role: m.role, source: listSrc },
            }
          : undefined,
      resolutions: said ? [{ id: 'klar', label: 'Kontrollerat' }, { id: 'utreds', label: 'Utred' }] : listHit ? [{ id: 'klar', label: 'Ej samma person' }, { id: 'utreds', label: 'Utred' }] : undefined,
    })
  }

  // ---- Utlandsbetalningar ----
  const region = v('q-abroad-region')
  if (region) {
    const outside = region === 'utanfor-eu' || region === 'blandat'
    flags.push({
      headline: '',
      id: 'utland',
      title: 'Betalningar till och från utlandet',
      law: ['eu-amld-18'],
      status: outside ? 'Att utreda' : 'Klar',
      answers: [{ text: `${label('q-abroad-region')}, ${label('q-abroad-amount')}/mån (${questionRef('q-abroad-region')})`, cite: [ans('q-abroad-region'), ans('q-abroad-amount')] }],
      rule: { text: 'högrisktredjeländer kräver skärpta åtgärder', cite: [reg('eu-amld-18', ['högrisktredjeländer'])] },
      conclusion: outside ? 'kontrollera landet mot EU:s lista' : 'inte på EU:s lista → inget att utreda',
      nextStep: outside ? 'Fråga vilket land det gäller och kontrollera det mot EU:s lista över högrisktredjeländer.' : undefined,
      message: outside
        ? `Hej ${firstCap}!\n\nTack för din ansökan. Du har uppgett betalningar utanför EU. Vilket eller vilka länder gäller det, och vad är syftet med betalningarna? Du kan svara direkt i appen.\n\nVänliga hälsningar\n${officer.name}\nExempelbanken`
        : undefined,
      resolutions: outside ? [{ id: 'klar', label: 'Kontrollerat' }, { id: 'utreds', label: 'Utred' }] : undefined,
    })
  }

  // ---- Kontanter i företaget ----
  if (v('q-business-cash') === 'ja') {
    flags.push({
      headline: '',
      id: 'kontanter',
      title: 'Kontanter i företaget',
      law: ['bp-12'],
      status: 'Att utreda',
      answers: [{ text: `${label('q-business-type')} med kontanter (${questionRef('q-business-cash')})`, cite: [ans('q-business-type'), ans('q-business-cash')] }],
      rule: { text: 'bankens policy: kontantintensiv verksamhet följs upp tätare', cite: [reg('bp-12', ['följs upp tätare'])] },
      conclusion: 'tätare uppföljning',
      nextStep: 'Be om senaste årsbokslutet eller en kassarapport.',
      message: `Hej ${firstCap}!\n\nTack för din ansökan. Eftersom företaget hanterar kontanter behöver vi senaste årsbokslutet eller en kassarapport. Du kan skicka det direkt i appen.\n\nVänliga hälsningar\n${officer.name}\nExempelbanken`,
      resolutions: [{ id: 'klar', label: 'Underlag finns' }, { id: 'utreds', label: 'Utred' }],
    })
  }

  // ---- Egen räkning ----
  if (answers['q-own-behalf']) {
    const own = v('q-own-behalf') !== 'nej'
    flags.push({
      headline: '',
      id: 'huvudman',
      title: 'Vem som står bakom kontot',
      law: ['ptl-3-8'],
      status: own ? 'Klar' : 'Saknas',
      answers: [{ text: `Kunden svarade "${label('q-own-behalf')}" (${questionRef('q-own-behalf')})`, cite: [ans('q-own-behalf')] }],
      rule: { text: 'banken ska veta för vems räkning kunden agerar', cite: [reg('ptl-3-8', ['för vems räkning kunden agerar'])] },
      conclusion: own ? 'kunden själv → inget att utreda' : 'personen bakom är okänd',
      nextStep: own ? undefined : 'Ta reda på vem kontot öppnas för och kontrollera den personens identitet.',
      message: own
        ? undefined
        : `Hej ${firstCap}!\n\nTack för din ansökan. Du har uppgett att kontot är för någon annan. Vem gäller det, och hur är ni relaterade? Du kan svara direkt i appen.\n\nVänliga hälsningar\n${officer.name}\nExempelbanken`,
      resolutions: own ? undefined : [{ id: 'klar', label: 'Identifierad' }, { id: 'utreds', label: 'Utred' }],
    })
  }

  // ---- Kreditprövning ----
  if (v('q-product') === 'kreditkort' || v('q-product') === 'bada') {
    const enough = income >= 15000
    flags.push({
      headline: '',
      id: 'kredit',
      title: 'Kreditprövning',
      law: ['kkl-12'],
      status: enough ? 'Klar' : 'Saknas',
      answers: [{ text: `Inkomst ${formatKr(income)}/mån (${questionRef('q-credit-income')})`, cite: [ans('q-credit-income')] }],
      rule: { text: 'banken ska pröva om kunden har råd med krediten', cite: [reg('kkl-12', ['ekonomiska förutsättningar'])] },
      conclusion: enough ? 'underlag finns' : 'underlaget räcker inte',
      nextStep: enough ? undefined : 'Begär lönebesked eller annan inkomstuppgift.',
      message: enough
        ? undefined
        : `Hej ${firstCap}!\n\nTack för din ansökan om kreditkort. För kreditprövningen behöver vi ett aktuellt lönebesked eller annan uppgift om din inkomst. Du kan skicka det direkt i appen.\n\nVänliga hälsningar\n${officer.name}\nExempelbanken`,
      resolutions: enough ? undefined : [{ id: 'klar', label: 'Underlag finns' }, { id: 'utreds', label: 'Utred' }],
    })
  }

  // ---- Alltid: identitet och sanktioner ----
  flags.push({
    headline: '',
    id: 'identitet',
    title: 'Identitet',
    law: ['ptl-3-7'],
    status: 'Klar',
    answers: [{ text: `BankID (${questionRef('q-identity')})`, cite: [ans('q-identity')] }],
    rule: { text: 'kontroll mot en oberoende källa', cite: [reg('ptl-3-7', ['tillförlitlig och oberoende källa'])] },
    conclusion: 'identiteten är kontrollerad',
  })
  const sanctionsHit = screening && screening.sanctions.status !== 'ingen'
  flags.push({
    headline: '',
    id: 'sanktioner',
    title: 'Sanktionslistor',
    law: ['ptl-2-3'],
    status: sanctionsHit ? 'Saknas' : 'Klar',
    answers: [{ text: 'Kontroll mot EU:s och FN:s listor', cite: [add('lista:sanktioner', { kind: 'lista', title: 'Sanktionslistor EU och FN (externt register)', text: screening?.sanctions.note ?? 'Ingen träff.', keywords: ['Ingen träff'] })] }],
    rule: { text: 'ingår i riskbedömningen', cite: [reg('ptl-2-3', ['risken'])] },
    conclusion: sanctionsHit ? 'möjlig träff → inget beslut innan den är utredd' : 'ingen träff',
  })

  // ---- Fyndet i en mening, staplar och de tre valen ----
  const ask = (klar: string): FlagResolution[] => [
    { id: 'klar', label: klar },
    { id: 'utreds', label: 'Begär underlag', message: true },
    { id: 'eskalerad', label: 'Eskalera' },
  ]
  for (const f of flags) {
    const open = f.status !== 'Klar'
    if (f.id === 'ursprung') {
      f.headline = !open
        ? `Insättningar ${formatKr(monthly)}/mån, i nivå med uppgifterna`
        : ratio > 2
          ? `Insättningar ${ratioText} × inkomsten`
          : `Höga insättningar, ${formatKr(monthly)}/mån`
      if (open && income > 0) f.bars = { income, deposits: monthly }
      if (open) f.resolutions = ask('Förklarat')
    } else if (f.id === 'pep') {
      const m = screening?.pep.match
      if (f.compare && m) {
        const diffs = [birthYear(c.personalNumber) !== m.born && 'födelseår', (c.city ?? '') !== m.city && 'ort'].filter(Boolean) as string[]
        f.headline = `PEP-träff: namn stämmer${diffs.length ? `, ${diffs.join(' och ')} skiljer` : ''}`
        // ÅKE:s bedömning i klartext, med skälen. Handläggaren avgör.
        const born = birthYear(c.personalNumber)
        const why = [
          born !== m.born && `Personen på listan är född ${m.born}, kunden ${born}.`,
          (c.city ?? '') !== m.city && `Personen på listan bor i ${m.city}, kunden i ${c.city}.`,
        ].filter(Boolean) as string[]
        f.uncertain =
          why.length >= 2
            ? ['Sannolikt inte samma person.', ...why.map((w) => `• ${w}`), 'Bara namnet stämmer.'].join('\n')
            : why.length === 1
              ? ['Kan vara samma person.', '• Namnet stämmer.', `• ${why[0]}`, 'Kontrollera fler uppgifter.'].join('\n')
              : 'Sannolikt samma person: namn, födelseår och ort stämmer.'
        f.resolutions = [
          { id: 'klar', label: 'Inte samma person' },
          { id: 'samma', label: 'Samma person' },
          { id: 'utreds', label: 'Osäker – utred' },
        ]
      } else if (open) {
        f.headline = 'Kunden har uppgett en PEP-koppling'
        f.resolutions = ask('Utrett')
      } else f.headline = 'Ingen träff på PEP-listan'
    } else if (f.id === 'utland') {
      f.headline = open ? 'Betalningar utanför EU' : `${label('q-abroad-region')} – inte på EU:s lista`
      if (open) f.resolutions = ask('Kontrollerat')
    } else if (f.id === 'kontanter') {
      f.headline = `Kontanter i ${label('q-business-type').toLowerCase()}`
      f.resolutions = ask('Kontrollerat')
    } else if (f.id === 'huvudman') {
      f.headline = open ? 'Kontot är för någon annan' : 'Kunden själv'
      if (open) f.resolutions = ask('Identifierad')
    } else if (f.id === 'kredit') {
      f.headline = open ? `Inkomst ${formatKr(income)}/mån räcker inte som underlag` : 'Underlag för kreditprövning finns'
      if (open) f.resolutions = ask('Underlag finns')
    }
  }

  flags.sort((a, b) => order[a.status] - order[b.status])

  // ---- Kort sammanfattning ----
  const occ: Record<string, string> = { anstalld: 'är anställd', foretag: 'driver eget företag', studerar: 'studerar', pension: 'är pensionär', annat: 'har annan sysselsättning' }
  const prod: Record<string, string> = { konto: 'ett bankkonto', kreditkort: 'ett kreditkort', bada: 'bankkonto och kreditkort' }
  const open = flags.filter((f) => f.status !== 'Klar')
  const words = ['Inget', 'En sak', 'Två saker', 'Tre saker', 'Fyra saker', 'Fem saker']
  const summary =
    `${firstCap} ${occ[String(v('q-occupation'))] ?? 'har uppgett sin sysselsättning'} och vill ha ${prod[String(v('q-product'))] ?? 'ett bankkonto'}. ` +
    (open.length
      ? `${words[open.length] ?? `${open.length} saker`} att ta ställning till: ${open.map((f) => f.title.replace(/ \(.*\)$/, '').toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' och $1')}.`
      : 'Inget att utreda. Alla kontroller är klara.')

  return { flags, sources, summary }
}
