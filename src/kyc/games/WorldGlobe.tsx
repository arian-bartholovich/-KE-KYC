import { geoContains, geoDistance, geoGraticule10, geoOrthographic, geoPath } from 'd3-geo'
import { AnimatePresence, motion } from 'framer-motion'
import { Search, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { countryName, searchCountries } from '../countries'
import { contrast, mix } from '../look'
import type { GameProps } from '../types'
import { loadWorld, type WorldCountry } from '../worldData'
import { calm } from './shared'

const STATELESS = 'statslos'
const ZOOM_MIN = 1
const ZOOM_MAX = 6
/** Arkadfärger för valda länder. Varje valt land får sin egen färg (betyder ingenting). */
const PICK_COLORS = ['#F5FF00', '#00E05A', '#FF7A00', '#FF5FB8', '#00D4FF', '#FF3B3B']
const inkOn = (bg: string) => (contrast('#ffffff', bg) >= 4.5 ? '#ffffff' : '#000000')
const graticule = geoGraticule10()

// ---------- Ljud: kort arkadpip (Web Audio, inga filer) ----------
let audio: AudioContext | null = null
function blip(up: boolean) {
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume()
    const t = audio.currentTime
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = 'square'
    osc.frequency.setValueAtTime(up ? 660 : 520, t)
    osc.frequency.exponentialRampToValueAtTime(up ? 1320 : 260, t + 0.09)
    gain.gain.setValueAtTime(0.06, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12)
    osc.connect(gain).connect(audio.destination)
    osc.start(t)
    osc.stop(t + 0.13)
  } catch {
    /* ljud är en bonus */
  }
}

/**
 * WorldTap: en jordglob i arkadstil. Dra för att snurra, nyp med två fingrar (eller scrolla) för att zooma.
 * Ett tryck på ett land väljer det direkt (tryck igen för att ta bort). Sökrutan överst
 * snurrar och zoomar till landet, så små länder aldrig behöver letas upp.
 * Alla länder ser likadana ut innan de väljs. Inget land är förmarkerat och inga färger betyder risk.
 */
