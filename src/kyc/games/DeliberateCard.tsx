import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import type { GameProps } from '../types'
import { calm } from './shared'

/**
 * DeliberateCard: lugnt och eftertänksamt. Kunden trycker på ett (eller flera) kort.
 * Inget att hålla in: ett tryck räcker, och svaret kan ändras tills kunden går vidare.
 * Alla kort ser likadana ut, så att inget svar är "lättare" att ge.
 * Valfritt: en "Vad räknas?"-förklaring (settings.help).
 */
export default function DeliberateCard({ question, value, onChange }: GameProps) {
  const multi = !!question.settings.multi
  const compact = !!question.settings.compact
  const help = question.settings.help as { label: string; text: string } | undefined
  const [picked, setPicked] = useState<string[]>(value?.answer ?? [])
  const [showHelp, setShowHelp] = useState(false)

  function pick(id: string) {
    const next = multi ? (picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]) : [id]
    setPicked(next)
    onChange(next.length ? { questionId: question.id, answer: next, inputMethod: 'tap' } : null)
  }

  return (
    <div className="flex h-full flex-col @3xl:max-w-[560px]">
      {help && (
        <div className="mb-2 shrink-0">
          <button type="button" onClick={() => setShowHelp((s) => !s)} className="text-[14px] font-medium underline underline-offset-4">
            {help.label} {showHelp ? '↑' : '→'}
          </button>
          <AnimatePresence initial={false}>
            {showHelp && (
              <motion.p
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={calm}
                className="overflow-hidden"
              >
                <span className="kyc-field mt-2 block p-3 text-[13px] leading-relaxed @3xl:text-[15px]">{help.text}</span>
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      )}

      <div className={`min-h-0 flex-1 overflow-y-auto [scrollbar-width:none] ${compact ? 'space-y-1.5' : 'space-y-2.5'}`}>
        {question.options.map((o) => {
          const on = picked.includes(o.id)
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              onClick={() => pick(o.id)}
              className={`kyc-choice kyc-wrap flex w-full items-center justify-between text-left ${compact ? '!min-h-[42px] !py-2 !text-[14.5px] @3xl:!text-[17px]' : 'min-h-[58px] @3xl:min-h-[72px]'}`}
            >
              {o.label}
              <span className={`ml-3 grid h-5 w-5 shrink-0 place-items-center rounded-full border-[1.5px] ${on ? 'border-[var(--sc-bg)]' : 'border-[var(--sc-line)]'}`}>
                {on && <span className="h-2 w-2 rounded-full bg-[var(--sc-bg)]" />}
              </span>
            </button>
          )
        })}
      </div>

    </div>
  )
}
