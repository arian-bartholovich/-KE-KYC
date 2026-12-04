import { useState } from 'react'
import { countryName } from '../countries'
import type { GameProps } from '../types'

const MISSING = 'saknas'

/**
 * Skatteregistreringsnummer per land. Länderna kommer från tidigare svar (motorn skickar dem som settings.countries).
 * Varje land: skriv numret eller tryck "Har inget nummer". Fortsätt tänds när alla länder har ett svar.
 * Sparas som answer = länder, freeText = "NO: 123; US: saknas".
 */
export default function TaxNumbers({ question, value, onChange }: GameProps) {
  const countries = (question.settings.countries as string[]) ?? []
  const initial: Record<string, string> = Object.fromEntries(
    (value?.freeText ?? '')
      .split('; ')
      .filter(Boolean)
      .map((p) => p.split(': ') as [string, string]),
  )
  const [values, setValues] = useState<Record<string, string>>(initial)

  function update(code: string, v: string) {
    const next = { ...values, [code]: v }
    setValues(next)
    const done = countries.every((c) => (next[c] ?? '').trim().length > 0)
    onChange(
      done
        ? { questionId: question.id, answer: countries, freeText: countries.map((c) => `${c}: ${next[c].trim()}`).join('; '), inputMethod: 'keyboard' }
        : null,
    )
  }

  return (
    <div className="space-y-4 @3xl:max-w-[560px]">
      {countries.map((c) => {
        const missing = values[c] === MISSING
        return (
          <div key={c} className="border-t-[1.5px] border-[var(--sc-line)] pt-3">
            <p className="text-[17px] font-medium tracking-[-0.01em] @3xl:text-[21px]">{countryName(c)}</p>
            <div className="mt-2 flex gap-2">
              <input
                value={missing ? '' : (values[c] ?? '')}
                disabled={missing}
                onChange={(e) => update(c, e.target.value)}
                placeholder="Skattenummer"
                aria-label={`Skattenummer ${countryName(c)}`}
                className="kyc-field h-12 min-w-0 flex-1 !rounded-full px-5 text-[16px] disabled:opacity-40"
              />
              <button type="button" aria-pressed={missing} onClick={() => update(c, missing ? '' : MISSING)} className="kyc-chip shrink-0 !px-4">
                Har inget nummer
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
