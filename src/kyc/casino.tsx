/**
 * Pengalagret (hög dopamin): sprutande mynt, sedlar och guldtackor, vatten som dränker skärmen,
 * guldtext och klockljud som stiger för varje svar i rad. "Del klar!" med tre guldstjärnor
 * mellan delarna. Inga spelautomater.
 *
 * Viktigt: belöningen ges för ATT svara, aldrig för VAD kunden svarar. Samma effekter oavsett
 * svar, och ingen tidspress (snabba svar ger inget extra). Inget av detta skickas till banken.
 * Respekterar "minska rörelse" i operativsystemet.
 */
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

/* ======================= Dopaminnivå (switch i demon) ======================= */

/** 'hog' = pengaläget. 'normal' = som innan casinofieringen: inga effekter, inget träd. */
export type Dopamine = 'hog' | 'normal'
let mode: Dopamine = (() => {
  try {
    return localStorage.getItem('ake-dopamin') === 'normal' ? 'normal' : 'hog'
  } catch {
    return 'hog'
  }
})()
const modeSubs = new Set<() => void>()
export const dopamine = {
  get: () => mode,
  high: () => mode === 'hog',
  set(m: Dopamine) {
    mode = m
    try {
      localStorage.setItem('ake-dopamin', m)
    } catch {
      /* ingen lagring */
    }
    modeSubs.forEach((f) => f())
  },
}
export function useDopamine() {
  return useSyncExternalStore(
    (f) => {
      modeSubs.add(f)
      return () => modeSubs.delete(f)
    },
    () => mode,
  )
}

/* ======================= Händelser ======================= */

type Fx =
  | { kind: 'burst'; x: number; y: number; amount: number }
  | { kind: 'rain'; amount: number }
  | { kind: 'fountain'; amount: number }
  | { kind: 'cannons'; amount: number }
  | { kind: 'banner'; text: string; colors: [string, string]; tilt: number; combo?: number }
  | { kind: 'flash'; x: number; y: number; color: string }
  | { kind: 'sparkle'; x: number; y: number }
  | { kind: 'flood'; level: number; hold: number }
const listeners = new Set<(fx: Fx) => void>()
const emit = (fx: Fx) => {
  if (mode === 'normal') return
  listeners.forEach((l) => l(fx))
}

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Senaste tryckpunkten i appen, så att pengarna sprutar därifrån. */
const lastTap = { x: 0.85, y: 0.92 }

const WORDS = ['KA-CHING!', 'GULD!', 'CASH!', 'BOOM!', 'PANG!', 'BINGO!', 'STINKRIK!', 'GULDKORN!', 'SWISH!', 'KLIRR!', 'RIKEDOM!']
const MEGA_WORDS = ['GULDREGN!', 'PENGAFLOD!', 'MILJONÄR!', 'SKATTKISTA!', 'GULDGRUVA!', 'BANKEN SPRACK!']
/** Guldnyanser för texten (ljus, mörk). */
const WORD_COLORS: [string, string][] = [
  ['#FFF0A0', '#E0A100'],
  ['#FFF7CC', '#FFB800'],
  ['#FFE680', '#D98E00'],
  ['#FFF3B0', '#C99700'],
]
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
let lastVariant = -1
let lastWord = ''
const freshWord = (list: string[]) => {
  let w = pick(list)
  if (w === lastWord) w = pick(list)
  lastWord = w
  return w
}

