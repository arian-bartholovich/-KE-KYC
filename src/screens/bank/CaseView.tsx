import { motion } from 'framer-motion'
import { Printer } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useBank } from '../../engine/bankStore'
import type { CaseFile } from '../../engine/caseFile'
import { officer } from '../../engine/data'
import type { FlagStatus } from '../../engine/flags'
import { hardEase } from '../../styles/motion'
import CaseForm from './CaseForm'
import CaseLog from './CaseLog'
import CaseOverview from './CaseOverview'
import { effectiveStatus } from './CaseTop'
import DecisionTab from './DecisionTab'
import { FieldLabel, StatusBadge, riskTone } from './ui'

type Tab = 'oversikt' | 'formular' | 'beslut' | 'logg'

const tabs: Array<{ id: Tab; label: string }> = [
  { id: 'oversikt', label: 'Översikt' },
  { id: 'formular', label: 'Formulär' },
  { id: 'beslut', label: 'Ditt beslut' },
  { id: 'logg', label: 'Logg' },
]

export const formatDateTime = (t: number) =>
  new Intl.DateTimeFormat('sv-SE', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    .format(t)
    .replace('.', '')

const formatDate = (t: number) => new Intl.DateTimeFormat('sv-SE', { day: 'numeric', month: 'short' }).format(t).replace('.', '')

/** Ett ärende: namn, faktaruta och flikarna Översikt, Formulär, Ditt beslut och Logg. */
export default function CaseView({
  file,
  onDecided,
  formTarget,
}: {
  file: CaseFile
  onDecided: (msg: string) => void
  /** "Öppna i formulärvyn" från källpanelen */
  formTarget?: { questionId: string; nonce: number } | null
}) {
  const [tab, setTab] = useState<Tab>('oversikt')
  const [formField, setFormField] = useState<string | undefined>(undefined)
  const { decisions, marks, messages } = useBank()
  const decided = decisions[file.customer.id]
  const c = file.customer
  const caseMarks = marks[c.id] ?? {}

  useEffect(() => {
    if (!formTarget) return
    setFormField(formTarget.questionId)
    setTab('formular')
  }, [formTarget])

  // Ny flik börjar överst, så att namnet och flikarna syns
  const show = (t: Tab) => {
    setTab(t)
    document.getElementById('bank-main')?.scrollTo({ top: 0 })
  }

  // ---- Faktaruta ----
  const caseStatus = decided ? decided.decision : messages.some((m) => m.customerId === c.id) ? 'Väntar på kund' : 'Under granskning'
  const deadline = file.receivedAt + 3 * 24 * 60 * 60 * 1000 // demo: tre dagar efter inkom
  const facts: Array<{ label: string; value: ReactNode }> = [
    {
      label: 'ÅKE:s förslag',
      value: (
        <span className="font-semibold" style={{ color: `var(--bk-${riskTone[file.risk]})` }}>
          {file.risk} risk
        </span>
      ),
    },
    { label: 'Ärendestatus', value: caseStatus },
    { label: 'Handläggare', value: officer.name },
    { label: 'Inkom', value: formatDateTime(file.receivedAt) },
    { label: 'Deadline', value: formatDate(deadline) },
    c.kyc
      ? { label: c.kyc.type === 'befintlig' ? 'Befintlig kund' : 'Ny kund', value: c.kyc.intentLabel }
      : { label: 'Produkter', value: c.product.replace('Bankkonto', 'Konto') },
  ]
  const pepFlag = file.flagSet.flags.find((f) => f.id === 'pep')
  const check = (id: 'pep' | 'sanktioner' | 'hogrisk'): FlagStatus => {
    if (id === 'pep' && pepFlag) return effectiveStatus(pepFlag, caseMarks.pep)
    const l = file.listChecks.find((x) => x.id === id)
    return (l?.badge as FlagStatus) ?? 'Klar'
  }
  const screening: Array<{ label: string; status: FlagStatus }> = [
    { label: 'PEP', status: check('pep') },
    { label: 'Sanktioner', status: check('sanktioner') },
    { label: 'Högriskländer', status: check('hogrisk') },
  ]

  const head = (
    <div className="@container mx-auto max-w-[1200px] px-8 pt-8">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <motion.h1
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: hardEase }}
            className="serif text-[42px] font-medium leading-[1.1] tracking-[-0.015em]"
          >
            {c.name}
          </motion.h1>
          <p className="mt-1 text-[15px] text-[var(--bk-muted)]">
            {file.caseNo} · Fiktiv kund · {c.personalNumber} · {c.city} · Signerat med BankID
            {c.kyc?.type === 'befintlig' && ` · Granskade uppgifter: ${c.kyc.confirmed} stämmer, ${c.kyc.changed} ${c.kyc.changed === 1 ? 'ändrad' : 'ändrade'}`}
          </p>
        </div>
        <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 text-[15px] text-[var(--bk-muted)] hover:text-[var(--bk-ink)]">
          <Printer size={16} strokeWidth={1.75} /> Skriv ut / spara PDF
        </button>
      </div>

      {/* Faktaruta: sex fält och screeningstatus */}
      <div className="mt-5 rounded-[12px] border border-[var(--bk-line)] bg-[var(--bk-card)]">
        <dl className="grid grid-cols-3 @4xl:grid-cols-6">
          {facts.map((f) => (
            <div key={f.label} className="min-w-0 border-b border-r border-[var(--bk-line)] px-5 py-4 [&:nth-child(3n)]:border-r-0 @4xl:border-b-0 @4xl:[&:nth-child(3n)]:border-r @4xl:last:border-r-0">
              <FieldLabel>{f.label}</FieldLabel>
              <dd className="mt-1 truncate text-[16px]">{f.value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2 px-5 py-3 text-[15px] @4xl:border-t @4xl:border-[var(--bk-line)]">
          <FieldLabel>Screening</FieldLabel>
          {screening.map((s) => (
            <span key={s.label} className="inline-flex items-center gap-2">
              <span className="font-medium">{s.label}</span>
              <StatusBadge status={s.status} />
              <span className="text-[var(--bk-muted)]">{formatDate(file.receivedAt)}</span>
            </span>
          ))}
        </div>
      </div>

      <div role="tablist" className="mt-6 flex gap-8 border-b border-[var(--bk-line)]">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => show(t.id)}
            className={`relative pb-3 text-[16px] ${tab === t.id ? 'font-medium text-[var(--bk-ink)]' : 'text-[var(--bk-muted)] hover:text-[var(--bk-ink)]'}`}
          >
            {t.label}
            {tab === t.id && <motion.span layoutId="case-tab" transition={{ duration: 0.25, ease: hardEase }} className="absolute -bottom-px left-0 right-0 h-[2px] bg-[var(--bk-ink)]" />}
          </button>
        ))}
      </div>
    </div>
  )

  // Formuläret har en egen layout: akten scrollar, underlagspanelen står still till höger
  if (tab === 'formular') return <CaseForm key={formField} file={file} header={head} initialField={formField} />

  return (
    <div>
      {head}
      <motion.div key={tab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
        {tab === 'oversikt' ? (
          <CaseOverview file={file} onDecided={onDecided} onGoDecision={() => show('beslut')} />
        ) : tab === 'beslut' ? (
          <DecisionTab file={file} onDecided={onDecided} />
        ) : (
          <CaseLog file={file} />
        )}
      </motion.div>
    </div>
  )
}
