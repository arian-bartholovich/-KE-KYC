import { motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { contrast } from '../look'
import type { GameProps } from '../types'
import { sfx, shuffle } from './shared'

/** Pillrens färger. Slumpas en gång per session och betyder ingenting. Ingen vit. */
const PILL_COLORS = ['#F5FF00', '#00E05A', '#FF7A00', '#3D5BFF', '#FF5FB8', '#FF3B3B', '#00D4FF']
/** Pillertexten är fet och minst 19 px (stor text i WCAG): vit om den når 3:1, annars svart. */
const inkOn = (bg: string) => (contrast('#ffffff', bg) >= 3 ? '#ffffff' : '#000000')
const sessionColors = shuffle(PILL_COLORS)

const INDENT = 26

/** Förutsägbar slump, så att samma fråga alltid ger samma hög. */
function rng(seed: string) {
  let h = 1779033703 ^ seed.length
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 3432918353)
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
}

/** Textens bredd i pixlar (fet Inter). */
let measureCtx: CanvasRenderingContext2D | null = null
function textWidth(text: string, size: number) {
  measureCtx ??= document.createElement('canvas').getContext('2d')
  if (!measureCtx) return text.length * size * 0.56
  measureCtx.font = `700 ${size}px Inter, system-ui, sans-serif`
  return measureCtx.measureText(text).width
}

/**
 * Pillhögen som en solfjäder: alla piller vrids runt sin vänstra ände, de övre lutar uppåt och
 * de nedre nedåt. Då glider de isär åt höger och korsar aldrig varandras text. Räknas ut en gång.
 */
function fan(n: number, labels: string[], W: number, H: number, seed: string) {
  const rand = rng(seed)
  const rad = (d: number) => (d * Math.PI) / 180
  const angles = labels.map((_, i) => (n > 1 ? -9 + (18 * i) / (n - 1) : 0) + (rand() - 0.5) * 2.5)
  let h = Math.max(52, Math.min(80, (H / n) * 1.05))
  let rows: { size: number; rise: number }[] = []
  let padTop = 0
  let padBottom = 0
  // Två varv: textstorleken beror på höjden, och marginalerna på hur långt texten lutar
  for (let pass = 0; pass < 2; pass++) {
    rows = labels.map((label, i) => {
      let size = Math.round(h * 0.4)
      while (size > 18 && textWidth(label, size) > W * 0.8 - INDENT) size -= 1
      return { size, rise: textWidth(label, size) * Math.sin(rad(angles[i])) }
    })
    padTop = Math.max(h / 2, -rows[0].rise + rows[0].size * 0.6) + 2
    padBottom = Math.max(h / 2, rows[n - 1].rise + rows[n - 1].size * 0.6) + 2
    const stride = n > 1 ? (H - padTop - padBottom) / (n - 1) : 0
    h = Math.max(50, Math.min(80, stride * 1.05))
  }
  const stride = n > 1 ? (H - padTop - padBottom) / (n - 1) : 0
  return labels.map((_, i) => {
    const center = n > 1 ? padTop + stride * i : H / 2
    return { top: center - h / 2, h, angle: angles[i], size: rows[i].size, w: W * 1.25, delay: rand() * 0.12 }
  })
}

/**
 * Pillhögen. Stora, färgglada piller på svart som sticker ut över kanten.
 * Tryck på ett piller: det smäller ut åt höger, får en vit ring och en bock. Nytt tryck: tillbaka.
 * Alla piller är lika stora och beter sig likadant. Inga förval.
 */
