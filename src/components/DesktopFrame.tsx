import { motion } from 'framer-motion'
import { Lock } from 'lucide-react'
import type { ReactNode } from 'react'
import { hardEase } from '../styles/motion'
import BrandApp, { brand } from './BrandApp'

/** Webbläsarfönster för kundens upplevelse på dator. Samma innehåll som i telefonramen. */
export default function DesktopFrame({ children }: { children: ReactNode }) {
  const host = `${brand.name.toLowerCase().replace(/[^a-z0-9]/g, '')}.se`
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: hardEase }}
      className="flex h-[calc(100vh-96px)] w-[calc(100%-64px)] max-w-[1400px] flex-col overflow-hidden rounded-[14px] bg-white ring-1 ring-black/40"
    >
      <div className="flex h-10 shrink-0 items-center gap-4 border-b border-black/10 bg-[#f3f3f1] px-4">
        <span className="flex gap-1.5">
          <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
          <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
          <span className="h-3 w-3 rounded-full bg-[#28c840]" />
        </span>
        <span className="mx-auto flex items-center gap-1.5 rounded-md bg-white px-4 py-1 text-[12px] text-black/60">
          <Lock size={11} />
          {host}/oppna-konto
        </span>
        <span className="w-[54px]" />
      </div>
      <BrandApp className="relative min-h-0 flex-1">
        <div className="absolute inset-0">{children}</div>
      </BrandApp>
    </motion.div>
  )
}
