import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react'
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { brand } from '../components/BrandApp'
import { getRule } from '../engine/data'
import BankIdLogin, { BankChip } from './BankIdLogin'
import { countryName } from './countries'
import {
  activeScenes,
  answerLabel,
  buildRecord,
  config,
  getScene,
  intentLabels,
  prune,
  savedAnswers,
  toGameInput,
  visibleScreens,
  type CustomerType,
  type Intent,
  type KycRecord,
  type Screen,
} from './engine'
import { getKycGame } from './games/registry'
import SwipeDeck from './games/SwipeDeck'
import { casino, dopamine, fanfare, MoneyLayer, PartClear, useDopamine } from './casino'
import { plantTree, TreeChip, treesPlanted } from './tree'
import { saveKycRecord } from './session'
import { BLACK, lookFor, shadeAt, type Look } from './look'
import type { GameResult, KycAnswers, Scene, SceneId } from './types'

export type KycPhase = 'kund' | 'syfte' | 'bankid' | 'granska' | 'andra' | 'intro' | 'flow' | 'summary' | 'done'
type Phase = KycPhase

/** Skärmar med mörk bakgrund (statusraden i telefonen blir vit). */
export const darkPhases: KycPhase[] = ['kund', 'syfte', 'bankid', 'granska', 'summary', 'done']

/** Vilka scener som är byggda. */
const BUILT: SceneId[] = ['kontot', 'flodet', 'omdig', 'varld', 'budget']

/** Poängen visas uppe till höger på varje skärm. Samma poäng oavsett svar. */
/** Hur långt trädet har vuxit (0–1). */
const ScoreContext = createContext(0)

const ease = [0.2, 0.8, 0.1, 1] as [number, number, number, number]

/**
 * Kundens app (vitmärkt). Samma komponent visas i telefonramen och i datorramen.
 * Layouten anpassar sig efter sin egen bredd (containerfrågor), inte efter skärmen.
 *
 * Ordning: Är du redan kund? → Vad vill du göra? → BankID →
 *  ny kund: scenerna (Din budget bara vid kreditkort)
 *  befintlig kund: granskningskort med sparade svar (Stämmer / Ändra), sedan Din budget vid kreditkort
 */
/**
 * Färgen för en skärm: scenens nyans för skärmens plats i scenen, eller svart för pillhögen.
 * Scenen som skickas till spelen får samma färger, så att t.ex. globen följer bakgrunden.
 */
function paint(scene: Scene, screens: Screen[], screen?: Screen): { look: Look; scene: Scene } {
  const inScene = screens.filter((s) => s.scene === scene.id)
  const i = screen ? Math.max(0, inScene.findIndex((s) => s.id === screen.id)) : 0
  const pills = !!screen && screen.questions.some((q) => q.game === 'pills')
  const look = lookFor(pills ? BLACK : shadeAt(scene, i, inScene.length))
  return { look, scene: { ...scene, color: look.bg, tint: look.tint, soft: look.soft } }
}