export default function PillPile({ question, value, onChange }: GameProps) {
  const opts = question.options
  const [selected, setSelected] = useState<string[]>(value?.answer ?? [])
  const [pulse, setPulse] = useState<Record<string, number>>({})
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  // Efter inflygningen svarar pillren direkt på tryck (ingen fördröjning)
  const [landed, setLanded] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setLanded(true), 900)
    return () => clearTimeout(t)
  }, [])

  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Ordningen slumpas en gång per fråga, så att inget alternativ alltid hamnar överst
  const order = useMemo(() => {
    const rand = rng(question.id)
    return [...opts].sort(() => rand() - 0.5)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id])
  const spots = useMemo(
    () => (size.w && size.h ? fan(order.length, order.map((o) => o.label), size.w, size.h, question.id) : []),
    [order, size.w, size.h, question.id],
  )
  const color = (id: string) => sessionColors[opts.findIndex((o) => o.id === id) % sessionColors.length]

  // Senaste urvalet direkt, så att två snabba tryck i rad båda räknas
  const sel = useRef(selected)
  function toggle(id: string) {
    const cur = sel.current
    const on = !cur.includes(id)
    const next = on ? [...cur, id] : cur.filter((x) => x !== id)
    sel.current = next
    setSelected(next)
    setPulse((p) => ({ ...p, [id]: (p[id] ?? 0) + 1 }))
    sfx(on ? 'on' : 'off')
    onChange(next.length ? { questionId: question.id, answer: next, inputMethod: 'tap' } : null)
  }

  return (
    <div className="flex h-full flex-col">
      <div ref={box} className="relative -mx-0 min-h-[220px] flex-1 overflow-hidden">
        {spots.map((s, i) => {
          const o = order[i]
          const on = selected.includes(o.id)
          const bg = color(o.id)
          const ink = inkOn(bg)
          return (
            <motion.button
              key={o.id}
              type="button"
              aria-pressed={on}
              aria-label={o.label}
              onClick={() => toggle(o.id)}
              // Sveper in från höger, ett i taget
              initial={{ x: size.w * 1.1, rotate: s.angle * 2.5 }}
              animate={{ x: on ? 22 : 0, rotate: s.angle, scale: 1 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: 'spring', stiffness: landed ? 600 : 380, damping: landed ? 20 : 22, delay: landed ? 0 : i * 0.05 + s.delay }}
              className="absolute left-[-6px] flex items-center rounded-full text-left font-bold tracking-[-0.02em] will-change-transform"
              style={{
                top: s.top,
                width: s.w,
                height: s.h,
                paddingLeft: INDENT,
                fontSize: s.size,
                background: bg,
                color: ink,
                zIndex: on ? 50 + i : i + 1,
                transformOrigin: `${INDENT}px 50%`,
                boxShadow: on ? '0 0 0 4px #fff, 0 10px 30px rgba(0,0,0,0.55)' : '0 6px 16px rgba(0,0,0,0.45)',
              }}
            >
              {/* Bocken poppar fram framför texten när pillret är valt */}
              <motion.span
                initial={false}
                animate={{ width: on ? s.h * 0.58 + 10 : 0, opacity: on ? 1 : 0 }}
                transition={{ type: 'spring', stiffness: 500, damping: 26 }}
                className="flex shrink-0 items-center overflow-hidden"
              >
                <motion.span
                  key={pulse[o.id] ?? 0}
                  initial={{ scale: 0.2, rotate: -90 }}
                  animate={{ scale: on ? [0.2, 1.3, 1] : 0.2, rotate: 0 }}
                  transition={{ duration: 0.35 }}
                  className="grid shrink-0 place-items-center rounded-full"
                  style={{ width: s.h * 0.58, height: s.h * 0.58, background: ink, color: bg }}
                >
                  <Check size={s.h * 0.34} strokeWidth={3.5} />
                </motion.span>
              </motion.span>
              <motion.span key={`t${pulse[o.id] ?? 0}`} animate={{ scale: pulse[o.id] ? [1, 1.12, 1] : 1 }} transition={{ duration: 0.3 }} className="origin-left whitespace-nowrap">
                {o.label}
              </motion.span>
            </motion.button>
          )
        })}
      </div>
      <p className="h-5 shrink-0 pt-1 text-center text-[13px] text-white/55">
        {selected.length ? `${selected.length} valda · tryck igen för att ta bort` : 'Tryck på allt som stämmer'}
      </p>
    </div>
  )
}
