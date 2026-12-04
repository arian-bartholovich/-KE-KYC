import { motion } from 'framer-motion'
import { useState, type ReactNode } from 'react'
import type { CaseFile, FormField } from '../../engine/caseFile'
import { getQuestion, getRule } from '../../engine/data'
import { getGame } from '../../games/registry'
import { hardEase } from '../../styles/motion'
import AskCase from './AskCase'
import { RuleChip, RuleRef } from './ui'

/** Formuläret: kundkännedomen skriven som en akt, med källa för varje fält. */
export default function CaseForm({ file, header, initialField }: { file: CaseFile; header: ReactNode; initialField?: string }) {
  const all = file.sections.flatMap((s) => s.fields)
  const [selectedId, setSelectedId] = useState(() => (all.find((f) => f.questionId === initialField) ?? all.find((f) => f.flagged && f.questionId === 'q-pep') ?? all.find((f) => f.flagged) ?? all[0])?.questionId)
  const selected = all.find((f) => f.questionId === selectedId) ?? null

  return (
    <div className="grid h-[calc(100vh-76px)] grid-cols-[minmax(0,1fr)_minmax(380px,32vw)]">
      <div className="bk-scroll min-h-0 overflow-y-auto pb-24">
        {header}
        <div className="px-8 pt-10">
        <article className="bk-card mx-auto max-w-[920px] px-10 py-12">
          <p className="bk-label">Kundkännedom · {file.caseNo}</p>
          <h2 className="serif mt-3 text-[34px] font-medium">Formulär</h2>
          <p className="mt-2 text-[16px] text-[var(--bk-muted)]">
            Skrivet av ÅKE ur kundens svar. Klicka på ett fält för att se frågan kunden såg, svaret och regeln bakom.
          </p>

          {file.sections.map((s) => (
            <section key={s.letter} className="mt-12">
              <h3 className="bk-label !text-[16px] !tracking-[0.1em] !text-[var(--bk-ink)]">
                {s.letter}. {s.title}
              </h3>
              <div className="mt-3 space-y-1">
                {s.fields.map((f) => (
                  <Field key={f.questionId} field={f} active={f.questionId === selectedId} onClick={() => setSelectedId(f.questionId)} />
                ))}
              </div>
            </section>
          ))}

          <section className="mt-12">
            <h3 className="bk-label !text-[16px] !tracking-[0.1em] !text-[var(--bk-ink)]">
              {String.fromCharCode(65 + file.sections.length)}. Inte efterfrågat (uppgiftsminimering)
            </h3>
            {file.notAsked.map((n) => (
              <div key={n.id} className="grid grid-cols-[1fr_auto] gap-8 px-4 py-4">
                <div>
                  <p className="text-[16px] text-[var(--bk-muted)]">{n.title}</p>
                  <p className="serif mt-1 text-[20px] leading-relaxed">{n.reason}</p>
                </div>
                <div className="space-y-0.5 pt-0.5">
                  {n.ruleIds.map((id) => (
                    <RuleRef key={id} id={id} />
                  ))}
                </div>
              </div>
            ))}
          </section>
        </article>
        </div>
      </div>

      {/* Underlag för valt fält + frågor om akten */}
      <aside className="flex min-h-0 flex-col border-l border-[var(--bk-line)] bg-[var(--bk-card)]">
        {selected ? <Evidence key={selected.questionId} file={file} field={selected} /> : <div className="flex-1" />}
        <AskCase file={file} field={selected} />
      </aside>
    </div>
  )
}

function Field({ field: f, active, onClick }: { field: FormField; active: boolean; onClick: () => void }) {
  return (
    // div i stället för button, eftersom källorna i fältet själva är knappar
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onClick())}
      aria-current={active}
      className="bk-field grid w-full cursor-pointer grid-cols-[1fr_auto] gap-6 px-4 py-4 text-left"
    >
      <div>
        <p className="flex items-center gap-2 text-[16px] text-[var(--bk-muted)]">
          {f.label}
          {f.flagged && <span className="h-2 w-2 rounded-full bg-[var(--bk-orange)]" title="Att utreda" />}
        </p>
        <p className="serif mt-1 text-[20px] leading-relaxed">{f.sentence}</p>
      </div>
      <div className="space-y-0.5 pt-0.5">
        {f.ruleIds.map((id) => (
          <RuleRef key={id} id={id} />
        ))}
      </div>
    </div>
  )
}

