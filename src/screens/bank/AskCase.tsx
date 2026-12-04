import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { ThinkingIndicator } from '../../components/AiText'
import type { CaseFile, FormField } from '../../engine/caseFile'
import { getQuestion, getRule, questionRef } from '../../engine/data'
import { wait } from '../../engine/simulatedAi'
import { hardEase } from '../../styles/motion'
import { RuleChip } from './ui'

/** En del av ett svar: text, följd av källor (regler eller frågenummer). */
interface Part {
  text: string
  rules?: string[]
  questions?: string[]
}

interface Message {
  id: number
  from: 'du' | 'ake'
  text?: string
  parts?: Part[]
}

/**
 * "Fråga om akten". Simulerad AI som bara svarar utifrån akten och regelregistret,
 * med källa efter varje påstående. Den kan inte fatta beslut eller ändra svar.
 */
export default function AskCase({ file, field }: { file: CaseFile; field: FormField | null }) {
  const [messages, setMessages] = useState<Message[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, busy])

  const suggestions = [
    field ? `Varför ställdes frågan om ${field.label === field.label.toUpperCase() ? field.label : field.label.toLowerCase()}?` : null,
    'Vad behöver jag ta ställning till?',
    'Vad frågade vi inte, och varför?',
  ].filter((s): s is string => !!s)

  async function ask(q: string) {
    if (!q.trim() || busy) return
    setText('')
    setMessages((m) => [...m, { id: Date.now(), from: 'du', text: q }])
    setBusy(true)
    await wait(800)
    setMessages((m) => [...m, { id: Date.now() + 1, from: 'ake', parts: answer(q, file, field) }])
    setBusy(false)
  }

  return (
    <div className="flex max-h-[48%] shrink-0 flex-col border-t border-[var(--bk-line)] bg-[var(--bk-row)]">
      <div ref={listRef} className="bk-scroll min-h-0 flex-1 space-y-4 overflow-y-auto px-6 pt-5">
        <AnimatePresence initial={false}>
          {messages.map((m) => (
            <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: hardEase }}>
              {m.from === 'du' ? (
                <p className="inline-block rounded-[12px] bg-[var(--bk-soft)] px-4 py-2.5 text-[16px]">{m.text}</p>
              ) : (
                // Ett påstående per stycke, med källorna direkt efter
                <div className="space-y-2.5 text-[16px] leading-[1.65]">
                  {m.parts!.map((p, i) => (
                    <p key={i}>
                      {p.text}
                      {p.rules?.map((id) => (
                        <span key={id} className="ml-1.5 inline-block align-[1px] [&>.bk-chip]:px-2 [&>.bk-chip]:py-[2px] [&>.bk-chip]:text-[12px]">
                          <RuleChip id={id} />
                        </span>
                      ))}
                      {p.questions?.map((n) => (
                        <span key={n} className="ml-1.5 inline-block rounded-full bg-[var(--bk-soft)] px-2 py-[2px] align-[1px] text-[12px] font-semibold text-[var(--bk-muted)]">
                          {n}
                        </span>
                      ))}
                    </p>
                  ))}
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
        {busy && (
          <div className="text-[var(--bk-muted)]">
            <ThinkingIndicator label="Läser akten…" />
          </div>
        )}
        {!messages.length && !busy && (
          <div className="flex flex-wrap gap-2 pb-1">
            {suggestions.map((s) => (
              <button key={s} type="button" onClick={() => ask(s)} className="rounded-[10px] bg-[var(--bk-soft)] px-3.5 py-2 text-left text-[16px] hover:bg-[var(--bk-hover)]">
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      <form
        className="mx-6 mb-3 mt-4 rounded-[14px] border border-[var(--bk-line)] bg-[var(--bk-input)] px-5 pb-3 pt-4"
        onSubmit={(e) => {
          e.preventDefault()
          ask(text)
        }}
      >
        <input className="bk-input" placeholder="Fråga om akten…" value={text} onChange={(e) => setText(e.target.value)} aria-label="Fråga om akten" />
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="text-[14px] text-[var(--bk-muted)]">Svarar bara utifrån akten och regelregistret</span>
          <button type="submit" disabled={!text.trim() || busy} className="bk-btn bk-btn-dark !rounded-[10px] !px-4 !py-2 disabled:opacity-40">
            Fråga
          </button>
        </div>
      </form>
      <p className="px-6 pb-4 text-[13.5px] text-[var(--bk-muted)]">Kan inte godkänna, avslå eller ändra svar.</p>
    </div>
  )
}

/** Enkla nyckelord → svar byggda ur akten. Ingen riktig modell. */
function answer(q: string, file: CaseFile, field: FormField | null): Part[] {
  const s = q.toLowerCase()
  const num = (id: string) => questionRef(id)
  const reason = (match: (t: string) => boolean) => file.reasons.find((r) => match(r.text.toLowerCase()))

  // Försöker ändra eller besluta
  if (/godkänn|avslå|ändra|besluta|neka/.test(s)) {
    return [{ text: 'Det kan jag inte göra. Jag kan bara förklara akten. Beslutet fattar du under Översikt, del 3.', rules: ['eu-aiact-14', 'gdpr-22'] }]
  }

  // "Varför ställdes frågan om …"
  if (s.startsWith('varför ställdes') && field) {
    const question = getQuestion(field.questionId)!
    const conds = question.showIf ? (Array.isArray(question.showIf) ? question.showIf : [question.showIf]) : []
    const rule = getRule(question.ruleId)!
    const parts: Part[] = conds.length
      ? conds.map((c) => ({
          text: `Frågan visades eftersom kunden svarade "${file.answers[c.questionId]?.label}" på en tidigare fråga.`,
          questions: [num(c.questionId)],
        }))
      : [{ text: 'Frågan ställs till alla kunder.', questions: [field.ref] }]
    parts.push({ text: rule.summary, rules: [rule.id] })
    return parts
  }

  if (/pep|politisk/.test(s)) {
    const pep = file.listChecks.find((l) => l.id === 'pep')!
    return [
      { text: `Kunden svarade ${file.answers['q-pep']?.label ?? 'Nej'} på frågan om politiskt utsatt ställning.`, questions: [num('q-pep')] },
      { text: `Kontrollen mot PEP-listan: ${pep.badge}. ${file.flagSet.flags.find((f) => f.id === 'pep')?.uncertain ? `${file.flagSet.flags.find((f) => f.id === 'pep')!.uncertain!.replace(/\n• /g, ' ').replace(/\n/g, ' ')} ` : ''}${pep.text.replace(/^Kunden svarade \w+\. /, '')}`, rules: ['ptl-3-21'] },
      ...(pep.status !== 'ingen' ? [{ text: 'Listträffen kommer från ett externt register och är inte kundens svar. Den behöver utredas innan beslut.' }] : []),
    ]
  }

  if (/utland|norge|norden|land|region/.test(s)) {
    if (!file.answers['q-abroad-region']) return [{ text: 'Kunden har inte uppgett några utlandsbetalningar.', questions: [num('q-usage')] }]
    return [
      {
        text: `Kunden vill ${file.answers['q-usage']?.value === 'utland-skicka' ? 'skicka' : 'ta emot'} cirka ${file.answers['q-abroad-amount']?.label} per månad, främst ${file.answers['q-abroad-region'].label}.`,
        questions: [num('q-abroad-region'), num('q-abroad-amount')],
      },
      { text: file.listChecks.find((l) => l.id === 'hogrisk')!.text, rules: ['eu-amld-18'] },
    ]
  }

  if (/insätt|inkomst|lön|pengar|ursprung|medel/.test(s)) {
    const r = reason((t) => t.includes('inkomsten') || t.includes('insättningar'))
    const parts: Part[] = [{ text: `Kunden förväntar sig insättningar om ${file.answers['q-monthly']?.label} per månad.`, questions: [num('q-monthly')] }]
    if (file.answers['q-credit-income']) parts.push({ text: `Uppgiven inkomst är ${file.answers['q-credit-income'].label} före skatt.`, questions: [num('q-credit-income')] })
    if (r) parts.push({ text: r.text, rules: r.ruleIds })
    else parts.push({ text: 'Omfattningen avviker inte från det kunden har uppgett.', rules: ['ptl-3-12'] })
    return parts
  }

  if (/kredit/.test(s)) {
    const r = reason((t) => t.includes('kredit'))
    return r ? [{ text: r.text, rules: r.ruleIds }] : [{ text: 'Kunden har inte ansökt om kredit, så ingen kreditprövning behövs.', questions: [num('q-product')] }]
  }

  if (/inte|fråga.*inte|minimer|gdpr/.test(s) && /fråga|frågade|efterfråg|gdpr|minimer/.test(s)) {
    return file.notAsked.map((n) => ({ text: `${n.title}: ${n.reason}`, rules: n.ruleIds }))
  }

  if (/ställning|risk|flagg|utreda|avvik|varför/.test(s)) {
    const open = file.reasons.filter((r) => r.risk !== 'Låg')
    const parts: Part[] = open.length
      ? open.map((r) => ({ text: r.text, rules: r.ruleIds }))
      : [{ text: 'Inget i svaren eller listkontrollerna avviker.', rules: ['ptl-2-3'] }]
    for (const o of file.openItems) parts.push({ text: `${o.title}: ${o.text}`, questions: o.questionId ? [num(o.questionId)] : undefined })
    parts.push({ text: `ÅKE föreslår ${file.risk.toLowerCase()} risk. Du fattar beslutet.`, rules: ['eu-aiact-14'] })
    return parts
  }

  return [{ text: 'Det står inte i akten eller i regelregistret, så det kan jag inte svara på. Prova att fråga om PEP, insättningar, utlandsbetalningar eller vad som behöver utredas.' }]
}
