import { AnimatePresence, motion } from 'framer-motion'
import { ArrowDown, ArrowUp, Globe2 } from 'lucide-react'
import { useState } from 'react'
import { countryName } from '../countries'
import type { GameProps } from '../types'

/**
 * FlowLanes: åt vilket håll går pengarna? Du överst, utlandet underst, två körfält emellan.
 * Tryck på körfältet ut (du skickar) och/eller in (du tar emot). Båda tända = "Både och".
 * Mynt rullar i de tända körfälten. Ett eller två tryck, klart.
 * Förväntar alternativen skicka / ta-emot / bada (se f2-direction i questions.json).
 * Valfritt: settings.countriesFrom visar länderna kunden valt längst ner.
 */

type Lane = 'ut' | 'in'
const LANE_COLOR: Record<Lane, string> = { ut: '#F5FF00', in: '#00E05A' }

function toLanes(id?: string): Lane[] {
  if (id === 'skicka') return ['ut']
  if (id === 'ta-emot') return ['in']
  if (id === 'bada') return ['ut', 'in']
  return []
}
function toId(l: Lane[]): string | null {
  if (l.length === 2) return 'bada'
  if (l[0] === 'ut') return 'skicka'
  if (l[0] === 'in') return 'ta-emot'
  return null
}

let audio: AudioContext | null = null
function coinSound(on: boolean) {
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume()
    const t = audio.currentTime
    const notes = on ? [988, 1319] : [660, 440]
    notes.forEach((f, i) => {
      const o = audio!.createOscillator()
      const g = audio!.createGain()
      o.type = 'square'
      o.frequency.value = f
      g.gain.setValueAtTime(0.05, t + i * 0.07)
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.07 + 0.09)
      o.connect(g).connect(audio!.destination)
      o.start(t + i * 0.07)
      o.stop(t + i * 0.07 + 0.1)
    })
  } catch {
    /* ljud är en bonus */
  }
}

export default function FlowLanes({ question, value, onChange }: GameProps) {
  const [lanes, setLanes] = useState<Lane[]>(toLanes(value?.answer[0]))
  const countries = ((question.settings.countries as string[] | undefined) ?? []).map((c) => countryName(c))
  const label = (id: string) => question.options.find((o) => o.id === id)?.label ?? id
  const id = toId(lanes)

  function flip(l: Lane) {
    const on = !lanes.includes(l)
    const next = on ? ([...lanes, l].sort().reverse() as Lane[]) : lanes.filter((x) => x !== l)
    setLanes(next)
    coinSound(on)
    navigator.vibrate?.(on ? 10 : 4)
    const nid = toId(next)
    onChange(nid ? { questionId: question.id, answer: [nid], inputMethod: 'tap' } : null)
  }

  const there = countries.length ? (countries.length > 2 ? `${countries.slice(0, 2).join(', ')} +${countries.length - 2}` : countries.join(', ')) : 'Utlandet'

  return (
    <div className="flex h-full min-h-[320px] flex-col items-center">
      {/* Du */}
      <Node filled label="Du" />

      {/* Körfälten */}
      <div className="my-2 grid min-h-0 w-full max-w-[320px] flex-1 grid-cols-2 gap-4">
        <LaneButton lane="ut" on={lanes.includes('ut')} onClick={() => flip('ut')} title="Skickar" hint="ut" />
        <LaneButton lane="in" on={lanes.includes('in')} onClick={() => flip('in')} title="Tar emot" hint="in" />
      </div>

      {/* Utlandet */}
      <Node label={there} globe />

      {/* Svaret i ord */}
      <div className="mt-3 h-7 text-center">
        <AnimatePresence mode="wait">
          <motion.p
            key={id ?? 'inget'}
            initial={{ y: 8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -8, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className={id ? 'text-[20px] font-semibold tracking-[-0.02em]' : 'text-[14px] text-[var(--sc-tint)]'}
          >
            {id ? label(id) : 'Tryck på ett eller båda körfälten'}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  )
}

function Node({ label, filled, globe }: { label: string; filled?: boolean; globe?: boolean }) {
  return (
    <div
      className={`flex h-14 shrink-0 items-center gap-2 rounded-full border-[1.5px] px-6 text-[17px] font-semibold tracking-[-0.02em] ${
        filled ? 'border-[var(--sc-fg)] bg-[var(--sc-fg)] text-[var(--sc-bg)]' : 'border-[var(--sc-line)]'
      }`}
    >
      {globe && <Globe2 size={20} strokeWidth={1.8} />}
      <span className="max-w-[230px] truncate">{label}</span>
    </div>
  )
}

function LaneButton({ lane, on, onClick, title, hint }: { lane: Lane; on: boolean; onClick: () => void; title: string; hint: string }) {
  const color = LANE_COLOR[lane]
  const down = lane === 'ut'
  const Arrow = down ? ArrowDown : ArrowUp
  return (
    <motion.button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      whileTap={{ scale: 0.95 }}
      animate={{ y: on ? -2 : 0 }}
      className={`relative flex flex-col items-center justify-between overflow-hidden rounded-[30px] border-[1.5px] py-4 transition-colors ${
        on ? 'border-black text-black shadow-[3px_4px_0_#000]' : 'border-[var(--sc-line)]'
      }`}
      style={{ background: on ? color : 'transparent' }}
    >
      <span className="relative z-10 text-[13px] font-semibold uppercase tracking-[0.14em] opacity-70">{hint}</span>

      {/* Mynt som rullar i körfältet */}
      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-10 bottom-16">
        {on &&
          [0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="absolute left-1/2 grid h-7 w-7 -translate-x-1/2 place-items-center rounded-full border-[1.5px] border-black bg-white text-[10px] font-black text-black"
              initial={{ top: down ? '0%' : '100%', opacity: 0, rotateY: 0 }}
              animate={{ top: down ? ['0%', '100%'] : ['100%', '0%'], opacity: [0, 1, 1, 0], rotateY: [0, 360] }}
              transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.5, ease: 'linear' }}
            >
              kr
            </motion.span>
          ))}
        {!on && (
          <span className="absolute inset-0 grid place-items-center">
            <span className="h-full w-0 border-l-[1.5px] border-dashed border-[var(--sc-line)]" />
          </span>
        )}
      </span>

      <span className="relative z-10 flex flex-col items-center gap-1">
        <span className={`grid h-10 w-10 place-items-center rounded-full ${on ? 'bg-black text-white' : 'border-[1.5px] border-[var(--sc-line)]'}`}>
          <Arrow size={20} strokeWidth={2.4} />
        </span>
        <span className="text-[17px] font-semibold tracking-[-0.02em]">{title}</span>
      </span>
    </motion.button>
  )
}
