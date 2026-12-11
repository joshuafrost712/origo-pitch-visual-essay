#!/usr/bin/env node
// Origo site W-02 D5, criterion 3: / with JavaScript off carries the hero headline, the four stage
// names and both proof numerals. The expected strings are read from src/content/pages/home.json.
// W-03 Part B (D5 "No JavaScript", criterion 8; D2 "Link previews", criterion 3): every built page
// (never /legacy/), with JavaScript off, carries its h1 and the text of its first content block
// (the first [data-dfb-node] element), and has an og:title (unique across pages), an og:description
// and an absolute og:image.
//   node tools/check-no-js.mjs [--no-build]     (never builds; run after npm run build)
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { assertApp, builtRoutes, serveDist } from './lib/serve.mjs'

const home = new Map()
for (const s of JSON.parse(readFileSync('src/content/pages/home.json', 'utf8')).sections) for (const n of s.children) home.set(n.id, n)
const want = [
  ['hero headline', home.get('home.hero.headline')?.text],
  ...['one', 'two', 'three', 'four'].map((k) => [`stage ${k}`, home.get(`home.stages.${k}`)?.label]),
  ['proof numeral before', home.get('home.proof.before-figure')?.text],
  ['proof numeral after', home.get('home.proof.after-figure')?.text],
]
const routes = builtRoutes('dist').filter((r) => r !== '/legacy/')
const srv = await serveDist('dist', Number(process.env.PORT || 5292), { base: 'auto' })
const browser = await chromium.launch()
let missing = 0
const miss = (l) => { console.log(l); missing++ }
const titles = new Map()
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
  for (const r of routes) {
    await page.goto(`${srv.url}${r}`)
    const got = await page.evaluate(() => {
      const og = (p) => document.querySelector(`meta[property="og:${p}"]`)?.getAttribute('content') || ''
      const h1 = document.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim() || ''
      const first = document.querySelector('main [data-dfb-node]')
      const body = document.body.innerText.replace(/\s+/g, ' ')
      const ft = first?.textContent?.replace(/\s+/g, ' ').trim() || ''
      return { h1, h1In: !!h1 && body.includes(h1), first: first?.getAttribute('data-dfb-node') || '', firstIn: !!ft && body.includes(ft), title: og('title'), desc: og('description'), image: og('image') }
    })
    if (!got.h1In) miss(`no-js heading missing: ${r}`)
    if (!got.firstIn) miss(`no-js first block missing: ${r} (${got.first || 'none'})`)
    if (!got.title) miss(`og:title missing: ${r}`)
    else if (titles.has(got.title)) miss(`og:title not unique: ${r} and ${titles.get(got.title)}`)
    else titles.set(got.title, r)
    if (!got.desc) miss(`og:description missing: ${r}`)
    if (!/^https:\/\/[^/]+\/.+\.(jpe?g|png|webp)$/.test(got.image)) miss(`og:image missing or not absolute: ${r}`)
    if (got.h1In && got.firstIn && got.title && got.desc) console.log(`no-js page: ${r} h1 and ${got.first} found; og:title "${got.title}"`)
  }
} finally {
  await browser.close()
  await srv.close()
}
console.log(`no-js pages: ${routes.length}; unique og:title: ${titles.size}`)
console.log(missing ? `no-js check: ${missing} missing` : 'no-js check: ok')
process.exit(missing ? 1 : 0)
