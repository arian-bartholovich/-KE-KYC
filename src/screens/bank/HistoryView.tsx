import { useBank } from '../../engine/bankStore'
import type { CaseFile } from '../../engine/caseFile'
import { Badge, RuleChips } from './ui'

/** Alla beslut i sessionen: vem, vad, när och vilken källa. */
export default function HistoryView({ cases, onOpen }: { cases: CaseFile[]; onOpen: (id: string) => void }) {
  const { log } = useBank()
  const nameOf = (id: string) => cases.find((c) => c.customer.id === id)?.customer.name ?? `Kund #${id}`
  const fmt = (t: number) => new Intl.DateTimeFormat('sv-SE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(t)

  return (
    <div className="mx-auto max-w-[1120px] px-10 pb-24 pt-14">
      <h1 className="serif text-[52px] font-medium leading-tight">Historik</h1>
      <p className="mt-2 text-[18px] text-[var(--bk-muted)]">Varje beslut loggas med handläggare, tidpunkt, ÅKE:s rekommendation och källor.</p>
      {log.length ? (
        <ol className="bk-card mt-8 divide-y divide-[var(--bk-line)]">
          {log.map((l) => (
            <li key={l.id} className="grid grid-cols-[150px_1fr_auto] items-start gap-6 px-8 py-6">
              <span className="font-mono text-[13.5px] leading-6 text-[var(--bk-muted)]">{fmt(l.at)}</span>
              <div>
                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => onOpen(l.customerId)} className="serif text-[21px] font-medium hover:underline">
                    {nameOf(l.customerId)}
                  </button>
                  <Badge tone={l.decision === 'Godkänd' ? 'green' : l.decision === 'Eskalerad' ? 'red' : 'orange'}>{l.decision}</Badge>
                </div>
                <p className="mt-1.5 text-[15.5px] text-[var(--bk-muted)]">
                  {l.who}, {l.role}. ÅKE rekommenderade: {l.recommendation}
                </p>
              </div>
              <RuleChips ids={l.ruleIds} className="max-w-[300px] justify-end" />
            </li>
          ))}
        </ol>
      ) : (
        <div className="mt-8 rounded-[14px] border border-dashed border-[var(--bk-line)] px-8 py-12 text-center text-[17px] text-[var(--bk-muted)]">
          Inga beslut än. Öppna ett ärende och fatta ett beslut under Översikt, del 3.
        </div>
      )}
    </div>
  )
}
