#!/usr/bin/env node
// Origo site W-02 criterion 7: /legacy/ loads the old app with every tab its nav lists.
//   node tools/check-legacy.mjs            (builds nothing; run after npm run build)
// The expected labels come from the source (src/lib/router.ts's TABS and their nav-* labels in
// essay-content.json), never from the page, and each is one assertion.
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { assertApp, serveDist } from './lib/serve.mjs'

const router = readFileSync('src/lib/router.ts', 'utf8')
const unlisted = new Set([...router.matchAll(/route: '(\w+)'[^}]*listed: false/g)].map((m) => m[1]))
const tabs = [...router.matchAll(/\{ route: '(\w+)', navId: '([\w-]+)'/g)].filter((m) => !unlisted.has(m[1]))
const content = JSON.parse(readFileSync('src/content/essay-content.json', 'utf8'))
const labels = new Map()
const walk = (n) => { if (n.id && n.label) labels.set(n.id, n.label); for (const c of n.children ?? []) walk(c) }
content.sections.forEach(walk)

const srv = await serveDist('dist')
const browser = await chromium.launch()
let failed = 0
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 900 } })
  const resp = await page.goto(`${srv.url}/legacy/`)
  await assertApp(page)
  console.log(`legacy status: ${resp.status()}`)
  if (resp.status() !== 200) failed++
  await page.waitForSelector('.nav-links', { timeout: 15000 })
  const shown = (await page.locator('.nav-links a, .nav-links button').allInnerTexts()).map((t) => t.trim())
  for (const [, route, navId] of tabs) {
    const want = labels.get(navId)
    const ok = want && shown.includes(want)
    console.log(`legacy tab ${route}: ${ok ? 'ok' : 'MISSING'} (${want ?? `no label for ${navId}`})`)
    if (!ok) failed++
  }
  console.log(`legacy tabs: ${tabs.length - failed} of ${tabs.length}`)
} finally {
  await browser.close()
  await srv.close()
}
process.exit(failed ? 1 : 0)
