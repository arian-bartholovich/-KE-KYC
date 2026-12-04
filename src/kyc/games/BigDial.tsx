import { animate, useMotionValue, useMotionValueEvent } from 'framer-motion'
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import type { GameProps } from '../types'

/**
 * Dial: kunden drar ett minimalt reglage. Tre varianter, så att det inte blir repetitivt
 * (väljs med settings.variant i questions.json):
 *  - "arc":   karusell på en båge (som referensen). Alternativen glider längs bågen, mitten är valt.
 *  - "gauge": halvcirkel som en mätare. Dra handtaget längs bågen; värdet står i mitten.
 *  - "ruler": linjal som glider under en fast markering.
 *  - "spin":  rund knapp med solstrålar som snurras med fingret; alternativen sitter runt om.
 * Gemensamt: startar utan val, klickar när ett alternativ passeras, snäpper till närmaste
 * när kunden släpper, och varje alternativ går också att trycka på direkt. Piltangenter fungerar.
 */

// ---------- Ljud: kort, torrt klick (Web Audio, inga filer) ----------
let audio: AudioContext | null = null
function click(strong: boolean) {
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume()
    const len = Math.floor(audio.sampleRate * (strong ? 0.016 : 0.007))
    const buf = audio.createBuffer(1, len, audio.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3
    const src = audio.createBufferSource()
    src.buffer = buf
    const filter = audio.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = strong ? 2400 : 4200
    const gain = audio.createGain()
    gain.gain.value = strong ? 0.5 : 0.16
    src.connect(filter).connect(gain).connect(audio.destination)
    src.start()
  } catch {
    /* ljud är en bonus */
  }
  if (strong) navigator.vibrate?.(5)
}

/** Läget före första alternativet: inget valt. */
const EMPTY = -0.8

