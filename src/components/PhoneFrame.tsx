import { motion } from 'framer-motion'
import { BatteryFull, Signal, Wifi } from 'lucide-react'
import type { ReactNode } from 'react'
import { hardEase } from '../styles/motion'
import BrandApp from './BrandApp'

/**
 * Telefonram för kundens upplevelse på datorn. Innehållet är bankens egen app
 * (vitmärkt via BrandApp), inte ÅKE.
 *
 * Mobilversion senare: allt innehåll ligger i `children`, så en riktig mobilvy kan
 * rendera samma innehåll i helskärm utan ramen.
 */
export default function PhoneFrame({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: hardEase, delay: 0.1 }}
      className="relative"
      style={{ height: 'min(844px, calc(100vh - 96px))', aspectRatio: '390 / 844' }}
    >
      {/* Ram: enkel svart hårdvara, inga glöd eller skuggor */}
      <div className="absolute inset-0 rounded-[54px] bg-[#0b0b0b] p-[10px] ring-1 ring-white/15">
        <BrandApp className="relative overflow-hidden rounded-[44px]">
          {/* Statusrad och Dynamic Island */}
          <div className={`pointer-events-none absolute inset-x-0 top-0 z-30 flex h-12 items-center justify-between px-7 text-[13px] font-semibold ${dark ? 'text-white' : 'text-black'}`}>
            <span>9:41</span>
            <span className="flex items-center gap-1.5">
              <Signal size={14} strokeWidth={2} />
              <Wifi size={14} strokeWidth={2} />
              <BatteryFull size={18} strokeWidth={1.5} />
            </span>
          </div>
          <div className="absolute left-1/2 top-2.5 z-30 h-[30px] w-[108px] -translate-x-1/2 rounded-full bg-black" />

          {/* Innehållet går ända upp under statusraden; --safe-top säger hur mycket luft som behövs */}
          <div className="absolute inset-0" style={{ ['--safe-top' as string]: '48px', ['--safe-bottom' as string]: '14px' }}>
            {children}
          </div>

          {/* Hemindikator */}
          <div className="absolute bottom-2 left-1/2 z-30 h-[5px] w-[120px] -translate-x-1/2 rounded-full bg-black/70" />
        </BrandApp>
      </div>
    </motion.div>
  )
}
