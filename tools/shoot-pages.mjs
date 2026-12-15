#!/usr/bin/env node
// Full-page screenshots of every built page at 1360 and 390 px (feedback plan 2026-12-15b, item 5).
//   node tools/shoot-pages.mjs <dist-dir> <out-dir> [route ...]
// Serves <dist-dir> on a free port and writes <out-dir>/<name>-<width>.png, where name is the route
// with slashes as dashes ("home" for /). Study pages (/research/<slug>/) are shot too; /legacy/ is not.
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import { assertApp, serveDist, builtRoutes } from './lib/serve.mjs'

const [dist, out, ...only] = process.argv.slice(2)
if (!dist || !out) { console.log('usage: shoot-pages.mjs <dist> <out> [route ...]'); process.exit(2) }
mkdirSync(out, { recursive: true })
const routes = only.length ? only : builtRoutes(dist).filter((r) => !r.startsWith('/legacy/') && !r.startsWith('/about/'))
const srv = await serveDist(dist, 5300 + Math.floor(Math.random() * 200))
const browser = await chromium.launch()
try {
  for (const r of routes) {
    for (const [w, h] of [[1360, 900], [390, 844]]) {
      const page = await browser.newPage({ viewport: { width: w, height: h } })
      await page.goto(`${srv.url}${r}`, { waitUntil: 'networkidle' })
      await assertApp(page)
      await page.evaluate(() => document.fonts.ready)
      // Lazy images load only near the viewport: make them eager and wait, so a full-page shot shows them.
      await page.evaluate(async () => { for (const i of document.images) i.loading = 'eager'; await Promise.all([...document.images].map((i) => i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r }))) })
      const name = r === '/' ? 'home' : r.replace(/^\/|\/$/g, '').replace(/\//g, '-')
      await page.screenshot({ path: `${out}/${name}-${w}.png`, fullPage: true })
      console.log(`shot: ${out}/${name}-${w}.png`)
      await page.close()
    }
  }
} finally {
  await browser.close()
  await srv.close()
}
