import { useBank } from '../../engine/bankStore'
import type { CaseEvent, CaseFile } from '../../engine/caseFile'
import { RuleChips } from './ui'

const time = (t: number) => new Intl.DateTimeFormat('sv-SE', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(t)
const day = (t: number) => new Intl.DateTimeFormat('sv-SE', { day: 'numeric', month: 'short' }).format(t).replace('.', '')

const actorColor: Record<CaseEvent['actor'], string> = {
  Kunden: 'var(--bk-line-strong)',
  ÅKE: 'var(--bk-ink)',
  'Externt register': 'var(--bk-orange)',
  Handläggare: 'var(--bk-green)',
}

/** Allt som hänt i ärendet, i tidsordning: kundens svar, listkontroller, ÅKE och handläggarens beslut. */
export default function CaseLog({ file }: { file: CaseFile }) {
  const { log } = useBank()
  const decisions: CaseEvent[] = log
    .filter((l) => l.customerId === file.customer.id)
    .map((l) => ({
      at: l.at,
      actor: 'Handläggare',
      title: `Beslut: ${l.decision}`,
      detail: `${l.who}, ${l.role}. ÅKE:s rekommendation vid beslutet: ${l.recommendation}`,
      ruleIds: l.ruleIds,
    }))
  const events = [...file.events, ...decisions].sort((a, b) => b.at - a.at)

  return (
    <div className="mx-auto max-w-[1120px] px-10 pb-24 pt-12">
      <div className="flex items-end justify-between">
        <div>
          <p className="bk-label">Logg · {file.caseNo}</p>
          <p className="mt-2 text-[16px] text-[var(--bk-muted)]">Nyast först. Varje rad sparas med vem, vad, när och vilken källa.</p>
        </div>
        <div className="flex gap-5 text-[14px] text-[var(--bk-muted)]">
          {(Object.keys(actorColor) as CaseEvent['actor'][]).map((a) => (
            <span key={a} className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: actorColor[a] }} />
              {a}
            </span>
          ))}
        </div>
      </div>

      <ol className="bk-card mt-6 divide-y divide-[var(--bk-line)]">
        {events.map((e, i) => (
          <li key={i} className="grid grid-cols-[130px_18px_1fr_auto] items-start gap-5 px-8 py-5">
            <div className="font-mono text-[13.5px] leading-6 text-[var(--bk-muted)]">
              {time(e.at)}
              <br />
              {day(e.at)}
            </div>
            <span className="mt-1.5 h-3 w-3 rounded-full" style={{ background: actorColor[e.actor] }} />
            <div>
              <p className="text-[17px] font-semibold">{e.title}</p>
              {e.detail && <p className="mt-1 text-[15.5px] leading-relaxed text-[var(--bk-muted)]">{e.detail}</p>}
              <p className="bk-label mt-2 !text-[11.5px]">{e.actor}</p>
            </div>
            {e.ruleIds && <RuleChips ids={e.ruleIds} className="max-w-[280px] justify-end" />}
          </li>
        ))}
      </ol>
    </div>
  )
}
