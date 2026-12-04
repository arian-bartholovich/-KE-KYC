/**
 * Packar hela demon i EN fil: AKE-demo.html.
 * Skicka filen (mejl, USB, AirDrop) och dubbelklicka på den på den andra datorn. Ingen installation.
 * Kör: npm run demofil
 *
 * Gör så här: läser bygget i dist/, lägger in JS och CSS direkt i HTML-filen och byter alla
 * adresser till bilder, typsnitt och världskartan mot inbäddade data (data:-adresser).
 */
import fs from 'node:fs'
import path from 'node:path'

const dist = path.resolve('dist')
const out = path.resolve('AKE-demo.html')
const read = (rel) => fs.readFileSync(path.join(dist, rel), 'utf8')

const TYPES = { '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' }
const dataUrl = (file) => `data:${TYPES[path.extname(file)] ?? 'application/octet-stream'};base64,${fs.readFileSync(file).toString('base64')}`

// Alla filer från public/ (bilder, typsnitt, världskartan) som koden pekar på med "/namn"
const publicFiles = []
const walk = (dir) => {
  for (const f of fs.readdirSync(dir)) {
    const full = path.join(dir, f)
    if (fs.statSync(full).isDirectory()) {
      if (f !== 'assets') walk(full)
    } else if (f !== 'index.html') publicFiles.push(full)
  }
}
walk(dist)
const inlineRefs = (code) => {
  for (const f of publicFiles) {
    const url = '/' + path.relative(dist, f).split(path.sep).join('/')
    if (code.includes(url)) code = code.split(url).join(dataUrl(f))
  }
  return code
}

let html = read('index.html')
let js = ''
// Funktioner som ersättning, så att $ i koden aldrig tolkas som specialtecken
html = html.replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/, (_, href) => `<style>${inlineRefs(read(href))}</style>`)
html = html.replace(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/, (_, src) => {
  js = inlineRefs(read(src)).replace(/<\/script/gi, '<\\/script')
  return ''
})
if (!js) throw new Error('Hittade inget skript i dist/index.html. Kör npm run build först.')
// Skriptet läggs sist i body, så att #root finns när det körs
html = html.replace('</body>', () => `  <script type="module">${js}</script>\n  </body>`)

fs.writeFileSync(out, html)
const mb = (fs.statSync(out).size / 1024 / 1024).toFixed(1)
console.log(`Klar: ${out} (${mb} MB). Skicka filen och dubbelklicka på den på den andra datorn.`)