export default function WorldGlobe({ question, value, onChange, scene }: GameProps) {
  const s = question.settings as { multi?: boolean; single?: boolean; stateless?: boolean; exclude?: string[] }
  const multi = !!s.multi && !s.single
  const exclude = new Set(s.exclude ?? [])
  const [world, setWorld] = useState<WorldCountry[] | null>(null)
  const [picked, setPicked] = useState<string[]>(value?.answer ?? [])
  const [query, setQuery] = useState('')
  const [focused, setFocused] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  // Allt som ritas ligger i refs; en ritloop ritar om när något ändrats
  const rot = useRef<[number, number]>([-15, -45]) // börjar över Europa
  const zoom = useRef(1)
  const size = useRef({ w: 300, h: 300 })
  const dirty = useRef(true)
  const idle = useRef(!value) // snurrar sakta tills kunden rör globen
  const tween = useRef<{ from: [number, number]; to: [number, number]; z0: number; z1: number; t0: number; dur: number } | null>(null)
  const pings = useRef<Array<{ code: string; t0: number; color: string }>>([])
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const gesture = useRef<{ x: number; y: number; rot: [number, number]; moved: boolean; dist?: number; zoom?: number } | null>(null)
  const state = useRef({ world, picked })
  state.current = { world, picked }

  const colorOf = (code: string, list = picked) => PICK_COLORS[Math.max(0, list.filter((c) => c !== STATELESS).indexOf(code)) % PICK_COLORS.length]

  useEffect(() => {
    loadWorld().then(setWorld)
  }, [])
  useEffect(() => {
    dirty.current = true
  }, [world, picked, scene.color])

  const projection = useCallback(() => {
    const { w, h } = size.current
    const r = (Math.min(w, h) / 2 - 14) * zoom.current
    return geoOrthographic()
      .scale(r)
      .translate([w / 2, h / 2])
      .rotate([rot.current[0], rot.current[1], 0])
      .clipAngle(90)
  }, [])

  const draw = useCallback(
    (now: number) => {
      const c = canvas.current
      if (!c) return
      const { world: wd, picked: pk } = state.current
      const ctx = c.getContext('2d')!
      const dpr = window.devicePixelRatio || 1
      const { w, h } = size.current
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      const proj = projection()
      const path = geoPath(proj, ctx)
      const [cx, cy] = proj.translate()
      const r = proj.scale()

      // Atmosfär: ett mjukt sken runt globen
      const halo = ctx.createRadialGradient(cx, cy, r * 0.96, cx, cy, r * 1.14)
      halo.addColorStop(0, 'rgba(255,255,255,0.38)')
      halo.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = halo
      ctx.beginPath()
      ctx.arc(cx, cy, r * 1.14, 0, Math.PI * 2)
      ctx.fill()

      // Havet: ljusare uppe till vänster, som en blank kula
      const sea = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r)
      sea.addColorStop(0, mix(scene.color, '#ffffff', 0.18))
      sea.addColorStop(1, mix(scene.color, '#000000', 0.38))
      ctx.beginPath()
      path({ type: 'Sphere' })
      ctx.fillStyle = sea
      ctx.fill()

      // Gradnät
      ctx.beginPath()
      path(graticule)
      ctx.lineWidth = 0.6
      ctx.strokeStyle = 'rgba(255,255,255,0.14)'
      ctx.stroke()

      if (wd) {
        const land = mix(scene.color, '#ffffff', 0.55)
        const border = mix(scene.color, '#000000', 0.25)
        const center: [number, number] = [-rot.current[0], -rot.current[1]]
        for (const country of wd) {
          const on = pk.includes(country.code)
          const fill = on ? colorOf(country.code, pk) : land
          if (country.feature) {
            ctx.beginPath()
            path(country.feature)
            ctx.fillStyle = fill
            ctx.fill()
            ctx.lineWidth = on ? 1.6 : 0.6
            ctx.strokeStyle = on ? '#000000' : border
            ctx.stroke()
          } else if (geoDistance(country.center, center) < Math.PI / 2) {
            const p = proj(country.center)
            if (!p) continue
            ctx.beginPath()
            ctx.arc(p[0], p[1], (on ? 4.5 : 3) * Math.min(2, zoom.current ** 0.5), 0, Math.PI * 2)
            ctx.fillStyle = fill
            ctx.fill()
            if (on) {
              ctx.lineWidth = 1.4
              ctx.strokeStyle = '#000000'
              ctx.stroke()
            }
          }
        }

        // Pling: en ring som växer från landet som just valdes
        pings.current = pings.current.filter((pg) => now - pg.t0 < 700)
        for (const pg of pings.current) {
          const ct = wd.find((x) => x.code === pg.code)
          if (!ct || geoDistance(ct.center, center) > Math.PI / 2) continue
          const p = proj(ct.center)
          if (!p) continue
          const k = (now - pg.t0) / 700
          ctx.beginPath()
          ctx.arc(p[0], p[1], 8 + k * 46, 0, Math.PI * 2)
          ctx.lineWidth = 3 * (1 - k)
          ctx.strokeStyle = `rgba(255,255,255,${1 - k})`
          ctx.stroke()
        }

        // Namnlappar på valda länder
        ctx.font = '700 12px Inter, system-ui, sans-serif'
        ctx.textBaseline = 'middle'
        for (const code of pk) {
          const ct = wd.find((x) => x.code === code)
          if (!ct || geoDistance(ct.center, center) > Math.PI / 2 - 0.08) continue
          const p = proj(ct.center)
          if (!p) continue
          const name = countryName(code)
          const tw = ctx.measureText(name).width
          const bx = p[0] - tw / 2 - 9
          const by = p[1] - 30
          const color = colorOf(code, pk)
          ctx.fillStyle = '#000000'
          ctx.beginPath()
          ctx.roundRect(bx + 2, by + 3, tw + 18, 22, 11)
          ctx.fill()
          ctx.fillStyle = color
          ctx.beginPath()
          ctx.roundRect(bx, by, tw + 18, 22, 11)
          ctx.fill()
          ctx.lineWidth = 1.5
          ctx.strokeStyle = '#000000'
          ctx.stroke()
          ctx.fillStyle = inkOn(color)
          ctx.fillText(name, bx + 9, by + 11.5)
          // liten pinne ner till landet
          ctx.beginPath()
          ctx.moveTo(p[0], by + 22)
          ctx.lineTo(p[0], p[1] - 3)
          ctx.lineWidth = 1.5
          ctx.strokeStyle = '#000000'
          ctx.stroke()
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [projection, scene.color],
  )

  // Ritloopen: tomgångssnurr, mjuka förflyttningar och pling
  useEffect(() => {
    let raf = 0
    const loop = (now: number) => {
      const tw = tween.current
      if (tw) {
        const k = Math.min(1, (now - tw.t0) / tw.dur)
        const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2
        rot.current = [tw.from[0] + (tw.to[0] - tw.from[0]) * e, tw.from[1] + (tw.to[1] - tw.from[1]) * e]
        zoom.current = tw.z0 + (tw.z1 - tw.z0) * e
        if (k >= 1) {
          tween.current = null
        }
        dirty.current = true
      } else if (idle.current && !gesture.current) {
        rot.current = [rot.current[0] + 0.12, rot.current[1]]
        dirty.current = true
      }
      if (pings.current.length) dirty.current = true
      if (dirty.current) {
        dirty.current = false
        draw(now)
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [draw])

  // Storlek: globen fyller ytan (bredare än hög är ok, zoomad glob får fylla hela)
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth
      const h = el.clientHeight
      size.current = { w, h }
      const c = canvas.current!
      const dpr = window.devicePixelRatio || 1
      c.width = w * dpr
      c.height = h * dpr
      c.style.width = `${w}px`
      c.style.height = `${h}px`
      dirty.current = true
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const setZoom = (z: number) => {
    zoom.current = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z))
    dirty.current = true
  }

  /** Snurra (och zooma) mjukt så att landet hamnar mitt på globen. */
  function flyTo(code: string, z?: number) {
    const target = world?.find((c) => c.code === code)
    if (!target) return
    idle.current = false
    const from = rot.current
    let d = -target.center[0] - from[0]
    d = ((((d + 180) % 360) + 360) % 360) - 180 // kortaste vägen runt
    tween.current = {
      from,
      to: [from[0] + d, Math.max(-70, Math.min(70, -target.center[1]))],
      z0: zoom.current,
      z1: z ?? zoom.current,
      t0: performance.now(),
      dur: 800,
    }
  }

  function emit(next: string[], method: 'tap' | 'keyboard') {
    setPicked(next)
    onChange(next.length ? { questionId: question.id, answer: next, inputMethod: method } : null)
  }

  /** Ett tryck väljer landet direkt. Tryck igen på ett valt land för att ta bort det. */
  function toggle(code: string, method: 'tap' | 'keyboard', fly: boolean) {
    if (exclude.has(code)) return
    idle.current = false
    const without = picked.filter((x) => x !== STATELESS)
    const removing = picked.includes(code)
    const next = removing ? picked.filter((x) => x !== code) : multi ? [...without, code] : [code]
    if (!removing) {
      pings.current.push({ code, t0: performance.now(), color: colorOf(code, next) })
      navigator.vibrate?.(8)
    }
    blip(!removing)
    emit(next, method)
    if (fly) {
      // Små länder: zooma in så att de syns
      const ct = world?.find((c) => c.code === code)
      const small = !ct?.feature
      flyTo(code, small ? Math.max(zoom.current, 3) : Math.max(zoom.current, 1.6))
    }
  }

  function hitTest(x: number, y: number): string | null {
    if (!world) return null
    const proj = projection()
    const ll = proj.invert?.([x, y])
    if (!ll) return null
    // Utanför globen?
    const [cx, cy] = proj.translate()
    if (Math.hypot(x - cx, y - cy) > proj.scale()) return null
    const inside = world.find((c) => c.feature && geoContains(c.feature, ll))
    if (inside) return inside.code
    // Små länder och öar: närmaste mittpunkt (större träffyta när man zoomat ut)
    let best: { code: string; d: number } | null = null
    const reach = 0.06 / zoom.current ** 0.5
    for (const c of world) {
      const d = geoDistance(c.center, ll)
      if (d < reach && (!best || d < best.d)) best = { code: c.code, d }
    }
    return best?.code ?? null
  }

  const results = query.trim() ? searchCountries(query).filter((c) => !exclude.has(c.code)).slice(0, 5) : []
  const shown = picked.filter((c) => c !== STATELESS)

  return (
    <div className="flex h-full flex-col @3xl:max-w-[620px]">
      {/* Sökrutan finns alltid överst */}
      <div className="relative z-20 shrink-0">
        <label className="kyc-field flex items-center gap-2 !rounded-full px-4 py-3">
          <Search size={18} strokeWidth={1.75} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 150)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && results[0]) {
                toggle(results[0].code, 'keyboard', true)
                setQuery('')
              }
            }}
            placeholder="Sök land"
            aria-label="Sök land"
            className="w-full bg-transparent text-[16px] outline-none placeholder:text-[var(--sc-tint)]"
          />
        </label>
        <AnimatePresence>
          {focused && results.length > 0 && (
            <motion.ul
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={calm}
              className="absolute inset-x-0 top-full mt-1.5 overflow-hidden rounded-[20px] bg-white text-black shadow-[0_12px_30px_-12px_rgba(0,0,0,0.35)]"
            >
              {results.map((c) => (
                <li key={c.code}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      if (!picked.includes(c.code)) toggle(c.code, 'keyboard', true)
                      else flyTo(c.code)
                      setQuery('')
                    }}
                    className="flex w-full items-center justify-between px-4 py-2.5 text-left text-[15px] hover:bg-black/5"
                  >
                    {c.name}
                    {picked.includes(c.code) && <span className="text-[12px] text-black/50">Vald</span>}
                  </button>
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>

      {/* Valda länder: samma färg som på globen. Tryck för att ta bort. */}
      <div className="mt-2 flex min-h-[34px] shrink-0 flex-wrap gap-1.5">
        {s.stateless && (
          <button
            type="button"
            aria-pressed={picked.includes(STATELESS)}
            onClick={() => emit(picked.includes(STATELESS) ? [] : [STATELESS], 'tap')}
            className="kyc-chip !py-1.5"
          >
            Statslös
          </button>
        )}
        <AnimatePresence initial={false}>
          {shown.map((c) => (
            <motion.button
              key={c}
              layout
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.4, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 520, damping: 22 }}
              type="button"
              onClick={() => toggle(c, 'tap', false)}
              className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-black py-1 pl-3 pr-2 text-[14px] font-bold shadow-[2px_3px_0_#000]"
              style={{ background: colorOf(c), color: inkOn(colorOf(c)) }}
              aria-label={`Ta bort ${countryName(c)}`}
            >
              {countryName(c)} <X size={13} strokeWidth={2.5} />
            </motion.button>
          ))}
        </AnimatePresence>
        {!shown.length && !picked.includes(STATELESS) && <span className="self-center text-[13px] text-[var(--sc-tint)]">Tryck på ett land · nyp för att zooma</span>}
      </div>

      {/* Globen */}
      <div ref={wrap} data-no-candy className="relative mt-1 min-h-0 flex-1">
        <canvas
          ref={canvas}
          className="absolute inset-0 cursor-grab touch-none select-none rounded-[30px] active:cursor-grabbing"
          aria-label="Jordglob. Dra för att snurra, nyp för att zooma, tryck på ett land för att välja det."
          onWheel={(e) => {
            idle.current = false
            setZoom(zoom.current * Math.exp(-e.deltaY * 0.0015))
          }}
          onPointerDown={(e) => {
            try {
              ;(e.target as Element).setPointerCapture(e.pointerId)
            } catch {
              /* går bra utan */
            }
            tween.current = null
            idle.current = false
            pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
            const pts = [...pointers.current.values()]
            if (pts.length === 2) {
              // Två fingrar: nyp för att zooma
              gesture.current = { x: 0, y: 0, rot: [...rot.current] as [number, number], moved: true, dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), zoom: zoom.current }
            } else {
              gesture.current = { x: e.clientX, y: e.clientY, rot: [...rot.current] as [number, number], moved: false }
            }
          }}
          onPointerMove={(e) => {
            if (!pointers.current.has(e.pointerId)) return
            pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
            const g = gesture.current
            if (!g) return
            const pts = [...pointers.current.values()]
            if (g.dist && pts.length >= 2) {
              setZoom(g.zoom! * (Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) / g.dist))
              return
            }
            const dx = e.clientX - g.x
            const dy = e.clientY - g.y
            if (!g.moved && Math.hypot(dx, dy) < 5) return
            g.moved = true
            const k = 160 / (Math.min(size.current.w, size.current.h) * zoom.current)
            rot.current = [g.rot[0] + dx * k, Math.max(-75, Math.min(75, g.rot[1] - dy * k))]
            dirty.current = true
          }}
          onPointerUp={(e) => {
            pointers.current.delete(e.pointerId)
            const g = gesture.current
            if (pointers.current.size > 0) return
            gesture.current = null
            if (!g || g.moved) return
            const r = canvas.current!.getBoundingClientRect()
            const code = hitTest(e.clientX - r.left, e.clientY - r.top)
            if (code) toggle(code, 'tap', false)
          }}
          onPointerCancel={(e) => {
            pointers.current.delete(e.pointerId)
            if (!pointers.current.size) gesture.current = null
          }}
        />
        {!world && <p className="kyc-tint absolute inset-0 grid place-items-center text-[14px]">Laddar globen…</p>}

      </div>
    </div>
  )
}
