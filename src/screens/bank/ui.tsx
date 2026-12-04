/**
 * Små byggstenar för bankvyn: källor (brickor, chip och sidopanel), statusord,
 * förkortningar, rubriker, dialog och toast.
 */
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Check, X } from 'lucide-react'
import { createContext, Fragment, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { getRule } from '../../engine/data'
import type { FlagStatus, Source } from '../../engine/flags'
import type { RiskLevel } from '../../engine/types'
import { createPortal } from 'react-dom'
import { hardEase } from '../../styles/motion'

// ---------- Källor ----------

/** Det som visas i sidopanelen: en källa från akten, eller en regel ur registret. */
export type PanelSource = Omit<Source, 'n'> & { n?: number }

interface SourceCtx {
  open: (s: PanelSource) => void
  /** Öppna formulärvyn på en viss fråga */
  openForm: (questionId: string) => void
}
const SourceContext = createContext<SourceCtx>({ open: () => {}, openForm: () => {} })
export const SourceProvider = SourceContext.Provider
export const useSources = () => useContext(SourceContext)

export function ruleSource(id: string): PanelSource {
  const r = getRule(id)
  return { kind: 'regel', title: r?.chip ?? id, ruleId: id, text: r?.summary ?? '', keywords: [] }
}

/** Liten etikett "att verifiera" för lagrum som inte är kontrollerade. */
export function VerifyTag() {
  return <span className="ml-1.5 whitespace-nowrap rounded-[4px] border border-[var(--bk-orange)] px-1.5 py-px text-[11.5px] font-medium text-[var(--bk-orange)]">att verifiera</span>
}

// ---------- Snabbsvar vid hovring (källbrickor och lagrum) ----------

type PeekPos = { x: number; y: number } | null

/** Visar en förhandsvisning efter en kort fördröjning när musen är över (eller fokus på) elementet. */
function usePeek<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const t = useRef<number | null>(null)
  const [peek, setPeek] = useState<PeekPos>(null)
  const show = () => {
    const r = ref.current?.getBoundingClientRect()
    if (r) setPeek({ x: Math.min(Math.max(r.left + r.width / 2, 170), window.innerWidth - 170), y: r.top })
  }
  const hide = () => {
    if (t.current) window.clearTimeout(t.current)
    setPeek(null)
  }
  return {
    ref,
    peek,
    hide,
    hover: { onMouseEnter: () => (t.current = window.setTimeout(show, 120)), onMouseLeave: hide },
    focus: { onFocus: show, onBlur: hide },
  }
}

/** Kortet med snabbsvaret. Ritas ovanpå allt (portal), så att ramar och scroll inte klipper det. */
function PeekCard({ at, label, title, text, verify }: { at: PeekPos; label: string; title: string; text: string; verify?: boolean }) {
  return createPortal(
    <AnimatePresence>
      {at && (
        <motion.span
          role="tooltip"
          style={{ left: at.x, top: at.y }}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 4 }}
          transition={{ duration: 0.12 }}
          className="bank pointer-events-none fixed z-[80] block w-[320px] -translate-x-1/2 -translate-y-[calc(100%+8px)] rounded-[10px] border border-[var(--bk-line)] !bg-[var(--bk-card)] p-3.5 text-left shadow-[0_12px_30px_-12px_rgba(0,0,0,0.25)]"
        >
          <span className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--bk-muted)]">
            {label}
            {verify && <VerifyTag />}
          </span>
          <span className="mt-1 block text-[14.5px] font-semibold leading-snug text-[var(--bk-ink)]">{title}</span>
          <span className="mt-1 line-clamp-4 block text-[14px] font-normal normal-case leading-snug tracking-normal text-[var(--bk-text2)]">{text}</span>
          <span className="mt-2 block text-[12.5px] font-normal normal-case tracking-normal text-[var(--bk-muted)]">Klicka för att läsa mer</span>
        </motion.span>
      )}
    </AnimatePresence>,
    document.body,
  )
}

/** Ett lagrum som går att hovra (snabbsvar) och klicka (källpanelen). */
function LawButton({ id, className }: { id: string; className: string }) {
  const { open } = useSources()
  const rule = getRule(id)
  const p = usePeek<HTMLButtonElement>()
  if (!rule) return null
  return (
    <>
      <button
        type="button"
        ref={p.ref}
        {...p.hover}
        {...p.focus}
        onClick={(e) => {
          e.stopPropagation()
          p.hide()
          open(ruleSource(id))
        }}
        className={className}
      >
        {rule.chip}
      </button>
      <PeekCard at={p.peek} label={`${rule.type} · ${rule.layer}`} title={rule.title} text={rule.summary} verify={rule.verify} />
    </>
  )
}

