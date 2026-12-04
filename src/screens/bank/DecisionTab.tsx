import { ChevronRight, Lock } from 'lucide-react'
import { useState } from 'react'
import { bank, useBank, type Decision } from '../../engine/bankStore'
import type { CaseFile } from '../../engine/caseFile'
import { getRequirement } from '../../engine/data'
import type { Flag, FlagStatus } from '../../engine/flags'
import type { RiskLevel } from '../../engine/types'
import { StatusIcon } from './status'
import { effectiveStatus } from './CaseTop'
import { ConfirmDialog, LawLabel, StatusBadge, riskTone } from './ui'

const actions: Array<{ decision: Decision; label: string; verb: string }> = [
  { decision: 'Godkänd', label: 'Godkänn', verb: 'godkänna' },
  { decision: 'Mer info begärd', label: 'Begär mer information', verb: 'begära mer information från' },
  { decision: 'Eskalerad', label: 'Eskalera', verb: 'eskalera' },
]

const risks: RiskLevel[] = ['Låg', 'Medel', 'Hög']

/** Vilken flagga som visar status för varje lagkrav i checklistan. */
const requirementFlag: Record<string, string> = {
  'r-identity': 'identitet',
  'r-purpose': 'ursprung',
  'r-income': 'ursprung',
  'r-volume': 'ursprung',
  'r-pep': 'pep',
  'r-beneficial': 'huvudman',
  'r-business': 'kontanter',
  'r-crossborder': 'utland',
  'r-credit': 'kredit',
}

/**
 * Fliken Ditt beslut: egen riskklass, motivering och beslut.
 * Godkänn är låst tills riskklass, motivering och alla flaggor är klara, och visar varför.
 */
