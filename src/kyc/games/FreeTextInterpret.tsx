import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { ThinkingIndicator } from '../../components/AiText'
import { wait } from '../../engine/simulatedAi'
import type { GameProps } from '../types'
import { calm } from './shared'

interface Interpretation {
  option: string
  keywords: string[]
}

/**
 * Fritext med AI-tolkning (simulerad). Kunden skriver, ÅKE föreslår en tolkning,
 * och kunden MÅSTE bekräfta eller ändra den. Svaret sparas först när kunden har bekräftat.
 * Originaltexten sparas som freeText bredvid tolkningen.
 */
export default function FreeTextInterpret({ question, value, onChange }: GameProps) {
  const s = question.settings as { placeholder?: string; interpretations: Interpretation[]; fallback: string }
  const [text, setText] = useState(value?.freeText ?? '')
  const [phase, setPhase] = useState<'skriv' | 'tolkar' | 'forslag' | 'andra' | 'klar'>(value ? 'klar' : 'skriv')
  const [interp, setInterp] = useState<string | null>(value?.answer[0] ?? null)
  const label = (id: string | null) => question.options.find((o) => o.id === id)?.label ?? ''

  async function interpret() {
    setPhase('tolkar')
    await wait(900)
    const lower = text.toLowerCase()
    const hit = s.interpretations.find((i) => i.keywords.some((k) => lower.includes(k)))
    setInterp(hit?.option ?? s.fallback)
    setPhase('forslag')
  }

  function confirm(id: string) {
    setInterp(id)
    setPhase('klar')
    onChange({ questionId: question.id, answer: [id], freeText: text, inputMethod: 'keyboard' })
  }

  return (
    <div className="flex h-full flex-col @3xl:max-w-[560px]">
      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          if (phase !== 'skriv') {
            setPhase('skriv')
            onChange(null)
          }
        }}
        placeholder={s.placeholder}
        rows={3}
        className="kyc-field w-full shrink-0 resize-none p-4 text-[16px] @3xl:text-[19px]"
      />

      <div className="mt-3 min-h-0 flex-1">
        <AnimatePresence mode="wait" initial={false}>
          {phase === 'skriv' && (
            <motion.button
              key="tolka"
              type="button"
              disabled={text.trim().length < 3}
              onClick={interpret}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-12 w-full rounded-full bg-[var(--sc-fg)] text-[16px] font-medium text-[var(--sc-bg)] disabled:opacity-30"
            >
              Klar
            </motion.button>
          )}
          {phase === 'tolkar' && (
            <motion.div key="tolkar" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pt-2">
              <ThinkingIndicator label="Ett ögonblick…" />
            </motion.div>
          )}
          {(phase === 'forslag' || phase === 'klar') && (
            <motion.div key="forslag" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={calm} className="rounded-[20px] bg-[var(--sc-fg)] p-4 text-[var(--sc-bg)]">
              <p className="text-[13px] opacity-70">Jag tolkar det som</p>
              <p className="mt-1 text-[20px] font-medium @3xl:text-[24px]">{label(interp)}</p>
              {phase === 'forslag' ? (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => confirm(interp!)} className="h-11 rounded-full bg-[var(--sc-bg)] text-[15px] font-medium text-[var(--sc-fg)]">
                    Stämmer
                  </button>
                  <button type="button" onClick={() => setPhase('andra')} className="h-11 rounded-full border-[1.5px] border-current text-[15px] font-medium">
                    Ändra
                  </button>
                </div>
              ) : (
                <p className="mt-2 text-[13px] opacity-70">Bekräftat av dig. Din text sparas bredvid tolkningen.</p>
              )}
            </motion.div>
          )}
          {phase === 'andra' && (
            <motion.div key="andra" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-1.5">
              <p className="text-[13px]">Välj det som stämmer bäst:</p>
              {question.options.map((o) => (
                <button key={o.id} type="button" onClick={() => confirm(o.id)} className="kyc-choice kyc-wrap block w-full !py-3 text-left !text-[15px]">
                  {o.label}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