export default function BigDial({ question, value, onChange, scene }: GameProps) {
  const opts = question.options
  const n = opts.length
  const variant = (question.settings.variant as 'arc' | 'gauge' | 'ruler' | 'spin') ?? 'arc'
  const initial = value ? opts.findIndex((o) => o.id === value.answer[0]) : -1
  // Kontinuerlig position: 0 = första alternativet, n-1 = sista
  const pos = useMotionValue(initial >= 0 ? initial : EMPTY)
  const [p, setP] = useState(pos.get())
  const [chosen, setChosen] = useState<number | null>(initial >= 0 ? initial : null)
  const lastIdx = useRef<number | null>(initial >= 0 ? initial : null)
  const lastMinor = useRef(Math.round(pos.get() * 4))
  const dragRef = useRef<{ x: number; y: number; pos: number; ang?: number } | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  const near = (v: number) => {
    const i = Math.round(v)
    return i >= 0 && i < n && Math.abs(v - i) < 0.42 ? i : null
  }

  // Klick när ett alternativ passeras, svagare klick på mellanstrecken
  useMotionValueEvent(pos, 'change', (v) => {
    setP(v)
    const i = near(v)
    if (i !== lastIdx.current) {
      lastIdx.current = i
      if (i !== null) click(true)
    } else {
      const m = Math.round(v * 4)
      if (m !== lastMinor.current && v > -0.3) click(false)
      lastMinor.current = m
    }
  })
  useEffect(() => () => pos.stop(), [pos])

  function settle(target: number, method: 'tap' | 'drag' | 'keyboard') {
    animate(pos, target, { type: 'spring', stiffness: 360, damping: scene.bouncy ? 18 : 32 })
    const i = target < 0 ? null : target
    setChosen(i)
    onChange(i === null ? null : { questionId: question.id, answer: [opts[i].id], inputMethod: method })
  }

  function release(moved: boolean) {
    const v = pos.get()
    // Ett riktigt drag räknas som "swipe" (appen går då vidare själv), ett kort tryck gör det inte
    settle(v < -0.4 ? EMPTY : Math.max(0, Math.min(n - 1, Math.round(v))), moved ? 'drag' : 'tap')
  }

  const clamp = (v: number) => {
    // Mjukt motstånd förbi ändarna
    if (v > n - 1) return n - 1 + (v - (n - 1)) * 0.3
    if (v < EMPTY) return EMPTY + (v - EMPTY) * 0.3
    return v
  }

  // Dra: vågrätt för båge och linjal, längs bågen för mätaren
  function onDown(e: RPointerEvent) {
    ;(e.target as Element).setPointerCapture?.(e.pointerId)
    pos.stop()
    dragRef.current = { x: e.clientX, y: e.clientY, pos: pos.get() }
    if (variant === 'gauge') onMove(e)
    if (variant === 'spin') dragRef.current.ang = spinAngle(e)
  }
  // Snurra: vinkeln från knappens mitt (viewBox 360 × 360, mitt i 180, 180)
  function spinAngle(e: RPointerEvent) {
    const r = svgRef.current!.getBoundingClientRect()
    const x = e.clientX - (r.left + r.width / 2)
    const y = e.clientY - (r.top + r.height / 2)
    return (Math.atan2(x, -y) * 180) / Math.PI
  }
  function onMove(e: RPointerEvent) {
    const d = dragRef.current
    if (!d) return
    if (variant === 'spin') {
      // Varv räknas fritt: skillnaden sedan förra rörelsen, så det går att snurra var som helst på knappen
      const a = spinAngle(e)
      let delta = a - (d.ang ?? a)
      if (delta > 180) delta -= 360
      if (delta < -180) delta += 360
      d.ang = a
      pos.set(clamp(pos.get() + delta / SPIN_STEP))
    } else if (variant === 'gauge') {
      const r = svgRef.current!.getBoundingClientRect()
      const sx = 340 / r.width
      const x = (e.clientX - r.left) * sx - 170
      const y = (e.clientY - r.top) * sx - 210
      const ang = (Math.atan2(x, -y) * 180) / Math.PI // -90 (vänster) … 90 (höger)
      pos.set(clamp(((Math.max(-100, Math.min(100, ang)) + 90) / 180) * (n - 1)))
    } else {
      // Linjalen glider under en fast markering (dra vänster = högre).
      // Bågen följer handtaget på mätaren: dra höger = högre, dra vänster = lägre.
      const dx = e.clientX - d.x
      pos.set(clamp(variant === 'ruler' ? d.pos - dx / 74 : d.pos + dx / 100))
    }
  }
  function onUp(e: RPointerEvent) {
    const d = dragRef.current
    if (!d) return
    dragRef.current = null
    release(Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12)
  }

  const keys = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') settle(Math.min(n - 1, (chosen ?? -1) + 1), 'keyboard')
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') settle(Math.max(0, (chosen ?? 1) - 1), 'keyboard')
  }

  const current = near(p)
  const caption = (question.settings.caption as string) ?? ''
  const big = current === null ? (p < -0.4 ? (variant === 'spin' ? 'Snurra' : 'Dra') : '') : (opts[current].short ?? opts[current].label)
  const common = {
    ref: svgRef,
    role: 'slider',
    tabIndex: 0,
    'aria-label': question.title,
    'aria-valuemin': 0,
    'aria-valuemax': n - 1,
    'aria-valuenow': chosen ?? undefined,
    'aria-valuetext': chosen === null ? 'Inget valt' : opts[chosen].label,
    onKeyDown: keys,
    onPointerDown: onDown,
    onPointerMove: onMove,
    onPointerUp: onUp,
    onPointerCancel: onUp,
    className: 'block w-full touch-none select-none',
  } as const

  return (
    <div className="flex h-full flex-col items-center justify-center">
      {variant === 'arc' && <ArcDial {...{ common, opts, p, current, settle, big, caption }} />}
      {variant === 'gauge' && <GaugeDial {...{ common, opts, p, current, settle, big, caption }} />}
      {variant === 'ruler' && <RulerDial {...{ common, opts, p, current, settle, big, caption }} />}
      {variant === 'spin' && <SpinDial {...{ common, opts, p, current, settle, big, caption }} />}
    </div>
  )
}

interface VariantProps {
  common: Record<string, unknown>
  opts: GameProps['question']['options']
  p: number
  current: number | null
  settle: (i: number, m: 'tap') => void
  big: string
  caption: string
}

const rad = (d: number) => (d * Math.PI) / 180

/** Grader att snurra per alternativ i "spin". */
const SPIN_STEP = 62

