import { AnimatePresence, motion } from 'framer-motion'
import { Gamepad2, RotateCcw, TriangleAlert } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import BackToStart from '../components/BackToStart'
import GameFrame from '../components/GameFrame'
import GlassCard from '../components/GlassCard'
import PhoneFrame from '../components/PhoneFrame'
import { PillButton } from '../components/Pills'
import { getRule } from '../engine/data'
import type { Answer } from '../engine/types'
import { games, getGame } from '../games/registry'
import { spring } from '../styles/motion'

/** Ett påhittat gameType som inte finns – visar att appen faller tillbaka på Standardkort. */
const MISSING = 'saknat-spel'

/**
 * Dold sida (/spelbibliotek) där varje spel kan testas för sig med exempeldata.
 * Länkas inte från appen – skriv adressen direkt.
 */
export default function GameLibrary() {
  const [selected, setSelected] = useState(games[0].type)
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [round, setRound] = useState(0)

  const def = getGame(selected)
  const Game = def.component
  const example = selected === MISSING ? { ...games[0].example, id: 'exempel-saknat', title: 'Det här spelet finns inte än' } : def.example

  function choose(type: string) {
    setSelected(type)
    setAnswer(null)
    setRound((r) => r + 1)
  }

  return (
    <div className="min-h-screen px-8 py-6">
      <div className="flex items-center justify-between">
        <BackToStart />
        <span className="glass-pill px-3 py-1 text-xs font-medium text-muted">Dold sida · /spelbibliotek</span>
      </div>

      <div className="mx-auto mt-8 grid max-w-6xl grid-cols-[1fr_auto] gap-10">
        <div>
          <h1 className="flex items-center gap-3 text-5xl font-bold" style={{ letterSpacing: '-0.035em' }}>
            <Gamepad2 size={36} strokeWidth={1.5} className="text-accent" />
            Spelbibliotek
          </h1>
          <p className="mt-3 max-w-xl text-muted">
            Varje spel testas här för sig med exempeldata. Spelen vet inget om lagkrav eller risk – de visar en fråga och lämnar
            ett svar i standardformat.
          </p>

          <div className="mt-8 grid grid-cols-2 gap-4">
            {games.map((g) => (
              <GameTile key={g.type} active={selected === g.type} onClick={() => choose(g.type)} title={g.name} type={g.type}>
                {g.description}
              </GameTile>
            ))}
            <GameTile active={selected === MISSING} onClick={() => choose(MISSING)} title="Saknat spel" type={MISSING} warn>
              Ett gameType som inte finns i registret. Appen kraschar inte utan visar Standardkort.
            </GameTile>
          </div>

          <GlassCard className="mt-6 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Svar i standardformat (onAnswer)</p>
              <PillButton className="px-3 py-1.5 text-xs" onClick={() => choose(selected)}>
                <RotateCcw size={13} strokeWidth={1.5} />
                Testa igen
              </PillButton>
            </div>
            <AnimatePresence mode="wait">
              <motion.pre
                key={answer ? JSON.stringify(answer) : 'tom'}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={spring}
                className="glass-tint mt-3 overflow-x-auto rounded-[14px] p-4 font-mono text-xs leading-relaxed"
              >
                {answer ? JSON.stringify(answer, null, 2) : '// Svara i telefonen så visas svaret här'}
              </motion.pre>
            </AnimatePresence>
          </GlassCard>
        </div>

        <div className="sticky top-6 self-start">
          <PhoneFrame>
            <AnimatePresence mode="wait">
              <motion.div
                key={`${selected}-${round}`}
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -40 }}
                transition={spring}
                className="h-full bg-[var(--app-bg)] pt-12"
              >
                <GameFrame
                  title={example.title}
                  why="Exempeltext: här förklaras kort varför banken frågar."
                  rule={getRule('ptl-3-12')}
                  notice={selected === MISSING ? `gameType "${MISSING}" saknas – visar Standardkort.` : undefined}
                >
                  <Game question={example} onAnswer={setAnswer} />
                </GameFrame>
              </motion.div>
            </AnimatePresence>
          </PhoneFrame>
        </div>
      </div>
    </div>
  )
}

function GameTile({
  active,
  onClick,
  title,
  type,
  warn,
  children,
}: {
  active: boolean
  onClick: () => void
  title: string
  type: string
  warn?: boolean
  children: ReactNode
}) {
  return (
    <motion.button type="button" whileHover={{ y: -3 }} whileTap={{ scale: 0.97 }} transition={spring} onClick={onClick} className="text-left">
      <GlassCard className={`h-full p-5 ${active ? 'ring-2 ring-accent' : ''}`}>
        <div className="flex items-center justify-between">
          <span className="font-semibold">{title}</span>
          {warn && <TriangleAlert size={16} strokeWidth={1.5} className="text-orange" />}
        </div>
        <code className="mt-1 block text-xs text-accent">{type}</code>
        <p className="mt-2 text-sm leading-snug text-muted">{children}</p>
      </GlassCard>
    </motion.button>
  )
}
