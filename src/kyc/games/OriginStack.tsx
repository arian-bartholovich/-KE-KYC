import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import type { GameProps } from '../types'
import { bounce, calm, useRandomColors } from './shared'

/**
 * OriginStack: tryck på ett alternativ så staplas ett block. Tryck igen (eller på blocket) för att ta bort.
 * Alla block är lika stora. Inga procent, ingen ordning som betyder något.
 */
export default function OriginStack({ question, value, onChange, scene }: GameProps) {
  const [stack, setStack] = useState<string[]>(value?.answer ?? [])
  const colors = useRandomColors(
    question.options.map((o) => o.id),
    question.id,
  )

  function toggle(id: string) {
    const next = stack.includes(id) ? stack.filter((x) => x !== id) : [...stack, id]
    setStack(next)
    onChange(next.length ? { questionId: question.id, answer: next, inputMethod: 'tap' } : null)
  }

  return (
    <div className="flex h-full flex-col @3xl:max-w-[560px]">
      {/* Stapeln */}
      <div className="flex min-h-0 flex-1 flex-col-reverse items-center gap-1.5 overflow-hidden pb-2">
        <AnimatePresence>
          {stack.map((id, i) => (
            <motion.button
              key={id}
              layout
              type="button"
              onClick={() => toggle(id)}
              initial={{ y: -200, opacity: 0, rotate: i % 2 ? 4 : -4 }}
              animate={{ y: 0, opacity: 1, rotate: 0 }}
              exit={{ x: 120, opacity: 0 }}
              transition={scene.bouncy ? bounce : calm}
              className="h-11 w-[70%] shrink-0 rounded-[12px] text-[16px] font-medium text-black"
              style={{ background: colors[id] }}
            >
              {question.options.find((o) => o.id === id)?.label}
            </motion.button>
          ))}
        </AnimatePresence>
        {!stack.length && <p className="text-[15px] opacity-70">Tryck nedan för att stapla.</p>}
      </div>
      <div className="h-[3px] w-full shrink-0 rounded-full bg-current opacity-80" />
      <div className="mt-3 grid shrink-0 auto-rows-fr grid-cols-2 gap-2">
        {question.options.map((o) => (
          <button key={o.id} type="button" aria-pressed={stack.includes(o.id)} onClick={() => toggle(o.id)} className="kyc-chip !rounded-[22px] !py-3">
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}
