#!/usr/bin/env node
// W-03 Part B (P4.3, D5 "Two screens"): Home's screen-tagged blocks stay in the first two phone screens.
//   node tools/check-screens.mjs [--no-build]
// Never builds (--no-build is accepted for the Site checks step). Serves dist/ under the base its HTML
// was built for and loads / at 390 by 844. The expected counts are the blocks tagged screen 1 and
// screen 2 in src/content/pages/home.json, less those listed in tools/home-unrendered.json (blocks Home
// does not render yet; each must exist and must not be rendered). Prints
//   screen stamps: <n1>/<n2> of <b1>/<b2> (unrendered: <k>)
//   screen 1 bottom: <px>    screen 2 bottom: <px>
// and fails with "screen stamp missing: <id>", "screen block late: <id>", "unrendered but present: <id>"
// or "unrendered id unknown: <id>". Needs no vault and no rules file.
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { assertApp, serveDist } from './lib/serve.mjs'

const fails = []
const fail = (l) => { fails.push(l); console.log(l) }
const home = JSON.parse(readFileSync('src/content/pages/home.json', 'utf8'))
const nodes = home.sections.flatMap((s) => s.children)
const known = new Set(nodes.map((n) => n.id))
const unrendered = JSON.parse(readFileSync('tools/home-unrendered.json', 'utf8')).blocks
for (const id of unrendered) if (!known.has(id)) fail(`unrendered id unknown: ${id}`)
const skip = new Set(unrendered)
const tagged = nodes.filter((n) => n.screen === '1' || n.screen === '2')
const want = { 1: tagged.filter((n) => n.screen === '1' && !skip.has(n.id)).map((n) => n.id), 2: tagged.filter((n) => n.screen === '2' && !skip.has(n.id)).map((n) => n.id) }
const k = tagged.filter((n) => skip.has(n.id)).length

const srv = await serveDist('dist', Number(process.env.PORT || 5292), { base: 'auto' })
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await page.goto(`${srv.url}/`, { waitUntil: 'networkidle' })
  await assertApp(page)
  await page.evaluate(() => document.fonts.ready)
  const r = await page.evaluate((unr) => {
    const out = { 1: {}, 2: {}, present: [] }
    for (const el of document.querySelectorAll('[data-screen]')) {
      const s = el.getAttribute('data-screen'), id = el.getAttribute('data-dfb-node') || '(no id)'
      const b = Math.ceil(el.getBoundingClientRect().bottom + window.scrollY)
      if (out[s]) out[s][id] = Math.max(out[s][id] ?? 0, b)
    }
    for (const id of unr) if (document.querySelector(`[data-dfb-node="${id}"]`)) out.present.push(id)
    return out
  }, unrendered)
  for (const id of r.present) fail(`unrendered but present: ${id}`)
  const n1 = want[1].filter((id) => id in r[1]).length, n2 = want[2].filter((id) => id in r[2]).length
  console.log(`screen stamps: ${n1}/${n2} of ${want[1].length}/${want[2].length} (unrendered: ${k})`)
  if (!want[1].length || !want[2].length) fail('screen stamp missing: no rendered block is tagged for each screen')
  for (const s of [1, 2]) for (const id of want[s]) if (!(id in r[s])) fail(`screen stamp missing: ${id}`)
  for (const [s, limit] of [[1, 844], [2, 1688]]) {
    const ids = Object.keys(r[s])
    const bottom = ids.length ? Math.max(...ids.map((id) => r[s][id])) : 0
    console.log(`screen ${s} bottom: ${bottom}`)
    for (const id of ids) if (r[s][id] > limit) fail(`screen block late: ${id} (${r[s][id]} > ${limit})`)
  }
} finally {
  await browser.close()
  await srv.close()
}
console.log(fails.length ? `screens check: ${fails.length} failing line(s)` : 'screens check: ok')
process.exit(fails.length ? 1 : 0)
