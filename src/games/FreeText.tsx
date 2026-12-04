import { AnimatePresence, motion } from 'framer-motion'
import { Pencil, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { ThinkingIndicator, Typewriter } from '../components/AiText'
import { interpretFreeText, type InterpretationRule } from '../engine/simulatedAi'
import { hardEase } from '../styles/motion'
import type { GameProps } from '../engine/types'

interface FreeTextSettings {
  placeholder?: string
  allowEmpty?: boolean
  emptyLabel?: string
  interpretations?: InterpretationRule[]
  fallbackLabel?: string
}

type Phase = 'skriver' | 'tanker' | 'tolkat'

const fade = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
  transition: { duration: 0.25, ease: hardEase },
}

/**
 * Fritext med AI-tolkning. Kunden skriver fritt, en tolkning föreslås
 * och kunden bekräftar ("Stämmer") eller ändrar. Kunden har alltid sista ordet.
 * Vitmärkt: ÅKE nämns inte här – kunden möter sin egen bank.
 */
export default function FreeText({ question, initialAnswer, onAnswer }: GameProps) {
  const s = question.settings as FreeTextSettings
  const [text, setText] = useState(typeof initialAnswer?.meta?.text === 'string' ? initialAnswer.meta.text : '')
  const [phase, setPhase] = useState<Phase>('skriver')
  const [interpretation, setInterpretation] = useState('')
  const [typed, setTyped] = useState(false)

  async function interpret() {
    setPhase('tanker')
    setTyped(false)
    const label = await interpretFreeText(text, s.interpretations ?? [], s.fallbackLabel ?? 'Övrigt')
    setInterpretation(label)
    setPhase('tolkat')
  }

  return (
    <div className="flex flex-col">
      <AnimatePresence mode="wait" initial={false}>
        {phase === 'skriver' && (
          <motion.div key="skriv" {...fade}>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={s.placeholder ?? 'Skriv med egna ord…'}
              rows={4}
              className="app-input"
            />
            <button type="button" className="app-button mt-3" disabled={!text.trim()} onClick={interpret}>
              Fortsätt
            </button>
            {s.allowEmpty && (
              <button
                type="button"
                className="app-button-secondary mt-2"
                onClick={() => onAnswer({ questionId: question.id, value: '', label: s.emptyLabel ?? 'Inget att ange', meta: { text: '' } })}
              >
                {s.emptyLabel ?? 'Inget att ange'}
              </button>
            )}
          </motion.div>
        )}

        {phase === 'tanker' && (
          <motion.div key="tank" {...fade} className="app-card p-4">
            <p className="app-muted text-sm italic">"{text}"</p>
            <div className="mt-3 text-[var(--brand)]">
              <ThinkingIndicator label="Ett ögonblick…" />
            </div>
          </motion.div>
        )}

        {phase === 'tolkat' && (
          <motion.div key="tolk" {...fade}>
            <div className="app-card p-4">
              <p className="app-muted text-sm italic">"{text}"</p>
              <div className="my-3 h-px bg-[var(--app-line)]" />
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-[6px] bg-[var(--brand-soft)] text-[var(--brand)]">
                  <Sparkles size={13} strokeWidth={1.75} />
                </span>
                <p className="text-[15px] leading-snug">
                  <Typewriter text="Jag tolkar det som: " onDone={() => setTyped(true)} />
                  {typed && <span className="font-semibold text-[var(--brand)]">{interpretation}</span>}
                </p>
              </div>
            </div>
            {typed && (
              <motion.div {...fade} className="mt-3 grid grid-cols-2 gap-2">
                <button type="button" className="app-button-secondary" onClick={() => setPhase('skriver')}>
                  <Pencil size={15} strokeWidth={1.75} />
                  Ändra
                </button>
                <button
                  type="button"
                  className="app-button"
                  onClick={() => onAnswer({ questionId: question.id, value: text, label: interpretation, meta: { text, interpretation } })}
                >
                  Stämmer
                </button>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