/**
 * Snurr: en rund knapp med solstrålar som roterar med fingret, som ett kassaskåpslås.
 * Alternativen sitter runt knappen; en markering på knappen pekar på det valda.
 * Värdet står stort mitt i knappen.
 */
function SpinDial({ common, opts, p, current, settle, big, caption }: VariantProps) {
  const n = opts.length
  const C = 180
  const SPAN = 280 // grader som alternativen sprids över
  const angleOf = (v: number) => -SPAN / 2 + (SPAN * v) / (n - 1)
  const at = (a: number, r: number) => ({ x: C + Math.sin(rad(a)) * r, y: C - Math.cos(rad(a)) * r })
  const show = p > -0.4
  // Knappen roterar med läget; i tomläget lutar den lite åt vänster
  const rot = show ? angleOf(p) : angleOf(0) + (p - 0) * 40
  return (
    <svg viewBox="0 0 360 360" {...common} style={{ maxHeight: '100%' }}>
      {/* Alternativen runt om */}
      {opts.map((o, i) => {
        const a = angleOf(i)
        const { x, y } = at(a, 160)
        const on = current === i
        return (
          <g key={o.id} onClick={() => settle(i, 'tap')} className="cursor-pointer">
            <circle cx={x} cy={y} r={20} fill="transparent" />
            <text x={x} y={y} dy="0.35em" textAnchor="middle" fontSize={on ? 17 : 14} fontWeight={on ? 700 : 500} fill="currentColor" opacity={on ? 1 : 0.6}>
              {o.short ?? o.label}
            </text>
          </g>
        )
      })}
      {/* Skala: streck som fylls fram till knappens markering */}
      {Array.from({ length: 57 }, (_, k) => {
        const a = -SPAN / 2 + (SPAN * k) / 56
        const o = at(a, 136)
        const i2 = at(a, k % 4 === 0 ? 124 : 129)
        return <line key={k} x1={o.x} y1={o.y} x2={i2.x} y2={i2.y} stroke="currentColor" strokeWidth={k % 4 === 0 ? 2 : 1.2} strokeLinecap="round" opacity={show && a <= rot + 0.5 ? 0.95 : 0.28} />
      })}
      {/* Knappen: solstrålar och en markering, roterar */}
      <g transform={`rotate(${rot} ${C} ${C})`}>
        <circle cx={C} cy={C} r={110} fill="none" stroke="var(--sc-line)" strokeWidth={1.5} />
        {Array.from({ length: 60 }, (_, k) => {
          const a = k * 6
          const o = at(a, 104)
          const i2 = at(a, k % 5 === 0 ? 76 : 88)
          return <line key={k} x1={o.x} y1={o.y} x2={i2.x} y2={i2.y} stroke="currentColor" strokeWidth={k % 5 === 0 ? 1.6 : 0.9} opacity={k % 5 === 0 ? 0.55 : 0.28} />
        })}
        <circle cx={C} cy={C - 92} r={9} fill="currentColor" />
      </g>
      {/* Mitten: värdet */}
      <circle cx={C} cy={C} r={66} fill="currentColor" opacity={current === null ? 0.08 : 1} />
      <text x={C} y={C} dy={caption && current !== null ? '0.05em' : '0.35em'} textAnchor="middle" fontSize={big.length > 5 ? 26 : 34} fontWeight={600} fill={current === null ? 'currentColor' : 'var(--sc-bg)'} style={{ letterSpacing: '-0.04em' }}>
        {big || ' '}
      </text>
      {current !== null && caption && (
        <text x={C} y={C + 24} textAnchor="middle" fontSize={12} fill="var(--sc-bg)" opacity={0.8}>
          {caption}
        </text>
      )}
    </svg>
  )
}

/**
 * Karusell på en båge, som referensen. Valt värde i jättestor text överst.
 * Brickorna (ca 72 px) glider längs en båge i nedre halvan; den mittersta växer till ca 110 px
 * med fet etikett. Minst tre syns samtidigt. Under: en prickad båge med handtag som visar läget.
 */
