import { motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { hardEase } from '../styles/motion'
import type { GameProps } from '../engine/types'

/**
 * Standardkort: klickbara svarsrader i bankens utseende (klassen app-option).
 * Det här är också reservspelet som visas om en fråga har ett gameType som inte finns i registret.
 */
export default function StandardCards({ question, initialAnswer, onAnswer }: GameProps) {
  return (
    <div className="flex flex-col gap-2.5">
      {question.options.map((opt, i) => {
        const selected = initialAnswer?.value === opt.value
        return (
          <motion.button
            key={opt.value}
            type="button"
            aria-pressed={selected}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: hardEase, delay: i * 0.035 }}
            whileTap={{ scale: 0.985 }}
            onClick={() => onAnswer({ questionId: question.id, value: opt.value, label: opt.label })}
            className="app-option"
          >
            <span>
              {opt.label}
              {opt.hint && <span className="app-muted mt-0.5 block text-xs font-normal">{opt.hint}</span>}
            </span>
            {selected && <Check size={18} strokeWidth={1.75} className="text-[var(--brand)]" />}
          </motion.button>
        )
      })}
    </div>
  )
}