export default function DecisionTab({ file, onDecided }: { file: CaseFile; onDecided: (msg: string) => void }) {
  const { decisions, marks, log } = useBank()
  const c = file.customer
  const caseMarks = marks[c.id] ?? {}
  const flags = file.flagSet.flags
  const status = (f?: Flag): FlagStatus => (f ? effectiveStatus(f, caseMarks[f.id]) : 'Klar')
  const decided = decisions[c.id]
  const entry = log.find((l) => l.customerId === c.id)

  const [ownRisk, setOwnRisk] = useState<RiskLevel | null>(null)
  const [motivation, setMotivation] = useState('')
  const [pending, setPending] = useState<(typeof actions)[number] | null>(null)
  const [showList, setShowList] = useState(false)

  const openFlags = flags.filter((f) => status(f) !== 'Klar')
  const blockers = [
    !ownRisk && 'Välj din riskklass.',
    motivation.trim().length < 10 && 'Skriv en kort motivering.',
    openFlags.length > 0 && `Alla flaggor ska vara Klar. Kvar: ${openFlags.map((f) => f.title).join(', ')}.`,
  ].filter((x): x is string => !!x)

  function confirm() {
    if (!pending || !ownRisk) return
    const sources = [...new Set(file.reasons.filter((r) => r.risk === file.risk).flatMap((r) => r.ruleIds))]
    bank.decide(c.id, pending.decision, file.recommendation, sources, ownRisk, motivation.trim())
    onDecided(`${c.name}: ${pending.decision.toLowerCase()}. Beslutet är loggat.`)
    setPending(null)
  }

  return (
    <div className="mx-auto max-w-[1200px] px-8 pb-24 pt-8 text-[16.5px] leading-[1.6]">
      <div className="max-w-[760px]">
        {decided ? (
          <div>
            <p className="flex items-center gap-3">
              <StatusBadge status={decided.decision === 'Godkänd' ? 'Klar' : decided.decision === 'Eskalerad' ? 'Saknas' : 'Att utreda'} />
              Beslut fattat: {decided.decision}.
            </p>
            {entry && (
              <p className="mt-4 text-[var(--bk-muted)]">
                Din riskklass: {entry.ownRisk?.toLowerCase() ?? '–'}. Motivering: {entry.motivation || '–'}
              </p>
            )}
          </div>
        ) : (
          <>
            <h2 className="serif text-[24px] font-medium">Din riskklass</h2>
            <div className="mt-8 grid max-w-[520px] grid-cols-3 gap-3">
              {risks.map((r) => (
                <button key={r} type="button" aria-pressed={ownRisk === r} onClick={() => setOwnRisk(r)} className={`bk-btn min-h-[56px] text-[17px] ${ownRisk === r ? 'bk-btn-dark' : ''}`}>
                  {r}
                </button>
              ))}
            </div>
            {/* ÅKE:s förslag visas först när handläggaren har valt */}
            {ownRisk && (
              <p className="mt-5 text-[16px] text-[var(--bk-muted)]">
                ÅKE:s förslag:{' '}
                <span className="font-semibold" style={{ color: `var(--bk-${riskTone[file.risk]})` }}>
                  {file.risk} risk
                </span>
                . {ownRisk === file.risk ? 'Samma som du.' : risks.indexOf(ownRisk) < risks.indexOf(file.risk) ? 'Du bedömer lägre än ÅKE.' : 'Du bedömer högre än ÅKE.'}
              </p>
            )}

            <h2 className="serif mt-[72px] text-[24px] font-medium">
              <label htmlFor="motivering">Motivering</label>
            </h2>
            <textarea
              id="motivering"
              value={motivation}
              onChange={(e) => setMotivation(e.target.value)}
              rows={4}
              placeholder="Varför bedömer du risken så? Sparas i akten och loggen."
              className="mt-8 w-full resize-none rounded-[12px] border border-[var(--bk-line)] bg-[var(--bk-input)] p-5 text-[17px] leading-[1.65] outline-none focus:border-[var(--bk-ink)]"
            />

            <div className="mt-[72px] flex flex-wrap items-center gap-3">
              {actions.map((act, i) => {
                const locked = act.decision === 'Godkänd' ? blockers.length > 0 : !ownRisk || motivation.trim().length < 10
                return (
                  <button key={act.decision} type="button" disabled={locked} onClick={() => setPending(act)} className={`bk-btn min-h-[52px] px-6 text-[17px] ${i === 0 ? 'bk-btn-dark' : ''}`}>
                    {locked && i === 0 && <Lock size={16} strokeWidth={2} />}
                    {act.label}
                  </button>
                )
              })}
            </div>
            {blockers.length > 0 && (
              <div className="mt-6 text-[16px] text-[var(--bk-muted)]">
                <p>Godkänn är låst:</p>
                <ul className="mt-1 list-disc space-y-1 pl-5">
                  {blockers.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}

        {/* Juridisk checklista, hopfälld. Speglar flaggornas status. */}
        <div className="mt-[120px] border-t border-[var(--bk-line)] pt-8">
          <button type="button" onClick={() => setShowList((s) => !s)} className="inline-flex items-center gap-2 hover:underline">
            Juridisk checklista ({c.active.filter((id) => c.fulfilled.includes(id) && status(flags.find((f) => f.id === requirementFlag[id])) === 'Klar').length} av {c.active.length} klara)
            <ChevronRight size={18} strokeWidth={1.75} className={`transition-transform ${showList ? 'rotate-90' : ''}`} />
          </button>
          {showList && (
            <ul className="mt-6 space-y-4">
              {c.active.map((id) => {
                const req = getRequirement(id)
                if (!req) return null
                const s: FlagStatus = !c.fulfilled.includes(id) ? 'Saknas' : status(flags.find((f) => f.id === requirementFlag[id]))
                return (
                  <li key={id} className="flex flex-wrap items-center gap-3">
                    <StatusIcon status={s} />
                    <span>{req.label}</span>
                    {s !== 'Klar' && <StatusBadge status={s} />}
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <p className="mt-16 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-[var(--bk-muted)]">
          ÅKE rekommenderar och anger källor. Handläggaren fattar beslutet.
          <LawLabel id="eu-aiact-14" />
          <LawLabel id="gdpr-22" />
        </p>
      </div>

      <ConfirmDialog open={!!pending} onClose={() => setPending(null)}>
        {pending && ownRisk && (
          <>
            <h3 className="serif text-[26px] font-medium leading-tight">
              Vill du {pending.verb} {c.name}?
            </h3>
            <p className="mt-3 text-[16px] leading-relaxed text-[var(--bk-muted)]">
              Din riskklass: {ownRisk.toLowerCase()}. ÅKE föreslog {file.risk.toLowerCase()}. Beslutet loggas med ditt namn, tid, motivering och källor.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" className="bk-btn min-h-[46px]" onClick={() => setPending(null)}>
                Avbryt
              </button>
              <button type="button" className="bk-btn bk-btn-dark min-h-[46px]" onClick={confirm}>
                {pending.label}
              </button>
            </div>
          </>
        )}
      </ConfirmDialog>
    </div>
  )
}
