import { useBank } from '../../engine/bankStore'
import type { CaseFile } from '../../engine/caseFile'
import { Badge, riskTone } from './ui'

const months: Record<string, number> = { Hög: 6, Medel: 12, Låg: 36 }

/** Beslutade kunder och när de ska följas upp. Tätare uppföljning vid högre risk. */
export default function FollowUp({ cases, onOpen }: { cases: CaseFile[]; onOpen: (id: string) => void }) {
  const { decisions } = useBank()
  const decided = cases.filter((c) => decisions[c.customer.id])
  const fmt = (t: number) => new Intl.DateTimeFormat('sv-SE', { day: 'numeric', month: 'long', year: 'numeric' }).format(t)

  return (
    <div className="mx-auto max-w-[1120px] px-10 pb-24 pt-14">
      <h1 className="serif text-[52px] font-medium leading-tight">Uppföljning</h1>
      <p className="mt-2 max-w-3xl text-[18px] text-[var(--bk-muted)]">
        Kundkännedomen ska hållas aktuell. Högre risk följs upp oftare. Intervallen är exempel i prototypen.
      </p>
      {decided.length ? (
        <ul className="bk-card mt-8 divide-y divide-[var(--bk-line)]">
          {decided.map((c) => {
            const d = decisions[c.customer.id]
            const next = new Date(d.at)
            next.setMonth(next.getMonth() + months[c.risk])
            return (
              <li key={c.customer.id}>
                <button type="button" onClick={() => onOpen(c.customer.id)} className="grid w-full grid-cols-[1fr_200px_240px] items-center gap-6 px-8 py-5 text-left hover:bg-[var(--bk-row)]">
                  <div>
                    <p className="serif text-[22px] font-medium">{c.customer.name}</p>
                    <p className="text-[15px] text-[var(--bk-muted)]">
                      {d.decision} · {c.caseNo}
                    </p>
                  </div>
                  <span>
                    <Badge tone={riskTone[c.risk]}>{c.risk} risk</Badge>
                  </span>
                  <div className="text-right">
                    <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[var(--bk-muted)]">Nästa uppföljning</p>
                    <p className="mt-1 text-[16px]">{fmt(next.getTime())}</p>
                  </div>
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="mt-8 rounded-[14px] border border-dashed border-[var(--bk-line)] px-8 py-12 text-center text-[17px] text-[var(--bk-muted)]">
          Inga beslut än. När du godkänner ett ärende hamnar kunden här med datum för nästa uppföljning.
        </div>
      )}
    </div>
  )
}
