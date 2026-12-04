import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, History, LayoutList, Moon, Plus, RotateCw, Scale, ScrollText, Sun } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { bank, useBank } from '../../engine/bankStore'
import { buildCase, shortName } from '../../engine/caseFile'
import { useCustomers } from '../../engine/customers'
import { officer } from '../../engine/data'
import { hardEase } from '../../styles/motion'
import CaseList from './CaseList'
import CaseView from './CaseView'
import Fairness from './Fairness'
import FollowUp from './FollowUp'
import HistoryView from './HistoryView'
import Login from './Login'
import PrintCase from './PrintCase'
import RuleRegister from './RuleRegister'
import { AkeLogo, CountBadge, SourcePanel, SourceProvider, Toast, type PanelSource } from './ui'

export type Section = 'arenden' | 'regler' | 'uppfoljning' | 'historik' | 'rattvisa'

const nav: Array<{ id: Section; label: string; icon: typeof LayoutList }> = [
  { id: 'regler', label: 'Regelregister', icon: ScrollText },
  { id: 'uppfoljning', label: 'Uppföljning', icon: RotateCw },
  { id: 'historik', label: 'Historik', icon: History },
  { id: 'rattvisa', label: 'Rättvisetest', icon: Scale },
]

const titles: Record<Section, string> = {
  arenden: 'Ärenden',
  regler: 'Regelregister',
  uppfoljning: 'Uppföljning',
  historik: 'Historik',
  rattvisa: 'Rättvisetest',
}

/** Bankens verktyg: ÅKE:s analysverktyg för handläggare. */
export default function BankView() {
  const { loggedIn, decisions, marks } = useBank()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const customers = useCustomers()
  const cases = useMemo(() => customers.map((c) => buildCase(c)), [customers])
  const [section, setSection] = useState<Section>('arenden')
  const [source, setSource] = useState<PanelSource | null>(null)
  // "Öppna i formulärvyn" från källpanelen
  const [formTarget, setFormTarget] = useState<{ questionId: string; nonce: number } | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  // Mörkt läge: sparas i webbläsaren och gäller hela bankvyn (även paneler och dialoger)
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem('ake-bank-theme') === 'dark'
    } catch {
      return false
    }
  })
  useEffect(() => {
    document.documentElement.dataset.bankTheme = dark ? 'dark' : 'light'
    try {
      localStorage.setItem('ake-bank-theme', dark ? 'dark' : 'light')
    } catch {
      /* privat läge: ingen sparning */
    }
  }, [dark])

  // ?kund=1060 öppnar ett ärende direkt (t.ex. från "Se vad banken ser")
  const selectedId = params.get('kund')
  const selected = cases.find((c) => c.customer.id === selectedId) ?? null
  const openCase = (id: string | null) => {
    setSection('arenden')
    setParams(id ? { kund: id } : {})
  }

  const demoFlags = customers.find((c) => c.demo === 'flaggor')
  const demoLow = customers.find((c) => c.demo === 'lag')

  if (!loggedIn) {
    return (
      <Login
        onDone={() => {
          bank.login()
          // Utan vald kund öppnas demoärendet med flaggor direkt
          if (!selectedId && demoFlags) openCase(demoFlags.id)
        }}
      />
    )
  }

  return (
    <SourceProvider value={{ open: setSource, openForm: (questionId) => {
          setSource(null)
          setFormTarget({ questionId, nonce: Date.now() })
        } }}>
      {/* Utskriftsversionen av akten (syns bara vid utskrift) */}
      {selected && <PrintCase file={selected} />}
      <div className="bank flex h-screen overflow-hidden print:hidden">
        {/* ---------- Sidomeny ---------- */}
        <aside className="flex w-[300px] shrink-0 flex-col border-r border-[var(--bk-line)] bg-[var(--bk-side)] px-4 pb-5 pt-5">
          <div className="px-2">
            <AkeLogo />
          </div>

          <button type="button" onClick={() => navigate('/kund')} className="bk-btn mt-6 w-full py-3 text-[16px]">
            <Plus size={16} strokeWidth={1.75} />
            Nytt ärende
          </button>

          <nav className="bk-scroll mt-5 flex-1 overflow-y-auto">
            <NavItem icon={LayoutList} label="Ärenden" active={section === 'arenden' && !selected} onClick={() => openCase(null)} />
            <ul className="mb-2 mt-1 space-y-0.5">
              {cases.map((c) => {
                const active = selected?.customer.id === c.customer.id
                return (
                  <li key={c.customer.id}>
                    <button
                      type="button"
                      onClick={() => openCase(c.customer.id)}
                      className={`flex w-full items-center justify-between rounded-[10px] py-2.5 pl-[50px] pr-3 text-left text-[16px] transition-colors ${active ? 'bg-[var(--bk-hover)] font-semibold' : 'text-[var(--bk-text2)] hover:bg-[var(--bk-hover)]'}`}
                    >
                      <span className="truncate">{shortName(c.customer.name)}</span>
                      <CountBadge
                        count={c.flagSet.flags.filter((f) => f.status !== 'Klar' && marks[c.customer.id]?.[f.id] !== 'klar').length}
                        decided={!!decisions[c.customer.id]}
                      />
                    </button>
                  </li>
                )
              })}
            </ul>
            {nav.map(({ id, label, icon }) => (
              <NavItem
                key={id}
                icon={icon}
                label={label}
                active={section === id}
                onClick={() => {
                  setParams({})
                  setSection(id)
                }}
              />
            ))}
          </nav>

          <div className="space-y-4 px-2 text-[14px] leading-relaxed text-[var(--bk-muted)]">
            <p>
              Regelregister 2026-11-20
              <br />
              verifierat · v1.4.2
            </p>
            <p>{officer.name.replace(/^(\w)\w+/, '$1.')}, handläggare</p>
            <button type="button" onClick={() => navigate('/')} className="inline-flex items-center gap-1.5 underline-offset-4 hover:text-[var(--bk-ink)] hover:underline">
              <ArrowLeft size={14} strokeWidth={1.75} />
              Välj perspektiv
            </button>
          </div>
        </aside>

        {/* ---------- Innehåll ---------- */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-[76px] shrink-0 items-center justify-between border-b border-[var(--bk-line)] px-10">
            <div className="text-[16px] text-[var(--bk-muted)]">
              {selected ? (
                <>
                  <button type="button" onClick={() => openCase(null)} className="hover:text-[var(--bk-ink)]">
                    Ärenden
                  </button>
                  <span className="mx-2">/</span>
                  <span>{selected.caseNo}</span>
                </>
              ) : (
                titles[section]
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDark((d) => !d)}
                aria-label={dark ? 'Ljust läge' : 'Mörkt läge'}
                title={dark ? 'Ljust läge' : 'Mörkt läge'}
                className="grid h-10 w-10 place-items-center rounded-[10px] border border-[var(--bk-line)] text-[var(--bk-muted)] hover:text-[var(--bk-ink)]"
              >
                {dark ? <Sun size={18} strokeWidth={1.75} /> : <Moon size={18} strokeWidth={1.75} />}
              </button>
              <DemoSwitch
                value={selected?.customer.demo}
                onFlags={() => demoFlags && openCase(demoFlags.id)}
                onLow={() => demoLow && openCase(demoLow.id)}
              />
            </div>
          </header>

          <main className="bk-scroll relative min-h-0 flex-1 overflow-y-auto" id="bank-main">
            <AnimatePresence mode="wait">
              <motion.div
                key={selected ? `case-${selected.customer.id}` : section}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: hardEase }}
                className="min-h-full"
              >
                {selected ? (
                  <CaseView file={selected} onDecided={setToast} formTarget={formTarget} />
                ) : section === 'arenden' ? (
                  <CaseList cases={cases} onOpen={openCase} />
                ) : section === 'regler' ? (
                  <RuleRegister />
                ) : section === 'uppfoljning' ? (
                  <FollowUp cases={cases} onOpen={openCase} />
                ) : section === 'historik' ? (
                  <HistoryView cases={cases} onOpen={openCase} />
                ) : (
                  <Fairness />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* Källpanelen ligger bredvid akten, så sidan bakom går att scrolla */}
        <SourcePanel source={source} onClose={() => setSource(null)} />

        <Toast message={toast} onDone={() => setToast(null)} />
      </div>
    </SourceProvider>
  )
}

