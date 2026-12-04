/**
 * Färgerna för en skärm i kundflödet.
 * Varje scen har en lista nyanser (questions.json → shades). Varje fråga får en egen nyans
 * längs listan, och bakgrunden glider mjukt mellan dem.
 * Textfärgen väljs så att all text klarar WCAG AA:
 *  - vanlig text minst 4,5:1 mot bakgrunden
 *  - rubrikens andra rad (stor text) minst 3:1
 *  - konturer på knappar minst 3:1
 */
import type { Scene } from './types'

type RGB = [number, number, number]

const toRgb = (hex: string): RGB => {
  const h = hex.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB
}
const toHex = (c: RGB) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')

/** Blandar a och b. t = 0 ger a, t = 1 ger b. */
export function mix(a: string, b: string, t: number): string {
  const x = toRgb(a)
  const y = toRgb(b)
  return toHex([0, 1, 2].map((i) => x[i] + (y[i] - x[i]) * t) as RGB)
}

function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG-kontrast mellan två färger (1–21). */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** Textfärgen blandad med bakgrunden, så svag som möjligt (från `start`) men med minst `min` i kontrast. */
function faded(fg: string, bg: string, start: number, min: number): string {
  for (let a = start; a <= 1.0001; a += 0.01) {
    const c = mix(bg, fg, a)
    if (contrast(c, bg) >= min) return c
  }
  return fg
}

export interface Look {
  /** Bakgrund */
  bg: string
  /** Huvudtext: vit eller svart */
  fg: string
  /** Rubrikens andra rad: ljusare (eller mörkare) variant av bakgrunden, minst 3:1 */
  sub: string
  /** Liten sekundärtext, minst 4,5:1 */
  tint: string
  /** Konturer på knappar, minst 3:1 */
  line: string
  /** Mörkare ton av bakgrunden, till globen */
  soft: string
  /** true = ljus text (mörk bakgrund) */
  light: boolean
}

/** Väljer text och toner för en bakgrund. Vit text om den klarar 4,5:1, annars den som ger mest kontrast. */
export function lookFor(bg: string): Look {
  const white = contrast('#ffffff', bg)
  const black = contrast('#000000', bg)
  const light = white >= 4.5 || white >= black
  const fg = light ? '#ffffff' : '#000000'
  return {
    bg,
    fg,
    light,
    sub: faded(fg, bg, 0.55, 3),
    tint: faded(fg, bg, 0.6, 4.5),
    line: faded(fg, bg, 0.4, 3),
    soft: mix(bg, '#000000', 0.25),
  }
}

/** Nyansen för skärm nummer `i` av `n` i scenen. Glider jämnt längs scenens lista. */
export function shadeAt(scene: Scene, i: number, n: number): string {
  const s = scene.shades
  if (s.length === 1 || n <= 1) return s[0]
  const t = (Math.max(0, Math.min(i, n - 1)) / (n - 1)) * (s.length - 1)
  const k = Math.min(Math.floor(t), s.length - 2)
  return mix(s[k], s[k + 1], t - k)
}

/** Pillhögen visas alltid på svart. */
export const BLACK = '#000000'
