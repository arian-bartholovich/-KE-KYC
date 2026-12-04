import { ArrowRight, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { useBank } from '../../engine/bankStore'
import type { CaseFile } from '../../engine/caseFile'
import { formatKr, getRequirement } from '../../engine/data'
import type { Flag, FlagStatus } from '../../engine/flags'
import CaseTop, { effectiveStatus } from './CaseTop'
import { requirementFlag, StatusIcon } from './status'
import { Card, Cite, FieldLabel, LawLabel } from './ui'

/**
 * Översikten som ett ärendeverktyg: rutnät i 12 kolumner, avsnitt i kort med rubrikrad,
 * 48 px mellan avsnitten. Vänster (8): sammanfattning och flaggor. Höger (4): nyckeltal och status.
 */
export default function CaseOverview({ file, onDecided, onGoDecision }: { file: CaseFile; onDecided: (msg: string) => void; onGoDecision: () => void }) {
  const { marks } = useBank()
  const c = file.customer
  const a = file.answers
  const caseMarks = marks[c.id] ?? {}
  const flags = file.flagSet.flags
  const flag = (id: string) => flags.find((f) => f.id === id)
  const status = (f?: Flag): FlagStatus => (f ? effectiveStatus(f, caseMarks[f.id]) : 'Klar')
  const open = flags.filter((f) => status(f) !== 'Klar').length
  const [showNotAsked, setShowNotAsked] = useState(false)

  // ---- Nyckeltal ----
  const deposits = Number(a['q-monthly']?.value ?? 0)
  const income = Number(a['q-credit-income']?.value ?? 0)
  const abroad = Number(a['q-abroad-amount']?.value ?? 0)
  const abroadDir = a['q-usage']?.value === 'utland-skicka' ? 'ut' : 'in'
  const cite = (qid: string) => file.flagSet.sources.find((s) => s.questionId === qid)
  const figures: Array<{ label: string; value: string; qid?: string }> = [
    { label: 'Insättningar/mån', value: formatKr(deposits), qid: 'q-monthly' },
    { label: 'Inkomst/mån', value: income ? formatKr(income) : 'Ej uppgiven', qid: income ? 'q-credit-income' : undefined },
    { label: 'Kvot', value: income ? `${new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 1 }).format(deposits / income)} ×` : '–' },
    { label: `Utland/mån (${abroadDir})`, value: abroad ? formatKr(abroad) : 'Inget', qid: abroad ? 'q-abroad-amount' : undefined },
  ]

  // ---- Vem är kunden ----
  const ownBehalf = a['q-own-behalf']?.value !== 'nej'
  const ownerFlag = flag('huvudman')
  const who: Array<{ label: string; status: FlagStatus; law: string }> = [
    { label: 'Identitet', status: status(flag('identitet')), law: 'ptl-3-7' },
    { label: 'Egen räkning', status: ownBehalf ? 'Klar' : status(ownerFlag), law: 'ptl-3-8' },
    { label: 'Verklig huvudman', status: ownBehalf ? 'Klar' : status(ownerFlag), law: 'ptl-3-8' },
  ]

  return (
    <div className="mx-auto max-w-[1200px] px-8 pb-24 pt-8 text-[16.5px] leading-[1.6]">
      <div className="grid grid-cols-12 items-start gap-6">
        {/* ---------- Vänster: sammanfattning och flaggor ---------- */}
        <div className="col-span-8">
          <CaseTop file={file} onToast={onDecided} />
        </div>

        {/* ---------- Höger: nyckeltal och status ---------- */}
        <aside className="col-span-4 space-y-6">
          <Card title="Nyckeltal">
            <dl className="grid grid-cols-2 gap-x-5 gap-y-5">
              {figures.map((f) => {
                const s = f.qid ? cite(f.qid) : undefined
                return (
                  <div key={f.label}>
                    <FieldLabel>{f.label}</FieldLabel>
                    <p className="serif mt-1 text-[24px] leading-tight tabular-nums">
                      {f.value}
                      {s && <Cite source={s} />}
                    </p>
                  </div>
                )
              })}
            </dl>
          </Card>

          <Card title="Status" right={open === 0 ? 'Allt klart' : `${open} av ${flags.length} kvar`}>
            <ul className="space-y-2.5 text-[15.5px]">
              {c.active.map((id) => {
                const req = getRequirement(id)
                if (!req) return null
                const s: FlagStatus = !c.fulfilled.includes(id) ? 'Saknas' : status(flag(requirementFlag[id]))
                return (
                  <li key={id} className="flex items-center gap-2.5">
                    <StatusIcon status={s} />
                    <span className={s === 'Klar' ? 'text-[var(--bk-text2)]' : 'font-medium'}>{req.label}</span>
                  </li>
                )
              })}
            </ul>
            <button type="button" onClick={onGoDecision} className="bk-btn bk-btn-dark mt-6 w-full">
              Gå till Ditt beslut <ArrowRight size={17} strokeWidth={1.75} />
            </button>
          </Card>
        </aside>
      </div>

      {/* ---------- Vem är kunden ---------- */}
      <Card title="Vem är kunden" className="mt-12">
        <p className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {who.map((w, i) => (
            <span key={w.label} className="inline-flex items-center gap-2">
              {i > 0 && <span className="mr-2 text-[var(--bk-muted)]">·</span>}
              <StatusIcon status={w.status} />
              <span>{w.label}</span>
              <LawLabel id={w.law} />
            </span>
          ))}
        </p>
        {who.some((w) => w.status !== 'Klar') && ownerFlag?.nextStep && <p className="mt-4">Kontot öppnas för någon annans räkning. {ownerFlag.nextStep}</p>}
      </Card>

      {/* ---------- Pengar och användning ---------- */}
      <Card title="Pengar och användning" right={`${c.product} · ${a['q-usage']?.label ?? '–'}`} className="mt-12">
        <div className="grid grid-cols-2 gap-12">
          <MoneyPerMonth file={file} />
          <DepositSources file={file} />
        </div>
      </Card>

      {/* ---------- Inte efterfrågat: hopfällt ---------- */}
      <Card
        title="Inte efterfrågat"
        className="mt-12"
        right={
          <button type="button" onClick={() => setShowNotAsked((s) => !s)} className="inline-flex items-center gap-1.5 hover:text-[var(--bk-ink)]">
            {file.notAsked.length} uppgifter efterfrågades inte
            <ChevronRight size={17} strokeWidth={1.75} className={`transition-transform ${showNotAsked ? 'rotate-90' : ''}`} />
          </button>
        }
        bodyClass={showNotAsked ? 'p-6' : 'hidden'}
      >
        <ul className="space-y-4">
          {file.notAsked.map((n) => (
            <li key={n.id} className="grid grid-cols-[1fr_auto] gap-6">
              <div>
                <p className="font-medium">{n.title}</p>
                <p className="text-[var(--bk-muted)]">{n.reason}</p>
              </div>
              <p className="flex flex-wrap gap-x-3 text-[15px]">
                {n.ruleIds.map((r) => (
                  <LawLabel key={r} id={r} />
                ))}
              </p>
            </li>
          ))}
        </ul>
      </Card>

      <p className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-[var(--bk-muted)]">
        ÅKE rekommenderar och anger källor. Handläggaren fattar beslutet.
        <LawLabel id="eu-aiact-14" />
        <LawLabel id="gdpr-22" />
      </p>
    </div>
  )
}

/* ================= Diagram: tunna staplar, bara "ej förklarat" i varningsfärg ================= */

const BAR = 'var(--bk-bar)'
const BAR_DARK = 'var(--bk-bar-dark)'
const WARN = 'var(--bk-orange)'

function Bar({ parts, max }: { parts: Array<{ value: number; color: string; label: string }>; max: number }) {
  return (
    <div className="flex h-3 gap-[2px]">
      {parts.map((p, i) => (
        <span
          key={p.label}
          title={`${p.label}: ${formatKr(p.value)}`}
          className={`h-full ${i === 0 ? 'rounded-l-[4px]' : ''} ${i === parts.length - 1 ? 'rounded-r-[4px]' : ''}`}
          style={{ width: `${(p.value / max) * 100}%`, background: p.color }}
        />
      ))}
    </div>
  )
}

/** Diagram 1: inkomst, insättningar och uttag per månad. Gapet mellan inkomst och insättningar markeras. */
function MoneyPerMonth({ file }: { file: CaseFile }) {
  const a = file.answers
  const income = Number(a['q-credit-income']?.value ?? 0)
  const deposits = Number(a['q-monthly']?.value ?? 0)
  const out = Number(a['q-monthly-out']?.value ?? 0)
  const max = Math.max(income, deposits, out, 1)
  const cite = (qid: string) => file.flagSet.sources.find((s) => s.questionId === qid)
  const gap = income > 0 && deposits > income ? deposits - income : 0
  const rows = [
    { label: 'Inkomst', value: income, qid: 'q-credit-income' },
    { label: 'Insättningar', value: deposits, qid: 'q-monthly' },
    { label: 'Uttag', value: out, qid: 'q-monthly-out' },
  ]
  return (
    <figure>
      <figcaption className="font-medium">Pengar per månad</figcaption>
      <p className="text-[14px] text-[var(--bk-muted)]">Uppskattning utifrån kundens svar</p>
      <div className="mt-5 space-y-4">
        {rows.map((r) => {
          const c = cite(r.qid)
          return (
            <div key={r.label} className="grid grid-cols-[96px_1fr_auto] items-center gap-4">
              <span className="text-[15.5px]">{r.label}</span>
              {r.value ? (
                <Bar
                  max={max}
                  parts={
                    r.label === 'Insättningar' && gap
                      ? [
                          { label: 'Täcks av inkomsten', value: income, color: BAR },
                          { label: 'Mer än inkomsten', value: gap, color: WARN },
                        ]
                      : [{ label: r.label, value: r.value, color: BAR }]
                  }
                />
              ) : (
                <span className="text-[15px] text-[var(--bk-muted)]">Ej uppgiven</span>
              )}
              <span className="whitespace-nowrap text-right text-[15.5px] tabular-nums">
                {r.value ? formatKr(r.value) : ''}
                {r.value && c ? <Cite source={c} /> : null}
              </span>
            </div>
          )
        })}
      </div>
      {gap > 0 && <p className="mt-3 text-[15px] text-[var(--bk-orange)]">{formatKr(gap)} mer än inkomsten</p>}
    </figure>
  )
}

/** Diagram 2: varifrån insättningarna kommer. Summorna går ihop; uthyrning utan belopp ingår i "ej förklarat". */
function DepositSources({ file }: { file: CaseFile }) {
  const a = file.answers
  const deposits = Number(a['q-monthly']?.value ?? 0)
  const income = Number(a['q-credit-income']?.value ?? 0)
  const abroadIn = a['q-usage']?.value === 'utland-ta-emot' ? Number(a['q-abroad-amount']?.value ?? 0) : 0
  const side = String(a['q-side-income']?.meta?.text ?? '')
  const occ = a['q-occupation']?.value
  const mainLabel = occ === 'foretag' ? 'Eget företag' : occ === 'studerar' ? 'Studiemedel' : occ === 'pension' ? 'Pension' : 'Lön'

  type Seg = { label: string; value: number; color: string; note?: string; warn?: boolean }
  const segs: Seg[] = []
  if (income > 0) {
    const main = Math.min(income, deposits)
    segs.push({ label: mainLabel, value: main, color: BAR_DARK, note: 'uppgiven inkomst' })
    if (abroadIn) segs.push({ label: 'Utland', value: Math.min(abroadIn, deposits - main), color: BAR, note: a['q-abroad-region']?.label })
    const rest = deposits - segs.reduce((s, x) => s + x.value, 0)
    if (rest > 0) segs.push({ label: side ? 'Ej förklarat, inkl. uthyrning (belopp okänt)' : 'Ej förklarat', value: rest, color: WARN, warn: true })
  } else {
    if (abroadIn) segs.push({ label: 'Utland', value: Math.min(abroadIn, deposits), color: BAR, note: a['q-abroad-region']?.label })
    segs.push({ label: side ? `${mainLabel} och uthyrning` : mainLabel, value: deposits - (segs[0]?.value ?? 0), color: BAR_DARK, note: 'belopp ej uppgivet' })
  }
  return (
    <figure>
      <figcaption className="font-medium">Varifrån insättningarna kommer</figcaption>
      <p className="text-[14px] text-[var(--bk-muted)]">Totalt {formatKr(deposits)} per månad</p>
      <div className="mt-5">
        <Bar max={Math.max(deposits, 1)} parts={segs} />
      </div>
      <ul className="mt-4 space-y-2">
        {segs.map((s) => (
          <li key={s.label} className="grid grid-cols-[12px_1fr_auto] items-center gap-3 text-[15.5px]">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
            <span className={s.warn ? 'text-[var(--bk-orange)]' : ''}>
              {s.label}
              {s.note && <span className="text-[14px] text-[var(--bk-muted)]"> · {s.note}</span>}
            </span>
            <span className={`text-right tabular-nums ${s.warn ? 'text-[var(--bk-orange)]' : ''}`}>{formatKr(s.value)}</span>
          </li>
        ))}
        <li className="grid grid-cols-[12px_1fr_auto] gap-3 border-t border-[var(--bk-line)] pt-2 text-[15.5px] font-medium">
          <span />
          <span>Summa</span>
          <span className="text-right tabular-nums">{formatKr(segs.reduce((x, s) => x + s.value, 0))}</span>
        </li>
      </ul>
    </figure>
  )
}