export const casino = {
  /**
   * Belöning för ett besvarat steg: pengar som sprutar, en våg vatten, guldord, stigande klockor.
   * Effekten slumpas (aldrig samma två gånger i rad). Slumpen beror aldrig på svaret.
   */
  reward(streak: number, mega = false) {
    if (mega) return casino.mega(streak)
    let v = Math.floor(Math.random() * 4)
    if (v === lastVariant) v = (v + 1) % 4
    lastVariant = v
    const w = (v + 1 + Math.floor(Math.random() * 3)) % 4
    for (const k of [v, w]) {
      if (k === 0) emit({ kind: 'burst', x: lastTap.x, y: lastTap.y, amount: 55 })
      if (k === 1) emit({ kind: 'fountain', amount: 55 })
      if (k === 2) emit({ kind: 'cannons', amount: 64 })
      if (k === 3) emit({ kind: 'rain', amount: 64 })
    }
    let word = freshWord(WORDS)
    // Var femte steg i rad: ännu mer
    if (streak > 0 && streak % 5 === 0) {
      word = `${streak} I RAD!`
      emit({ kind: 'rain', amount: 60 })
      glissUp()
    }
    const colors = pick(WORD_COLORS)
    emit({ kind: 'flash', x: lastTap.x, y: lastTap.y, color: colors[1] })
    emit({ kind: 'flood', level: 0.3 + Math.random() * 0.15, hold: 150 })
    emit({ kind: 'banner', text: word, colors, tilt: (Math.random() - 0.5) * 14, combo: streak })
    coinCascade(14)
    kaching()
    chimeRun(streak, 0.1)
    buzz([12, 28, 12, 28, 18])
  },
  /** Extra stort: när kunden swipeat och appen går vidare själv. */
  mega(streak = 0) {
    const colors = pick(WORD_COLORS)
    emit({ kind: 'flash', x: lastTap.x, y: lastTap.y, color: colors[1] })
    emit({ kind: 'burst', x: lastTap.x, y: lastTap.y, amount: 70 })
    emit({ kind: 'cannons', amount: 70 })
    emit({ kind: 'fountain', amount: 50 })
    emit({ kind: 'rain', amount: 44 })
    emit({ kind: 'flood', level: 1, hold: 350 })
    let word = freshWord(MEGA_WORDS)
    if (streak > 0 && streak % 5 === 0) word = `${streak} I RAD!`
    emit({ kind: 'banner', text: word, colors, tilt: (Math.random() - 0.5) * 16, combo: streak })
    coinCascade(22)
    kaching()
    glissUp()
    chimeRun(streak, 0.12)
    buzz([15, 25, 15, 25, 40])
  },
  /** Pengaregn och en flod som dränker skärmen. */
  rain(amount = 90) {
    emit({ kind: 'rain', amount })
    emit({ kind: 'flood', level: 1, hold: 500 })
    coinCascade(24)
    glissUp()
    buzz([20, 40, 20, 40, 60])
  },
}

function buzz(p: number[]) {
  if (mode === 'normal') return
  try {
    navigator.vibrate?.(p)
  } catch {
    /* ingen vibration */
  }
}

/* ======================= Ljud ======================= */
/*
 * Allt syntetiseras: mjuka klockor (sinus + svag överton) genom en kompressor och ett
 * glittrande eko. Tonerna ligger i en durpentaton, så allt låter bra ihop och stiger
 * för varje svar i rad.
 */