/** Klickbar källa (lagrum). Etiketten hämtas alltid ur regelregistret. */
export function RuleChip({ id }: { id: string }) {
  const rule = getRule(id)
  if (!rule) return null
  return (
    <span className="inline-flex items-center">
      <LawButton id={id} className="bk-chip" />
      {rule.verify && <VerifyTag />}
    </span>
  )
}

export function RuleChips({ ids, className = '' }: { ids: string[]; className?: string }) {
  return (
    <div className={`flex flex-wrap gap-x-3 gap-y-1 ${className}`}>
      {[...new Set(ids)].map((id) => (
        <RuleChip key={id} id={id} />
      ))}
    </div>
  )
}

/** Lagrum som liten grå etikett, t.ex. efter en rubrik. */
export function LawLabel({ id }: { id: string }) {
  const rule = getRule(id)
  if (!rule) return null
  return (
    <span className="inline-flex items-center">
      <LawButton id={id} className="text-[14px] font-normal text-[var(--bk-muted)] underline decoration-dotted underline-offset-4 hover:text-[var(--bk-ink)]" />
      {rule.verify && <VerifyTag />}
    </span>
  )
}

/** Källa som ren text, högerställd i formuläret (som i en akt). */
export function RuleRef({ id }: { id: string }) {
  const rule = getRule(id)
  if (!rule) return null
  return (
    <span className="block text-right">
      <LawButton id={id} className="text-[15px] text-[var(--bk-muted)] underline decoration-dotted underline-offset-4 hover:text-[var(--bk-ink)]" />
      {rule.verify && (
        <span className="block">
          <VerifyTag />
        </span>
      )}
    </span>
  )
}

/** Källhänvisning som liten grå nummerbricka. Hovra: snabbsvar. Klicka: källpanelen. */
export function Cite({ source }: { source: Source }) {
  const { open } = useSources()
  const p = usePeek<HTMLButtonElement>()
  const rule = source.ruleId ? getRule(source.ruleId) : undefined
  return (
    <span className="relative ml-[3px] inline-block align-[2px] first:ml-1" {...p.hover}>
      <button
        type="button"
        aria-label={`Källa ${source.n}: ${source.title}`}
        ref={p.ref}
        {...p.focus}
        onClick={(e) => {
          e.stopPropagation()
          p.hide()
          open(source)
        }}
        className={`grid h-[17px] min-w-[17px] place-items-center rounded-[4px] px-[4px] text-[10.5px] font-semibold leading-none tabular-nums transition-colors ${p.peek ? 'bg-[var(--bk-ink)] text-[var(--bk-on-ink)]' : 'bg-[var(--bk-cite)] text-[var(--bk-muted)] hover:bg-[var(--bk-cite-hover)]'}`}
      >
        {source.n}
      </button>
      <PeekCard at={p.peek} label={kindLabel[source.kind].split(' · ')[0]} title={source.title} text={source.text} verify={rule?.verify} />
    </span>
  )
}

