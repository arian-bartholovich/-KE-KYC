import { motion } from 'framer-motion'
import { hardEase } from '../styles/motion'
import type { GameProps } from '../engine/types'

/**
 * Ja/Nej-kort: två lika stora rutor sida vid sida.
 * Medvetet samma färg och storlek på båda, så att inget svar ser "bättre" ut.
 */
export default function YesNo({ question, initialAnswer, onAnswer }: GameProps) {
  const options = question.options.length
    ? question.options
    : [
        { value: 'ja', label: 'Ja' },
        { value: 'nej', label: 'Nej' },
      ]

  return (
    <div className="grid grid-cols-2 gap-2.5">
      {options.map((opt, i) => {
        const selected = initialAnswer?.value === opt.value
        const [main, ...rest] = opt.label.split(',')
        return (
          <motion.button
            key={opt.value}
            type="button"
            aria-pressed={selected}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: hardEase, delay: i * 0.05 }}
            whileTap={{ scale: 0.985 }}
            onClick={() => onAnswer({ questionId: question.id, value: opt.value, label: opt.label })}
            className="app-option !flex-col !items-start !justify-end aspect-[5/4] !p-4"
          >
            <span className="text-[28px] font-semibold leading-none tracking-[-0.02em]">{main}</span>
            {rest.length > 0 && <span className="app-muted text-xs font-normal">{rest.join(',').trim()}</span>}
          </motion.button>
        )
      })}
    </div>
  )
}
