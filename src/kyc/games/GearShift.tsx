import { animate, AnimatePresence, motion, useMotionValue, useMotionValueEvent } from 'framer-motion'
import { useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import type { GameProps } from '../types'
import { calm, sfx } from './shared'

/**
 * Spak: en stång som svänger runt en led till vänster, med en kula i änden. Svaren ligger
 * längs en båge till höger; dra kulan till ett svar eller tryck på texten. Spaken knäpper
 * fast i skåran med ett litet studs. Den börjar parkerad ovanför första svaret, så inget är
 * förvalt. Alla svar ser likadana ut. Passar 2–4 svar. Valfritt: "Vad räknas?" (settings.help).
 */
const W = 340
const PIVOT_X = 34
const STICK = 128 // stångens längd
const LABEL_R = 168 // där texterna börjar
const KNOB = 25

const rad = (d: number) => (d * Math.PI) / 180

export default function GearShift({ question, value, onChange }: GameProps) {
  const opts = question.options
  const n = opts.length
  const help = question.settings.help as { label: string; text: string } | undefined
  // Vinklar: 0° pekar rakt åt höger, negativt uppåt
  const spread = Math.min(108, 40 * (n - 1))
  const angleAt = (i: number) => -spread / 2 + (n > 1 ? (i * spread) / (n - 1) : 0)
  const PARK = angleAt(0) - 34
  const MAX = angleAt(n - 1) + 8
  const H = Math.round(2 * (Math.max(STICK * Math.sin(rad(-PARK)), LABEL_R * Math.sin(rad(spread / 2))) + KNOB + 18))
  const PY = H / 2

  const initial = value ? opts.findIndex((o) => o.id === value.answer[0]) : -1
  const [chosen, setChosen] = useState<number | null>(initial >= 0 ? initial : null)
  const [showHelp, setShowHelp] = useState(false)
  const ang = useMotionValue(initial >= 0 ? angleAt(initial) : PARK)
  const [a, setA] = useState(ang.get())
  const [clunk, setClunk] = useState(0)
  useMotionValueEvent(ang, 'change', setA)
  const svgRef = useRef<SVGSVGElement>(null)
  const dragging = useRef(false)
  const last = useRef<number | null>(chosen)

  const nearest = (deg: number) => {
    let best = 0
    for (let i = 1; i < n; i++) if (Math.abs(angleAt(i) - deg) < Math.abs(angleAt(best) - deg)) best = i
    return best
  }
  const near = (deg: number) => {
    const i = nearest(deg)
    return Math.abs(angleAt(i) - deg) < 9 ? i : null
  }

  function settle(i: number, method: 'tap' | 'drag' | 'keyboard') {
    animate(ang, angleAt(i), { type: 'spring', stiffness: 600, damping: 15 })
    if (i !== chosen) sfx('on')
    setClunk((c) => c + 1)
    last.current = i
    setChosen(i)
    onChange({ questionId: question.id, answer: [opts[i].id], inputMethod: method })
  }

  /** Vinkeln från leden till fingret. */
  function angleFrom(e: RPointerEvent) {
    const svg = svgRef.current!
    const r = svg.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * W - PIVOT_X
    const y = ((e.clientY - r.top) / r.height) * H - PY
    return (Math.atan2(y, Math.max(8, x)) * 180) / Math.PI
  }
  function down(e: RPointerEvent) {
    try {
      ;(e.target as Element).setPointerCapture(e.pointerId)
    } catch {
      /* går bra utan */
    }
    ang.stop()
    dragging.current = true
  }
  function move(e: RPointerEvent) {
    if (!dragging.current) return
    const v = Math.max(PARK, Math.min(MAX, angleFrom(e)))
    ang.set(v)
    const i = near(v)
    if (i !== null && i !== last.current) sfx('tick')
    last.current = i
  }
  function up() {
    if (!dragging.current) return
    dragging.current = false
    const v = ang.get()
    if (chosen === null && v < angleAt(0) - 17) {
      animate(ang, PARK, { type: 'spring', stiffness: 500, damping: 20 })
      return
    }
    settle(nearest(v), 'drag')
  }
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') settle(Math.min(n - 1, (chosen ?? -1) + 1), 'keyboard')
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') settle(Math.max(0, (chosen ?? 1) - 1), 'keyboard')
  }

  const pt = (deg: number, r: number) => ({ x: PIVOT_X + Math.cos(rad(deg)) * r, y: PY + Math.sin(rad(deg)) * r })
  const knob = pt(a, STICK)
  const hover = near(a)
  // Skåran: en båge från parkering till sista svaret
  const g0 = pt(PARK, STICK)
  const g1 = pt(MAX, STICK)

  return (
    <div className="flex h-full flex-col">
      {help && (
        <div className="mb-1 shrink-0">
          <button type="button" onClick={() => setShowHelp((s) => !s)} className="text-[14px] font-medium underline underline-offset-4">
            {help.label} {showHelp ? '↑' : '→'}
          </button>
          <AnimatePresence initial={false}>
            {showHelp && (
              <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={calm} className="overflow-hidden">
                <span className="kyc-field mt-2 block p-3 text-[13px] leading-relaxed">{help.text}</span>
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      )}

      <div className="flex min-h-0 flex-1 items-center">
        <div className="relative w-full" style={{ aspectRatio: `${W} / ${H}`, maxHeight: '100%' }}>
          <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full touch-none select-none overflow-visible">
            {/* Skåran som kulan glider i */}
            <path
              d={`M ${g0.x} ${g0.y} A ${STICK} ${STICK} 0 0 1 ${g1.x} ${g1.y}`}
              fill="none"
              stroke="var(--sc-line)"
              strokeWidth={KNOB * 2 + 10}
              strokeLinecap="round"
              opacity={0.35}
            />
            <path d={`M ${g0.x} ${g0.y} A ${STICK} ${STICK} 0 0 1 ${g1.x} ${g1.y}`} fill="none" stroke="currentColor" strokeWidth={1.2} strokeDasharray="2 6" strokeLinecap="round" opacity={0.45} />
            {/* Hack för varje svar, och ett streck ut mot texten */}
            {opts.map((o, i) => {
              const s = pt(angleAt(i), STICK + KNOB + 8)
              const e = pt(angleAt(i), LABEL_R - 10)
              const on = chosen === i
              return (
                <g key={o.id}>
                  <line x1={s.x} y1={s.y} x2={e.x} y2={e.y} stroke="currentColor" strokeWidth={on ? 2.5 : 1.2} opacity={on ? 1 : 0.35} strokeLinecap="round" />
                  <circle cx={pt(angleAt(i), STICK).x} cy={pt(angleAt(i), STICK).y} r={4} fill="currentColor" opacity={0.4} />
                </g>
              )
            })}
            {/* Ringar som sprids när spaken knäpper fast */}
            <AnimatePresence>
              {clunk > 0 && chosen !== null && (
                <motion.circle
                  key={clunk}
                  cx={pt(angleAt(chosen), STICK).x}
                  cy={pt(angleAt(chosen), STICK).y}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  initial={{ r: KNOB, opacity: 0.8 }}
                  animate={{ r: KNOB * 2.4, opacity: 0 }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                />
              )}
            </AnimatePresence>

            {/* Stången */}
            <line x1={PIVOT_X} y1={PY} x2={knob.x} y2={knob.y} stroke="rgba(0,0,0,0.25)" strokeWidth={13} strokeLinecap="round" transform="translate(3 5)" />
            <line x1={PIVOT_X} y1={PY} x2={knob.x} y2={knob.y} stroke="currentColor" strokeWidth={11} strokeLinecap="round" />
            {/* Leden */}
            <circle cx={PIVOT_X} cy={PY} r={22} fill="currentColor" />
            <circle cx={PIVOT_X} cy={PY} r={13} fill="var(--sc-bg)" />
            <circle cx={PIVOT_X} cy={PY} r={5} fill="currentColor" />

            {/* Kulan: dra här */}
            <g
              role="slider"
              tabIndex={0}
              aria-label={question.title}
              aria-valuemin={0}
              aria-valuemax={n - 1}
              aria-valuenow={chosen ?? undefined}
              aria-valuetext={chosen === null ? 'Inget valt' : opts[chosen].label}
              onKeyDown={keys}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              className="cursor-grab outline-none active:cursor-grabbing"
            >
              <circle cx={knob.x} cy={knob.y} r={KNOB + 16} fill="transparent" />
              <circle cx={knob.x + 3} cy={knob.y + 5} r={KNOB} fill="rgba(0,0,0,0.3)" />
              <motion.g key={clunk} initial={{ scale: 1 }} animate={{ scale: clunk ? [1, 1.18, 0.94, 1] : 1 }} transition={{ duration: 0.35 }} style={{ originX: `${knob.x}px`, originY: `${knob.y}px` }}>
                <circle cx={knob.x} cy={knob.y} r={KNOB} fill="currentColor" />
                <circle cx={knob.x - KNOB * 0.32} cy={knob.y - KNOB * 0.36} r={KNOB * 0.32} fill="var(--sc-bg)" opacity={0.35} />
                <circle cx={knob.x - KNOB * 0.38} cy={knob.y - KNOB * 0.42} r={KNOB * 0.13} fill="var(--sc-bg)" opacity={0.7} />
              </motion.g>
            </g>
          </svg>

          {/* Texterna: tryck för att välja */}
          {opts.map((o, i) => {
            const on = chosen === i
            const p = pt(angleAt(i), LABEL_R)
            return (
              <button
                key={o.id}
                type="button"
                aria-pressed={on}
                onClick={() => settle(i, 'tap')}
                className="absolute -translate-y-1/2 py-2 pr-2 text-left"
                style={{ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%`, maxWidth: `${((W - p.x) / W) * 100}%` }}
              >
                <motion.span
                  animate={{ x: on ? 6 : 0, scale: on ? 1.06 : 1 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 18 }}
                  className={`block origin-left text-[20px] leading-tight tracking-[-0.025em] ${on ? 'font-bold' : hover === i ? 'font-semibold' : 'font-normal'}`}
                >
                  {o.label}
                </motion.span>
              </button>
            )
          })}

        </div>
      </div>
      <p className="h-5 shrink-0 text-center text-[13px] text-[var(--sc-tint)]">{chosen === null ? 'Dra kulan till ett svar, eller tryck på texten' : ''}</p>
    </div>
  )
}
