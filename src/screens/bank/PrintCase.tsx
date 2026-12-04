import { useBank } from '../../engine/bankStore'
import type { CaseFile } from '../../engine/caseFile'
import { getRule, officer } from '../../engine/data'
import { effectiveStatus } from './CaseTop'

const fmt = (t: number) => new Intl.DateTimeFormat('sv-SE', { dateStyle: 'medium', timeStyle: 'short' }).format(t)

/**
 * Ren utskriftsversion av akten: sammanfattning, flaggor, beslut, motivering, källor och logg.
 * Syns bara vid utskrift (Skriv ut / spara PDF).
 */
export default function PrintCase({ file }: { file: CaseFile }) {
  const { marks, log, messages } = useBank()
  const c = file.customer
  const { flags, sources, summary } = file.flagSet
  const caseMarks = marks[c.id] ?? {}
  const decision = log.find((l) => l.customerId === c.id)
  const events = [
    ...file.events.map((e) => ({ at: e.at, text: `${e.actor}: ${e.title}${e.detail ? ` – ${e.detail}` : ''}` })),
    ...messages.filter((m) => m.customerId === c.id).map((m) => ({ at: m.at, text: `${officer.name}: meddelande till kunden (${flags.find((f) => f.id === m.flagId)?.title ?? ''})` })),
    ...log.filter((l) => l.customerId === c.id).map((l) => ({ at: l.at, text: `${l.who}: beslut ${l.decision}` })),
  ].sort((a, b) => a.at - b.at)

  return (
    <div className="print-case hidden bg-white p-0 font-serif text-[11pt] leading-snug text-black print:block">
      <header className="border-b border-black pb-3">
        <p className="text-[9pt] uppercase tracking-wider">Exempelbanken · Kundkännedom · {file.caseNo}</p>
        <h1 className="mt-1 text-[20pt] font-semibold">{c.name}</h1>
        <p className="text-[10pt]">
          Fiktiv kund · {c.personalNumber} · {c.city} · {c.product} · Inkom {fmt(file.receivedAt)} · Utskriven {fmt(Date.now())}
        </p>
      </header>

      <h2 className="mt-5 text-[13pt] font-semibold">Sammanfattning</h2>
      <p className="mt-1">{summary}</p>

      <h2 className="mt-5 text-[13pt] font-semibold">Flaggor</h2>
      <table className="mt-1 w-full border-collapse text-[10.5pt]">
        <tbody>
          {flags.map((f) => (
            <tr key={f.id} className="border-b border-gray-300 align-top">
              <td className="w-[90px] py-1.5 pr-3 font-semibold">{effectiveStatus(f, caseMarks[f.id])}</td>
              <td className="py-1.5">
                <b>{f.title}</b> ({f.law.map((l) => getRule(l)?.chip).join(', ')})
                <br />
                {f.answers.map((a) => `${a.text} [${a.cite.join(', ')}]`).join(' och ')} → {f.rule.text} [{f.rule.cite.join(', ')}] → {f.conclusion}
                {f.nextStep && (
                  <>
                    <br />
                    Nästa steg: {f.nextStep}
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 className="mt-5 text-[13pt] font-semibold">Beslut</h2>
      {decision ? (
        <p className="mt-1">
          {decision.decision} av {decision.who}, {fmt(decision.at)}. Handläggarens riskklass: {decision.ownRisk ?? '–'}. ÅKE föreslog: {file.risk}.
          <br />
          Motivering: {decision.motivation || '–'}
        </p>
      ) : (
        <p className="mt-1">Inget beslut fattat. ÅKE föreslår {file.risk.toLowerCase()} risk. ÅKE rekommenderar och anger källor; handläggaren fattar beslutet.</p>
      )}

      <h2 className="mt-5 text-[13pt] font-semibold">Källor</h2>
      <ol className="mt-1 list-none text-[10pt]">
        {sources.map((s) => (
          <li key={s.n}>
            [{s.n}] {s.title}
            {s.ruleId && getRule(s.ruleId)?.verify ? ' (att verifiera)' : ''}: {s.text}
          </li>
        ))}
      </ol>

      <h2 className="mt-5 text-[13pt] font-semibold">Logg</h2>
      <ul className="mt-1 text-[10pt]">
        {events.map((e, i) => (
          <li key={i}>
            {fmt(e.at)} – {e.text}
          </li>
        ))}
      </ul>
      <p className="mt-6 text-[8.5pt] text-gray-600">Prototyp. Fiktiva uppgifter. Lagrumshänvisningar är förenklade och ska granskas av jurist.</p>
    </div>
  )
}
