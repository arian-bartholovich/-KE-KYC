import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { pressable, sheetSpring, spring } from '../styles/motion'

/** Mörk ton bakom ark och dialoger. */
function Scrim({ onClick }: { onClick?: () => void }) {
  return (
    <motion.div
      className="fixed inset-0 z-40 bg-[#05031280]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClick}
    />
  )
}

function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
}

/** Frostat ark som glider in från höger med fjädring. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEscape(open, onClose)
  return (
    <AnimatePresence>
      {open && (
        <>
          <Scrim onClick={onClose} />
          <motion.aside
            role="dialog"
            aria-label={title}
            initial={{ x: '105%' }}
            animate={{ x: 0 }}
            exit={{ x: '105%' }}
            transition={sheetSpring}
            className="glass-strong fixed bottom-3 right-3 top-3 z-50 flex w-[440px] flex-col overflow-hidden"
            style={{ borderRadius: 28 }}
          >
            <div className="flex items-center justify-between px-6 pb-2 pt-5">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">{title}</span>
              <motion.button type="button" {...pressable} onClick={onClose} aria-label="Stäng" className="glass-pill grid h-8 w-8 place-items-center">
                <X size={16} strokeWidth={1.5} />
              </motion.button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 pb-8">{children}</div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}

/** Bekräftelsedialog i mitten av skärmen. */
export function Dialog({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  useEscape(open, onClose)
  return (
    <AnimatePresence>
      {open && (
        <>
          <Scrim onClick={onClose} />
          <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center p-6">
            <motion.div
              role="alertdialog"
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={spring}
              className="glass-strong pointer-events-auto w-full max-w-md p-7"
              style={{ borderRadius: 28 }}
            >
              {children}
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  )
}

/** Toast nere till höger som försvinner av sig själv. */
export function Toast({ message, onDone }: { message: string | null; onDone: () => void }) {
  useEffect(() => {
    if (!message) return
    const t = setTimeout(onDone, 3200)
    return () => clearTimeout(t)
  }, [message, onDone])
  return (
    <div className="pointer-events-none fixed bottom-6 right-6 z-[60]">
      <AnimatePresence>
        {message && (
          <motion.div
            key={message}
            initial={{ opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={spring}
            className="glass-strong flex items-center gap-3 rounded-full px-5 py-3 text-sm font-medium"
          >
            <CheckCircle2 size={18} strokeWidth={1.5} className="text-green" />
            {message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Segmenterad kontroll i iOS-stil med glidande markering. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  id,
}: {
  options: Array<{ value: T; label: string }>
  value: T
  onChange: (v: T) => void
  /** Unikt namn så att flera kontroller på samma sida inte delar markering */
  id: string
}) {
  return (
    <div className="glass-pill inline-flex gap-0.5 p-1" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`relative rounded-full px-4 py-1.5 text-sm font-medium ${value === o.value ? 'text-text' : 'text-muted'}`}
        >
          {value === o.value && <motion.span layoutId={`seg-${id}`} transition={spring} className="absolute inset-0 rounded-full bg-white/18 shadow-sm" />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  )
}
