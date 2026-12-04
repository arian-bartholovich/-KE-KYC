import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import type { GameProps } from '../types'

/**
 * Cirkelrutnät (som en kalender). Kunden trycker på ungefär de dagar pengar brukar komma in.
 * VIKTIGT: bara intervallet sparas (t.ex. "3–5"), aldrig vilka dagar. Dagarna finns bara på skärmen.
 * Tryckalternativ: intervallknapparna under rutnätet.
 */
export default function DayGrid({ question, value, onChange }: GameProps) {
  const ranges = question.settings.ranges as Array<[number, number]>
  const unit = (question.settings.unit as string) ?? ''
  const [days, setDays] = useState<number[]>([])
  const [picked, setPicked] = useState<string | null>(value?.answer[0] ?? null)

  const rangeFor = (count: number) => {
    const i = ranges.findIndex(([a, b]) => count >= a && count <= b)
    return i >= 0 ? question.options[i].id : null
  }

  function toggleDay(d: number) {
    const next = days.includes(d) ? days.filter((x) => x !== d) : [...days, d]
    setDays(next)
    const id = rangeFor(next.length)
    setPicked(id)
    onChange(id ? { questionId: question.id, answer: [id], inputMethod: 'tap' } : null)
  }

  function pickRange(id: string) {
    setDays([])
    setPicked(id)
    onChange({ questionId: question.id, answer: [id], inputMethod: 'tap' })
  }

  const label = days.length ? String(days.length) : picked ? question.options.find((o) => o.id === picked)!.label : '0'

  return (
    <div className="flex h-full flex-col">
      <div className="grid w-full max-w-[290px] grid-cols-7 gap-1 @3xl:max-w-[520px] @3xl:gap-2">
        {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => {
          const on = days.includes(d)
          return (
            <motion.button
              key={d}
              type="button"
              aria-pressed={on}
              aria-label={`Dag ${d}`}
              onClick={() => toggleDay(d)}
              whileTap={{ scale: 0.9 }}
              className={`grid aspect-square place-items-center rounded-full text-[12px] transition-colors @3xl:text-[15px] ${on ? 'bg-[var(--sc-fg)] text-[var(--sc-bg)]' : 'kyc-tint border-[1.5px] border-[var(--sc-line)]'}`}
            >
              {d}
            </motion.button>
          )
        })}
      </div>

      <div className="mt-2 flex gap-1 @3xl:mt-4 @3xl:max-w-[520px] @3xl:gap-2">
        {question.options.map((o) => (
          <button key={o.id} type="button" aria-pressed={picked === o.id} onClick={() => pickRange(o.id)} className="kyc-chip flex-1 !px-1.5 !py-1.5">
            {o.short ?? o.label}
          </button>
        ))}
      </div>

      {/* Resultatet i stora siffror */}
      <div className="mt-2 flex items-baseline gap-2 @3xl:mt-6">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={label} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -16, opacity: 0 }} className="kyc-figure !text-[30px] @3xl:!text-[64px]">
            {label}
          </motion.span>
        </AnimatePresence>
        <span className="text-[15px]">{unit}</span>
      </div>
    </div>
  )
}
