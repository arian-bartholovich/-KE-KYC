import { AnimatePresence, motion } from 'framer-motion'
import { Search, X } from 'lucide-react'
import { useState } from 'react'
import { countryName, searchCountries } from '../countries'
import type { GameProps } from '../types'

/**
 * Länder med sökruta överst. Alla länder ser exakt likadana ut, inget är förmarkerat.
 * Reserv: en enkel lista. Globen (WorldGlobe) används som standard för gameType "countries".
 */
export default function CountryPicker({ question, value, onChange }: GameProps) {
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<string[]>(value?.answer ?? [])
  const list = searchCountries(query).slice(0, 60)

  const single = !!question.settings.single

  function toggle(code: string, method: 'tap' | 'keyboard' = 'tap') {
    const next = picked.includes(code) ? picked.filter((x) => x !== code) : single ? [code] : [...picked, code]
    setPicked(next)
    onChange(next.length ? { questionId: question.id, answer: next, inputMethod: method } : null)
  }

  return (
    <div className="flex h-full flex-col @3xl:max-w-[560px]">
      <label className="kyc-field flex shrink-0 items-center gap-2 !rounded-full px-4 py-3">
        <Search size={18} strokeWidth={1.75} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && list[0] && toggle(list[0].code, 'keyboard')}
          placeholder="Sök land"
          className="w-full bg-transparent text-[16px] outline-none placeholder:text-[var(--sc-tint)]"
          aria-label="Sök land"
        />
      </label>

      <div className="mt-2 flex min-h-[34px] shrink-0 flex-wrap gap-1.5">
        <AnimatePresence initial={false}>
          {picked.map((c) => (
            <motion.button
              key={c}
              layout
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              type="button"
              onClick={() => toggle(c)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--sc-fg)] px-3 py-1.5 text-[14px] text-[var(--sc-bg)]"
            >
              {countryName(c)} <X size={13} />
            </motion.button>
          ))}
        </AnimatePresence>
      </div>

      <ul className="mt-1 min-h-0 flex-1 overflow-y-auto border-t-[1.5px] border-[var(--sc-line)] [scrollbar-width:none]">
        {list.map((c) => (
          <li key={c.code}>
            <button
              type="button"
              aria-pressed={picked.includes(c.code)}
              onClick={() => toggle(c.code)}
              className="flex w-full items-center justify-between border-b-[1.5px] border-[var(--sc-line)] px-1 py-3 text-left text-[16px] tracking-[-0.01em] aria-pressed:font-semibold"
            >
              {c.name}
              <span className={`h-5 w-5 rounded-full border-[1.5px] ${picked.includes(c.code) ? 'border-[var(--sc-fg)] bg-[var(--sc-fg)]' : 'border-[var(--sc-line)]'}`} />
            </button>
          </li>
        ))}
        {!list.length && <li className="px-4 py-4 text-[15px] opacity-70">Inget land matchar.</li>}
      </ul>
    </div>
  )
}
