import { animate, AnimatePresence, motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion'
import { Check, RotateCcw, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { contrast } from '../look'
import type { GameInput, GameResult, Scene } from '../types'
import { shuffle } from './shared'

/**
 * SwipeDeck: flera ja/nej-frågor i en hög färgglada kort. Svep höger = Ja, vänster = Nej
 * (eller tryck på knapparna). Ett svep per fråga, så flera frågor ryms på en skärm.
 * Används när alla frågor på en skärm har "game": "swipe" i questions.json.
 * Svaren kan göras om: tryck på ett besvarat kort i listan under.
 */

const CARD_COLORS = ['#F5FF00', '#00E05A', '#FF7A00', '#3D5BFF', '#FF5FB8', '#FF3B3B', '#00D4FF']
/** Korttexten är fet och stor (stor text i WCAG): vit om den når 3:1, annars svart. */
const inkOn = (bg: string) => (contrast('#ffffff', bg) >= 3 ? '#ffffff' : '#000000')

export interface DeckProps {
  questions: GameInput[]
  values: Record<string, GameResult | null>
  onAnswer: (questionId: string, result: GameResult | null) => void
  scene: Scene
}

type Dir = 'ja' | 'nej'

export default function SwipeDeck({ questions, values, onAnswer, scene }: DeckProps) {
  // Färgerna slumpas när skärmen visas, men undviker scenens egen bakgrund
  const colors = useMemo(() => {
    const list = shuffle(CARD_COLORS).filter((c) => contrast(c, scene.color) > 1.25)
    return Object.fromEntries(questions.map((q, i) => [q.id, list[i % list.length]]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [fling, setFling] = useState<{ id: string; dir: Dir } | null>(null)
  const left = questions.filter((q) => !values[q.id])
  const done = questions.filter((q) => values[q.id])
  const top = left[0]

  const answer = (q: GameInput, dir: Dir, method: 'tap' | 'drag') => {
    setFling(null)
    onAnswer(q.id, { questionId: q.id, answer: [dir], inputMethod: method })
  }
  const labelOf = (q: GameInput, id: string) => q.options.find((o) => o.id === id)?.label ?? id

  return (
    <div className="flex h-full min-h-[300px] flex-col">
      {/* Högen */}
      <div className="relative min-h-0 flex-1">
        <AnimatePresence>
          {left
            .slice(0, 3)
            .reverse()
            .map((q) => {
              const depth = left.indexOf(q)
              return (
                <SwipeCard
                  key={q.id}
                  q={q}
                  color={colors[q.id]}
                  depth={depth}
                  number={questions.indexOf(q) + 1}
                  total={questions.length}
                  fling={fling?.id === q.id ? fling.dir : null}
                  onDone={(dir, method) => answer(q, dir, method)}
                />
              )
            })}
        </AnimatePresence>
        {!top && (
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="absolute inset-0 grid place-items-center text-center">
            <div>
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[var(--sc-fg)] text-[var(--sc-bg)]">
                <Check size={30} strokeWidth={2.5} />
              </span>
              <p className="mt-3 text-[20px] font-medium tracking-[-0.02em]">Klart! {questions.length} svar</p>
            </div>
          </motion.div>
        )}
      </div>

      {/* Knappar för den som inte vill svepa */}
      {top ? (
        <div className="mt-4 flex shrink-0 items-center justify-center gap-6">
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={() => setFling({ id: top.id, dir: 'nej' })}
            className="grid h-16 w-16 place-items-center rounded-full border-[1.5px] border-[var(--sc-line)]"
            aria-label={`${labelOf(top, 'nej')}: ${top.title}`}
          >
            <X size={26} strokeWidth={2.2} />
          </motion.button>
          <span className="w-16 text-center text-[13px] text-[var(--sc-tint)]">svep</span>
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={() => setFling({ id: top.id, dir: 'ja' })}
            className="grid h-16 w-16 place-items-center rounded-full bg-[var(--sc-fg)] text-[var(--sc-bg)]"
            aria-label={`${labelOf(top, 'ja')}: ${top.title}`}
          >
            <Check size={26} strokeWidth={2.4} />
          </motion.button>
        </div>
      ) : null}

      {/* Besvarade kort: tryck för att göra om */}
      {done.length > 0 && (
        <ul className="mt-3 flex shrink-0 flex-col gap-1.5">
          {done.map((q) => (
            <motion.li key={q.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <button
                type="button"
                onClick={() => onAnswer(q.id, null)}
                className="flex w-full items-center gap-3 rounded-full py-2 pl-2 pr-4 text-left"
                style={{ background: colors[q.id], color: inkOn(colors[q.id]) }}
                aria-label={`Gör om: ${q.title}`}
              >
                <span className="grid h-8 min-w-14 place-items-center rounded-full bg-black/85 px-3 text-[13px] font-bold text-white">{labelOf(q, values[q.id]!.answer[0])}</span>
                <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{q.title}</span>
                <RotateCcw size={15} className="shrink-0 opacity-70" />
              </button>
            </motion.li>
          ))}
        </ul>
      )}
    </div>
  )
}

function SwipeCard({
  q,
  color,
  depth,
  number,
  total,
  fling,
  onDone,
}: {
  q: GameInput
  color: string
  depth: number
  number: number
  total: number
  fling: Dir | null
  onDone: (dir: Dir, method: 'tap' | 'drag') => void
}) {
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-220, 220], [-16, 16])
  const yes = useTransform(x, [20, 110], [0, 1])
  const no = useTransform(x, [-110, -20], [1, 0])
  const ink = inkOn(color)
  const isTop = depth === 0
  // Korten under ligger lite snett och lägre, som en hög
  const tilt = depth === 0 ? 0 : depth % 2 ? -4 : 3.5

  const out = (dir: Dir, method: 'tap' | 'drag') => {
    animate(x, dir === 'ja' ? 520 : -520, { duration: 0.32, ease: [0.3, 0.6, 0.3, 1] }).then(() => onDone(dir, method))
  }

  useEffect(() => {
    if (fling && isTop) out(fling, 'tap')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fling])

  const end = (_: unknown, info: PanInfo) => {
    if (info.offset.x > 100 || info.velocity.x > 600) out('ja', 'drag')
    else if (info.offset.x < -100 || info.velocity.x < -600) out('nej', 'drag')
    else animate(x, 0, { type: 'spring', stiffness: 420, damping: 26 })
  }

  return (
    <motion.div
      className="absolute inset-x-1 top-0 bottom-2 flex touch-none select-none flex-col rounded-[34px] p-6 shadow-[0_18px_40px_-22px_rgba(0,0,0,0.55)]"
      style={{ x, rotate: isTop ? rotate : tilt, background: color, color: ink, zIndex: 10 - depth }}
      initial={{ scale: 0.9, y: 30, opacity: 0 }}
      animate={{ scale: 1 - depth * 0.05, y: depth * 14, opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.15 } }}
      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
      drag={isTop ? 'x' : false}
      dragElastic={0.9}
      dragMomentum={false}
      onDragEnd={end}
      whileDrag={{ scale: 1.02 }}
    >
      <p className="text-[13px] font-semibold opacity-70">
        {number} / {total}
      </p>
      <p className="mt-auto text-[29px] font-bold leading-[1.08] tracking-[-0.03em]">{q.title}</p>
      <div className="mt-5 flex items-center justify-between text-[13px] font-semibold opacity-70">
        <span>← Nej</span>
        <span>Ja →</span>
      </div>
      {/* Stämplar som syns när kortet dras */}
      {isTop && (
        <>
          <motion.span style={{ opacity: yes, borderColor: ink }} className="absolute left-6 top-12 -rotate-12 rounded-[14px] border-[3px] px-3 py-1 text-[30px] font-black tracking-[0.02em]">
            JA
          </motion.span>
          <motion.span style={{ opacity: no, borderColor: ink }} className="absolute right-6 top-12 rotate-12 rounded-[14px] border-[3px] px-3 py-1 text-[30px] font-black tracking-[0.02em]">
            NEJ
          </motion.span>
        </>
      )}
    </motion.div>
  )
}
