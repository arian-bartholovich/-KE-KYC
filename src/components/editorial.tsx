/**
 * Byggstenar för editorial-stilen: maskad text som glider in rad för rad,
 * linjer som ritas ut och den runda pilknappen (den enda knapp-ikonen).
 */
import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { hard, hardEase } from '../styles/motion'

/** En textrad som glider upp ur en mask. Lägg flera efter varandra med ökande `delay`. */
export function RevealLine({
  children,
  delay = 0,
  className = '',
  style,
}: {
  children: ReactNode
  delay?: number
  className?: string
  style?: CSSProperties
}) {
  return (
    // Luft upptill så att ringen på Å (och accenter) inte klipps av masken.
    // Med line-height 0.9 sticker ringen upp ca 0.3em ovanför raden; negativ marginal behåller layouten.
    <span className="block overflow-hidden pt-[0.32em] -mt-[0.32em]">
      <motion.span
        className={`block ${className}`}
        style={style}
        initial={{ y: '105%' }}
        animate={{ y: '0%' }}
        transition={{ duration: 0.55, ease: hardEase, delay }}
      >
        {children}
      </motion.span>
    </span>
  )
}

/** Tunn linje (1px) som ritas ut från vänster, eller uppifrån om `vertical`. */
export function Rule({
  vertical,
  delay = 0,
  className = '',
}: {
  vertical?: boolean
  delay?: number
  className?: string
}) {
  return (
    <motion.span
      aria-hidden
      className={`block bg-[var(--ed-rule)] ${vertical ? 'w-px self-stretch' : 'h-px w-full'} ${className}`}
      style={{ transformOrigin: vertical ? 'top' : 'left' }}
      initial={vertical ? { scaleY: 0 } : { scaleX: 0 }}
      animate={vertical ? { scaleY: 1 } : { scaleX: 1 }}
      transition={{ duration: 0.7, ease: hardEase, delay }}
    />
  )
}

/** Den runda pilknappen: svart cirkel med vit pil. */
export function ArrowButton({
  onClick,
  label,
  size = 56,
  as = 'button',
  className = '',
}: {
  onClick?: () => void
  label: string
  size?: number
  /** 'span' när knappen ligger inuti en annan klickbar yta */
  as?: 'button' | 'span'
  className?: string
}) {
  const content = <ArrowRight size={size * 0.4} strokeWidth={1.5} />
  const cls = `inline-grid shrink-0 place-items-center rounded-full bg-black text-white ${className}`
  const style = { width: size, height: size }
  if (as === 'span') {
    return (
      <span aria-hidden className={cls} style={style}>
        {content}
      </span>
    )
  }
  return (
    <motion.button type="button" aria-label={label} onClick={onClick} whileTap={{ scale: 0.94 }} transition={hard} className={cls} style={style}>
      {content}
    </motion.button>
  )
}
