import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { hardEase } from '../styles/motion'
import type { GameProps } from '../engine/types'

interface SliderSettings {
  min?: number
  max?: number
  step?: number
  unit?: string
  initial?: number
  /** Text under siffran, t.ex. "kronor per månad" */
  caption?: string
}

export function formatAmount(value: number, unit = '') {
  const n = new Intl.NumberFormat('sv-SE').format(value)
  return unit ? `${n} ${unit}` : n
}

/** Reglage med stor siffra. Siffran byts med en kort glidning när värdet ändras. */
export default function Slider({ question, initialAnswer, onAnswer }: GameProps) {
  const s = question.settings as SliderSettings
  const min = s.min ?? 0
  const max = s.max ?? 100
  const step = s.step ?? 1
  const unit = s.unit ?? ''
  const [value, setValue] = useState<number>(
    typeof initialAnswer?.value === 'number' ? initialAnswer.value : (s.initial ?? min),
  )
  const pct = ((value - min) / (max - min)) * 100
  const atMax = value >= max

  return (
    <div className="flex flex-col">
      <div className="app-card flex h-32 flex-col items-start justify-center px-5">
        <div className="relative h-[52px] overflow-hidden">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={value}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -20, opacity: 0 }}
              transition={{ duration: 0.18, ease: hardEase }}
              className="text-[44px] font-semibold leading-[52px] tabular-nums tracking-[-0.03em]"
            >
              {formatAmount(value)}
              {atMax ? '+' : ''}
            </motion.div>
          </AnimatePresence>
        </div>
        {(s.caption ?? unit) && <span className="app-muted text-sm">{s.caption ?? unit}</span>}
      </div>

      <input
        type="range"
        aria-label={question.title}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => setValue(Number(e.target.value))}
        className="app-range mt-6"
        style={{ ['--pct' as string]: `${pct}%` }}
      />
      <div className="app-muted mt-2 flex justify-between text-xs">
        <span>{formatAmount(min, unit)}</span>
        <span>{formatAmount(max, unit)}+</span>
      </div>

      <button
        type="button"
        className="app-button mt-6"
        onClick={() =>
          onAnswer({
            questionId: question.id,
            value,
            label: `${atMax ? 'Över ' : ''}${formatAmount(value, unit)}`,
          })
        }
      >
        Fortsätt
      </button>
    </div>
  )
}
