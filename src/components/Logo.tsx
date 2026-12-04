import { motion, useReducedMotion } from 'framer-motion'

/** ÅKE-ordmärket med en liten animerad glöd bakom. */
export default function Logo({ size = 'lg' }: { size?: 'sm' | 'lg' }) {
  const reduce = useReducedMotion()
  const big = size === 'lg'
  return (
    <div className="relative inline-block">
      <motion.div
        aria-hidden
        className="absolute inset-0 -z-10 rounded-full"
        style={{ background: 'var(--accent-gradient)', filter: `blur(${big ? 56 : 18}px)` }}
        initial={{ opacity: 0.35, scale: 0.9 }}
        animate={reduce ? { opacity: 0.4 } : { opacity: [0.3, 0.55, 0.3], scale: [0.9, 1.05, 0.9] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
      />
      <span
        className={`text-gradient block font-bold leading-none ${big ? 'text-[148px]' : 'text-2xl'}`}
        style={{
          letterSpacing: '-0.045em',
          // Den stora logotypen får en rikare gradient i färgerna från bild 2
          ...(big && { backgroundImage: 'linear-gradient(115deg, #ffb07a 0%, #e47bd8 30%, #c98bff 55%, #7c7cff 80%, #5ec8ff 100%)' }),
        }}
      >
        ÅKE
      </span>
    </div>
  )
}
