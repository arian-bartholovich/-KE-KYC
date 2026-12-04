import { ArrowRight } from 'lucide-react'
import { useBank } from '../../engine/bankStore'
import type { CaseFile } from '../../engine/caseFile'
import { timeAgo } from '../../engine/customers'
import { Badge, CountBadge, riskTone } from './ui'

/** Alla ärenden, högst risk först. */
export default function CaseList({ cases, onOpen }: { cases: CaseFile[]; onOpen: (id: string) => void }) {
  const { decisions } = useBank()
  const open = cases.filter((c) => !decisions[c.customer.id])
  return (
    <div className="mx-auto max-w-[1120px] px-10 pb-24 pt-14">
      <h1 className="serif text-[52px] font-medium leading-tight">Ärenden</h1>
      <p className="mt-2 text-[18px] text-[var(--bk-muted)]">
        {open.length} av {cases.length} väntar på beslut. Sorterade efter ÅKE:s förslag, högst risk först.
      </p>
      <ul className="bk-card mt-8 divide-y divide-[var(--bk-line)]">
        {cases.map((c) => {
          const d = decisions[c.customer.id]
          return (
            <li key={c.customer.id}>
              <button type="button" onClick={() => onOpen(c.customer.id)} className="group grid w-full grid-cols-[1fr_220px_150px_130px_24px] items-center gap-6 px-8 py-5 text-left hover:bg-[var(--bk-row)]">
                <div>
                  <p className="serif text-[22px] font-medium">{c.customer.name}</p>
                  <p className="mt-0.5 text-[15px] text-[var(--bk-muted)]">
                    {c.caseNo} · {c.customer.product}
                  </p>
                </div>
                <span className="flex items-center gap-3 text-[15px] text-[var(--bk-muted)]">
                  <CountBadge count={c.flags} decided={!!d} />
                  {d ? d.decision : c.flags ? `${c.flags} att ta ställning till` : 'Inget att utreda'}
                </span>
                <span>
                  <Badge tone={riskTone[c.risk]}>{c.risk} risk</Badge>
                </span>
                <span className="text-[15px] text-[var(--bk-muted)]">{timeAgo(c.customer.onboardedMinutesAgo)}</span>
                <ArrowRight size={18} strokeWidth={1.5} className="text-[var(--bk-faint)] transition-transform group-hover:translate-x-1" />
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
