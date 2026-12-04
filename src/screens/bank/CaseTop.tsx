import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, Undo2, X } from 'lucide-react'
import { Fragment, useState } from 'react'
import { bank, useBank } from '../../engine/bankStore'
import type { CaseFile } from '../../engine/caseFile'
import { formatKr, questionRef } from '../../engine/data'
import type { Flag, FlagResolution, FlagStatus, MarkValue, Source } from '../../engine/flags'
import { hardEase } from '../../styles/motion'
import { Card, Cite, ConfirmDialog, FieldLabel, LawLabel, StatusBadge, WithAbbr, riskTone } from './ui'

/** Status efter handläggarens ställningstagande. Bara "klar" gör flaggan Klar. */
export function effectiveStatus(flag: Flag, mark?: MarkValue): FlagStatus {
  if (mark === 'klar') return 'Klar'
  return flag.status
}

/** Korta namn för raden "5 kontroller utan anmärkning". */
const shortName: Record<string, string> = {
  ursprung: 'pengarnas ursprung',
  pep: 'PEP',
  utland: 'utland',
  kontanter: 'kontanter',
  huvudman: 'egen räkning',
  kredit: 'kredit',
  identitet: 'identitet',
  sanktioner: 'sanktionslistor',
}

/** Det som ska göras, utan att upprepa fyndet: "Höga insättningar → utred …" blir "Utred …". */
function nextLine(conclusion: string) {
  const t = conclusion.includes(' → ') ? conclusion.split(' → ').pop()! : conclusion
  return t.charAt(0).toUpperCase() + t.slice(1) + '.'
}

/** Vad handläggaren valde, i ord. */
function markNote(mark: MarkValue, flag: Flag) {
  const label = flag.resolutions?.find((r) => r.id === mark)?.label
  if (mark === 'klar') return `Klar: ${label?.toLowerCase() ?? 'kontrollerat'}.`
  if (mark === 'samma') return 'Bekräftad PEP – skärpta åtgärder krävs.'
  if (mark === 'eskalerad') return 'Eskalerad.'
  return label === 'Begär underlag' ? 'Underlag begärt av kunden.' : 'Utreds.'
}

/**
 * Vänsterkolumnen i översikten: sammanfattningen med ÅKE:s förslag, och flagglistan.
 * Varje flagga: kategori, fyndet som rubrik, det visuella beviset, en grå källrad och tre val.
 */