function NavItem({ icon: Icon, label, active, onClick }: { icon: typeof LayoutList; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-4 rounded-[10px] px-4 py-3 text-left text-[17px] transition-colors ${active ? 'bg-[var(--bk-hover)] font-semibold' : 'text-[var(--bk-text2)] hover:bg-[var(--bk-hover)]'}`}
    >
      <Icon size={18} strokeWidth={1.5} className="text-[var(--bk-muted)]" />
      {label}
    </button>
  )
}

/** Växel uppe till höger: hoppa mellan ett ärende med flaggor och ett med låg risk. */
function DemoSwitch({ value, onFlags, onLow }: { value?: 'flaggor' | 'lag'; onFlags: () => void; onLow: () => void }) {
  const opts = [
    { id: 'flaggor' as const, label: 'Demo: med flaggor', onClick: onFlags },
    { id: 'lag' as const, label: 'Demo: låg risk', onClick: onLow },
  ]
  return (
    <div className="flex rounded-[12px] bg-[var(--bk-side)] p-1">
      {opts.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={o.onClick}
          className={`relative rounded-[9px] px-5 py-2 text-[16px] ${value === o.id ? 'text-[var(--bk-ink)]' : 'text-[var(--bk-muted)] hover:text-[var(--bk-ink)]'}`}
        >
          {value === o.id && <motion.span layoutId="demo-switch" transition={{ duration: 0.25, ease: hardEase }} className="absolute inset-0 rounded-[9px] bg-[var(--bk-input)] shadow-[0_1px_2px_rgba(0,0,0,0.08)]" />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  )
}