function ArcDial({ common, opts, p, current, settle, big, caption }: VariantProps) {
  const n = opts.length
  // viewBox-enheter ≈ px i telefonen
  const W = 360
  const C = { x: W / 2, y: 390 }
  const R = 300
  const SPACING = 21 // grader mellan brickorna (≈ 110 px)
  const SMALL = 36
  const LARGE = 55
  const pt = (a: number, r: number) => ({ x: C.x + Math.sin(rad(a)) * r, y: C.y - Math.cos(rad(a)) * r })
  // Läget längs den prickade bågen
  const progress = Math.max(0, Math.min(1, (p - EMPTY) / (n - 1 - EMPTY)))
  const A0 = -40
  const A1 = 40
  const R2 = 200
  const aP = A0 + (A1 - A0) * progress
  const knob = pt(aP, R2)
  const start = pt(A0, R2)
  // Jättestor text: krymper bara om etiketten är lång
  const size = Math.min(104, Math.round(340 / Math.max(3, big.length * 0.56)))
  return (
    <div className="flex h-full w-full flex-col">
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center pb-2 text-center">
        <p className="font-normal leading-none tracking-[-0.055em] tabular-nums" style={{ fontSize: size, opacity: current === null ? 0.55 : 1 }}>
          {big || ' '}
        </p>
        <p className="mt-3 h-5 text-[15px] text-[var(--sc-tint)]">{current !== null ? caption : 'Dra eller tryck på ett belopp'}</p>
      </div>
      <svg viewBox={`0 30 ${W} 215`} {...common}>
        {opts.map((o, i) => {
          const d = i - p
          const a = d * SPACING
          if (Math.abs(a) > 58) return null
          const { x, y } = pt(a, R)
          const grow = Math.max(0, 1 - Math.abs(d))
          const r = SMALL + (LARGE - SMALL) * grow
          const on = current === i
          const fade = Math.max(0.3, 1 - Math.max(0, Math.abs(d) - 1) * 0.55)
          return (
            <g key={o.id} onClick={() => settle(i, 'tap')} className="cursor-pointer" opacity={fade}>
              <circle cx={x} cy={y} r={r} fill={on ? 'currentColor' : 'none'} stroke={on ? 'currentColor' : 'var(--sc-line)'} strokeWidth={1.5} />
              <text
                x={x}
                y={y}
                dy="0.36em"
                textAnchor="middle"
                fontSize={14 + 6 * grow}
                fontWeight={on ? 700 : 500}
                fill={on ? 'var(--sc-bg)' : 'currentColor'}
                style={{ letterSpacing: '-0.02em' }}
              >
                {o.short ?? o.label}
              </text>
            </g>
          )
        })}
        {/* Prickad båge, fylld fram till handtaget */}
        {Array.from({ length: 33 }, (_, k) => {
          const a = A0 + ((A1 - A0) * k) / 32
          const { x, y } = pt(a, R2 - 16)
          return <circle key={k} cx={x} cy={y} r={1.7} fill="currentColor" opacity={a <= aP ? 0.9 : 0.3} />
        })}
        {progress > 0.01 && <path d={`M ${start.x} ${start.y} A ${R2} ${R2} 0 0 1 ${knob.x} ${knob.y}`} fill="none" stroke="currentColor" strokeWidth={5} strokeLinecap="round" />}
        <circle cx={knob.x} cy={knob.y} r={11} fill="var(--sc-bg)" stroke="currentColor" strokeWidth={3} />
      </svg>
    </div>
  )
}

