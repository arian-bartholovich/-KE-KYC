import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, Info } from 'lucide-react'
import type { ReactNode } from 'react'
import type { ChecklistItem } from '../engine/flow'
import type { Rule } from '../engine/types'
import { hard } from '../styles/motion'
import { BrandLogo, PoweredBy } from './BrandApp'
import RequirementCounter from './RequirementCounter'

export interface FrameProgress {
  step: number
  totalSteps: number
  progress: number
  checklist: ChecklistItem[]
  justFulfilled: string[]
  pulseKey: number
  points: number
  streak: number
  onBack?: () => void
}

/**
 * Den gemensamma ramen runt varje spel i kundens app (vitmärkt med bankens utseende):
 * bankens toppfält, stegräknare, progressbar, kravräknare, frågan, spelet och "Varför frågar vi?".
 * Nya spel får automatiskt samma utseende eftersom de bara fyller `children`.
 */
export default function GameFrame({
  title,
  why,
  rule,
  notice,
  progress,
  children,
}: {
  title: string
  why: string
  rule?: Rule
  notice?: string
  progress?: FrameProgress
  children: ReactNode
}) {
  return (
    <div className="flex h-full flex-col">
      <AppBar progress={progress} />

      <div className="flex-1 overflow-y-auto px-5 pb-4 pt-5 [scrollbar-width:none]">
        {notice && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={hard} className="app-soft mb-4 flex items-start gap-2.5 px-3.5 py-3 text-[13px] leading-snug">
            <Info size={16} strokeWidth={1.75} className="mt-px shrink-0 text-[var(--brand)]" />
            {notice}
          </motion.div>
        )}

        <h2 className="app-title">{title}</h2>

        <div className="mt-5">{children}</div>

        <div className="mt-5 border-t border-[var(--app-line)] pt-4">
          <p className="text-xs font-semibold">Varför frågar vi?</p>
          <p className="app-muted mt-1 text-[13px] leading-relaxed">{why}</p>
          {rule && <p className="app-muted mt-2 text-[11px]">Källa: {rule.chip}</p>}
        </div>
      </div>

      <div className="pb-6 pt-1">
        <PoweredBy />
      </div>
    </div>
  )
}

/** Bankens toppfält: tillbaka, logga, steg och poäng, progressbar och kravräknare. */
function AppBar({ progress }: { progress?: FrameProgress }) {
  return (
    <div className="border-b border-[var(--app-line)] bg-[var(--app-surface)] px-5 pb-3 pt-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          {progress && (
            <button
              type="button"
              onClick={progress.onBack}
              disabled={!progress.onBack}
              aria-label="Föregående fråga"
              className="-ml-1.5 grid h-8 w-8 place-items-center rounded-[8px] hover:bg-[var(--app-bg)] disabled:opacity-30"
            >
              <ChevronLeft size={18} strokeWidth={1.75} />
            </button>
          )}
          <BrandLogo />
        </div>
        {progress && (
          <div className="flex items-center gap-2 text-xs">
            <span className="app-muted">
              Steg {progress.step} av {progress.totalSteps}
            </span>
            {/* Poäng för att man svarar – aldrig för vad man svarar */}
            <span className="relative rounded-[6px] bg-[var(--brand-soft)] px-2 py-0.5 font-semibold tabular-nums text-[var(--brand)]" title="Poäng för varje besvarad fråga">
              {progress.points} p
              <AnimatePresence>
                {progress.pulseKey > 0 && (
                  <motion.span
                    key={progress.pulseKey}
                    initial={{ opacity: 1, y: 0 }}
                    animate={{ opacity: 0, y: -16 }}
                    transition={{ duration: 0.7 }}
                    className="absolute -top-1 right-0 text-[11px] text-[var(--brand)]"
                  >
                    +10
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
          </div>
        )}
      </div>

      {progress && (
        <div className="mt-3 space-y-2.5">
          <div className="h-1 overflow-hidden rounded-full bg-[var(--app-line)]">
            <motion.div
              className="h-full rounded-full bg-[var(--brand)]"
              initial={false}
              animate={{ width: `${Math.max(progress.progress * 100, 3)}%` }}
              transition={hard}
            />
          </div>
          <RequirementCounter items={progress.checklist} justFulfilled={progress.justFulfilled} pulseKey={progress.pulseKey} />
        </div>
      )}
    </div>
  )
}