export default function KycApp({
  onProgress,
  onPhase,
  onInk,
}: {
  onProgress?: (p: { scene: number; scenes: number; answered: number }) => void
  /** Säger till ramen vilken skärm som visas */
  onPhase?: (p: KycPhase) => void
  /** true när skärmen har ljus text (statusraden i telefonen blir vit) */
  onInk?: (light: boolean) => void
}) {
  const [phase, setPhase] = useState<Phase>('kund')
  const [customerType, setCustomerType] = useState<CustomerType | null>(null)
  const [intent, setIntent] = useState<Intent | null>(null)
  const [answers, setAnswers] = useState<KycAnswers>({})
  const [review, setReview] = useState<Record<string, 'stämmer' | 'ändrad'>>({})
  const [editing, setEditing] = useState<string | null>(null)
  const [index, setIndex] = useState(0)
  const [record, setRecord] = useState<KycRecord | null>(null)

  useEffect(() => onPhase?.(phase), [phase, onPhase])

  // Kreditkort lägger till scenen Din budget
  const cc = intent === 'konto-kredit' || intent === 'kreditkort'
  const scenes = activeScenes(cc)
  const screens = useMemo(() => visibleScreens(answers, cc).filter((s) => BUILT.includes(s.scene)), [answers, cc])
  const screen = screens[index]
  const scene = getScene(screen?.scene ?? 'kontot')
  const sceneNo = scenes.findIndex((s) => s.id === scene.id)
  // Svar räknas per scen, så att siffran börjar om i varje ny scen
  const answeredInScene = (id: SceneId) => screens.filter((s) => s.scene === id).flatMap((s) => s.questions).filter((q) => answers[q.id]).length

  // Förloppet räknar scener och får aldrig gå bakåt, även när följdfrågor dyker upp
  const maxFill = useRef<Record<string, number>>({})
  const inScene = screens.filter((s) => s.scene === scene.id)
  const doneInScene = inScene.filter((s) => s.questions.every((q) => answers[q.id])).length
  const fill = Math.max(maxFill.current[scene.id] ?? 0, inScene.length ? doneInScene / inScene.length : 0)
  maxFill.current[scene.id] = fill
  const answeredTotal = Object.keys(answers).length
  // Trädet växer med andelen besvarade frågor och krymper aldrig (även om följdfrågor dyker upp)
  const treeMax = useRef(0)
  const allQs = screens.flatMap((s) => s.questions)
  const treeNow = phase === 'summary' || phase === 'done' ? 1 : allQs.length ? allQs.filter((q) => answers[q.id]).length / allQs.length : 0
  treeMax.current = Math.max(treeMax.current, treeNow)
  const tree = treeMax.current

  // Demoramen visar vilken scen kunden är i och hur många svar som getts
  useEffect(() => {
    if (phase !== 'intro' && phase !== 'flow') return
    onProgress?.({ scene: sceneNo + 1, scenes: scenes.length, answered: answeredTotal })
  }, [phase, sceneNo, scenes.length, answeredTotal, onProgress])

  function finish(final: KycAnswers) {
    const r = buildRecord(final, cc, { customerType: customerType ?? 'ny', intent: intent ?? 'konto', review: customerType === 'befintlig' ? review : undefined })
    saveKycRecord(r)
    if (dopamine.high()) plantTree()
    setRecord(r)
    setPhase('done')
  }

  const fromSummary = useRef(false)
  // Casino: poäng för att svara (aldrig för vad), svit och jackpot när en del är klar
  const streak = useRef(0)
  const [jackpot, setJackpot] = useState<string | null>(null)

  /** auto = kunden swipeade och appen gick vidare själv: extra stor effekt. */
  function commit(results: Record<string, GameResult>, auto = false) {
    const next = prune({ ...answers, ...results }, cc)
    setAnswers(next)
    // Bara nya svar ger poäng (inte när kunden backar och går fram igen)
    const fresh = Object.keys(results).filter((id) => !answers[id]).length
    if (fresh && dopamine.high()) {
      streak.current += 1
      casino.reward(streak.current, auto)
    } else if (auto && dopamine.high()) casino.mega()
    const nextScreens = visibleScreens(next, cc).filter((s) => BUILT.includes(s.scene))
    // Ny scen: visa scenens intro först
    const nextScreen = nextScreens[index + 1]
    // Ändring från sammanfattningen: tillbaka dit när scenen är klar
    if (fromSummary.current && (!nextScreen || nextScreen.scene !== scene.id)) {
      fromSummary.current = false
      setPhase('summary')
      return
    }
    if (nextScreen && nextScreen.scene !== scene.id) {
      maxFill.current[scene.id] = 1
      setIndex(index + 1)
      setPhase('intro')
      if (fresh) winScene()
      return
    }
    if (index + 1 >= nextScreens.length) {
      // Sist: en sammanfattning att titta igenom innan det skickas
      maxFill.current[scene.id] = 1
      setPhase('summary')
      if (fresh) winScene()
    } else setIndex(index + 1)
  }

  /** En del klar: "Del klar!" med tre stjärnor. */
  function winScene() {
    // Normal dopamin: ingen jackpot och inga poäng
    if (!dopamine.high()) return
    setTimeout(() => {
      setJackpot(scene.title)
    }, 180)
  }

  function afterBankId() {
    if (customerType === 'befintlig') {
      setAnswers(savedAnswers())
      setReview({})
      setPhase('granska')
    } else {
      setAnswers({})
      setIndex(0)
      setPhase('intro')
    }
  }

  function afterReview() {
    if (intent === 'kreditkort') {
      // Befintlig kund som ansöker om kreditkort: vidare till Din budget
      const first = visibleScreens(answers, true)
        .filter((s) => BUILT.includes(s.scene))
        .findIndex((s) => s.scene === 'budget')
      setIndex(first)
      setPhase('intro')
    } else finish(answers)
  }

  function restart() {
    treeMax.current = 0
    streak.current = 0
    setAnswers({})
    setReview({})
    setIndex(0)
    setCustomerType(null)
    setIntent(null)
    setRecord(null)
    maxFill.current = {}
    setPhase('kund')
    onProgress?.({ scene: 0, scenes: 4, answered: 0 })
  }

  // Skärmen för frågan som ändras från granskningen
  const editScreen = editing ? visibleScreens(answers, cc).find((s) => s.questions.some((q) => q.id === editing)) : undefined

  // Varje skärm har en egen nyans. Bakgrunden ligger i ett eget lager och glider mjukt mellan nyanserna.
  const allScreens = visibleScreens(answers, cc)
  const flowLook = paint(scene, screens, phase === 'flow' ? screen : undefined)
  const editLook = editScreen ? paint(getScene(editScreen.scene), allScreens, editScreen) : null
  const active = phase === 'intro' || phase === 'flow' ? flowLook : phase === 'andra' && editLook ? editLook : null
  const bgColor = active ? active.look.bg : '#0d0d0f'
  const lightInk = active ? active.look.light : true
  useEffect(() => onInk?.(lightInk), [lightInk, onInk])

  return (
    <ScoreContext.Provider value={tree}>
    <div className="kyc @container relative h-full overflow-hidden">
      <MoneyLayer />
      <AnimatePresence>{jackpot && <PartClear key={jackpot} title={jackpot} onDone={() => setJackpot(null)} />}</AnimatePresence>
      <motion.div aria-hidden className="absolute inset-0" initial={false} animate={{ backgroundColor: bgColor }} transition={{ duration: 0.4, ease: 'easeInOut' }} style={{ backgroundColor: bgColor }} />
      <AnimatePresence mode="wait" initial={false}>
        {phase === 'kund' && (
          <Fade key="kund">
            <ChoiceScreen
              title="Hej!"
              subtitle="Välkommen"
              question={`Är du redan kund hos ${brand.name}?`}
              options={[
                { id: 'befintlig', label: 'Ja' },
                { id: 'ny', label: 'Nej' },
              ]}
              onChoose={(v) => {
                setCustomerType(v as CustomerType)
                setPhase('syfte')
              }}
            />
          </Fade>
        )}
        {phase === 'syfte' && (
          <Fade key="syfte">
            <ChoiceScreen
              title="Vad vill"
              subtitle="du göra?"
              question={customerType === 'befintlig' ? 'Du är redan kund.' : 'Välkommen som ny kund.'}
              options={
                customerType === 'befintlig'
                  ? [
                      { id: 'uppdatera', label: intentLabels.uppdatera },
                      { id: 'kreditkort', label: intentLabels.kreditkort },
                    ]
                  : [
                      { id: 'konto', label: intentLabels.konto },
                      { id: 'konto-kredit', label: intentLabels['konto-kredit'] },
                    ]
              }
              onChoose={(v) => {
                setIntent(v as Intent)
                setPhase('bankid')
              }}
              onBack={() => setPhase('kund')}
            />
          </Fade>
        )}
        {phase === 'bankid' && (
          <Fade key="bankid">
            <BankIdLogin onDone={afterBankId} />
          </Fade>
        )}
        {phase === 'granska' && (
          <Fade key="granska">
            <ReviewScreen
              answers={answers}
              review={review}
              onConfirm={(qid) => setReview((r) => ({ ...r, [qid]: 'stämmer' }))}
              onEdit={(qid) => {
                setEditing(qid)
                setPhase('andra')
              }}
              onNext={afterReview}
              nextLabel={intent === 'kreditkort' ? 'Vidare till Din budget' : 'Skicka'}
            />
          </Fade>
        )}
        {phase === 'andra' && editScreen && (
          <Fade key="andra">
            <SceneScreen
              key={editScreen.id}
              scene={editLook!.scene}
              look={editLook!.look}
              screen={editScreen}
              answers={answers}
              scenes={scenes}
              sceneNo={scenes.findIndex((s) => s.id === editScreen.scene)}
              fill={1}
              answeredCount={0}
              onBack={() => setPhase('granska')}
              onNext={(results) => {
                setAnswers(prune({ ...answers, ...results }, cc))
                setReview((r) => ({ ...r, ...Object.fromEntries(editScreen.questions.map((q) => [q.id, 'ändrad' as const])) }))
                setEditing(null)
                setPhase('granska')
              }}
            />
          </Fade>
        )}
        {phase === 'intro' && (
          <Fade key="intro">
            <SceneIntro
              scene={flowLook.scene}
              look={flowLook.look}
              number={sceneNo + 1}
              total={scenes.length}
              scenes={scenes}
              fill={fill}
              onStart={() => setPhase('flow')}
              onBack={() =>
                customerType === 'befintlig' && scene.id === 'budget'
                  ? setPhase('granska')
                  : index === 0
                    ? setPhase('syfte')
                    : (setIndex(index - 1), setPhase('flow'))
              }
            />
          </Fade>
        )}
        {phase === 'flow' && screen && (
          <Fade key="flow">
            <SceneScreen
              key={screen.id}
              scene={flowLook.scene}
              look={flowLook.look}
              screen={screen}
              answers={answers}
              scenes={scenes}
              sceneNo={sceneNo}
              fill={fill}
              answeredCount={answeredInScene(scene.id)}
              onBack={() => (index === 0 || screens[index - 1]?.scene !== scene.id ? setPhase('intro') : setIndex(index - 1))}
              onNext={commit}
            />
          </Fade>
        )}
        {phase === 'summary' && (
          <Fade key="summary">
            <Summary
              answers={answers}
              screens={screens}
              scenes={scenes}
              onEdit={(sid) => {
                fromSummary.current = true
                setIndex(screens.findIndex((s) => s.scene === sid))
                setPhase('flow')
              }}
              onBack={() => {
                setIndex(screens.length - 1)
                setPhase('flow')
              }}
              onSend={() => {
                casino.rain(140)
                fanfare()
                finish(answers)
              }}
            />
          </Fade>
        )}
        {phase === 'done' && record && (
          <Fade key="done">
            <Receipt record={record} onRestart={restart} />
          </Fade>
        )}
      </AnimatePresence>
    </div>
    </ScoreContext.Provider>
  )
}

