import { motion } from 'framer-motion'
import { useState } from 'react'
import type { GameProps } from '../types'

/** Ett enkelt kort med frågan och två lika stora knappar. Inget förval. */
export default function YesNo({ question, value, onChange }: GameProps) {
  const [picked, setPicked] = useState<string | null>(value?.answer[0] ?? null)
  return (
    <div className="border-t-[1.5px] border-[var(--sc-line)] pt-3 @3xl:pt-5">
      <p className="text-[17px] font-medium leading-snug tracking-[-0.01em] @3xl:text-[22px]">{question.title}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {question.options.map((o) => (
          <motion.button
            key={o.id}
            type="button"
            aria-pressed={picked === o.id}
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              setPicked(o.id)
              onChange({ questionId: question.id, answer: [o.id], inputMethod: 'tap' })
            }}
            className="kyc-choice"
          >
            {o.label}
          </motion.button>
        ))}
      </div>
    </div>
  )
}
