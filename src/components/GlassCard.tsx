import { motion, useMotionTemplate, useMotionValue } from 'framer-motion'
import type { HTMLMotionProps } from 'framer-motion'
import type { MouseEvent, ReactNode } from 'react'

interface Props extends HTMLMotionProps<'div'> {
  children: ReactNode
  /** Starkare frostning för paneler och ark */
  strong?: boolean
  /** Subtil glans som följer muspekaren (för stora kort) */
  sheen?: boolean
}

/** Grundkortet i liquid glass. Alla kort och paneler bygger på det här. */
export default function GlassCard({ children, strong, sheen, className = '', onMouseMove, ...rest }: Props) {
  const mx = useMotionValue(-400)
  const my = useMotionValue(-400)
  const glow = useMotionTemplate`radial-gradient(420px circle at ${mx}px ${my}px, rgba(255,255,255,0.12), transparent 60%)`

  function handleMove(e: MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    mx.set(e.clientX - rect.left)
    my.set(e.clientY - rect.top)
    onMouseMove?.(e)
  }

  return (
    <motion.div
      className={`${strong ? 'glass-strong' : 'glass'} overflow-hidden ${className}`}
      onMouseMove={sheen ? handleMove : onMouseMove}
      onMouseLeave={sheen ? () => { mx.set(-400); my.set(-400) } : undefined}
      {...rest}
    >
      {sheen && <motion.div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: glow }} />}
      <div className="relative">{children}</div>
    </motion.div>
  )
}