export default function CaseTop({ file, onToast }: { file: CaseFile; onToast: (m: string) => void }) {
  const { marks, messages } = useBank()
  const { flags, sources, summary } = file.flagSet
  const id = file.customer.id
  const caseMarks = marks[id] ?? {}
  // Alla öppna flaggor är utfällda från början
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(flags.filter((f) => f.status !== 'Klar').map((f) => f.id)))
  const [showDone, setShowDone] = useState(false)
  const [basis, setBasis] = useState<{ flagId: string; n: number } | null>(null)
  const [writing, setWriting] = useState<{ flag: Flag; resolution: FlagResolution } | null>(null)
  const [draft, setDraft] = useState('')
  const src = (n: number) => sources[n - 1]

  const reasons = flags.filter((f) => f.status !== 'Klar').slice(0, 3)
  const open = flags.filter((f) => effectiveStatus(f, caseMarks[f.id]) !== 'Klar').length
  const done = flags.filter((f) => f.status === 'Klar')

  const toggle = (flagId: string) =>
    setExpanded((s) => {
      const n = new Set(s)
      if (n.has(flagId)) n.delete(flagId)
      else n.add(flagId)
      return n
    })

  function showBasis(flagId: string, n: number) {
    setExpanded((s) => new Set(s).add(flagId))
    setBasis({ flagId, n })
    requestAnimationFrame(() => document.getElementById(`flag-${flagId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
  }

  function choose(f: Flag, r: FlagResolution) {
    if (caseMarks[f.id] === r.id) return bank.mark(id, f.id, null)
    if (r.message && f.message) {
      setDraft(f.message)
      setWriting({ flag: f, resolution: r })
      return
    }
    bank.mark(id, f.id, r.id)
  }

  return (
    <div className="space-y-6">
      {/* ---------- Sammanfattning och ÅKE:s förslag ---------- */}
      <Card title="Sammanfattning">
        <p className="serif text-[19px] leading-[1.6] text-[var(--bk-ink)]">
          <SummaryText text={summary} />
        </p>

        <div className="mt-6 border-t border-[var(--bk-line)] pt-5">
          <FieldLabel>ÅKE:s förslag</FieldLabel>
          <p className="serif mt-1 text-[34px] font-medium leading-tight" style={{ color: `var(--bk-${riskTone[file.risk]})` }}>
            {file.risk} risk
          </p>
          <p className="mt-1 text-[14px] text-[var(--bk-muted)]">Ett förslag, inte ett beslut.</p>

          {reasons.length > 0 && (
            <>
            <p className="mt-6 text-[15px] font-semibold text-[var(--bk-ink)]">Att utreda:</p>
            <ol className="mt-2 divide-y divide-[var(--bk-line)] border-y border-[var(--bk-line)]">
              {reasons.map((f, i) => (
                <li key={f.id} className="grid grid-cols-[24px_1fr_auto] items-baseline gap-3 py-3 text-[16.5px]">
                  <span className="text-[var(--bk-muted)]">{i + 1}</span>
                  <span className="min-w-0">
                    <span className="font-medium">{f.title.replace(/ \(.*\)$/, '')}</span>
                    <span className="text-[var(--bk-text2)]"> – {/^[A-ZÅÄÖ]{2}/.test(f.headline) ? f.headline : f.headline.charAt(0).toLowerCase() + f.headline.slice(1)}</span>
                  </span>
                  <button type="button" onClick={() => showBasis(f.id, i + 1)} className="text-[15px] text-[var(--bk-muted)] underline decoration-dotted underline-offset-4 hover:text-[var(--bk-ink)]">
                    Underlag ↓
                  </button>
                </li>
              ))}
            </ol>
            </>
          )}
        </div>
      </Card>

      {/* ---------- Flaggor ---------- */}
      <Card title="Att ta ställning till" right={open === 0 ? 'Allt klart' : `${open} av ${flags.length} kvar`} bodyClass="">
        <ul className="divide-y divide-[var(--bk-line)]">
          {flags.map((f) => {
            if (f.status === 'Klar' && !showDone) return null
            const mark = caseMarks[f.id]
            const status = effectiveStatus(f, mark)
            const isOpen = expanded.has(f.id)
            const sent = messages.filter((m) => m.customerId === id && m.flagId === f.id)
            const answerRefs = [...new Set(f.answers.flatMap((a) => a.cite.map((n) => src(n)).filter((s) => s.kind === 'svar' && s.questionId)))]
            return (
              <li key={f.id} id={`flag-${f.id}`} className="grid scroll-mt-24 grid-cols-[112px_1fr_24px] gap-x-5 px-6 py-6">
                <span className="pt-0.5">
                  <StatusBadge status={status} />
                </span>

                <div className="min-w-0">
                  {/* Kategori och fyndet som rubrik */}
                  <button type="button" onClick={() => toggle(f.id)} aria-expanded={isOpen} className="block w-full text-left">
                    <p className="text-[13px] font-medium uppercase tracking-[0.1em] text-[var(--bk-muted)]">{f.title.replace(/ \(.*\)$/, '')}</p>
                    <p className="serif mt-1 text-[24px] font-medium leading-snug">{f.headline || f.title}</p>
                  </button>

                  {mark && (
                    <p className="mt-2 flex flex-wrap items-center gap-x-3 text-[15px] text-[var(--bk-text2)]">
                      {markNote(mark, f)}
                      {sent.length > 0 && ` Meddelande skickat ${new Intl.DateTimeFormat('sv-SE', { hour: '2-digit', minute: '2-digit' }).format(sent[sent.length - 1].at)}.`}
                      <button type="button" onClick={() => bank.mark(id, f.id, null)} className="inline-flex items-center gap-1 text-[var(--bk-muted)] underline underline-offset-4 hover:text-[var(--bk-ink)]">
                        <Undo2 size={14} /> Ångra
                      </button>
                    </p>
                  )}

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease: hardEase }} className="overflow-hidden">
                        <div className="space-y-5 pt-5">
                          {/* Det visuella beviset */}
                          {f.bars && <IncomeBars bars={f.bars} />}
                          {f.compare && <Compare compare={f.compare} src={src(f.compare.list.source)} />}
                          {f.uncertain && (
                            <div className="text-[16px] leading-[1.7] text-[var(--bk-text2)]">
                              <p>
                                <span className="font-semibold text-[var(--bk-ink)]">ÅKE:s bedömning:</span> {f.uncertain.split('\n')[0]}
                              </p>
                              {f.uncertain
                                .split('\n')
                                .slice(1)
                                .map((line) => (
                                  <p key={line} className={line.startsWith('•') ? 'pl-4' : ''}>
                                    {line}
                                  </p>
                                ))}
                              <p className="text-[var(--bk-muted)]">Du avgör.</p>
                            </div>
                          )}
                          {!f.bars && !f.compare && f.status !== 'Klar' && <p className="text-[16px] text-[var(--bk-text2)]">{f.nextStep ? <><span className="font-semibold text-[var(--bk-ink)]">Nästa steg:</span> {f.nextStep}</> : nextLine(f.conclusion)}</p>}

                          {/* En grå källrad: kundens svar, regel, lagrum */}
                          <p className={`text-[14.5px] leading-[1.7] text-[var(--bk-muted)] ${basis?.flagId === f.id ? 'rounded-[8px] bg-[var(--bk-soft)] px-3 py-2' : ''}`}>
                            {basis?.flagId === f.id && <span className="mr-2 font-semibold text-[var(--bk-orange)]">Underlag för skäl {basis.n}:</span>}
                            Kundens svar ({[...new Set(answerRefs.map((s) => questionRef(s.questionId!)))].join(', ')})
                            {answerRefs.map((s) => (
                              <Cite key={s.n} source={s} />
                            ))}
                            <span className="mx-1.5">·</span>
                            Regel: {f.rule.text}
                            {f.rule.cite.map((n) => (
                              <Cite key={n} source={src(n)} />
                            ))}
                            {f.law.map((l) => (
                              <Fragment key={l}>
                                <span className="mx-1.5">·</span>
                                <LawLabel id={l} />
                              </Fragment>
                            ))}
                          </p>

                          {/* Tre val */}
                          {f.resolutions && (
                            <div className="flex flex-wrap gap-2.5">
                              {f.resolutions.map((r) => (
                                <button key={r.id} type="button" aria-pressed={mark === r.id} onClick={() => choose(f, r)} className={`bk-btn ${mark === r.id ? 'bk-btn-dark' : ''}`}>
                                  {r.label}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <button type="button" onClick={() => toggle(f.id)} aria-label={isOpen ? 'Fäll ihop' : 'Fäll ut'} className="h-6 pt-1 text-[var(--bk-muted)] hover:text-[var(--bk-ink)]">
                  <ChevronDown size={20} strokeWidth={1.5} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
              </li>
            )
          })}

          {/* Klara kontroller på en rad */}
          {!showDone && done.length > 0 && (
            <li>
              <button type="button" onClick={() => setShowDone(true)} className="grid w-full grid-cols-[112px_1fr_24px] items-center gap-x-5 px-6 py-5 text-left hover:bg-[var(--bk-row)]">
                <span>
                  <StatusBadge status="Klar" />
                </span>
                <span className="text-[16px] text-[var(--bk-text2)]">
                  {done.length} kontroller utan anmärkning · {done.map((f) => shortName[f.id] ?? f.title.toLowerCase()).join(', ')}
                </span>
                <ChevronDown size={20} strokeWidth={1.5} className="text-[var(--bk-muted)]" />
              </button>
            </li>
          )}
        </ul>
      </Card>

      {/* Färdigt, redigerbart meddelande ("Begär underlag") */}
      <ConfirmDialog open={!!writing} onClose={() => setWriting(null)} wide>
        {writing && (
          <>
            <p className="bk-label">Till {file.customer.name} · i bankens app</p>
            <h3 className="serif mt-2 text-[26px] font-medium">Begär underlag: {writing.flag.title.replace(/ \(.*\)$/, '').toLowerCase()}</h3>
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={11}
              className="mt-4 w-full resize-none rounded-[10px] border border-[var(--bk-line)] bg-[var(--bk-input)] p-4 text-[16px] leading-relaxed outline-none focus:border-[var(--bk-ink)]"
            />
            <p className="mt-2 text-[14px] text-[var(--bk-muted)]">Du kan ändra texten. Kunden svarar direkt i appen. Skickas inte på riktigt i demon.</p>
            <div className="mt-5 flex justify-end gap-3">
              <button type="button" className="bk-btn" onClick={() => setWriting(null)}>
                Avbryt
              </button>
              <button
                type="button"
                className="bk-btn bk-btn-dark"
                onClick={() => {
                  bank.sendMessage(id, writing.flag.id, draft)
                  bank.mark(id, writing.flag.id, writing.resolution.id)
                  setWriting(null)
                  onToast(`Meddelandet till ${file.customer.name.split(' ')[0]} är skickat.`)
                }}
              >
                Skicka
              </button>
            </div>
          </>
        )}
      </ConfirmDialog>
    </div>
  )
}

/** Inkomst mot insättningar. Den oförklarade delen i varningsfärg. */
function IncomeBars({ bars }: { bars: { income: number; deposits: number } }) {
  const max = Math.max(bars.income, bars.deposits, 1)
  const gap = Math.max(0, bars.deposits - bars.income)
  const row = (label: string, parts: Array<{ v: number; c: string }>, value: number) => (
    <div className="grid grid-cols-[120px_1fr_120px] items-center gap-4">
      <span className="text-[16px]">{label}</span>
      <div className="flex h-3 gap-[3px]">
        {parts.map((p, i) => (
          <span key={i} className="h-full rounded-[4px]" style={{ width: `${(p.v / max) * 100}%`, background: p.c }} />
        ))}
      </div>
      <span className="text-right text-[16px] tabular-nums">{formatKr(value)}</span>
    </div>
  )
  return (
    <div className="space-y-3">
      {row('Inkomst', [{ v: bars.income, c: 'var(--bk-bar)' }], bars.income)}
      {row(
        'Insättningar',
        [
          { v: Math.min(bars.income, bars.deposits), c: 'var(--bk-bar)' },
          { v: gap, c: 'var(--bk-orange)' },
        ],
        bars.deposits,
      )}
      {gap > 0 && <p className="text-right text-[16px] font-medium text-[var(--bk-orange)]">{formatKr(gap)} oförklarat</p>}
    </div>
  )
}

/** Namnträff sida vid sida med kolumnen "Stämmer?". */
function Compare({ compare, src }: { compare: NonNullable<Flag['compare']>; src: Source }) {
  const rows: Array<[string, string, string]> = [
    ['Namn', compare.customer.name, compare.list.name],
    ['Födelseår', compare.customer.born, compare.list.born],
    ['Ort', compare.customer.city, compare.list.city],
  ]
  return (
    <table className="w-full text-left text-[16px]">
      <thead>
        <tr className="border-b border-[var(--bk-line)] text-[13px] font-medium uppercase tracking-[0.08em] text-[var(--bk-muted)]">
          <th className="w-[22%] pb-2 font-medium" />
          <th className="pb-2 font-medium">Kunden</th>
          <th className="pb-2 font-medium">
            Listan <Cite source={src} />
          </th>
          <th className="w-[18%] pb-2 font-medium">Stämmer?</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, a, b]) => {
          const same = a.trim().toLowerCase() === b.trim().toLowerCase()
          return (
            <tr key={label} className="border-b border-[var(--bk-line)] last:border-0">
              <td className="py-3 text-[var(--bk-muted)]">{label}</td>
              <td className="py-3">{a}</td>
              <td className="py-3">{b}</td>
              <td className="py-3">
                {same ? (
                  <Check size={18} strokeWidth={2.5} className="text-[var(--bk-green)]" aria-label="Stämmer" />
                ) : (
                  <X size={18} strokeWidth={2.5} className="text-[var(--bk-red)]" aria-label="Stämmer inte" />
                )}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

/** Sammanfattningen: "vill ha …" i fetstil, produkterna understrukna. */
function SummaryText({ text }: { text: string }) {
  const m = text.match(/^(.*?)(vill ha )([^.]*)(\.)(.*)$/s)
  if (!m) return <WithAbbr text={text} />
  const [, before, want, products, dot, after] = m
  const parts = products.split(/(bankkonto|kreditkort)/i)
  return (
    <>
      <WithAbbr text={before} />
      <strong className="font-semibold">
        {want}
        {parts.map((p, i) => (/^(bankkonto|kreditkort)$/i.test(p) ? <u key={i} className="decoration-[1.5px] underline-offset-4">{p}</u> : <span key={i}>{p}</span>))}
      </strong>
      {dot}
      <WithAbbr text={after} />
    </>
  )
}
