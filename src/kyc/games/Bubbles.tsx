import { motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { useState } from 'react'
import type { GameProps } from '../types'
import { inkOn, sfx, useArcadeColors, useRandoms } from './shared'

/**
 * Bubblor: alternativen svävar som färgglada bubblor i samma storlek. Tryck för att välja
 * (en eller flera). Den valda blåses upp lite och får en svart kant. Ingen bubbla är större
 * eller tydligare än någon annan innan kunden valt.
 */
export default function Bubbles({ question, value, onChange, scene }: GameProps) {
  const multi = !!question.settings.multi
  const opts = question.options
  const [picked, setPicked] = useState<string[]>(value?.answer ?? [])
  const colors = useArcadeColors(
    opts.map((o) => o.id),
    scene.color,
    question.id,
  )
  const rnd = useRandoms(opts.length * 2, question.id)
  const size = opts.length <= 3 ? 136 : opts.length <= 4 ? 124 : opts.length <= 6 ? 102 : 92

  function tap(id: string) {
    const on = !picked.includes(id)
    const next = multi ? (on ? [...picked, id] : picked.filter((x) => x !== id)) : [id]
    setPicked(next)
    sfx(on || !multi ? 'on' : 'off')
    onChange(next.length ? { questionId: question.id, answer: next, inputMethod: 'tap' } : null)
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-1 flex-wrap content-center justify-center gap-x-2 gap-y-1 py-2">
        {opts.map((o, i) => {
          const on = picked.includes(o.id)
          const c = colors[o.id]
          return (
            // Yttre lagret guppar, det inre reagerar på tryck
            <motion.div
              key={o.id}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1, y: [0, -7, 0] }}
              transition={{
                scale: { type: 'spring', stiffness: 380, damping: 16, delay: i * 0.06 },
                opacity: { duration: 0.2, delay: i * 0.06 },
                y: { duration: 2.4 + rnd[i] * 1.4, repeat: Infinity, ease: 'easeInOut', delay: rnd[i + opts.length] * 1.5 },
              }}
              style={{ marginTop: i % 2 ? size * 0.2 : 0 }}
            >
              <motion.button
                type="button"
                aria-pressed={on}
                onClick={() => tap(o.id)}
                whileTap={{ scale: 0.88 }}
                animate={{ scale: on ? 1.08 : 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 14 }}
                className="relative grid place-items-center rounded-full border-[2px] p-3 text-center"
                style={{
                  width: size,
                  height: size,
                  background: c,
                  color: inkOn(c),
                  borderColor: on ? '#000' : 'transparent',
                  boxShadow: on ? '3px 5px 0 #000' : 'inset -8px -10px 0 rgba(0,0,0,0.12), inset 8px 8px 0 rgba(255,255,255,0.25)',
                }}
              >
                <span className="text-[15px] font-bold leading-tight tracking-[-0.02em]">{o.label}</span>
                {on && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute -right-0.5 -top-0.5 grid h-8 w-8 place-items-center rounded-full border-2 border-black bg-white text-black"
                  >
                    <Check size={16} strokeWidth={3} />
                  </motion.span>
                )}
              </motion.button>
            </motion.div>
          )
        })}
      </div>
      <p className="shrink-0 pt-1 text-center text-[13px] text-[var(--sc-tint)]">{multi ? 'Tryck på alla som stämmer' : 'Tryck på den som stämmer'}</p>
    </div>
  )
}
