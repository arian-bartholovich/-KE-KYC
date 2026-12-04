/**
 * Trädet: ersätter poängen. Varje svar fyller ringen runt trädet, och när kunden skickat in
 * planterar banken ett riktigt träd. Ringen fylls för ATT svara, aldrig för VAD kunden svarar.
 */
import { animate, AnimatePresence, motion, useMotionValue, useMotionValueEvent } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { brand } from '../components/BrandApp'

/* ---------- Räknaren: planterade träd ---------- */
// Demo: ett påhittat startvärde plus alla som skickat in i den här webbläsaren.
const TREES_BEFORE = 12_847
const KEY = 'ake-trad-planterade'
export function treesPlanted() {
  try {
    return TREES_BEFORE + Number(localStorage.getItem(KEY) ?? 0)
  } catch {
    return TREES_BEFORE
  }
}
/** Anropas när kunden har skickat in: ett träd till. */
export function plantTree() {
  try {
    localStorage.setItem(KEY, String(Number(localStorage.getItem(KEY) ?? 0) + 1))
  } catch {
    /* ingen lagring */
  }
}

/** Ringen med trädet i mitten. Kanten är laddningsringen. */
function TreeRing({ g, size, stroke, plain }: { g: number; size: number; stroke: number; plain?: boolean }) {
  const R = size / 2 - stroke / 2 - (plain ? 0.5 : 2.6)
  const L = 2 * Math.PI * R
  const full = g >= 0.999
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="absolute inset-0 -rotate-90">
      {!plain && <circle cx={size / 2} cy={size / 2} r={R + stroke / 2 + 1.2} fill="#000" />}
      <circle cx={size / 2} cy={size / 2} r={R} fill={plain ? 'none' : '#fff'} stroke={plain ? '#EBEBEB' : '#E3E3E3'} strokeWidth={stroke} />
      {g > 0.005 && (
        <circle cx={size / 2} cy={size / 2} r={R} fill="none" stroke={full ? '#00C853' : '#12B347'} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * (1 - g)} />
      )}
    </svg>
  )
}

/** Uppe till höger: 🌳 i en cirkel, och cirkelns kant är laddningsringen. */
export function TreeChip({ grow }: { grow: number }) {
  const mv = useMotionValue(grow)
  const [shown, setShown] = useState(grow)
  const [pop, setPop] = useState<number | null>(null)
  const prev = useRef(grow)
  useMotionValueEvent(mv, 'change', setShown)
  useEffect(() => {
    if (grow === prev.current) return
    if (grow > prev.current) setPop(Date.now())
    prev.current = grow
    const c = animate(mv, grow, { duration: 1, ease: [0.2, 0.8, 0.2, 1] })
    return () => c.stop()
  }, [grow, mv])
  const [open, setOpen] = useState(false)
  const btn = useRef<HTMLButtonElement>(null)
  const S = 40
  const g = Math.max(0, Math.min(1, shown))
  const host = btn.current?.closest('.kyc') as HTMLElement | null
  return (
    <>
      <button ref={btn} type="button" onClick={() => setOpen(true)} className="relative inline-block" aria-label={`Ditt träd: ${Math.round(g * 100)} procent. Visa mer`}>
        <motion.span key={pop ?? 0} animate={{ scale: [1, 1.25, 1] }} transition={{ duration: 0.45 }} className="relative grid place-items-center" style={{ width: S, height: S }}>
          <TreeRing g={g} size={S} stroke={4} />
          <span className="relative text-[19px] leading-none" style={{ transform: `scale(${0.75 + 0.25 * g})` }}>
            🌳
          </span>
        </motion.span>
        <AnimatePresence>
          {pop && (
            <motion.span
              key={pop}
              initial={{ y: 0, opacity: 0, scale: 0.6 }}
              animate={{ y: -30, opacity: [0, 1, 1, 0], scale: 1.1 }}
              transition={{ duration: 1.1 }}
              onAnimationComplete={() => setPop(null)}
              className="pointer-events-none absolute left-1/2 top-0 -ml-2 text-[16px]"
            >
              🌱
            </motion.span>
          )}
        </AnimatePresence>
      </button>
      {host && createPortal(<AnimatePresence>{open && <TreeInfo grow={g} onClose={() => setOpen(false)} />}</AnimatePresence>, host)}
    </>
  )
}

/** Infoskärmen när man trycker på trädet. Lugn och minimalistisk, i samma stil som resten. */
function TreeInfo({ grow, onClose }: { grow: number; onClose: () => void }) {
  const [count] = useState(treesPlanted)
  const mv = useMotionValue(Math.max(0, count - 180))
  const [shown, setShown] = useState(mv.get())
  useMotionValueEvent(mv, 'change', (v) => setShown(Math.round(v)))
  useEffect(() => {
    const c = animate(mv, count, { duration: 1.1, ease: [0.2, 0.8, 0.2, 1] })
    return () => c.stop()
  }, [mv, count])
  const pct = Math.round(grow * 100)
  return (
    <motion.div
      className="absolute inset-0 z-[70] flex items-end bg-black/45"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tree-title"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 420, damping: 38 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full rounded-t-[28px] bg-white px-6 pb-[calc(var(--safe-bottom,0px)+22px)] pt-7 text-black"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="tree-title" className="text-[27px] font-normal leading-[1.02] tracking-[-0.04em]">
            Svara klart
            <span className="block text-black/40">vi planterar ett träd</span>
          </h2>
          <span className="relative grid shrink-0 place-items-center" style={{ width: 64, height: 64 }}>
            <TreeRing g={grow} size={64} stroke={3} plain />
            <span className="relative text-[28px] leading-none">🌳</span>
          </span>
        </div>
        <p className="mt-4 text-[15px] leading-relaxed text-black/60">
          När du har svarat på alla frågor och skickat in planterar {brand.name} ett riktigt träd i ditt namn. Det kostar dig ingenting.
        </p>

        <div className="mt-6 grid grid-cols-2 border-t border-black/10 pt-4">
          <div>
            <p className="text-[12px] text-black/45">Ditt träd</p>
            <p className="mt-1 text-[34px] font-normal leading-none tracking-[-0.04em] tabular-nums">{pct} %</p>
          </div>
          <div>
            <p className="text-[12px] text-black/45">Planterade hittills</p>
            <p className="mt-1 text-[34px] font-normal leading-none tracking-[-0.04em] tabular-nums">{shown.toLocaleString('sv-SE')}</p>
          </div>
        </div>

        <button type="button" onClick={onClose} className="mt-7 h-14 w-full rounded-full bg-black text-[17px] font-medium text-white">
          Fortsätt svara
        </button>
      </motion.div>
    </motion.div>
  )
}