/** Halvcirkel som en mätare: dra handtaget längs bågen. Värdet står stort i mitten. */
function GaugeDial({ common, opts, p, current, settle, big, caption }: VariantProps) {
  const n = opts.length
  const C = { x: 170, y: 210 }
  const R = 140
  const angleAt = (v: number) => -90 + (180 * Math.max(0, v)) / (n - 1)
  const pt = (a: number, r: number) => ({ x: C.x + Math.sin(rad(a)) * r, y: C.y - Math.cos(rad(a)) * r })
  const show = p > -0.4
  const aP = angleAt(p)
  const end = pt(aP, R)
  return (
    <svg viewBox="0 0 340 250" {...common}>
      {/* Mellanstreck */}
      {Array.from({ length: 37 }, (_, k) => {
        const a = -90 + k * 5
        const o = pt(a, R + 16)
        const i = pt(a, R + 10)
        return <line key={k} x1={o.x} y1={o.y} x2={i.x} y2={i.y} stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" opacity={show && a <= aP ? 0.8 : 0.2} />
      })}
      {/* Spåret och den fyllda delen */}
      <path d={`M ${pt(-90, R).x} ${pt(-90, R).y} A ${R} ${R} 0 0 1 ${pt(90, R).x} ${pt(90, R).y}`} fill="none" stroke="var(--sc-line)" strokeWidth={10} strokeLinecap="round" />
      {show && <path d={`M ${pt(-90, R).x} ${pt(-90, R).y} A ${R} ${R} 0 0 1 ${end.x} ${end.y}`} fill="none" stroke="currentColor" strokeWidth={10} strokeLinecap="round" />}
      {/* Alternativen: små etiketter som går att trycka på */}
      {opts.map((o, i) => {
        const a = angleAt(i)
        const { x, y } = pt(a, R - 30)
        return (
          <text key={o.id} x={x} y={y + 4} textAnchor="middle" fontSize={11} fontWeight={current === i ? 700 : 500} fill="currentColor" opacity={current === i ? 1 : 0.5} onClick={() => settle(i, 'tap')} className="cursor-pointer">
            {o.short ?? o.label}
          </text>
        )
      })}
      {/* Handtaget */}
      <circle cx={show ? end.x : pt(-90, R).x} cy={show ? end.y : pt(-90, R).y} r={14} fill="var(--sc-bg)" stroke="currentColor" strokeWidth={3} />
      <text x={170} y={186} textAnchor="middle" fill="currentColor" fontSize={38} style={{ letterSpacing: '-0.04em' }} opacity={current === null ? 0.5 : 1}>
        {big}
      </text>
      {current !== null && caption && (
        <text x={170} y={210} textAnchor="middle" fill="currentColor" fillOpacity={0.55} fontSize={13}>
          {caption}
        </text>
      )}
    </svg>
  )
}

/** Linjal som glider under en fast markering (som att ställa in en radio). */
function RulerDial({ common, opts, p, current, settle, big, caption }: VariantProps) {
  const n = opts.length
  const PER = 74
  const xAt = (v: number) => 170 + (v - p) * PER
  return (
    <svg viewBox="0 0 340 220" {...common}>
      <defs>
        <linearGradient id="ruler-fade" x1="0" x2="1">
          <stop offset="0" stopColor="white" stopOpacity="0" />
          <stop offset="0.25" stopColor="white" stopOpacity="1" />
          <stop offset="0.75" stopColor="white" stopOpacity="1" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <mask id="ruler-mask">
          <rect x="0" y="0" width="340" height="220" fill="url(#ruler-fade)" />
        </mask>
      </defs>
      <text x={170} y={62} textAnchor="middle" fill="currentColor" fontSize={40} style={{ letterSpacing: '-0.04em' }} opacity={current === null ? 0.5 : 1}>
        {big}
      </text>
      {current !== null && caption && (
        <text x={170} y={86} textAnchor="middle" fill="currentColor" fillOpacity={0.55} fontSize={13}>
          {caption}
        </text>
      )}
      <g mask="url(#ruler-mask)">
        {/* Strecken: långa vid alternativen, korta däremellan */}
        {Array.from({ length: (n + 3) * 4 }, (_, k) => {
          const v = -2 + k / 4
          const x = xAt(v)
          if (x < -10 || x > 350) return null
          const major = k % 4 === 0 && v >= 0 && v <= n - 1
          return <line key={k} x1={x} y1={150} x2={x} y2={major ? 112 : 134} stroke="currentColor" strokeWidth={major ? 2.5 : 1.5} strokeLinecap="round" opacity={major ? 0.85 : 0.3} />
        })}
        {opts.map((o, i) => (
          <text key={o.id} x={xAt(i)} y={180} textAnchor="middle" fontSize={12} fontWeight={current === i ? 700 : 500} fill="currentColor" opacity={current === i ? 1 : 0.55} onClick={() => settle(i, 'tap')} className="cursor-pointer">
            {o.short ?? o.label}
          </text>
        ))}
      </g>
      {/* Fast markering */}
      <line x1={170} y1={100} x2={170} y2={158} stroke="currentColor" strokeWidth={4} strokeLinecap="round" />
    </svg>
  )
}