let ctx: AudioContext | null = null
let bus: GainNode | null = null
let echo: GainNode | null = null
function ac() {
  if (!ctx) {
    ctx = new AudioContext()
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -18
    comp.ratio.value = 4
    comp.connect(ctx.destination)
    bus = ctx.createGain()
    bus.gain.value = 0.9
    bus.connect(comp)
    // Eko: 0,16 s med återkoppling och dämpad diskant, ger glitter utan att bli grötigt
    const delay = ctx.createDelay(1)
    delay.delayTime.value = 0.16
    const fb = ctx.createGain()
    fb.gain.value = 0.32
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 4200
    echo = ctx.createGain()
    echo.gain.value = 0.35
    echo.connect(delay)
    delay.connect(lp)
    lp.connect(fb)
    fb.connect(delay)
    lp.connect(comp)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}
interface ToneOpts {
  type?: OscillatorType
  vol?: number
  slideTo?: number
  attack?: number
  wet?: boolean
}
function tone(freq: number, at: number, dur: number, o: ToneOpts = {}) {
  const a = ac()
  const { type = 'sine', vol = 0.1, slideTo, attack = 0.006, wet = true } = o
  const osc = a.createOscillator()
  const g = a.createGain()
  const t = a.currentTime + at
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur * 0.8)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(g)
  g.connect(bus!)
  if (wet) g.connect(echo!)
  osc.start(t)
  osc.stop(t + dur + 0.03)
}
function safe(fn: () => void) {
  if (mode === 'normal') return
  try {
    fn()
  } catch {
    /* ljud är en bonus */
  }
}
/** Durpentaton från C5 och uppåt. */
const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093, 2349.32, 2637.02]
/** En klocka: grundton + mjuk överton en oktav upp. */
function bell(f: number, at: number, vol = 0.09, dur = 0.5) {
  tone(f, at, dur, { vol })
  tone(f * 2, at, dur * 0.6, { vol: vol * 0.35, type: 'triangle' })
  tone(f * 3.01, at, dur * 0.3, { vol: vol * 0.12 })
}
/** Bubbelpop. */
export function pop(at = 0) {
  safe(() => {
    const f = 500 + Math.random() * 250
    tone(f, at, 0.09, { vol: 0.16, slideTo: f * 3.2, wet: false })
    tone(f * 4, at + 0.02, 0.05, { vol: 0.04, type: 'triangle', wet: false })
  })
}
/** Fyra klockor uppåt. Startar högre för varje svar i rad, så det känns som att klättra. */
export function chimeRun(step: number, at = 0) {
  safe(() => {
    const base = Math.min(step % 9, 8)
    for (let i = 0; i < 4; i++) bell(PENTA[base + i], at + 0.02 + i * 0.045, 0.08 - i * 0.008, 0.55)
  })
}
/** Glittrigt glissando uppåt. */
export function glissUp() {
  safe(() => {
    for (let i = 0; i < 12; i++) tone(PENTA[i], i * 0.022, 0.18, { vol: 0.035, type: 'triangle' })
  })
}
/** Litet mynt-pling vid varje tryck. */
function ting() {
  safe(() => {
    const f = 2400 + Math.random() * 900
    tone(f, 0, 0.09, { vol: 0.05, type: 'triangle' })
    tone(f * 1.5, 0.015, 0.06, { vol: 0.025 })
  })
}
/** Mynt som klirrar ner. */
export function coinCascade(n: number) {
  safe(() => {
    for (let i = 0; i < n; i++) {
      const f = 1800 + Math.random() * 1700
      const at = i * 0.035 + Math.random() * 0.02
      tone(f, at, 0.08, { vol: 0.035, type: 'triangle', wet: false })
      tone(f * 1.48, at + 0.01, 0.05, { vol: 0.02, wet: false })
    }
  })
}
/** Kassaapparat: ka-ching. */
export function kaching() {
  safe(() => {
    tone(1568, 0, 0.09, { vol: 0.08, type: 'triangle' })
    tone(2093, 0.08, 0.4, { vol: 0.09, type: 'triangle' })
    tone(3136, 0.08, 0.32, { vol: 0.035 })
  })
}
let noiseBuf: AudioBuffer | null = null
/** Plask: brus som sveper genom ett filter, större när vattnet stiger högre. */
function splash(level: number) {
  safe(() => {
    const a = ac()
    if (!noiseBuf) {
      noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate)
      const d = noiseBuf.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    }
    const src = a.createBufferSource()
    src.buffer = noiseBuf
    const bp = a.createBiquadFilter()
    bp.type = 'bandpass'
    bp.Q.value = 0.8
    const t = a.currentTime
    const dur = 0.35 + level * 0.55
    bp.frequency.setValueAtTime(400, t)
    bp.frequency.exponentialRampToValueAtTime(2600, t + dur * 0.35)
    bp.frequency.exponentialRampToValueAtTime(500, t + dur)
    const g = a.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.25 + level * 0.25, t + 0.03)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(bp).connect(g).connect(bus!)
    src.start(t)
    src.stop(t + dur + 0.05)
    // Bubbel
    for (let i = 0; i < 4 + level * 6; i++) {
      const f = 300 + Math.random() * 500
      tone(f, 0.1 + Math.random() * dur, 0.07, { vol: 0.05, slideTo: f * 2.4, wet: false })
    }
  })
}
/** En stjärna: en klocka och ett glitter, högre för varje stjärna. */
function starDing(i: number) {
  safe(() => {
    bell(PENTA[4 + i * 2], 0, 0.11, 0.8)
    bell(PENTA[6 + i * 2], 0.05, 0.06, 0.6)
    tone(90 + i * 20, 0, 0.2, { vol: 0.14, slideTo: 50, wet: false })
  })
}
/** Stort durackord med en mjuk matta under, när en del är klar eller när kunden skickar. */
export function fanfare() {
  safe(() => {
    glissUp()
    ;[0, 2, 4, 5, 7].forEach((k, i) => bell(PENTA[k], 0.25 + i * 0.07, 0.07, 0.9))
    // Matta: tre lätt förstämda toner med mjuk attack
    ;[261.63, 329.63, 392].forEach((f) => {
      tone(f, 0.55, 1.4, { type: 'triangle', vol: 0.05, attack: 0.12 })
      tone(f * 1.006, 0.55, 1.4, { type: 'sine', vol: 0.04, attack: 0.12 })
    })
    tone(110, 0.55, 0.5, { vol: 0.18, slideTo: 55, wet: false })
  })
}

/* ======================= Partiklar ======================= */

interface P {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  vr: number
  spin: number
  vs: number
  kind: 'coin' | 'bill' | 'bar' | 'spark'
  size: number
  life: number
  hue: number
}

const BILL_COLORS = ['#18B04A', '#00C853', '#2E9E52']
const SPARK = ['#FFFFFF', '#FFF3A0', '#FFD84D', '#FFE9A8']
const KINDS: P['kind'][] = ['coin', 'coin', 'coin', 'coin', 'bill', 'bill', 'bill', 'bar']

/** Vattnet: nivå 0–1 av skärmens höjd. Stiger snabbt, ligger kvar en stund och rinner undan. */
interface Flood {
  level: number
  peak: number
  t: number
  start: number
  rise: number
  hold: number
  drain: number
  bubbles: { x: number; y: number; r: number; v: number }[]
}

