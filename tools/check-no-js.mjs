#!/usr/bin/env node
// Origo site W-02 D5, criterion 3: / with JavaScript off carries the hero headline, the four stage
// names and both proof numerals. The expected strings are read from src/content/pages/home.json.
//   node tools/check-no-js.mjs     (run after npm run build)
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { assertApp, serveDist } from './lib/serve.mjs'

const home = new Map()
for (const s of JSON.parse(readFileSync('src/content/pages/home.json', 'utf8')).sections) for (const n of s.children) home.set(n.id, n)
const want = [
  ['hero headline', home.get('home.hero.headline')?.text],
  ...['one', 'two', 'three', 'four'].map((k) => [`stage ${k}`, home.get(`home.stages.${k}`)?.label]),
  ['proof numeral before', home.get('home.proof.before-figure')?.text],
  ['proof numeral after', home.get('home.proof.after-figure')?.text],
]
const srv = await serveDist('dist')
const browser = await chromium.launch()
let missing = 0
try {
  const ctx = await browser.newContext({ javaScriptEnabled: false })
  const page = await ctx.newPage()
  await page.goto(`${srv.url}/`)
  await assertApp(page)
  const text = (await page.locator('body').innerText()).replace(/\s+/g, ' ')
  for (const [name, s] of want) {
    const ok = typeof s === 'string' && text.includes(s)
    console.log(`no-js ${name}: ${ok ? 'found' : 'MISSING'} (${s})`)
    if (!ok) missing++
  }
} finally {
  await browser.close()
  await srv.close()
}
console.log(missing ? `no-js check: ${missing} missing` : 'no-js check: ok')
process.exit(missing ? 1 : 0)
