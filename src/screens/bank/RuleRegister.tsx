import { Search } from 'lucide-react'
import { useState } from 'react'
import { rules } from '../../engine/data'
import type { RuleType } from '../../engine/types'
import { RuleChip } from './ui'

const filters: Array<{ id: RuleType | 'alla'; label: string }> = [
  { id: 'alla', label: 'Alla' },
  { id: 'Lag', label: 'Lag' },
  { id: 'Myndighetsföreskrift', label: 'Föreskrift' },
  { id: 'Bankpolicy', label: 'Policy' },
]

/** Regelregistret: alla regler ÅKE får hänvisa till. Sökbart och filtrerbart. */
export default function RuleRegister() {
  const [q, setQ] = useState('')
  const [type, setType] = useState<RuleType | 'alla'>('alla')
  const list = rules.filter(
    (r) => (type === 'alla' || r.type === type) && `${r.chip} ${r.title} ${r.summary}`.toLowerCase().includes(q.toLowerCase()),
  )
  return (
    <div className="mx-auto max-w-[1120px] px-10 pb-24 pt-14">
      <h1 className="serif text-[52px] font-medium leading-tight">Regelregister</h1>
      <p className="mt-2 text-[18px] text-[var(--bk-muted)]">
        Verifierat 2026-11-20 · v1.4.2. ÅKE hänvisar bara till regler som finns här.
      </p>

      <div className="mt-8 flex items-center gap-4">
        <label className="bk-card flex flex-1 items-center gap-3 px-5 py-3">
          <Search size={18} strokeWidth={1.5} className="text-[var(--bk-faint)]" />
          <input className="bk-input" placeholder="Sök regel, paragraf eller ord…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <div className="flex rounded-[12px] bg-[var(--bk-side)] p-1">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setType(f.id)}
              className={`rounded-[9px] px-4 py-2 text-[15.5px] ${type === f.id ? 'bg-[var(--bk-input)] shadow-[0_1px_2px_rgba(0,0,0,0.08)]' : 'text-[var(--bk-muted)]'}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <ul className="bk-card mt-6 divide-y divide-[var(--bk-line)]">
        {list.map((r) => (
          <li key={r.id} className="grid grid-cols-[200px_1fr_160px] items-start gap-6 px-8 py-6">
            <div>
              <RuleChip id={r.id} />
            </div>
            <div>
              <p className="serif text-[20px] font-medium leading-snug">{r.title}</p>
              <p className="mt-2 text-[15.5px] leading-relaxed text-[var(--bk-muted)]">{r.summary}</p>
            </div>
            <div className="text-right text-[14.5px] text-[var(--bk-muted)]">
              {r.type}
              <br />
              {r.layer}
            </div>
          </li>
        ))}
        {!list.length && <li className="px-8 py-10 text-[var(--bk-muted)]">Ingen regel matchar sökningen.</li>}
      </ul>
    </div>
  )
}