/** Fetmarkera nyckelord i en källtext. */
function Highlight({ text, words }: { text: string; words: string[] }) {
  const list = words.filter((w) => w && w.length > 1)
  if (!list.length) return <>{text}</>
  const re = new RegExp(`(${list.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi')
  return (
    <>
      {text.split(re).map((part, i) =>
        list.some((w) => w.toLowerCase() === part.toLowerCase()) ? (
          <strong key={i} className="font-semibold text-[var(--bk-ink)]">
            {part}
          </strong>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  )
}

const kindLabel: Record<Source['kind'], string> = { svar: 'Kundens svar', regel: 'Ur regelregistret · 2026-11-20', lista: 'Externt register (ej kundens svar)' }

/**
 * Sidopanelen med källan. Glider in från höger och tar ca 1/4 av bredden.
 * Den ligger bredvid akten (inte över), så sidan bakom går att scrolla. Stäng med X eller Esc.
 */
export function SourcePanel({ source, onClose }: { source: PanelSource | null; onClose: () => void }) {
  const { openForm } = useSources()
  useEscape(!!source, onClose)
  const rule = source?.ruleId ? getRule(source.ruleId) : undefined
  return (
    <AnimatePresence initial={false}>
      {source && (
        <motion.aside
          key="panel"
          role="complementary"
          aria-label="Källa"
          initial={{ width: 0 }}
          animate={{ width: 'max(360px, 25vw)' }}
          exit={{ width: 0 }}
          transition={{ duration: 0.3, ease: hardEase }}
          className="h-full shrink-0 overflow-hidden border-l border-[var(--bk-line)] bg-[var(--bk-card)]"
        >
          <div className="flex h-full w-[max(360px,25vw)] flex-col">
            <div className="flex items-start justify-between gap-4 border-b border-[var(--bk-line)] px-7 pb-5 pt-6">
              <div className="min-w-0">
                <p className="bk-label">{kindLabel[source.kind]}</p>
                <p className="serif mt-2 text-[24px] font-medium leading-tight">{rule ? rule.title : source.title}</p>
                {rule && (
                  <p className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="bk-chip" data-policy={rule.type === 'Bankpolicy'}>
                      {rule.chip}
                    </span>
                    {rule.verify && <VerifyTag />}
                    <span className="text-[14px] text-[var(--bk-muted)]">
                      {rule.type} · {rule.layer}
                    </span>
                  </p>
                )}
              </div>
              <button type="button" onClick={onClose} aria-label="Stäng" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg hover:bg-[var(--bk-soft)]">
                <X size={20} strokeWidth={1.5} />
              </button>
            </div>
            <div className="bk-scroll flex-1 overflow-y-auto px-7 py-6">
              <motion.p key={source.title} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="serif text-[19px] leading-relaxed text-[var(--bk-text2)]">
                <Highlight text={source.text} words={source.keywords} />
              </motion.p>
              {source.questionId && (
                <button
                  type="button"
                  onClick={() => openForm(source.questionId!)}
                  className="mt-6 inline-flex items-center gap-1.5 text-[16px] font-medium underline underline-offset-4 hover:text-[var(--bk-green)]"
                >
                  Öppna i formulärvyn <ArrowRight size={16} />
                </button>
              )}
              {source.kind === 'regel' && (
                <p className="mt-8 text-[14px] leading-relaxed text-[var(--bk-muted)]">Förenklad sammanfattning i prototypen. Ska granskas av jurist innan den används på riktigt.</p>
              )}
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}

// ---------- Förkortningar ----------

const abbreviations: Record<string, string> = {
  PEP: 'Person i politiskt utsatt ställning: någon med en viktig offentlig funktion, eller familjemedlem eller känd nära medarbetare till en sådan person.',
  PTL: 'Penningtvättslagen (2017:630).',
  AMLR: 'EU:s förordning om penningtvätt, (EU) 2024/1624.',
  AMLD: 'EU:s fjärde penningtvättsdirektiv, (EU) 2015/849.',
  KKL: 'Konsumentkreditlagen.',
  FFFS: 'Finansinspektionens föreskrifter.',
  GDPR: 'EU:s dataskyddsförordning.',
}

/** Förkortning med prickad understrykning. Klick förklarar den. */
export function Abbr({ term }: { term: string }) {
  const [open, setOpen] = useState(false)
  return (
    <span className="relative inline-block">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setOpen((o) => !o)
        }}
        onBlur={() => setOpen(false)}
        className="underline decoration-dotted decoration-[1.5px] underline-offset-4"
      >
        {term}
      </button>
      {open && (
        <span role="tooltip" className="absolute left-0 top-full z-30 mt-2 block w-[300px] rounded-[10px] bg-[var(--bk-ink)] p-3 text-left text-[14px] font-normal leading-snug text-[var(--bk-on-ink)]">
          <b>{term}</b>: {abbreviations[term]}
        </span>
      )}
    </span>
  )
}

/** Text där kända förkortningar blir klickbara förklaringar. */
export function WithAbbr({ text }: { text: string }) {
  const re = new RegExp(`\\b(${Object.keys(abbreviations).join('|')})\\b`, 'g')
  return (
    <>
      {text.split(re).map((part, i) => (abbreviations[part] ? <Abbr key={i} term={part} /> : <Fragment key={i}>{part}</Fragment>))}
    </>
  )
}

// ---------- Status ----------

export type Tone = 'green' | 'orange' | 'red' | 'gray'

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`bk-badge bk-tone-${tone}`}>{children}</span>
}

/** De tre statusorden. Alltid samma ord och samma färg. */
export const statusTone: Record<FlagStatus, Tone> = { Klar: 'green', 'Att utreda': 'orange', Saknas: 'red' }

export function StatusBadge({ status }: { status: FlagStatus }) {
  return <Badge tone={statusTone[status]}>{status}</Badge>
}

export const riskTone: Record<RiskLevel, Tone> = { Låg: 'green', Medel: 'orange', Hög: 'red' }

/** Märket i sidomenyn: antal saker att ta ställning till, eller en bock. */
export function CountBadge({ count, decided }: { count: number; decided?: boolean }) {
  if (decided || count === 0)
    return (
      <span className="grid h-6 w-6 place-items-center rounded-full bg-[var(--bk-green-bg)] text-[var(--bk-green)]">
        <Check size={13} strokeWidth={2.5} />
      </span>
    )
  return (
    <span className="grid h-6 min-w-6 place-items-center rounded-full bg-[var(--bk-orange-bg)] px-1.5 text-[13px] font-semibold text-[var(--bk-orange)]">
      {count}
    </span>
  )
}

// ---------- Rubriker ----------

export function PartHeader({ part, title, lead, note }: { part: string; title: string; lead?: string; note?: string }) {
  return (
    <header>
      <p className="bk-label tracking-[0.14em]">{part}</p>
      <h2 className="serif mt-2 text-[40px] font-medium leading-[1.1] tracking-[-0.01em]">{title}</h2>
      {lead && <p className="mt-4 max-w-3xl text-[19px] leading-relaxed text-[var(--bk-text2)]">{lead}</p>}
      {note && <p className="bk-muted mt-2 max-w-3xl text-[16px] leading-relaxed">{note}</p>}
    </header>
  )
}

// ---------- Dialoger ----------

function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
}

export function ConfirmDialog({ open, onClose, children, wide }: { open: boolean; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEscape(open, onClose)
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-40 bg-black/25" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center p-6">
            <motion.div
              role="dialog"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.22, ease: hardEase }}
              className={`bank bk-card pointer-events-auto w-full p-7 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.25)] ${wide ? 'max-w-xl' : 'max-w-md'}`}
            >
              {children}
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  )
}

export function Toast({ message, onDone }: { message: string | null; onDone: () => void }) {
  useEffect(() => {
    if (!message) return
    const t = setTimeout(onDone, 3200)
    return () => clearTimeout(t)
  }, [message, onDone])
  return (
    <div className="pointer-events-none fixed bottom-6 left-1/2 z-[60] -translate-x-1/2">
      <AnimatePresence>
        {message && (
          <motion.div
            key={message}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.25, ease: hardEase }}
            className="flex items-center gap-3 rounded-xl bg-[#1b1b19] px-5 py-3 text-[16px] font-medium text-white"
          >
            <Check size={17} strokeWidth={2} className="text-[#7fd1a5]" />
            {message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ---------- Logga ----------

/** ÅKE-loggan i bankvyn: kursiv och lätt lutad. */
export function AkeLogo() {
  return (
    <span className="flex items-center gap-3">
      <span className="grid h-9 w-9 place-items-center rounded-lg bg-[var(--bk-ink)] text-[var(--bk-on-ink)]">
        <span className="serif inline-block -skew-x-[10deg] pr-0.5 pt-0.5 text-[20px] font-semibold italic">Å</span>
      </span>
      <span className="text-[17px] font-semibold tracking-[-0.01em]">
        <span className="serif mr-0.5 inline-block -skew-x-[8deg] text-[20px] italic tracking-[0.01em]">ÅKE</span> · Kundkännedom
      </span>
    </span>
  )
}

// ---------- Kort ----------

/** Kort med tunn ram, rubrikrad (rubrik vänster, status eller åtgärd höger) och 24 px padding. */
export function Card({ title, right, children, className = '', bodyClass = 'p-6', id }: { title: ReactNode; right?: ReactNode; children: ReactNode; className?: string; bodyClass?: string; id?: string }) {
  return (
    <section id={id} className={`scroll-mt-6 rounded-[12px] border border-[var(--bk-line)] bg-[var(--bk-card)] ${className}`}>
      <header className="flex items-center justify-between gap-4 border-b border-[var(--bk-line)] px-6 py-4">
        <h2 className="serif text-[20px] font-medium leading-tight">{title}</h2>
        {right && <div className="text-[15px] text-[var(--bk-muted)]">{right}</div>}
      </header>
      <div className={bodyClass}>{children}</div>
    </section>
  )
}

/** Liten grå etikett ovanför ett värde. */
export function FieldLabel({ children }: { children: ReactNode }) {
  return <p className="text-[13px] font-medium uppercase tracking-[0.05em] text-[var(--bk-muted)]">{children}</p>
}
