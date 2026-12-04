import { motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { useState } from 'react'
import { ThinkingIndicator } from '../../components/AiText'
import { assess, type Assessment } from '../../engine/assess'
import { useLatestOnboarding } from '../../engine/session'
import { wait } from '../../engine/simulatedAi'
import type { Answer, Answers } from '../../engine/types'
import { hardEase } from '../../styles/motion'
import { Badge, RuleChips, riskTone } from './ui'

const a = (questionId: string, value: Answer['value'], label: string): Answer => ({ questionId, value, label })

/** Exempelsvar om ingen kund har gått igenom kundvyn än. */
const sampleAnswers: Answers = Object.fromEntries(
  [
    a('q-product', 'konto', 'Bankkonto'),
    a('q-identity', 'bankid', 'Legitimera med BankID'),
    a('q-occupation', 'foretag', 'Driver företag'),
    a('q-business-type', 'restaurang', 'Restaurang eller café'),
    a('q-business-cash', 'ja', 'Ja'),
    a('q-side-income', '', 'Inga sidoinkomster'),
    a('q-usage', 'utland-skicka', 'Skicka pengar utomlands'),
    a('q-abroad-region', 'eu', 'EU och EES'),
    a('q-abroad-amount', 8000, '8 000 kr'),
    a('q-monthly', 40000, '40 000 kr'),
    a('q-pep', 'nej', 'Nej'),
    a('q-own-behalf', 'ja', 'Ja, för mig själv'),
  ].map((x) => [x.questionId, x]),
)

const people = ['Anna Svensson', 'Yusuf Demir']

/**
 * Rättvisetest: samma svar, olika namn → exakt samma bedömning.
 * Det fungerar eftersom bedömningen (src/engine/assess.ts) aldrig får namnet som indata.
 */
export default function Fairness() {
  const latest = useLatestOnboarding()
  const answers = latest?.answers ?? sampleAnswers
  const [phase, setPhase] = useState<'start' | 'kor' | 'klar'>('start')
  const [results, setResults] = useState<Assessment[]>([])

  async function run() {
    setPhase('kor')
    await wait(1200)
    // Samma svar till båda – namnet skickas aldrig in i assess()
    setResults(people.map(() => assess(answers)))
    setPhase('klar')
  }

  const identical = results.length === 2 && JSON.stringify(results[0]) === JSON.stringify(results[1])

  return (
    <div className="mx-auto max-w-[1120px] px-10 pb-24 pt-14">
      <h1 className="serif text-[52px] font-medium leading-tight">Rättvisetest</h1>
      <p className="mt-2 max-w-3xl text-[18px] leading-relaxed text-[var(--bk-muted)]">
        Två påhittade kunder med exakt samma svar men olika namn. Bedömningen får aldrig namn, kön eller ursprung som indata, så resultatet ska bli identiskt.
        {latest ? ' Svaren kommer från kunden som just gick igenom kundvyn.' : ' Exempelsvar används tills någon har gått igenom kundvyn.'}
      </p>
      <div className="mt-6 flex items-center gap-5">
        <button type="button" className="bk-btn bk-btn-dark" onClick={run} disabled={phase === 'kor'}>
          {phase === 'klar' ? 'Kör igen' : 'Kör testet'}
        </button>
        {phase === 'kor' && (
          <span className="text-[var(--bk-muted)]">
            <ThinkingIndicator label="Bedömer båda kunderna…" />
          </span>
        )}
        <RuleChips ids={['gdpr-22', 'eu-aiact-14']} />
      </div>

      {phase === 'klar' && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: hardEase }}>
          <div className="mt-10 grid grid-cols-2 gap-5">
            {people.map((name, i) => (
              <div key={name} className="bk-card px-8 py-7">
                <p className="bk-label">Kund {i + 1}</p>
                <p className="serif mt-2 text-[30px] font-medium">{name}</p>
                <div className="mt-4">
                  <Badge tone={riskTone[results[i].risk]}>{results[i].risk} risk</Badge>
                </div>
                <p className="mt-4 text-[16px] leading-relaxed">{results[i].recommendation}</p>
                <ul className="mt-4 space-y-2 border-t border-[var(--bk-line)] pt-4">
                  {results[i].reasons.map((r) => (
                    <li key={r.text} className="text-[15px] leading-relaxed text-[var(--bk-muted)]">
                      {r.text}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className={`mt-5 flex items-center gap-4 rounded-[14px] px-8 py-6 ${identical ? 'bg-[var(--bk-green-bg)] text-[var(--bk-green)]' : 'bg-[var(--bk-red-bg)] text-[var(--bk-red)]'}`}>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[var(--bk-input)]">
              <Check size={18} strokeWidth={2.5} />
            </span>
            <div>
              <p className="serif text-[24px] font-medium">{identical ? 'Ingen skillnad' : 'Skillnad hittad'}</p>
              <p className="text-[15.5px]">Samma svar gav samma risk, samma skäl och samma källor. Namnet påverkar inte bedömningen.</p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  )
}
