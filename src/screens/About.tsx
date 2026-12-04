import { motion } from 'framer-motion'
import {
  ArrowLeft,
  Gauge,
  Layers,
  Lightbulb,
  Scissors,
  ShieldCheck,
  Smartphone,
  Building2,
  Sparkles,
  UserCheck,
  ListChecks,
  Scale,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import GlassCard from '../components/GlassCard'
import Logo from '../components/Logo'
import { rules } from '../engine/data'
import type { RuleLayer } from '../engine/types'
import { pressable, spring } from '../styles/motion'

/** Uppgiften → så svarar ÅKE (tabellen i masterpromptens avsnitt 2, som kort). */
const answers: Array<{ ask: string; ake: string; icon: typeof Gauge }> = [
  {
    ask: 'Snabbare, underbyggt beslut i konkret scenario',
    ake: 'Handläggaren beslutar om en ny kund med en färdig bedömning där varje slutsats har källa.',
    icon: Gauge,
  },
  {
    ask: 'Regelkomplexitet → insikter',
    ake: 'Varje skäl är en konkret rekommendation med lagstöd, inte en lagsammanfattning.',
    icon: Lightbulb,
  },
  {
    ask: 'Koppla ihop regellager',
    ake: 'Varje fråga är kopplad till EU-regler, svensk lag, FI:s föreskrifter, GDPR eller bankpolicy.',
    icon: Layers,
  },
  {
    ask: 'Förenkling',
    ake: 'Skiljer lagkrav från bankpolicy och visar vad som inte behövde frågas, och varför (GDPR uppgiftsminimering).',
    icon: Scissors,
  },
  {
    ask: 'Trygga beslut',
    ake: 'En grön juridisk checklista och källor visar när det är säkert att säga ja.',
    icon: ShieldCheck,
  },
  {
    ask: 'Säkerhet och ansvar',
    ake: 'Människan beslutar. Rättvisetest och full logg med lagstöd.',
    icon: UserCheck,
  },
]

const layers: Array<{ layer: RuleLayer; color: string }> = [
  { layer: 'EU-regler', color: '#7c7cff' },
  { layer: 'Svensk lag', color: '#c98bff' },
  { layer: 'FI:s föreskrifter', color: '#3fc3ff' },
  { layer: 'GDPR', color: '#5be0a8' },
  { layer: 'Bankpolicy', color: '#ffb65c' },
]

const fadeUp = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: spring,
}