/** Ritlager över hela appen. Läggs en gång i KycApp. */
export function MoneyLayer() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const parts = useRef<P[]>([])
  const flood = useRef<Flood | null>(null)
  const raf = useRef(0)
  const [banner, setBanner] = useState<{ id: number; text: string; colors: [string, string]; tilt: number; combo?: number } | null>(null)
  const [flash, setFlash] = useState<{ id: number; x: number; y: number; color: string } | null>(null)

  useEffect(() => {
    const el = canvas.current!
    const host = el.parentElement!
    // Kom ihåg var kunden tryckte; varje tryck glittrar lite guld
    const onDown = (e: PointerEvent) => {
      const r = host.getBoundingClientRect()
      lastTap.x = (e.clientX - r.left) / r.width
      lastTap.y = (e.clientY - r.top) / r.height
      if (mode === 'normal') return
      // Inget guld där kunden snurrar och väljer (jordklotet): det stör
      if ((e.target as Element).closest?.('[data-no-candy]')) return
      emit({ kind: 'sparkle', x: lastTap.x, y: lastTap.y })
      ting()
      const btn = (e.target as Element).closest?.('button')
      if (btn && !reduced()) {
        btn.animate(
          [{ transform: 'scale(1)' }, { transform: 'scale(0.9)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }],
          { duration: 300, easing: 'ease-out', composite: 'add' },
        )
      }
    }
    host.addEventListener('pointerdown', onDown, true)

    const spawn = (fx: Fx) => {
      if (fx.kind === 'banner') {
        setBanner({ ...fx, id: Date.now() })
        return
      }
      if (reduced()) return
      if (fx.kind === 'flash') {
        setFlash({ ...fx, id: Date.now() })
        host.animate(
          [
            { transform: 'translate(0,0)' },
            { transform: 'translate(-6px,4px) rotate(-0.5deg)' },
            { transform: 'translate(5px,-4px) rotate(0.4deg)' },
            { transform: 'translate(-3px,2px)' },
            { transform: 'translate(0,0)' },
          ],
          { duration: 340, easing: 'ease-out' },
        )
        return
      }
      const r = host.getBoundingClientRect()
      const W = r.width
      const H = r.height
      if (fx.kind === 'flood') {
        const now = performance.now()
        const f = flood.current
        // Ett nytt svall höjer vattnet från där det redan är
        flood.current = {
          level: f?.level ?? 0,
          peak: Math.max(fx.level, f && now - f.start < f.rise + f.hold ? f.peak : 0),
          t: f?.t ?? 0,
          start: now,
          rise: fx.level > 0.6 ? 380 : 260,
          hold: fx.hold,
          drain: fx.level > 0.6 ? 700 : 450,
          bubbles: f?.bubbles ?? [],
        }
        for (let i = 0; i < (fx.level > 0.6 ? 40 : 14); i++) flood.current.bubbles.push({ x: Math.random() * W, y: H + Math.random() * 60, r: 2 + Math.random() * 6, v: 1.5 + Math.random() * 3 })
        splash(fx.level)
        if (!raf.current) raf.current = requestAnimationFrame(loop)
        return
      }
      const add = (p: Partial<P>) => {
        const kind = p.kind ?? pick(KINDS)
        parts.current.push({
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          r: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.3,
          spin: Math.random() * Math.PI * 2,
          vs: 0.15 + Math.random() * 0.25,
          size: kind === 'bill' ? 16 + Math.random() * 7 : kind === 'bar' ? 13 + Math.random() * 5 : kind === 'spark' ? 3 + Math.random() * 3 : 9 + Math.random() * 7,
          life: 1,
          hue: Math.floor(Math.random() * 3),
          ...p,
          kind,
        })
      }
      const sparkOr = (i: number, n: number) => (i % n === 0 ? { kind: 'spark' as const } : {})
      if (fx.kind === 'sparkle') {
        for (let i = 0; i < 10; i++) {
          const a = Math.random() * Math.PI * 2
          const sp = 2 + Math.random() * 5
          add({ x: fx.x * W, y: fx.y * H, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2, ...(i < 3 ? { kind: 'coin', size: 6 + Math.random() * 2 } : { kind: 'spark', size: 2.5 + Math.random() * 2.5 }) })
        }
      } else if (fx.kind === 'burst') {
        for (let i = 0; i < fx.amount; i++) {
          const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4
          const sp = 7 + Math.random() * 11
          add({ x: fx.x * W, y: fx.y * H, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, ...sparkOr(i, 5) })
        }
      } else if (fx.kind === 'fountain') {
        for (let i = 0; i < fx.amount; i++) add({ x: W / 2 + (Math.random() - 0.5) * 70, y: H + 10, vx: (Math.random() - 0.5) * 8, vy: -(14 + Math.random() * 8), ...sparkOr(i, 6) })
      } else if (fx.kind === 'cannons') {
        for (let i = 0; i < fx.amount; i++) {
          const left = i % 2 === 0
          add({ x: left ? -10 : W + 10, y: H * 0.72, vx: (left ? 1 : -1) * (6 + Math.random() * 9), vy: -(9 + Math.random() * 9), ...sparkOr(i, 7) })
        }
      } else if (fx.kind === 'rain') {
        for (let i = 0; i < fx.amount; i++) add({ x: Math.random() * W, y: -20 - Math.random() * H * 0.9, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 4, ...sparkOr(i, 8) })
      }
      if (!raf.current) raf.current = requestAnimationFrame(loop)
    }

    const loop = (now: number) => {
      const r = host.getBoundingClientRect()
      const W = r.width
      const H = r.height
      const dpr = window.devicePixelRatio || 1
      if (el.width !== Math.round(W * dpr)) {
        el.width = Math.round(W * dpr)
        el.height = Math.round(H * dpr)
      }
      const c = el.getContext('2d')!
      c.setTransform(dpr, 0, 0, dpr, 0, 0)
      c.clearRect(0, 0, W, H)

      // Vattennivån just nu
      const f = flood.current
      let waterY = Infinity
      if (f) {
        const dt = now - f.start
        const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3)
        if (dt < f.rise) f.level = f.level + (f.peak - f.level) * ease(dt / f.rise) * 0.35
        else if (dt < f.rise + f.hold) f.level = f.peak
        else f.level = f.peak * (1 - ease((dt - f.rise - f.hold) / f.drain))
        f.t += 0.016
        waterY = H * (1 - f.level)
      }

      const next: P[] = []
      for (const p of parts.current) {
        const wet = p.y > waterY + 6
        if (wet) {
          // I vattnet: pengarna bromsas och guppar upp mot ytan
          p.vx *= 0.9
          p.vy = p.vy * 0.86 - 0.12
          p.vr *= 0.95
        } else {
          const drag = p.kind === 'bill' ? 0.96 : 0.99
          p.vx *= drag
          p.vy = p.vy * drag + (p.kind === 'bill' ? 0.18 : p.kind === 'spark' ? 0.12 : 0.42)
          if (p.kind === 'bill') p.vx += Math.sin(p.spin * 2) * 0.25
        }
        p.x += p.vx
        p.y += p.vy
        p.r += p.vr
        p.spin += p.vs
        if (p.kind === 'spark') p.life -= 0.022
        if (wet) p.life -= 0.006
        if (p.y < H + 40 && p.y > -H && p.life > 0) next.push(p)
        draw(c, p)
      }
      parts.current = next

      if (f) {
        drawWater(c, W, H, waterY, f)
        if (now - f.start > f.rise + f.hold + f.drain) flood.current = null
      }
      raf.current = next.length || flood.current ? requestAnimationFrame(loop) : 0
    }

    listeners.add(spawn)
    return () => {
      listeners.delete(spawn)
      host.removeEventListener('pointerdown', onDown, true)
      cancelAnimationFrame(raf.current)
      raf.current = 0
    }
  }, [])

  return (
    <>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 z-[60] h-full w-full" />
      {/* Guldblixt och ringar från där kunden tryckte */}
      <AnimatePresence>
        {flash && (
          <motion.div key={flash.id} aria-hidden className="pointer-events-none absolute inset-0 z-[59] overflow-hidden" exit={{ opacity: 0 }}>
            <motion.div
              className="absolute inset-0"
              style={{ background: `radial-gradient(circle at ${flash.x * 100}% ${flash.y * 100}%, #fff 0%, #FFD84Dcc 28%, #B8860B55 50%, transparent 72%)` }}
              initial={{ opacity: 0.95 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            />
            <motion.div
              className="absolute left-1/2 top-[42%] h-[900px] w-[900px] -translate-x-1/2 -translate-y-1/2"
              style={{ background: 'repeating-conic-gradient(#FFD84D77 0deg 8deg, transparent 8deg 18deg)', maskImage: 'radial-gradient(circle, #000 12%, transparent 58%)' }}
              initial={{ scale: 0.2, rotate: 0, opacity: 0 }}
              animate={{ scale: 1, rotate: 90, opacity: [0, 1, 0] }}
              transition={{ duration: 1, ease: 'easeOut' }}
              onAnimationComplete={() => setFlash((f) => (f?.id === flash.id ? null : f))}
            />
            {['#FFD84D', '#000000', '#FFFFFF'].map((col, k) => (
              <motion.div
                key={k}
                className="absolute rounded-full"
                style={{ left: `${flash.x * 100}%`, top: `${flash.y * 100}%`, width: 40, height: 40, marginLeft: -20, marginTop: -20, border: `${7 - k * 1.8}px solid ${col}` }}
                initial={{ scale: 0.3, opacity: 1 }}
                animate={{ scale: 20, opacity: 0 }}
                transition={{ duration: 0.7, delay: k * 0.07, ease: [0.1, 0.8, 0.3, 1] }}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      {/* Guldordet: smäller in och försvinner */}
      <AnimatePresence>
        {banner && (
          <motion.div
            key={banner.id}
            aria-hidden
            initial={{ scale: 0.2, opacity: 0, rotate: banner.tilt * 2 }}
            animate={{ scale: [0.2, 1.3, 0.94, 1], opacity: 1, rotate: banner.tilt }}
            exit={{ scale: 1.5, opacity: 0, y: -30 }}
            transition={{ duration: 0.38, ease: 'easeOut' }}
            onAnimationComplete={() => setTimeout(() => setBanner((b) => (b?.id === banner.id ? null : b)), 280)}
            className="pointer-events-none absolute inset-x-0 top-[36%] z-[61] text-center"
          >
            <GoldText text={banner.text} colors={banner.colors} size={banner.text.length > 10 ? 40 : 52} />
            {!!banner.combo && banner.combo >= 2 && (
              <motion.span
                initial={{ scale: 0, rotate: 20 }}
                animate={{ scale: [0, 1.4, 0.92, 1], rotate: -5 }}
                transition={{ delay: 0.06, duration: 0.32 }}
                className="mx-auto mt-2 block w-max rounded-full border-[3px] border-black bg-black px-4 py-1 text-[22px] font-black italic leading-none tracking-[-0.02em] text-[#FFD84D] shadow-[0_0_24px_#FFD84D99]"
              >
                COMBO ×{banner.combo}
              </motion.span>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

/** Blank guldtext med mörkbrun kant och glöd. */
function GoldText({ text, colors, size }: { text: string; colors: [string, string]; size: number }) {
  return (
    <span className="relative inline-block font-black italic leading-none tracking-[-0.03em]" style={{ fontSize: size, filter: 'drop-shadow(0 0 18px rgba(255,200,40,0.65))' }}>
      <span aria-hidden className="absolute inset-0 text-[#3A2200]" style={{ WebkitTextStroke: `${size * 0.16}px #3A2200`, transform: `translateY(${size * 0.08}px)` }}>
        {text}
      </span>
      <span aria-hidden className="absolute inset-0" style={{ WebkitTextStroke: `${size * 0.12}px #3A2200` }}>
        {text}
      </span>
      <span
        className="relative bg-clip-text text-transparent"
        style={{ backgroundImage: `linear-gradient(180deg, #FFFFFF 0%, ${colors[0]} 30%, ${colors[1]} 62%, #FFF3B0 64%, ${colors[1]} 100%)` }}
      >
        {text}
      </span>
    </span>
  )
}

/** Vattnet: två vågor, skum på ytan och bubblor som stiger. */
function drawWater(c: CanvasRenderingContext2D, W: number, H: number, y0: number, f: Flood) {
  if (y0 >= H) return
  const t = f.t
  const wave = (x: number, k: number) => y0 + Math.sin(x * 0.025 + t * 5 * k) * 9 + Math.sin(x * 0.06 - t * 3.3) * 4
  // Bakre våg
  c.beginPath()
  c.moveTo(0, H)
  for (let x = 0; x <= W; x += 8) c.lineTo(x, wave(x + 40, 0.8) - 6)
  c.lineTo(W, H)
  c.closePath()
  c.fillStyle = 'rgba(0,120,255,0.35)'
  c.fill()
  // Främre våg
  c.beginPath()
  c.moveTo(0, H)
  for (let x = 0; x <= W; x += 8) c.lineTo(x, wave(x, 1))
  c.lineTo(W, H)
  c.closePath()
  const g = c.createLinearGradient(0, y0, 0, H)
  g.addColorStop(0, 'rgba(40,170,255,0.62)')
  g.addColorStop(1, 'rgba(0,50,170,0.82)')
  c.fillStyle = g
  c.fill()
  // Skum
  c.beginPath()
  for (let x = 0; x <= W; x += 8) c.lineTo(x, wave(x, 1))
  c.strokeStyle = 'rgba(255,255,255,0.85)'
  c.lineWidth = 3
  c.stroke()
  // Ljusstrimmor
  c.save()
  c.globalAlpha = 0.18
  c.fillStyle = '#fff'
  for (let k = 0; k < 5; k++) {
    const x = ((k * W) / 5 + t * 40) % W
    c.fillRect(x, y0 + 20 + k * 30, 40 + k * 8, 3)
  }
  c.restore()
  // Bubblor
  c.strokeStyle = 'rgba(255,255,255,0.8)'
  c.lineWidth = 1.5
  f.bubbles = f.bubbles.filter((b) => {
    b.y -= b.v
    b.x += Math.sin(b.y * 0.05) * 0.6
    if (b.y < y0) return false
    c.beginPath()
    c.arc(b.x, b.y, b.r, 0, Math.PI * 2)
    c.stroke()
    return true
  })
}

function draw(c: CanvasRenderingContext2D, p: P) {
  c.save()
  c.translate(p.x, p.y)
  if (p.kind === 'coin') {
    // Guldmyntet snurrar: bredden följer cosinus
    const sx = Math.cos(p.spin)
    c.rotate(p.r * 0.3)
    c.scale(Math.max(0.12, Math.abs(sx)), 1)
    const g = c.createRadialGradient(-p.size * 0.3, -p.size * 0.3, p.size * 0.1, 0, 0, p.size)
    g.addColorStop(0, '#FFF6C2')
    g.addColorStop(0.5, sx > 0 ? '#FFC21A' : '#E0A000')
    g.addColorStop(1, '#B07A00')
    c.beginPath()
    c.arc(0, 0, p.size, 0, Math.PI * 2)
    c.fillStyle = g
    c.fill()
    c.lineWidth = 2
    c.strokeStyle = '#7A4E00'
    c.stroke()
    c.beginPath()
    c.arc(0, 0, p.size * 0.68, 0, Math.PI * 2)
    c.strokeStyle = 'rgba(122,78,0,0.6)'
    c.lineWidth = 1.2
    c.stroke()
    if (sx > 0.3) {
      c.fillStyle = '#7A4E00'
      c.font = `900 ${p.size * 0.8}px Inter, system-ui, sans-serif`
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText('kr', 0, 1)
    }
    c.beginPath()
    c.arc(-p.size * 0.35, -p.size * 0.35, p.size * 0.22, 0, Math.PI * 2)
    c.fillStyle = 'rgba(255,255,255,0.75)'
    c.fill()
  } else if (p.kind === 'bill') {
    const w = p.size * 2
    const h = p.size
    c.rotate(p.r)
    c.scale(1, Math.max(0.2, Math.abs(Math.cos(p.spin * 0.7))))
    c.fillStyle = BILL_COLORS[p.hue]
    c.fillRect(-w / 2, -h / 2, w, h)
    c.strokeStyle = '#0B5E28'
    c.lineWidth = 1.5
    c.strokeRect(-w / 2 + 2.5, -h / 2 + 2.5, w - 5, h - 5)
    c.beginPath()
    c.arc(0, 0, h * 0.28, 0, Math.PI * 2)
    c.fillStyle = 'rgba(255,255,255,0.55)'
    c.fill()
    c.fillStyle = '#0B5E28'
    c.font = `900 ${h * 0.34}px Inter, system-ui, sans-serif`
    c.textBaseline = 'middle'
    c.fillText('1000', -w / 2 + 5, -h / 2 + h * 0.26)
  } else if (p.kind === 'bar') {
    // Guldtacka
    const w = p.size * 1.8
    const h = p.size * 0.9
    c.rotate(p.r * 0.6)
    c.scale(1, 0.75 + Math.abs(Math.cos(p.spin * 0.5)) * 0.25)
    const g = c.createLinearGradient(0, -h / 2, 0, h / 2)
    g.addColorStop(0, '#FFF3B0')
    g.addColorStop(0.45, '#FFC933')
    g.addColorStop(1, '#B8860B')
    c.beginPath()
    c.moveTo(-w / 2 + h * 0.35, -h / 2)
    c.lineTo(w / 2 - h * 0.35, -h / 2)
    c.lineTo(w / 2, h / 2)
    c.lineTo(-w / 2, h / 2)
    c.closePath()
    c.fillStyle = g
    c.fill()
    c.strokeStyle = '#7A4E00'
    c.lineWidth = 1.6
    c.stroke()
    c.fillStyle = 'rgba(255,255,255,0.7)'
    c.fillRect(-w / 2 + h * 0.45, -h / 2 + 2.5, w * 0.45, 2.5)
  } else {
    c.globalAlpha = Math.max(0, p.life)
    c.rotate(p.r)
    c.fillStyle = SPARK[p.hue % SPARK.length]
    c.beginPath()
    for (let i = 0; i < 8; i++) {
      const rr = i % 2 ? p.size * 0.35 : p.size * 1.7
      const a = (i * Math.PI) / 4
      c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
    }
    c.closePath()
    c.fill()
  }
  c.restore()
}

/* ======================= Del klar ======================= */

/**
 * Mellan delarna: "Del klar!" studsar in, tre stjärnor poppar fram en i taget med stigande
 * klockor, och pengar och vatten sköljer över skärmen. Alltid tre stjärnor: de betyder bara att en del
 * är klar, aldrig hur kunden svarade. Tryck för att hoppa över.
 */
export function PartClear({ title, onDone }: { title: string; onDone: () => void }) {
  const [stars, setStars] = useState(0)
  useEffect(() => {
    if (reduced()) {
      const t = setTimeout(onDone, 900)
      return () => clearTimeout(t)
    }
    emit({ kind: 'flash', x: 0.5, y: 0.4, color: '#FFD84D' })
    emit({ kind: 'burst', x: 0.5, y: 0.4, amount: 90 })
    emit({ kind: 'flood', level: 1, hold: 450 })
    kaching()
    coinCascade(20)
    const ts = [0, 1, 2].map((i) =>
      setTimeout(
        () => {
          setStars(i + 1)
          starDing(i)
          emit({ kind: 'burst', x: 0.3 + i * 0.2, y: 0.5, amount: 22 })
          buzz([18])
        },
        170 + i * 140,
      ),
    )
    const tf = setTimeout(() => {
      fanfare()
      emit({ kind: 'rain', amount: 90 })
      emit({ kind: 'cannons', amount: 60 })
    }, 560)
    const te = setTimeout(onDone, 1350)
    return () => [...ts, tf, te].forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <motion.button
      type="button"
      aria-label="Fortsätt"
      onClick={onDone}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-[55] flex flex-col items-center justify-center overflow-hidden px-6 text-white"
      style={{ background: 'radial-gradient(circle at 50% 40%, #FFE27A 0%, #C98A00 38%, #3A2200 80%, #000 100%)' }}
    >
      {/* Strålar som snurrar långsamt */}
      <motion.div
        aria-hidden
        className="absolute left-1/2 top-[40%] h-[1100px] w-[1100px] -translate-x-1/2 -translate-y-1/2"
        style={{ background: 'repeating-conic-gradient(#FFF3B033 0deg 10deg, transparent 10deg 22deg)' }}
        animate={{ rotate: 360 }}
        transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
      />
      <motion.div
        initial={{ scaleX: 0.1, scaleY: 0.1, rotate: -12 }}
        animate={{ scaleX: [0.1, 1.4, 0.85, 1.08, 1], scaleY: [0.1, 0.75, 1.2, 0.95, 1], rotate: -4 }}
        transition={{ duration: 0.42, ease: 'easeOut' }}
        className="relative"
      >
        <GoldText text="DEL KLAR!" colors={['#FFF0A0', '#E0A100']} size={58} />
      </motion.div>
      <p className="relative mt-3 text-[16px] font-bold text-white/90">{title}</p>

      {/* Tre stjärnor */}
      <div className="relative mt-7 flex items-end gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`relative grid place-items-center ${i === 1 ? 'mb-5 h-[92px] w-[92px]' : 'h-[74px] w-[74px]'}`}>
            <StarShape className="absolute inset-0 h-full w-full" fill="#ffffff22" stroke="#ffffff55" />
            <AnimatePresence>
              {stars > i && (
                <motion.div
                  className="absolute inset-0"
                  initial={{ scale: 3, rotate: -90, opacity: 0 }}
                  animate={{ scale: [3, 0.8, 1.15, 1], rotate: 0, opacity: 1 }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                >
                  <StarShape className="h-full w-full drop-shadow-[0_4px_0_#7A4A00]" fill="url(#starGrad)" stroke="#7A4A00" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {stars === 3 && (
          <motion.p
            initial={{ y: 30, scale: 0.4, opacity: 0 }}
            animate={{ y: 0, scale: [0.4, 1.2, 0.95, 1], opacity: 1 }}
            transition={{ delay: 0.05, duration: 0.3 }}
            className="relative mt-7 rounded-full border-[3px] border-black bg-white px-5 py-2 text-[20px] font-black text-black shadow-[0_5px_0_#000]"
          >
            🌳 Trädet växer!
          </motion.p>
        )}
      </AnimatePresence>
      <p className="relative mt-6 text-[12px] text-white/60">Tryck för att fortsätta</p>
    </motion.button>
  )
}

function StarShape({ className, fill, stroke }: { className?: string; fill: string; stroke: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <defs>
        <linearGradient id="starGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF7B0" />
          <stop offset="0.45" stopColor="#FFD400" />
          <stop offset="1" stopColor="#FF9A00" />
        </linearGradient>
      </defs>
      <path
        d="M50 6 L62 36 L95 38 L69 59 L78 92 L50 74 L22 92 L31 59 L5 38 L38 36 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth={5}
        strokeLinejoin="round"
      />
    </svg>
  )
}
