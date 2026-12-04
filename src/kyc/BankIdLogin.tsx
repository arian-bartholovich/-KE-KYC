import { AnimatePresence, motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { brand } from '../components/BrandApp'

type Step = 'val' | 'denna' | 'annan' | 'klar'

/**
 * "Logga in med BankID". Simulerad i demon: ingen riktig BankID-koppling.
 * Lägg BankID:s logotyp i public/bankid.png så visas den. Annars visas ordmärket i text.
 */
export default function BankIdLogin({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState<Step>('val')

  // Simulerad BankID: väntar en stund, visar bocken och går sedan vidare
  useEffect(() => {
    if (step === 'val') return
    const t = setTimeout(() => (step === 'klar' ? onDone() : setStep('klar')), step === 'klar' ? 900 : step === 'denna' ? 1800 : 2600)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step])

  return (
    <div className="kyc-dark flex h-full flex-col bg-[#0d0d0f] px-6 pb-6 pt-[calc(var(--safe-top,0px)+12px)] text-white @3xl:grid @3xl:grid-cols-2 @3xl:gap-16 @3xl:px-16 @3xl:py-12">
      {/* Vänster på dator: märke och rubrik */}
      <div className="flex shrink-0 flex-col">
      <BankChip dark />

      <div className="mt-8 @3xl:mt-auto @3xl:pb-4">
        <h1 className="kyc-title">Logga in</h1>
        <p className="kyc-title text-white/35">med BankID</p>
        <p className="mt-4 max-w-[420px] text-[15px] leading-relaxed text-white/70 @3xl:text-[18px]">
          Vi hämtar namn, personnummer och adress automatiskt. Du behöver aldrig skriva in dem.
        </p>
      </div>
      </div>

      {/* Höger på dator: BankID och knappar */}
      <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 items-center justify-center py-6">
        <AnimatePresence mode="wait">
          {step === 'val' && (
            <motion.div key="logo" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}>
              <BankIdMark />
            </motion.div>
          )}
          {step === 'denna' && (
            <motion.div key="denna" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center text-center">
              <Pulse />
              <p className="mt-6 text-[18px]">Öppnar BankID…</p>
              <p className="mt-1 text-[14px] text-white/55">Legitimera dig i appen</p>
            </motion.div>
          )}
          {step === 'annan' && (
            <motion.div key="annan" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center text-center">
              <FakeQr />
              <p className="mt-5 text-[16px]">Skanna QR-koden med BankID-appen</p>
            </motion.div>
          )}
          {step === 'klar' && (
            <motion.div key="klar" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center">
              <span className="grid h-20 w-20 place-items-center rounded-full bg-white text-black">
                <Check size={38} strokeWidth={2.5} />
              </span>
              <p className="mt-5 text-[18px]">Du är inloggad</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="mx-auto w-full max-w-[460px] space-y-2.5">
        <button
          type="button"
          disabled={step !== 'val'}
          onClick={() => setStep('denna')}
          className="h-14 w-full rounded-full bg-white text-[17px] font-medium text-black transition-opacity disabled:opacity-30"
        >
          Öppna BankID
        </button>
        <button
          type="button"
          disabled={step !== 'val'}
          onClick={() => setStep('annan')}
          className="h-14 w-full rounded-full border border-white/25 text-[17px] font-medium text-white transition-opacity disabled:opacity-30"
        >
          BankID på annan enhet
        </button>
        <p className="pt-2 text-center text-[11px] text-white/40">Inloggningen är simulerad i demon · {brand.poweredBy}</p>
      </div>
      </div>
    </div>
  )
}

/** Bankens lilla märke högst upp (vitmärkt). */
export function BankChip({ dark }: { dark?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 self-start text-[14px] font-medium tracking-[-0.01em] ${dark ? 'text-white' : 'text-black'}`}>
      {/* Monokromt märke, som rundlarna i referensbilden */}
      <span className={`grid h-9 w-9 place-items-center rounded-full text-[14px] font-semibold ${dark ? 'bg-white text-black' : 'bg-black text-white'}`}>{brand.logoLetter}</span>
      {brand.name}
    </span>
  )
}

function BankIdMark() {
  const [img, setImg] = useState(true)
  return (
    <div className="grid h-36 w-36 place-items-center rounded-[34px] bg-white @3xl:h-48 @3xl:w-48">
      {img ? (
        <img src="/bankid-512.png" alt="BankID" decoding="async" className="w-[74%] object-contain" onError={() => setImg(false)} />
      ) : (
        <span className="text-[30px] font-extrabold italic tracking-[-0.03em]">
          <span className="text-[#235971]">Bank</span>
          <span className="text-[#479cbe]">ID</span>
        </span>
      )}
    </div>
  )
}

function Pulse() {
  return (
    <div className="relative grid h-28 w-28 place-items-center">
      {[0, 1].map((i) => (
        <motion.span
          key={i}
          className="absolute inset-0 rounded-full border-2 border-white/60"
          animate={{ scale: [0.6, 1.25], opacity: [0.8, 0] }}
          transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.7, ease: 'easeOut' }}
        />
      ))}
      <span className="h-10 w-10 rounded-full bg-white" />
    </div>
  )
}

/** Påhittad QR-kod som byts ut några gånger, som den riktiga. */
function FakeQr() {
  const [seed, setSeed] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setSeed((s) => s + 1), 900)
    return () => clearInterval(t)
  }, [])
  const cells = useMemo(() => Array.from({ length: 21 * 21 }, () => Math.random() > 0.55), [seed])
  const finder = (x: number, y: number) => {
    const inBox = (bx: number, by: number) => x >= bx && x < bx + 7 && y >= by && y < by + 7
    return inBox(0, 0) || inBox(14, 0) || inBox(0, 14)
  }
  return (
    <div className="grid h-44 w-44 grid-cols-[repeat(21,1fr)] gap-0 rounded-[18px] bg-white p-3">
      {cells.map((on, i) => {
        const x = i % 21
        const y = Math.floor(i / 21)
        const f = finder(x, y)
        const ring = f && (x % 14 === 0 || x % 14 === 6 || y % 14 === 0 || y % 14 === 6 || (x % 14 >= 2 && x % 14 <= 4 && y % 14 >= 2 && y % 14 <= 4))
        return <span key={i} className={(f ? ring : on) ? 'bg-black' : ''} />
      })}
    </div>
  )
}
