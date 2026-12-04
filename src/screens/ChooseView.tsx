import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowButton, RevealLine } from '../components/editorial'
import { hardEase } from '../styles/motion'

type ViewId = 'kund' | 'bank'

interface View {
  id: ViewId
  /** Rubriken på två rader: första fylld, andra outlinad (byter plats vid hover) */
  title: [string, string]
  panel: string
  /** Textfärg på gradienten: svart på orange–gul, vit på blå–lila */
  ink: 'black' | 'white'
  /** En kort rad om vyn */
  lead: string
  tag: string
}

const views: View[] = [
  { id: 'kund', title: ['Kundens', 'upplevelse'], panel: 'panel-kund', ink: 'black', tag: '01 — Kund', lead: 'Två minuter i bankens egen app. Spel i stället för formulär.' },
  { id: 'bank', title: ['Bankens', 'verktyg'], panel: 'panel-bank', ink: 'white', tag: '02 — Bank', lead: 'Varje slutsats har en källa. Människan fattar beslutet.' },
]

/**
 * Startskärmen: två färgpaneler, en per perspektiv. Inget mer än namn, en rad och en pil.
 * Den valda panelen växer till helskärm och blir nästa vy.
 */
export default function ChooseView() {
  const navigate = useNavigate()
  const [chosen, setChosen] = useState<ViewId | null>(null)

  return (
    <div className="ed relative z-0 flex h-screen flex-col overflow-hidden bg-black">
      {/* Smal topprad */}
      <header className="flex h-16 shrink-0 items-center justify-between px-7">
        <span className="display text-[28px] font-black leading-none">
          <RevealLine>ÅKE</RevealLine>
        </span>
        <span className="label hidden text-[11px] text-[var(--ed-muted)] md:block">
          <RevealLine delay={0.1}>Snabbare onboarding · Bevisbar efterlevnad</RevealLine>
        </span>
        <button
          type="button"
          onClick={() => navigate('/om')}
          className="label group/link inline-flex items-center gap-2 text-[12px] text-[var(--ed-muted)] hover:text-white"
        >
          Om ÅKE
          <span aria-hidden className="inline-block transition-transform duration-150 group-hover/link:translate-x-1">
            →
          </span>
        </button>
      </header>

      <div className="flex min-h-0 flex-1">
        {views.map((v, i) => (
          <Panel key={v.id} view={v} index={i} hidden={chosen === v.id} onSelect={() => setChosen(v.id)} />
        ))}
      </div>

      {/* Den valda panelen växer till helskärm och blir nästa vy */}
      <AnimatePresence>
        {chosen && (
          <motion.div
            layoutId={`panel-${chosen}`}
            transition={{ duration: 0.5, ease: hardEase }}
            onLayoutAnimationComplete={() => navigate(`/${chosen}`)}
            className={`${views.find((v) => v.id === chosen)!.panel} grain fixed inset-0 z-50`}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

function Panel({ view: v, index, hidden, onSelect }: { view: View; index: number; hidden: boolean; onSelect: () => void }) {
  const black = v.ink === 'black'
  const delay = 0.15 + index * 0.08

  return (
    <motion.button
      type="button"
      layoutId={`panel-${v.id}`}
      onClick={onSelect}
      aria-label={`${v.title.join(' ')}: ${v.lead}`}
      initial={{ clipPath: 'inset(100% 0 0 0)' }}
      animate={{ clipPath: 'inset(0% 0 0 0)' }}
      transition={{ duration: 0.6, ease: hardEase, delay }}
      className={`${v.panel} grain group relative flex min-h-0 min-w-0 flex-1 text-left transition-[filter] duration-200 hover:[filter:saturate(1.35)_contrast(1.08)] ${
        black ? 'text-black' : 'text-white'
      }`}
      style={{ visibility: hidden ? 'hidden' : 'visible' }}
    >
      <div className="relative z-[2] flex h-full w-full flex-col justify-between p-8">
        <div className="flex items-start justify-between gap-6">
          <div>
            <span className="label text-[12px]">{v.tag}</span>
            <p className="body-sm mt-3 max-w-[320px] text-[16px] leading-snug">{v.lead}</p>
          </div>
          <ArrowButton as="span" label={v.title.join(' ')} size={64} className="shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
        </div>

        {/* Jättestor rubrik. Första raden fylld, andra outlinad – de byter vid hover */}
        <div>
          <h2 className="display min-w-0 text-[clamp(52px,min(6.2vw,12vh),132px)] font-black">
            <span className={`block ${black ? 'group-hover:text-outline-black' : 'group-hover:text-outline-white'}`}>{v.title[0]}</span>
            <span className={`block ${black ? 'text-outline-black group-hover:text-black' : 'text-outline-white group-hover:text-white'}`}>
              {v.title[1]}
            </span>
          </h2>
        </div>
      </div>
    </motion.button>
  )
}