function Fade({ children }: { children: ReactNode }) {
  return (
    <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
      {children}
    </motion.div>
  )
}

/* ---------------- Startskärmarna: ett tryck går vidare ---------------- */

/** Mörk skärm med en fråga och lika stora knappar. Inget förval; ett tryck går vidare. */
function ChoiceScreen({
  title,
  subtitle,
  question,
  options,
  onChoose,
  onBack,
}: {
  title: string
  subtitle: string
  question: string
  options: Array<{ id: string; label: string }>
  onChoose: (id: string) => void
  onBack?: () => void
}) {
  return (
    <div className="kyc-dark flex h-full flex-col bg-[#0d0d0f] px-6 pb-6 pt-[calc(var(--safe-top,0px)+12px)] text-white @3xl:grid @3xl:grid-cols-2 @3xl:gap-16 @3xl:px-16 @3xl:py-12">
      <div className="flex flex-col">
        <div className="flex items-center justify-between">
          <BankChip dark />
          {onBack && (
            <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-[14px] text-white/60 hover:text-white">
              <ArrowLeft size={15} /> Tillbaka
            </button>
          )}
        </div>
        <div className="mt-8 @3xl:mt-auto">
          <h1 className="kyc-title">{title}</h1>
          <p className="kyc-title text-white/35">{subtitle}</p>
        </div>
      </div>
      <div className="mt-auto @3xl:max-w-[560px]">
        <p className="text-[22px] font-light leading-tight tracking-[-0.02em] @3xl:text-[30px]">{question}</p>
        <div className="mt-5 grid auto-rows-fr grid-cols-1 gap-3">
          {options.map((o) => (
            <motion.button key={o.id} type="button" whileTap={{ scale: 0.97 }} onClick={() => onChoose(o.id)} className="kyc-choice kyc-wrap min-h-[76px] !text-[21px]">
              {o.label}
            </motion.button>
          ))}
        </div>
        <p className="pt-4 text-center text-[11px] text-white/40">{brand.poweredBy}</p>
      </div>
    </div>
  )
}

