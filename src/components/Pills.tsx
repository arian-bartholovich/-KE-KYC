import { motion } from 'framer-motion'
import { BookOpen } from 'lucide-react'
import type { ReactNode } from 'react'
import { pressable } from '../styles/motion'
import type { RiskLevel, Rule } from '../engine/types'

const riskColor: Record<RiskLevel, string> = {
  Låg: 'var(--green)',
  Medel: 'var(--orange)',
  Hög: 'var(--red)',
}

/** Liten glaspiller med färgad ton. */
export function TintPill({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span
      className="glass-pill inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2.5 py-1 text-xs font-medium"
      style={{ color, background: `color-mix(in srgb, ${color} 16%, transparent)`, borderColor: `color-mix(in srgb, ${color} 40%, transparent)` }}
    >
      {children}
    </span>
  )
}

export function RiskBadge({ risk }: { risk: RiskLevel }) {
  return (
    <TintPill color={riskColor[risk]}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: riskColor[risk] }} />
      {risk} risk
    </TintPill>
  )
}

/** Källa-chip: visar regelns korta namn. Klickbar om onClick finns. */
export function SourceChip({ rule, onClick }: { rule: Rule; onClick?: (rule: Rule) => void }) {
  const color = rule.type === 'Bankpolicy' ? 'var(--orange)' : 'var(--accent)'
  const content = (
    <TintPill color={color}>
      <BookOpen size={12} strokeWidth={1.5} />
      {rule.chip}
    </TintPill>
  )
  if (!onClick) return content
  return (
    <motion.button type="button" {...pressable} onClick={() => onClick(rule)} className="rounded-full">
      {content}
    </motion.button>
  )
}

/** Glaspillerknapp. variant="primary" får mjuk gradient. */
export function PillButton({
  children,
  onClick,
  variant = 'glass',
  className = '',
  disabled,
}: {
  children: ReactNode
  onClick?: () => void
  variant?: 'glass' | 'primary'
  className?: string
  disabled?: boolean
}) {
  const primary = variant === 'primary'
  return (
    <motion.button
      type="button"
      {...pressable}
      disabled={disabled}
      onClick={onClick}
      className={`${primary ? 'rounded-full text-white shadow-[0_10px_30px_-8px_rgba(124,124,255,0.7)]' : 'glass-pill'} inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold disabled:opacity-40 ${className}`}
      style={primary ? { background: 'var(--accent-gradient)' } : undefined}
    >
      {children}
    </motion.button>
  )
}