/** Tidslinjen för ett fält: frågan, rådata, extern källa, varför och regeln. */
function Evidence({ file, field }: { file: CaseFile; field: FormField }) {
  const q = getQuestion(field.questionId)!
  const answer = file.answers[field.questionId]
  const game = getGame(q.gameType)
  const raw =
    field.questionId === 'q-side-income'
      ? [String(answer.meta?.text || '(tomt)'), answer.meta?.interpretation ? `tolkning: ${answer.meta.interpretation}` : null].filter(Boolean).join(' · ')
      : String(answer.value)

  // Externa källor hör till vissa fält
  const external =
    field.questionId === 'q-pep'
      ? file.listChecks.find((l) => l.id === 'pep')
      : field.questionId === 'q-abroad-region'
        ? file.listChecks.find((l) => l.id === 'hogrisk')
        : undefined

  // Varför frågan ställdes
  const conds = q.showIf ? (Array.isArray(q.showIf) ? q.showIf : [q.showIf]) : []
  const why = conds.length
    ? conds
        .map((cond) => {
          const parent = file.questions.find((p) => p.id === cond.questionId)
          const n = file.questions.findIndex((p) => p.id === cond.questionId) + 1
          return `Följdfråga. Visades eftersom kunden svarade "${file.answers[cond.questionId]?.label}" på fråga ${n} (${parent?.title}).`
        })
        .join(' ')
    : 'Alltid.'

  const steps: Array<{ label: string; body: ReactNode; tone?: 'orange' | 'green'; last?: boolean }> = [
    {
      label: 'Frågan kunden såg',
      body: (
        <>
          <p className="text-[17.5px] leading-relaxed">"{q.title}"</p>
          <p className="mt-1 text-[14.5px] text-[var(--bk-muted)]">
            {field.ref.charAt(0).toUpperCase() + field.ref.slice(1)} · Spel: {game.name} ({q.gameType})
          </p>
        </>
      ),
    },
    {
      label: 'Kundens svar (rådata)',
      body: <p className="bk-soft px-4 py-3 font-mono text-[14.5px]">{raw}</p>,
    },
  ]
  if (external)
    steps.push({
      label: 'Extern källa (ej kundens svar)',
      tone: external.status === 'ingen' ? undefined : 'orange',
      body: (
        <p
          className={`whitespace-pre-line rounded-[10px] px-4 py-3 text-[16px] leading-relaxed ${external.status === 'ingen' ? 'bg-[var(--bk-soft)]' : 'bg-[var(--bk-orange-bg)] text-[var(--bk-ink)]'}`}
        >
          {external.title} – {external.badge}. {external.text.replace(/^Kunden svarade \w+\. /, '')} {external.id === 'pep' && file.flagSet.flags.find((f) => f.id === 'pep')?.uncertain ? `\n\nÅKE:s bedömning: ${file.flagSet.flags.find((f) => f.id === 'pep')!.uncertain}\n\n` : ''}Inte kundens svar.
        </p>
      ),
    })
  steps.push({ label: 'Varför frågan ställdes', body: <p className="text-[16.5px] leading-relaxed">{why}</p> })
  steps.push({
    label: 'Ur regelregistret · 2026-11-20',
    tone: 'green',
    last: true,
    body: (
      <div className="space-y-2">
        {field.ruleIds.map((id) => {
          const r = getRule(id)!
          return (
            <div key={id} className="rounded-[10px] bg-[var(--bk-green-bg)] px-4 py-3">
              <RuleChip id={id} />
              <p className="mt-2 text-[16px] leading-relaxed text-[var(--bk-ink)]">{r.summary}</p>
            </div>
          )
        })}
      </div>
    ),
  })

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b border-[var(--bk-line)] px-7 pb-5 pt-6">
        <p className="bk-label">Underlag för fältet</p>
        <p className="serif mt-2 text-[24px] font-medium">{field.label}</p>
      </div>
      <ol className="bk-scroll min-h-0 flex-1 overflow-y-auto px-7 py-6">
        {steps.map((s, i) => (
          <motion.li
            key={s.label}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: hardEase, delay: i * 0.04 }}
            className="relative pb-6 pl-9"
          >
            {!s.last && <span className="absolute bottom-0 left-[8px] top-6 w-px bg-[var(--bk-line)]" />}
            <span
              className={`absolute left-0 top-[3px] h-[17px] w-[17px] rounded-full border-2 bg-[var(--bk-input)] ${s.tone === 'green' ? 'border-[var(--bk-green)]' : s.tone === 'orange' ? 'border-[var(--bk-orange)]' : 'border-[var(--bk-line-strong)]'}`}
            />
            <p className={`bk-label mb-2 ${s.tone === 'green' ? '!text-[var(--bk-green)]' : ''}`}>{s.label}</p>
            {s.body}
          </motion.li>
        ))}
      </ol>
    </div>
  )
}