/* ---------------- Befintlig kund: granskningskort ---------------- */

const sceneOrder: SceneId[] = ['kontot', 'flodet', 'omdig', 'varld']

/** Sparade svar som kort. Varje kort: Stämmer eller Ändra. Skicka låses upp när alla kort är bekräftade. */
function ReviewScreen({
  answers,
  review,
  onConfirm,
  onEdit,
  onNext,
  nextLabel,
}: {
  answers: KycAnswers
  review: Record<string, 'stämmer' | 'ändrad'>
  onConfirm: (qid: string) => void
  onEdit: (qid: string) => void
  onNext: () => void
  nextLabel: string
}) {
  const shown = visibleScreens(answers, false)
    .flatMap((s) => s.questions)
    .filter((q) => answers[q.id] && sceneOrder.includes(q.scene))
  const done = shown.filter((q) => review[q.id]).length
  const label = (qid: string) => {
    const a = answers[qid]
    if (a?.freeText) return a.freeText
    return answerLabel(qid, answers, countryName) || '–'
  }
  return (
    <div className="kyc-dark flex h-full flex-col bg-[#0d0d0f] text-white">
      <div className="shrink-0 px-6 pt-[calc(var(--safe-top,0px)+12px)] @3xl:px-16 @3xl:pt-12">
        <BankChip dark />
        <h1 className="kyc-title mt-6">Dina uppgifter</h1>
        <p className="kyc-title text-white/35">Stämmer de?</p>
        <p className="mt-3 text-[14px] text-white/60">
          Sparade {config.existingCustomer.savedAt}. Bekräfta eller ändra varje uppgift.
        </p>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-4 pt-5 [scrollbar-width:none] @3xl:px-16">
        {sceneOrder.map((sid) => {
          const qs = shown.filter((q) => q.scene === sid)
          if (!qs.length) return null
          return (
            <section key={sid} className="mb-6 @3xl:max-w-[720px]">
              <p className="mb-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-white/45">{getScene(sid).title}</p>
              <ul className="space-y-2">
                {qs.map((q) => {
                  const state = review[q.id]
                  return (
                    <li key={q.id} className={`rounded-[20px] border px-4 py-3.5 ${state ? 'border-white/10 bg-white/[0.03]' : 'border-white/20'}`}>
                      <p className="text-[13px] leading-snug text-white/55">{q.question}</p>
                      <p className="mt-1 text-[17px] font-medium leading-snug">{label(q.id)}</p>
                      {state ? (
                        <p className="mt-2 flex items-center justify-between text-[13px] text-white/60">
                          <span className="inline-flex items-center gap-1.5">
                            <Check size={14} /> {state === 'stämmer' ? 'Stämmer' : 'Ändrad'}
                          </span>
                          <button type="button" onClick={() => onEdit(q.id)} className="underline underline-offset-4 hover:text-white">
                            Ändra
                          </button>
                        </p>
                      ) : (
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          <button type="button" onClick={() => onConfirm(q.id)} className="kyc-choice !py-2.5 !text-[15px]">
                            Stämmer
                          </button>
                          <button type="button" onClick={() => onEdit(q.id)} className="kyc-choice !py-2.5 !text-[15px]">
                            Ändra
                          </button>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </div>
      <div className="shrink-0 border-t border-white/10 px-6 pb-6 pt-4 @3xl:px-16">
        <p className="mb-3 text-center text-[13px] text-white/60">
          {done} av {shown.length} bekräftade
        </p>
        <button type="button" disabled={done < shown.length} onClick={onNext} className="h-14 w-full rounded-full bg-white text-[17px] font-medium text-black transition-opacity disabled:opacity-25 @3xl:max-w-[720px]">
          {nextLabel}
        </button>
      </div>
    </div>
  )
}

/* ---------------- Sammanfattning ---------------- */

/**
 * Alla svar innan de skickas: ett färgkort per scen, i scenens egen färg.
 * Kunden kan ändra en scen och kommer tillbaka hit efteråt.
 */
function Summary({
  answers,
  screens,
  scenes,
  onEdit,
  onBack,
  onSend,
}: {
  answers: KycAnswers
  screens: Screen[]
  scenes: Scene[]
  onEdit: (scene: SceneId) => void
  onBack: () => void
  onSend: () => void
}) {
  const qs = screens.flatMap((s) => s.questions).filter((q) => answers[q.id])
  const groups = scenes.map((sc) => ({ sc, qs: qs.filter((q) => q.scene === sc.id) })).filter((g) => g.qs.length)
  const label = (qid: string) => answers[qid]?.freeText || answerLabel(qid, answers, countryName) || '–'
  return (
    <div className="kyc-dark flex h-full flex-col bg-[#0d0d0f] text-white">
      <div className="shrink-0 px-6 pt-[calc(var(--safe-top,0px)+12px)]">
        <div className="flex items-center justify-between">
          <BankChip dark />
          <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-[14px] text-white/60 hover:text-white">
            <ArrowLeft size={15} /> Tillbaka
          </button>
        </div>
        <h1 className="kyc-title mt-6">Allt klart?</h1>
        <p className="kyc-title text-white/40">Dina svar</p>
        <p className="mt-3 text-[14px] text-white/65">
          {qs.length} svar i {groups.length} delar. Tryck på Ändra om något inte stämmer.
        </p>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-5 [scrollbar-width:none]">
        {groups.map(({ sc, qs: list }, gi) => {
          const look = lookFor(sc.shades[Math.min(1, sc.shades.length - 1)])
          return (
            <motion.section
              key={sc.id}
              initial={{ y: 60, opacity: 0, rotate: gi % 2 ? 3 : -3 }}
              animate={{ y: 0, opacity: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 24, delay: 0.08 + gi * 0.09 }}
              className="mb-3 rounded-[30px] px-5 pb-4 pt-5"
              style={{ background: look.bg, color: look.fg }}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[12px] font-semibold uppercase tracking-[0.12em]" style={{ color: look.tint }}>
                    Del {gi + 1}
                  </p>
                  <h2 className="mt-0.5 text-[30px] font-normal leading-none tracking-[-0.045em]">{sc.title}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => onEdit(sc.id)}
                  className="mt-1 shrink-0 rounded-full border-[1.5px] px-3.5 py-1.5 text-[13px] font-semibold"
                  style={{ borderColor: look.line }}
                >
                  Ändra
                </button>
              </div>
              <dl className="mt-4">
                {list.map((q, i) => (
                  <div key={q.id} className="flex items-baseline justify-between gap-4 py-2" style={{ borderTop: i ? `1px solid ${look.line}` : undefined }}>
                    <dt className="max-w-[50%] text-[13px] leading-snug" style={{ color: look.tint }}>
                      {q.title}
                      {q.subtitle ? <span className="lowercase"> · {q.subtitle}</span> : null}
                    </dt>
                    <dd className="min-w-0 text-right text-[16px] font-semibold leading-snug tracking-[-0.01em]">{label(q.id)}</dd>
                  </div>
                ))}
              </dl>
            </motion.section>
          )
        })}
      </div>
      <div className="shrink-0 px-6 pb-6 pt-3">
        <motion.button type="button" whileTap={{ scale: 0.98 }} onClick={onSend} className="h-14 w-full rounded-full bg-white text-[17px] font-semibold text-black">
          Skicka till {brand.name}
        </motion.button>
        <p className="pt-3 text-center text-[11px] text-white/40">{brand.poweredBy}</p>
      </div>
    </div>
  )
}

/* ---------------- Kvitto ---------------- */

/** Klart. Ingen riskklass visas för kunden. */
function Receipt({ record, onRestart }: { record: KycRecord; onRestart: () => void }) {
  const [showJson, setShowJson] = useState(false)
  const changed = record.review ? Object.values(record.review).filter((v) => v === 'ändrad').length : 0
  return (
    <div className="kyc-dark relative flex h-full flex-col bg-[#0d0d0f] px-6 pb-6 pt-[calc(var(--safe-top,0px)+12px)] text-white @3xl:px-16 @3xl:pt-12">
      <BankChip dark />
      <div className="mt-10">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-white text-black">
          <Check size={30} strokeWidth={2.5} />
        </span>
        <h1 className="kyc-title mt-6">Tack!</h1>
        <p className="kyc-title text-white/35">Klart</p>
        <p className="mt-4 max-w-[440px] text-[16px] leading-relaxed text-white/75 @3xl:text-[19px]">
          En handläggare går igenom din ansökan. {record.customer.intentLabel}
          {record.review ? ` · ${changed ? `${changed} ${changed === 1 ? 'uppgift ändrad' : 'uppgifter ändrade'}` : 'inga ändringar'}` : ''}.
        </p>
      </div>
      {dopamine.high() && (
        <motion.div
          initial={{ scale: 0.3, rotate: -8, opacity: 0 }}
          animate={{ scale: 1, rotate: -2, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 12, delay: 0.3 }}
          className="mt-8 flex items-center gap-4 self-start rounded-[22px] border-[3px] border-black bg-[#BDF3A0] py-3 pl-3 pr-5 text-black shadow-[5px_6px_0_#fff]"
        >
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 10, delay: 0.6 }}
            className="grid h-20 w-20 shrink-0 place-items-center rounded-[16px] bg-[#E9FFD9]"
          >
            <span className="text-[52px] leading-none">🌳</span>
          </motion.span>
          <span>
            <span className="block text-[12px] font-bold uppercase tracking-[0.12em]">Snyggt jobbat!</span>
            <span className="mt-1 block text-[22px] font-black leading-[1.05] tracking-[-0.03em]">Nu planterar vi ett träd åt dig</span>
            <span className="mt-1 block text-[13px] text-black/65">Träd nummer {treesPlanted().toLocaleString('sv-SE')}, för att du fyllde i allt.</span>
          </span>
        </motion.div>
      )}
      <div className="mt-auto space-y-2.5 @3xl:max-w-[460px]">
        <button type="button" onClick={() => setShowJson(true)} className="h-12 w-full rounded-full bg-white text-[16px] font-medium text-black">
          Visa vad som sparas
        </button>
        <button type="button" onClick={onRestart} className="kyc-choice h-12 w-full !py-0">
          Börja om
        </button>
        <p className="pt-2 text-center text-[11px] text-white/40">{brand.poweredBy}</p>
      </div>

      <AnimatePresence>
        {showJson && (
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.4, ease }}
            className="absolute inset-x-0 bottom-0 top-[12%] z-20 flex flex-col rounded-t-[28px] bg-white text-black"
          >
            <div className="flex items-center justify-between px-5 py-4">
              <div>
                <p className="text-[16px] font-semibold">Sparas till handläggaren</p>
                <p className="text-[12px] text-black/50">Svar, val, utlösta följdfrågor och lagrum. Ingen tid eller tvekan sparas.</p>
              </div>
              <button type="button" aria-label="Stäng" onClick={() => setShowJson(false)} className="grid h-9 w-9 place-items-center rounded-full border border-black/10">
                <X size={18} />
              </button>
            </div>
            <pre className="min-h-0 flex-1 overflow-auto bg-[#f4f4f2] px-5 py-4 font-mono text-[11px] leading-relaxed [scrollbar-width:thin]">{JSON.stringify(record, null, 2)}</pre>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ---------------- Scenens ram ---------------- */

/**
 * Scenens ram. Själva bakgrundsfärgen ligger i ett lager i KycApp som glider mellan nyanserna;
 * här sätts bara textfärg och toner (--sc-*) för den här skärmen.
 */
function SceneBg({ look, children }: { look: Look; children: ReactNode }) {
  return (
    <div
      className="flex h-full flex-col"
      style={{
        color: look.fg,
        ['--sc-bg' as string]: look.bg,
        ['--sc-fg' as string]: look.fg,
        ['--sc-sub' as string]: look.sub,
        ['--sc-tint' as string]: look.tint,
        ['--sc-soft' as string]: look.soft,
        ['--sc-line' as string]: look.line,
      }}
    >
      {children}
    </div>
  )
}

function TopRow({ number, total, dark }: { scene: Scene; number: number; total: number; dark?: boolean }) {
  const score = useContext(ScoreContext)
  const high = useDopamine() === 'hog'
  return (
    <div className="flex items-center justify-between">
      <BankChip dark={dark} />
      {high ? (
        <>
          <span className="sr-only">
            Del {number} av {total}
          </span>
          <TreeChip grow={score} />
        </>
      ) : (
        <span className="kyc-tint text-[13px] font-medium">
          Scen {number} av {total}
        </span>
      )}
    </div>
  )
}

/**
 * Navigeringen längst ner, direkt på scenens bakgrund (inget kort):
 * ett tunt streck per scen som fylls svart när du passerar, och tunna pilar.
 */
function BottomCard({
  scenes,
  sceneNo,
  fill,
  label,
  onBack,
  onNext,
  nextDisabled,
  nextLabel = 'Fortsätt',
  dark,
}: {
  scenes: Scene[]
  sceneNo: number
  fill: number
  label: string
  onBack?: () => void
  onNext?: () => void
  nextDisabled?: boolean
  nextLabel?: string
  dark?: boolean
}) {
  const nextOff = nextDisabled || !onNext
  void label // scenens namn visas inte här nere
  void dark // färgerna kommer från --sc-fg/--sc-bg
  return (
    <div className="shrink-0 px-5 pb-[calc(var(--safe-bottom,0px)+8px)] pt-1 @3xl:px-16 @3xl:pb-10">
      {/* Runda, minimala pilar */}
      <div className="flex items-center justify-between">
        <motion.button
          type="button"
          aria-label="Tillbaka"
          disabled={!onBack}
          onClick={onBack}
          whileTap={{ scale: 0.92 }}
          className="grid h-12 w-12 place-items-center rounded-full border-[1.5px] border-[var(--sc-line)] text-current transition-opacity disabled:opacity-25"
        >
          <ArrowLeft size={20} strokeWidth={2} />
        </motion.button>
        <motion.button
          type="button"
          aria-label={nextLabel}
          title={nextLabel}
          disabled={nextOff}
          onClick={onNext}
          whileTap={{ scale: 0.92 }}
          className={`grid h-12 w-12 place-items-center rounded-full transition-colors ${nextOff ? 'border-[1.5px] border-[var(--sc-line)] opacity-40' : 'bg-[var(--sc-fg)] text-[var(--sc-bg)]'}`}
        >
          <ArrowRight size={20} strokeWidth={2} />
        </motion.button>
      </div>
      {/* Ett tjockt streck per scen längst ned. Svart när du har passerat. */}
      <div className="mt-4 flex gap-1.5">
        {scenes.map((s, i) => (
          <div key={s.id} className="h-[7px] flex-1 overflow-hidden rounded-full bg-current/15">
            <motion.div
              className="h-full rounded-full bg-current"
              initial={false}
              animate={{ width: `${i < sceneNo ? 100 : i === sceneNo ? Math.round(fill * 100) : 0}%` }}
              transition={{ duration: 0.4, ease }}
            />
          </div>
        ))}
      </div>
    </div>
  )
}

/** "Varför frågar vi?" som ett runt frågetecken. Hovra (mus) eller tryck (touch) för att läsa. */
function WhyTip({ why, law, alignLeft }: { why: string; law: string[]; alignLeft?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <span className="relative shrink-0" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-label="Varför frågar vi?"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        className={`mt-0.5 grid h-6 w-6 place-items-center rounded-full border-[1.5px] text-[13px] font-semibold transition-colors @3xl:mt-1 @3xl:h-8 @3xl:w-8 @3xl:text-[16px] ${open ? 'border-current bg-current' : 'border-[var(--sc-line)]'}`}
      >
        <span className={open ? 'text-[var(--sc-bg)]' : ''}>?</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.span
            role="tooltip"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className={`absolute ${alignLeft ? 'left-0' : 'right-0'} top-full z-40 mt-2 block w-[250px] rounded-[18px] bg-white p-3.5 text-left text-[13px] leading-snug text-black shadow-[0_14px_34px_-14px_rgba(0,0,0,0.4)] @3xl:w-[320px] @3xl:text-[15px]`}
          >
            <span className="block font-semibold">Varför frågar vi?</span>
            <span className="mt-1 block">{why}</span>
            {law.length > 0 && <span className="mt-2 block text-[12px] text-black/50 @3xl:text-[13px]">{law.join(' · ')}</span>}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  )
}

function Heading({ title, subtitle }: { scene?: Scene; title: string; subtitle: string }) {
  return (
    <div>
      <h1 className="kyc-title">{title}</h1>
      <p className="kyc-title text-[var(--sc-sub)]">
        {subtitle}
      </p>
    </div>
  )
}

/* ---------------- Scenintro ---------------- */

const sceneLead: Record<SceneId, string> = {
  kontot: 'Vad kontot ska användas till och var pengarna kommer ifrån. Tryck på det som stämmer.',
  flodet: 'Hur mycket som går in och ut, och om något går via utlandet eller kontanter. Dra och tryck.',
  omdig: 'Två lugna frågor om dig. Ta den tid du behöver; du kan ändra tills du går vidare.',
  varld: 'Var du är medborgare, var du är född och var du skattar. Snurra globen eller sök.',
  budget: 'Några frågor om din ekonomi, eftersom du ansöker om kreditkort.',
}

function SceneIntro({ scene, look, number, total, scenes, fill, onStart, onBack }: { scene: Scene; look: Look; number: number; total: number; scenes: Scene[]; fill: number; onStart: () => void; onBack: () => void }) {
  const words = scene.title.split(' ')
  const [first, sub] = scene.subtitle ? [scene.title, scene.subtitle] : [words[0], words.slice(1).join(' ')]
  return (
    <SceneBg look={look}>
      <div className="flex min-h-0 flex-1 flex-col px-6 pt-[calc(var(--safe-top,0px)+12px)] @3xl:px-16 @3xl:pt-12">
        <TopRow scene={scene} number={number} total={total} dark={look.light} />
        <div className="mt-auto pb-8">
          <Heading scene={scene} title={first} subtitle={sub || ' '} />
          <p className="mt-5 max-w-[440px] text-[16px] leading-relaxed @3xl:text-[20px]">{sceneLead[scene.id]}</p>
        </div>
      </div>
      <BottomCard scenes={scenes} sceneNo={number - 1} fill={fill} label={scene.title} onBack={onBack} onNext={onStart} nextLabel="Starta" dark={look.light} />
    </SceneBg>
  )
}

/* ---------------- En skärm i scenen ---------------- */

function SceneScreen({
  scene,
  look,
  screen,
  answers,
  scenes,
  sceneNo,
  fill,
  answeredCount,
  onBack,
  onNext,
}: {
  scene: Scene
  look: Look
  screen: ReturnType<typeof visibleScreens>[number]
  answers: KycAnswers
  scenes: Scene[]
  sceneNo: number
  fill: number
  answeredCount: number
  onBack: () => void
  onNext: (r: Record<string, GameResult>, auto?: boolean) => void
}) {
  const [draft, setDraft] = useState<Record<string, GameResult | null>>(() =>
    Object.fromEntries(screen.questions.map((q) => [q.id, answers[q.id] ?? null])),
  )
  const ready = screen.questions.every((q) => draft[q.id])
  const head = screen.questions[0]
  const law = [...new Set(screen.questions.flatMap((q) => q.law))].map((id) => getRule(id)?.chip).filter(Boolean)
  const single = screen.questions.length === 1
  const deck = screen.questions.every((q) => q.game === 'swipe')
  const filled = (d: Record<string, GameResult | null>) => Object.fromEntries(Object.entries(d).filter(([, v]) => v)) as Record<string, GameResult>

  // Swipe = klart: när kunden svept sista kortet i korthögen går appen vidare själv (inte på snurrorna).
  // Kort paus så att reglaget hinner landa och kunden ser sitt val.
  const autoTimer = useRef<number | undefined>(undefined)
  const gone = useRef(false)
  useEffect(() => () => window.clearTimeout(autoTimer.current), [])
  function update(qid: string, r: GameResult | null, swiped: boolean) {
    const next = { ...draft, [qid]: r }
    setDraft(next)
    window.clearTimeout(autoTimer.current)
    if (!swiped || !r || gone.current || !dopamine.high()) return
    if (!screen.questions.every((q) => next[q.id])) return
    autoTimer.current = window.setTimeout(() => {
      gone.current = true
      onNext(filled(next), true)
    }, deck ? 220 : 170)
  }
  // Pillerskärmar visas på svart, som referensen (färgen väljs i paint())
  const dark = look.light
  void answeredCount

  return (
    <SceneBg look={look}>
      <div className="flex min-h-0 flex-1 flex-col px-5 pt-[calc(var(--safe-top,0px)+10px)] @3xl:grid @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] @3xl:gap-14 @3xl:px-16 @3xl:pt-12">
        {/* Rubrik, fråga och "Varför frågar vi?" */}
        <div className="flex shrink-0 flex-col @3xl:min-h-0">
          <TopRow scene={scene} number={sceneNo + 1} total={scenes.length} dark={dark} />
          <motion.div initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.45, ease }} className="mt-4 @3xl:mt-10">
            <Heading scene={scene} title={head.title} subtitle={head.subtitle} />
          </motion.div>
          {/* Frågan med ett litet "?" bredvid. Förklaringen visas vid hovring (dator) eller tryck (telefon). */}
          <div className="mt-3 flex items-start gap-2 @3xl:mt-6">
            {single && <p className="text-[17px] font-medium leading-snug @3xl:text-[24px]">{head.question}</p>}
            <WhyTip why={head.why} law={law as string[]} alignLeft={!single} />
          </div>
        </div>

        {/* Spelet */}
        <div className="mt-3 flex min-h-0 flex-1 flex-col gap-3 pb-2 @3xl:mt-10 @3xl:pb-8">
          {/* Flera ja/nej-frågor på samma skärm blir en hög kort att svepa */}
          {deck ? (
            <div className="min-h-0 flex-1">
              <SwipeDeck
                questions={screen.questions.map((q) => toGameInput(q, answers))}
                values={draft}
                scene={scene}
                onAnswer={(qid, r) => update(qid, r, !!r)}
              />
            </div>
          ) : screen.questions.map((q) => {
            const Game = getKycGame(q.game)
            return (
              <div key={q.id} className={`${single ? 'min-h-0 flex-1' : ''} ${q.game === 'pills' ? '-mx-5 @3xl:mx-0' : ''}`}>
                <Game question={toGameInput(q, answers)} value={answers[q.id]} scene={scene} onChange={(r) => update(q.id, r, false)} />
              </div>
            )
          })}
        </div>

      </div>

      <BottomCard
        scenes={scenes}
        sceneNo={sceneNo}
        fill={fill}
        label={scene.title}
        onBack={onBack}
        onNext={() => {
          window.clearTimeout(autoTimer.current)
          if (gone.current) return
          gone.current = true
          onNext(filled(draft))
        }}
        nextDisabled={!ready}
        dark={dark}
      />
    </SceneBg>
  )
}

