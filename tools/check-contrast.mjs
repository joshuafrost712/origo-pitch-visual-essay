#!/usr/bin/env node
// Origo site W-02 D5: WCAG AA contrast. Prints every declared token pair from
// src/styles/contrast-pairs.json with its ratio (values read from src/styles/tokens.css), failing
// below 4.5:1 (3:1 for large text) and when no pairs are declared. Then, for text over a
// photograph or panel that no token pair covers, it screenshots / at 1360 and 390 with the hero
// headline and the proof card's text made transparent, samples the pixels behind them, and fails
// if the text colour's ratio against the lowest-contrast 10% of those pixels is under the bar.
//   node tools/check-contrast.mjs     (run after npm run build)
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { assertApp, serveDist } from './lib/serve.mjs'

const tokens = {}
for (const m of readFileSync('src/styles/tokens.css', 'utf8').matchAll(/(--[\w-]+):\s*(#[0-9a-fA-F]{6})\b/g)) tokens[m[1]] = m[2]
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }

let failed = 0
const { pairs = [] } = JSON.parse(readFileSync('src/styles/contrast-pairs.json', 'utf8'))
if (!pairs.length) { console.log('contrast: no pairs declared'); failed++ }
for (const p of pairs) {
  if (!tokens[p.fg] || !tokens[p.bg]) { console.log(`contrast ${p.fg} on ${p.bg}: unknown token`); failed++; continue }
  const r = ratio(hex(tokens[p.fg]), hex(tokens[p.bg]))
  const bar = p.large ? 3 : 4.5
  const ok = r >= bar
  console.log(`contrast ${p.fg} ${tokens[p.fg]} on ${p.bg} ${tokens[p.bg]}: ${r.toFixed(2)}:1 ${ok ? 'ok' : `FAIL (needs ${bar})`}`)
  if (!ok) failed++
}

// Text over a photograph or panel: the pixels behind the text, with the text hidden.
const TARGETS = [
  ['hero headline', '[data-origo-pilot="hero"] h1'],
  ['proof card', '[data-origo-pilot="proof"] .overlap-card p'],
  ['hero photo credit', '[data-origo-pilot="hero"] .photo-credit'],
  ['proof photo credit', '[data-origo-pilot="proof"] .photo-credit'],
]
const srv = await serveDist('dist')
const browser = await chromium.launch()
try {
  for (const [w, h] of [[1360, 900], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } })
    await page.goto(`${srv.url}/`, { waitUntil: 'networkidle' })
    await assertApp(page)
    for (const [name, sel] of TARGETS) {
      const el = page.locator(sel).first()
      await el.scrollIntoViewIfNeeded()
      const info = await el.evaluate((e) => {
        const cs = getComputedStyle(e)
        const large = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && Number(cs.fontWeight) >= 700)
        const color = cs.color
        e.style.setProperty('color', 'transparent', 'important')
        return { color, large }
      })
      const box = await el.boundingBox()
      const png = await page.screenshot({ clip: box })
      await el.evaluate((e) => e.style.removeProperty('color'))
      const pixels = await page.evaluate(async (b64) => {
        const img = new Image()
        img.src = `data:image/png;base64,${b64}`
        await img.decode()
        const c = document.createElement('canvas')
        c.width = img.width; c.height = img.height
        const ctx = c.getContext('2d')
        ctx.drawImage(img, 0, 0)
        const d = ctx.getImageData(0, 0, c.width, c.height).data
        const out = []
        for (let i = 0; i < d.length; i += 4 * 7) out.push([d[i], d[i + 1], d[i + 2]])
        return out
      }, png.toString('base64'))
      const fg = info.color.match(/\d+/g).slice(0, 3).map(Number)
      const ratios = pixels.map((px) => ratio(fg, px)).sort((a, b) => a - b)
      const low = ratios[Math.floor(ratios.length * 0.1)]
      const bar = info.large ? 3 : 4.5
      const ok = low >= bar
      console.log(`contrast ${name} over its background at ${w}: ${low.toFixed(2)}:1 at the lowest 10% of ${pixels.length} pixels ${ok ? 'ok' : `FAIL (needs ${bar})`}`)
      if (!ok) failed++
    }
    await page.close()
  }
} finally {
  await browser.close()
  await srv.close()
}
console.log(failed ? `contrast check: ${failed} failing` : 'contrast check: ok')
process.exit(failed ? 1 : 0)
