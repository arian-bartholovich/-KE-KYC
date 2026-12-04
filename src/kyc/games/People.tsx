import { motion } from 'framer-motion'
import { Baby, Ban, User } from 'lucide-react'
import { useState } from 'react'
import type { GameProps } from '../types'
import { ARCADE, inkOn, sfx } from './shared'

/**
 * Hushållet: en rad figurer, en per alternativ. Tryck på en figur så fylls alla fram till den,
 * som en mätare. "Inga" visas som en tom ring först i raden.
 * Två sådana frågor (vuxna och barn) ligger på samma skärm, så hushållet tar ett par tryck.
 * settings.figure: "adult" eller "child". settings.label: rubriken för raden.
 */
export default function People({ question, value, onChange }: GameProps) {
  const opts = question.options
  const child = question.settings.figure === 'child'
  const label = (question.settings.label as string) ?? question.title
  const color = child ? ARCADE[4] : ARCADE[0]
  const initial = value ? opts.findIndex((o) => o.id === value.answer[0]) : -1
  const [idx, setIdx] = useState(initial)
  const Icon = child ? Baby : User

  function pick(i: number) {
    setIdx(i)
    sfx(i === idx ? 'tick' : 'on')
    onChange({ questionId: question.id, answer: [opts[i].id], inputMethod: 'tap' })
  }

  return (
    <div className="border-t-[1.5px] border-[var(--sc-line)] pt-3">
      <div className="flex items-baseline justify-between">
        <p className="text-[17px] font-medium tracking-[-0.01em]">{label}</p>
        <motion.p key={idx} initial={{ scale: 1.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-[28px] font-semibold leading-none tracking-[-0.04em]">
          {idx >= 0 ? opts[idx].label : '–'}
        </motion.p>
      </div>
      <div className="mt-3 flex items-end gap-2" role="radiogroup" aria-label={label}>
        {opts.map((o, i) => {
          const none = o.id === '0'
          const filled = idx >= 0 && i <= idx && !(none && idx > 0)
          const on = i === idx
          const plus = /\+$/.test(o.id)
          return (
            <motion.button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={o.label}
              onClick={() => pick(i)}
              whileTap={{ scale: 0.85 }}
              animate={{ y: on ? -6 : 0 }}
              transition={{ type: 'spring', stiffness: 520, damping: 15 }}
              className="relative grid h-[68px] flex-1 place-items-center rounded-[20px] border-[1.5px]"
              style={{
                background: filled ? color : 'transparent',
                color: filled ? inkOn(color) : undefined,
                borderColor: filled ? '#000' : 'var(--sc-line)',
                boxShadow: on ? '3px 4px 0 #000' : 'none',
              }}
            >
              {none ? <Ban size={26} strokeWidth={1.8} /> : <Icon size={child ? 26 : 30} strokeWidth={1.9} />}
              {plus && <span className="absolute right-1.5 top-1 text-[14px] font-black">+</span>}
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}
