import type { CSSProperties, ReactNode } from 'react'
import brand from '../data/white-label.json'

export { brand }

/**
 * Vitmärkt behållare för kundens app. Sätter bankens färger som CSS-variabler
 * (--brand, --app-bg …) så att spelen och ramen automatiskt får bankens utseende.
 * En annan bank = andra värden i src/data/white-label.json.
 */
export default function BrandApp({ children, className = '' }: { children: ReactNode; className?: string }) {
  const c = brand.colors
  const vars = {
    '--brand': c.brand,
    '--brand-ink': c.brandInk,
    '--brand-soft': c.brandSoft,
    '--app-bg': c.background,
    '--app-surface': c.surface,
    '--app-ink': c.ink,
    '--app-muted': c.muted,
    '--app-line': c.line,
  } as CSSProperties
  return (
    <div className={`app h-full ${className}`} style={vars}>
      {children}
    </div>
  )
}

/** Bankens logga: en enkel bokstav i bankens färg + namnet. */
export function BrandLogo() {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="grid h-6 w-6 place-items-center rounded-[6px] bg-[var(--brand)] text-[13px] font-bold text-[var(--brand-ink)]">
        {brand.logoLetter}
      </span>
      <span className="text-[15px] font-semibold tracking-[-0.01em]">{brand.name}</span>
    </span>
  )
}

/** Den enda platsen ÅKE syns i kundens app. */
export function PoweredBy() {
  return <p className="text-center text-[10px] tracking-[0.04em] text-[var(--app-muted)] opacity-70">{brand.poweredBy}</p>
}
