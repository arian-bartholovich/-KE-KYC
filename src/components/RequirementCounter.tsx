import { AnimatePresence, motion } from 'framer-motion'
import { Check } from 'lucide-react'
import type { ChecklistItem } from '../engine/flow'

/**
 * "Krav uppfyllda 3/6" med prickar i bankens färg. När ett krav uppfylls flyger en bock in i sin prick.
 * Räknaren styrs helt av motorn – spelen kan inte påverka den.
 */
export default function RequirementCounter({
  items,
  justFulfilled,
  /** Ändras vid varje svar så att animationen startar om */
  pulseKey,
}: {
  items: ChecklistItem[]
  justFulfilled: string[]
  pulseKey: number
}) {
  const fulfilled = items.filter((i) => i.fulfilled).length
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="app-muted shrink-0 whitespace-nowrap text-xs">
        Krav uppfyllda{' '}
        <motion.span key={fulfilled} initial={{ scale: 1.4 }} animate={{ scale: 1 }} transition={{ duration: 0.25 }} className="inline-block font-semibold text-[var(--app-ink)]">
          {fulfilled}/{items.length}
        </motion.span>
      </span>
      <div className="flex flex-wrap justify-end gap-1" role="list" aria-label="Lagkrav">
        {items.map(({ requirement, fulfilled: done }) => {
          const fresh = justFulfilled.includes(requirement.id)
          return (
            <div key={requirement.id} role="listitem" title={`${requirement.label}${done ? ' – uppfyllt' : ''}`} className="relative grid h-4 w-4 place-items-center">
              <motion.span
                className="absolute inset-0 rounded-full"
                animate={{ backgroundColor: done ? 'var(--brand)' : 'var(--app-line)', scale: fresh ? [1, 1.3, 1] : 1 }}
                transition={{ duration: 0.35, delay: fresh ? 0.3 : 0 }}
              />
              {done && !fresh && <Check size={10} strokeWidth={3} className="relative text-[var(--brand-ink)]" />}
              <AnimatePresence>
                {fresh && (
                  <motion.span
                    key={`${requirement.id}-${pulseKey}`}
                    className="absolute grid h-4 w-4 place-items-center"
                    initial={{ x: -60, y: 160, scale: 2, opacity: 0 }}
                    animate={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                    transition={{ duration: 0.45, ease: [0.2, 0.8, 0.1, 1] }}
                  >
                    <Check size={10} strokeWidth={3} className="text-[var(--brand-ink)]" />
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          )
        })}
      </div>
    </div>
  )
}
