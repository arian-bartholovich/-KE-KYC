import { motion } from 'framer-motion'
import { useState } from 'react'
import type { GameProps } from '../types'

/** Enkel tap: lika stora knappar i rutnät. Ett eller flera val beroende på frågan. */
export default function TapList({ question, value, onChange }: GameProps) {
  const multi = !!question.settings.multi
  const [picked, setPicked] = useState<string[]>(value?.answer ?? [])

  function tap(id: string) {
    const next = multi ? (picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]) : [id]
    setPicked(next)
    onChange(next.length ? { questionId: question.id, answer: next, inputMethod: 'tap' } : null)
  }

  return (
    <div className="grid auto-rows-fr grid-cols-2 gap-2 @3xl:max-w-[560px] @3xl:gap-3">
      {question.options.map((o) => (
        <motion.button key={o.id} type="button" aria-pressed={picked.includes(o.id)} whileTap={{ scale: 0.97 }} onClick={() => tap(o.id)} className="kyc-choice kyc-wrap min-h-[64px] @3xl:min-h-[84px]">
          {o.label}
        </motion.button>
      ))}
      
    </div>
  )
}