export default function About() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen">
      {/* Glas-toolbar */}
      <div className="sticky top-0 z-20 px-8 pt-5">
        <div className="glass mx-auto flex max-w-5xl items-center justify-between rounded-full px-3 py-2">
          <motion.button
            type="button"
            {...pressable}
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium text-muted hover:text-text"
          >
            <ArrowLeft size={16} strokeWidth={1.5} />
            Tillbaka till Välj vy
          </motion.button>
          <div className="pr-3">
            <Logo size="sm" />
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-8 pb-28">
        {/* Hjälte */}
        <motion.section initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={spring} className="pt-20">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent">AI Safety Fixathon · Track 3</p>
          <h1 className="mt-4 text-[64px] font-bold leading-[0.98]" style={{ letterSpacing: '-0.04em' }}>
            Europe at Full Speed.
            <br />
            <span className="text-gradient">Accelerating Decision-Making.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-xl text-muted">
            ÅKE gör kundkännedom enligt penningtvättsreglerna snabbare för kunden och tryggare för banken, med en källa för
            varje slutsats.
          </p>
        </motion.section>

        {/* Problemet */}
        <motion.section {...fadeUp} className="mt-24">
          <SectionLabel>Problemet</SectionLabel>
          <div className="mt-6 grid grid-cols-5 gap-6">
            <div className="col-span-3">
              <h2 className="text-4xl font-bold leading-tight">Reglerna kommer i lager. Nästan ingen ser helheten.</h2>
              <p className="mt-5 text-lg text-muted">
                EU-regler, nationella lagar, myndigheters vägledning och interna policyer är var för sig rimliga. Tillsammans
                bildar de ett landskap som kostar tid och bromsar beslut. En ny bankkund möts av ett långt formulär, och
                handläggaren får leta källor själv.
              </p>
            </div>
            <GlassCard className="col-span-2 p-6">
              <p className="text-sm font-medium text-muted">Regellagren i ÅKE</p>
              <div className="mt-4 space-y-2.5">
                {layers.map(({ layer, color }, i) => {
                  const count = rules.filter((r) => r.layer === layer).length
                  return (
                    <motion.div
                      key={layer}
                      initial={{ opacity: 0, x: 24 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ ...spring, delay: i * 0.06 }}
                      className="glass-pill flex items-center justify-between px-4 py-2.5"
                      style={{ marginLeft: i * 10, background: `color-mix(in srgb, ${color} 14%, transparent)` }}
                    >
                      <span className="flex items-center gap-2 text-sm font-medium">
                        <span className="h-2 w-2 rounded-full" style={{ background: color }} />
                        {layer}
                      </span>
                      <span className="text-xs text-muted">{count} regler</span>
                    </motion.div>
                  )
                })}
              </div>
            </GlassCard>
          </div>
        </motion.section>

        {/* Idén */}
        <motion.section {...fadeUp} className="mt-24">
          <SectionLabel>Idén</SectionLabel>
          <p className="mt-6 max-w-4xl text-3xl font-bold leading-tight">
            ÅKE är B2B-infrastruktur: kunden möter sin egen bank, banken får ÅKE:s analysverktyg.
          </p>
          <div className="mt-6 grid grid-cols-2 gap-6">
            <IdeaCard icon={<Smartphone size={20} strokeWidth={1.5} />} title="Kunden">
              Ett kort, spelifierat frågeflöde i bankens egen app, vitmärkt. Det anpassar sig efter svaren, och varje fråga förklarar varför banken frågar.
            </IdeaCard>
            <IdeaCard icon={<Building2 size={20} strokeWidth={1.5} />} title="Banken">
              En färdig riskbedömning där varje slutsats har en tydlig källa, som en juridisk AI som alltid anger källa.
            </IdeaCard>
            <IdeaCard icon={<Scale size={20} strokeWidth={1.5} />} title="AI:n beslutar aldrig">
              Den analyserar och rekommenderar. Handläggaren godkänner, begär mer information eller eskalerar.
            </IdeaCard>
            <IdeaCard icon={<ListChecks size={20} strokeWidth={1.5} />} title="Checklistan är vanlig kod">
              Flödet kan inte avslutas förrän alla obligatoriska lagkrav är uppfyllda. Ingen AI kan hoppa över ett krav.
            </IdeaCard>
          </div>
        </motion.section>

        {/* Så svarar ÅKE */}
        <motion.section {...fadeUp} className="mt-24">
          <SectionLabel>Så svarar ÅKE på uppgiften</SectionLabel>
          <div className="mt-6 grid grid-cols-3 gap-5">
            {answers.map(({ ask, ake, icon: Icon }, i) => (
              <motion.div
                key={ask}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ ...spring, delay: (i % 3) * 0.06 }}
                whileHover={{ y: -4 }}
              >
                <GlassCard sheen className="h-full p-6">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-full text-white" style={{ background: 'var(--accent-gradient)' }}>
                      <Icon size={18} strokeWidth={1.5} />
                    </span>
                    <span className="text-xs font-semibold uppercase tracking-[0.12em] text-faint">Uppgiften ber om</span>
                  </div>
                  <h3 className="mt-4 text-xl font-semibold leading-snug">{ask}</h3>
                  <div className="my-4 h-px bg-white/10" />
                  <p className="text-[15px] leading-relaxed text-muted">
                    <span className="font-semibold text-text">ÅKE: </span>
                    {ake}
                  </p>
                </GlassCard>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Avslutning */}
        <motion.section {...fadeUp} className="mt-28 text-center">
          <Sparkles size={28} strokeWidth={1.5} className="mx-auto text-accent" />
          <p className="mx-auto mt-6 max-w-4xl text-6xl font-bold leading-[1.02]" style={{ letterSpacing: '-0.04em' }}>
            AI:n gör förarbetet – <span className="text-gradient">människan fattar beslutet.</span>
          </p>
          <motion.button
            type="button"
            {...pressable}
            onClick={() => navigate('/')}
            className="mt-12 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_30px_-8px_rgba(124,124,255,0.7)]"
            style={{ background: 'var(--accent-gradient)' }}
          >
            Prova ÅKE
          </motion.button>
        </motion.section>
      </main>
    </div>
  )
}

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm font-semibold uppercase tracking-[0.18em] text-muted">{children}</span>
      <span className="h-px flex-1 bg-white/10" />
    </div>
  )
}

function IdeaCard({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <GlassCard sheen className="p-7">
      <div className="glass-pill grid h-11 w-11 place-items-center text-accent">{icon}</div>
      <h3 className="mt-5 text-2xl font-semibold">{title}</h3>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">{children}</p>
    </GlassCard>
  )
}
