import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'

/** "ÅKE tänker…" – tre pulserande prickar. */
export function ThinkingIndicator({ label = 'ÅKE tänker…' }: { label?: string }) {
  return (
    <div className="inline-flex items-center gap-2 text-sm" role="status">
      {/* Prickarna får textfärgen från omgivningen (bankens färg i kundens app) */}
      <span className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="h-1.5 w-1.5 rounded-full bg-current"
            animate={{ opacity: [0.25, 1, 0.25], y: [0, -2, 0] }}
            transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
          />
        ))}
      </span>
      {label}
    </div>
  )
}

/** Text som skrivs ut tecken för tecken. */
export function Typewriter({
  text,
  speed = 18,
  onDone,
  className = '',
}: {
  text: string
  /** Millisekunder per tecken */
  speed?: number
  onDone?: () => void
  className?: string
}) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    setCount(0)
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      setCount(text.length)
      onDone?.()
      return
    }
    let i = 0
    const id = window.setInterval(() => {
      i += 1
      setCount(i)
      if (i >= text.length) {
        window.clearInterval(id)
        onDone?.()
      }
    }, speed)
    return () => window.clearInterval(id)
    // onDone avsiktligt utanför beroendena så att texten inte börjar om
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, speed])

  return (
    <span className={className}>
      {text.slice(0, count)}
      {count < text.length && <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-current" />}
    </span>
  )
}
