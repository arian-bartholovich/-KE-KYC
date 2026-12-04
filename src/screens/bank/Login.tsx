import { motion } from 'framer-motion'
import { ArrowLeft, Lock } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { officer } from '../../engine/data'
import { wait } from '../../engine/simulatedAi'
import { hardEase } from '../../styles/motion'
import { AkeLogo } from './ui'

/** Fejk-inloggning. Inget lösenord – inloggningen simuleras. */
export default function Login({ onDone }: { onDone: () => void }) {
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  async function login() {
    setLoading(true)
    await wait(1100)
    onDone()
  }

  return (
    <div className="bank relative flex min-h-screen items-center justify-center px-6">
      <button type="button" onClick={() => navigate('/')} className="absolute left-10 top-8 inline-flex items-center gap-1.5 text-[15px] text-[var(--bk-muted)] hover:text-[var(--bk-ink)]">
        <ArrowLeft size={15} strokeWidth={1.75} />
        Välj perspektiv
      </button>
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: hardEase }}
        className="bk-card w-full max-w-[440px] px-10 py-10"
      >
        <AkeLogo />
        <h1 className="serif mt-8 text-[36px] font-medium leading-tight">Logga in som handläggare</h1>
        <p className="mt-2 text-[16px] text-[var(--bk-muted)]">Granska nya kunder med ÅKE:s analys. Du fattar besluten.</p>

        <div className="bk-soft mt-7 flex items-center gap-4 px-5 py-4">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-[var(--bk-ink)] text-[14px] font-semibold text-[var(--bk-on-ink)]">{officer.initials}</span>
          <div>
            <div className="text-[16px] font-semibold">{officer.name}</div>
            <div className="text-[14.5px] text-[var(--bk-muted)]">{officer.role}</div>
          </div>
        </div>

        <button type="button" onClick={login} disabled={loading} className="bk-btn bk-btn-dark mt-6 w-full py-3.5 text-[16px]">
          {loading ? (
            <>
              <motion.span
                className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white"
                animate={{ rotate: 360 }}
                transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
              />
              Loggar in…
            </>
          ) : (
            'Logga in'
          )}
        </button>
        <p className="mt-4 flex items-center justify-center gap-1.5 text-[13.5px] text-[var(--bk-faint)]">
          <Lock size={12} strokeWidth={1.5} />
          Inloggningen simuleras i prototypen
        </p>
      </motion.div>
    </div>
  )
}
