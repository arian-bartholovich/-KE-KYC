import { motion, useReducedMotion } from 'framer-motion'

/**
 * Stora, mjukt suddiga färgklickar som långsamt driver bakom glaset.
 * Färgerna kommer från referensbilderna (via tokens.css).
 */
const blobs = [
  { color: 'var(--blob-violet)', size: 620, x: '-8%', y: '-12%', dx: 60, dy: 40, dur: 26 },
  { color: 'var(--blob-blue)', size: 560, x: '62%', y: '-8%', dx: -50, dy: 60, dur: 30 },
  { color: 'var(--blob-magenta)', size: 480, x: '30%', y: '55%', dx: 70, dy: -40, dur: 34 },
  { color: 'var(--blob-orange)', size: 380, x: '78%', y: '62%', dx: -40, dy: -50, dur: 28 },
  { color: 'var(--blob-cyan)', size: 340, x: '-4%', y: '68%', dx: 50, dy: -30, dur: 32 },
]

export default function AmbientBackground() {
  const reduce = useReducedMotion()
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-bg print:hidden">
      {blobs.map((b, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            left: b.x,
            top: b.y,
            width: b.size,
            height: b.size,
            background: `radial-gradient(circle at 50% 50%, ${b.color} 0%, transparent 68%)`,
            opacity: 'var(--blob-opacity)',
            filter: 'blur(60px)',
          }}
          animate={reduce ? undefined : { x: [0, b.dx, 0], y: [0, b.dy, 0], scale: [1, 1.08, 1] }}
          transition={{ duration: b.dur, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}
      {/* Svag vinjett så att texten håller kontrast */}
      <div
        className="absolute inset-0"
        style={{ background: 'radial-gradient(ellipse at 50% 40%, transparent 40%, var(--bg-deep) 100%)' }}
      />
    </div>
  )
}
