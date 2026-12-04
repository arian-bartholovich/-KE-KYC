import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { brand } from '../components/BrandApp'
import DesktopFrame from '../components/DesktopFrame'
import { RevealLine, Rule } from '../components/editorial'
import PhoneFrame from '../components/PhoneFrame'
import KycApp, { darkPhases, type KycPhase } from '../kyc/KycApp'
import { dopamine, useDopamine, type Dopamine } from '../kyc/casino'
import { hardEase } from '../styles/motion'

type Device = 'telefon' | 'dator'

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * Kundens upplevelse. Bankens egen app (vitmärkt, här "Exempelbanken") visas i en telefon
 * eller i ett webbläsarfönster. Ramen till vänster är ÅKE:s demoram och syns aldrig för en riktig kund.
 */
export default function CustomerView() {
  const navigate = useNavigate()
  const device = 'telefon' as Device
  const [progress, setProgress] = useState({ scene: 0, scenes: 4, answered: 0 })
  const [phase, setPhase] = useState<KycPhase>('kund')
  const runKey = 0

  // Statusraden i telefonen: vit när skärmen har ljus text
  const [lightInk, setLightInk] = useState(true)
  const app = <KycApp key={runKey} onProgress={setProgress} onPhase={setPhase} onInk={setLightInk} />
  const darkPhase = darkPhases.includes(phase) || lightInk

  return (
    <div className="ed fixed inset-0 flex overflow-hidden bg-black">
      {/* ---------- Vänster: ÅKE:s demoram (smal och lugn) ---------- */}
      <div className="flex w-[clamp(280px,24vw,360px)] shrink-0 flex-col px-7 py-6">
        <button type="button" onClick={() => navigate('/')} className="label group/link inline-flex items-center gap-2 self-start text-[12px] text-[var(--ed-muted)] hover:text-white">
          <span aria-hidden className="transition-transform duration-150 group-hover/link:-translate-x-1">
            ←
          </span>
          Välj perspektiv
        </button>

        <div className="mt-auto">
          <span className="label inline-flex items-center gap-2 text-[11px] text-[var(--ed-muted)]">
            <span aria-hidden className="inline-block h-1.5 w-1.5 bg-white" />
            Demo — kund
          </span>
          <h1 className="display mt-3 text-[clamp(34px,3vw,48px)] font-black leading-[0.92]">
            <RevealLine>Kundens</RevealLine>
            <RevealLine delay={0.06} className="text-outline-white">
              upplevelse
            </RevealLine>
          </h1>
          <p className="body-sm mt-4 max-w-[260px] text-[13px] text-[var(--ed-muted)]">
            {brand.name}s app, med ÅKE vitmärkt inuti.
          </p>
          <DopamineSwitch />
        </div>

        {/* Förlopp: ett streck per scen, och antal svar */}
        <div className="mt-auto">
          {phase === 'done' ? (
            <button type="button" onClick={() => navigate('/bank?kund=1060')} className="group/cta block text-left">
              <span className="label text-[11px] text-[var(--ed-muted)]">Klart</span>
              <span className="display mt-1 block text-[clamp(26px,2.4vw,36px)] font-black leading-none">
                Se vad banken ser <span className="inline-block transition-transform group-hover/cta:translate-x-1">→</span>
              </span>
            </button>
          ) : (
            <>
              <div className="flex gap-1">
                {Array.from({ length: progress.scenes }, (_, i) => (
                  <span key={i} className={`h-[3px] flex-1 transition-colors duration-500 ${i < progress.scene ? 'bg-white' : 'bg-white/15'}`} />
                ))}
              </div>
              <div className="label mt-3 flex justify-between text-[11px] text-[var(--ed-muted)]">
                <span>{progress.scene ? `Scen ${progress.scene} av ${progress.scenes}` : 'Inte startad'}</span>
                <span className="tabular-nums">{pad(progress.answered)} svar</span>
              </div>
            </>
          )}
        </div>
      </div>

      <Rule vertical delay={0.1} />

      {/* ---------- Höger: bankens app ---------- */}
      <div className="panel-kund grain relative flex min-w-0 flex-1">
        <div className="relative z-[2] flex flex-1 items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.div key={device} className="flex h-full w-full items-center justify-center" exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: hardEase }}>
              {device === 'telefon' ? <PhoneFrame dark={darkPhase}>{app}</PhoneFrame> : <DesktopFrame>{app}</DesktopFrame>}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}

/** Switch i demon: hög dopamin (casino) eller normal (som innan casinofieringen). Sparas i webbläsaren. */
function DopamineSwitch() {
  const mode = useDopamine()
  const opts: { id: Dopamine; label: string }[] = [
    { id: 'hog', label: 'Hög' },
    { id: 'normal', label: 'Normal' },
  ]
  // Ren textväxel: aktivt läge vitt med ett tunt streck under som glider mellan lägena
  return (
    <div className="mt-7 flex items-baseline gap-5">
      <span className="label text-[11px] text-[var(--ed-muted)]">Dopamin</span>
      <div role="radiogroup" aria-label="Dopaminnivå" className="flex gap-4">
        {opts.map((o) => {
          const on = mode === o.id
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => dopamine.set(o.id)}
              className={`label relative pb-1.5 text-[11px] transition-colors duration-200 ${on ? 'text-white' : 'text-white/35 hover:text-white/70'}`}
            >
              {o.label}
              {on && <motion.span layoutId="dopamin-line" className="absolute inset-x-0 bottom-0 h-px bg-white" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
            </button>
          )
        })}
      </div>
    </div>
  )
}
