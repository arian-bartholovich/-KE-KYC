import { useMemo } from 'react'

/** Starka färger för svarsalternativ. Färgerna betyder ingenting och slumpas varje gång. */
export const palette = ['#F4F21A', '#3FD46B', '#FF8A2B', '#4D7CFF', '#FF9AD2', '#FF5C5C', '#9FD3FF', '#FFFFFF']

export function shuffle<T>(list: T[]): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** En slumpad färg per alternativ, fast så länge frågan visas. */
export function useRandomColors(ids: string[], key: string): Record<string, string> {
  return useMemo(() => {
    const colors = shuffle(palette)
    return Object.fromEntries(ids.map((id, i) => [id, colors[i % colors.length]]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
}

/** Slumpade tal som står still så länge frågan visas. */
export function useRandoms(count: number, key: string): number[] {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => Array.from({ length: count }, () => Math.random()), [key, count])
}

/** Fjäder för studsiga scener, hård kurva för lugna. */
export const bounce = { type: 'spring' as const, stiffness: 320, damping: 17, mass: 0.9 }
export const calm = { duration: 0.32, ease: [0.2, 0.8, 0.1, 1] as [number, number, number, number] }

/* ---------- Arkadstil (gemensam för de nya spelen) ---------- */

/** Mättade arkadfärger. Färgerna betyder ingenting. */
export const ARCADE = ['#F5FF00', '#00E05A', '#FF7A00', '#3D5BFF', '#FF5FB8', '#FF3B3B', '#00D4FF']

function lum(hex: string) {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((s) => (s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4))
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]
}
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

/** Text på en färgad yta: vit om den klarar kontrastkravet, annars svart. min = 4,5 för vanlig text, 3 för stor/fet. */
export function inkOn(bg: string, min = 4.5) {
  return ratio('#ffffff', bg) >= min ? '#ffffff' : '#000000'
}

/** Arkadfärger i slumpad ordning, utan de som smälter ihop med bakgrunden. Står still så länge frågan visas. */
export function useArcadeColors(ids: string[], bg: string, key: string): Record<string, string> {
  return useMemo(() => {
    const list = shuffle(ARCADE).filter((c) => ratio(c, bg) > 1.3)
    return Object.fromEntries(ids.map((id, i) => [id, list[i % list.length]]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
}

let audioCtx: AudioContext | null = null
/** Kort arkadljud. "on" = val, "off" = ångra, "tick" = steg. */
export function sfx(kind: 'on' | 'off' | 'tick') {
  try {
    audioCtx ??= new AudioContext()
    if (audioCtx.state === 'suspended') void audioCtx.resume()
    const t = audioCtx.currentTime
    const o = audioCtx.createOscillator()
    const g = audioCtx.createGain()
    o.type = kind === 'tick' ? 'triangle' : 'square'
    const [f0, f1] = kind === 'on' ? [700, 1400] : kind === 'off' ? [500, 250] : [1200, 1100]
    o.frequency.setValueAtTime(f0, t)
    o.frequency.exponentialRampToValueAtTime(f1, t + 0.08)
    g.gain.setValueAtTime(kind === 'tick' ? 0.04 : 0.05, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11)
    o.connect(g).connect(audioCtx.destination)
    o.start(t)
    o.stop(t + 0.12)
  } catch {
    /* ljud är en bonus */
  }
  try {
    navigator.vibrate?.(kind === 'tick' ? 4 : 8)
  } catch {
    /* ingen vibration */
  }
}
