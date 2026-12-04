import { motion } from 'framer-motion'
import {
  Armchair,
  Briefcase,
  Building2,
  CalendarClock,
  Check,
  CircleHelp,
  Clock,
  GraduationCap,
  Hammer,
  Heart,
  History,
  Home,
  KeyRound,
  Plane,
  PiggyBank,
  Play,
  Search,
  Store,
  User,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import type { GameProps } from '../types'
import { inkOn, sfx, useArcadeColors } from './shared'

/** Ikoner som kan anges i questions.json (settings.icons: { alternativ-id: "Namn" }). */
const ICONS: Record<string, LucideIcon> = {
  Armchair,
  Briefcase,
  Building2,
  CalendarClock,
  CircleHelp,
  Clock,
  GraduationCap,
  Hammer,
  Heart,
  History,
  Home,
  KeyRound,
  Plane,
  PiggyBank,
  Play,
  Search,
  Store,
  User,
  Users,
}

/**
 * Ikonbrickor: varje alternativ är en bricka med en stor ikon. Ett tryck vänder brickan
 * till färgsidan (vald). Alla brickor ser likadana ut innan något är valt.
 * En eller flera val beroende på frågan.
 */
export default function IconTiles({ question, value, onChange, scene }: GameProps) {
  const multi = !!question.settings.multi
  const icons = (question.settings.icons as Record<string, string> | undefined) ?? {}
  const opts = question.options
  const [picked, setPicked] = useState<string[]>(value?.answer ?? [])
  const colors = useArcadeColors(
    opts.map((o) => o.id),
    scene.color,
    question.id,
  )
  // Få alternativ: breda rader. Fler: rutnät med två kolumner.
  const wide = opts.length <= 3
  const cols = wide ? 1 : 2
  const tall = opts.length <= 4

  function tap(id: string) {
    const on = !picked.includes(id)
    const next = multi ? (on ? [...picked, id] : picked.filter((x) => x !== id)) : [id]
    setPicked(next)
    sfx(on || !multi ? 'on' : 'off')
    onChange(next.length ? { questionId: question.id, answer: next, inputMethod: 'tap' } : null)
  }

  return (
    <div className="grid content-start gap-2.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, perspective: 900 }}>
      {opts.map((o, i) => {
        const on = picked.includes(o.id)
        const Icon = ICONS[icons[o.id]] ?? CircleHelp
        const c = colors[o.id]
        return (
          <motion.button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => tap(o.id)}
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1, rotateY: on ? 360 : 0 }}
            transition={{ y: { type: 'spring', stiffness: 400, damping: 24, delay: i * 0.04 }, opacity: { delay: i * 0.04 }, rotateY: { duration: 0.45, ease: [0.3, 0.7, 0.2, 1] } }}
            whileTap={{ scale: 0.94 }}
            className={`relative flex w-full rounded-[24px] border-[1.5px] p-3.5 text-left ${wide ? 'min-h-[92px] flex-row items-center gap-4 px-5' : `flex-col items-start justify-between ${tall ? 'min-h-[128px]' : 'min-h-[96px]'}`}`}
            style={{
              background: on ? c : 'transparent',
              color: on ? inkOn(c) : undefined,
              borderColor: on ? '#000' : 'var(--sc-line)',
              boxShadow: on ? '3px 4px 0 #000' : 'none',
            }}
          >
            <Icon size={wide ? 36 : tall ? 34 : 28} strokeWidth={1.7} className="shrink-0" />
            <span className={`font-semibold leading-tight tracking-[-0.015em] ${wide ? 'text-[19px]' : 'mt-2 text-[15px]'}`}>{o.label}</span>
            {on && (
              <span className="absolute right-3 top-3 grid h-6 w-6 place-items-center rounded-full bg-black text-white">
                <Check size={14} strokeWidth={3} />
              </span>
            )}
          </motion.button>
        )
      })}
    </div>
  )
}
