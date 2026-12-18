#!/usr/bin/env node
// W-03 Part B (D4, D5 "Old routes", criterion 8 and 11): old hash links land on their new pages.
//   node tools/check-old-routes.mjs [--static] [--target preview|live]
// 1. The route list is the old app's full TABS at bc23193 (tag legacy-essay), read through git, never
//    from the working tree. Every route must be in public/old-routes.js's MAP ("old route unmapped:
//    <route>") with the target D4 names ("old route wrong: <route> -> <got>"). Needs the git object, so
//    the pre-push hook 45-legacy-map.sh runs it; it is not a CI step.
// 2. Unless --static: loads /#/<route> for every route, one detail hash and one unknown hash, with
//    JavaScript on, and requires the mapped path ("old route lands wrong: #/<route> at <path>").
//    Locally it serves dist/ under its built base; with --target it reads origohub.org (the preview
//    with the ORIGO_SITE_AUTH credentials). Prints "old routes: <n> of <m> land".
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { serveDist } from './lib/serve.mjs'

// D4, amended 2026-12-11 (#/about to /story/, decision D2 of the feedback round).
const EXPECTED = { story: 'story/', work: 'how-it-works/', engine: 'under-the-hood/', quality: 'under-the-hood/', road: 'roadmap/', recommendations: 'endorsements/', together: 'contact/', about: 'story/' }
const fails = []
const fail = (l) => { fails.push(l); console.log(l) }
const args = process.argv.slice(2)
const opt = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined)

let router
try { router = execFileSync('git', ['show', 'bc23193:src/lib/router.ts'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }) }
catch { console.log('legacy commit bc23193 not found (fetch the legacy-essay tag)'); process.exit(2) }
const tabs = [...router.slice(router.indexOf('export const TABS')).split('] as const')[0].matchAll(/route:\s*'([^']+)'/g)].map((m) => m[1])
const js = readFileSync('public/old-routes.js', 'utf8')
const map = Object.fromEntries([...js.slice(js.indexOf('var MAP')).split('}')[0].matchAll(/(\w+):\s*'([^']*)'/g)].map((m) => [m[1], m[2]]))
console.log(`old routes at bc23193: ${tabs.length} (${tabs.join(' ')})`)
for (const r of tabs) {
  if (!(r in map)) fail(`old route unmapped: ${r}`)
  else if (map[r] !== EXPECTED[r]) fail(`old route wrong: ${r} -> ${map[r]}`)
}
for (const r of Object.keys(EXPECTED)) if (!tabs.includes(r)) fail(`expected route not in bc23193 TABS: ${r}`)

if (!args.includes('--static')) {
  const target = opt('--target')
  let base, srv, httpCredentials
  if (target) {
    base = target === 'preview' ? 'https://origohub.org/preview' : 'https://origohub.org'
    if (target === 'preview') {
      const f = process.env.ORIGO_SITE_AUTH
      if (!f) { console.log('ORIGO_SITE_AUTH is not set; refusing'); process.exit(2) }
      const raw = readFileSync(f, 'utf8').trim()
      httpCredentials = { username: raw.slice(0, raw.indexOf(':')), password: raw.slice(raw.indexOf(':') + 1) }
    }
  } else {
    srv = await serveDist('dist', Number(process.env.PORT || 5292), { base: 'auto' })
    base = srv.url
  }
  const basePath = new URL(base + '/').pathname
  const cases = [...tabs.map((r) => [`#/${r}`, map[r] ?? '(unmapped)']), ['#/recommendations/marcia-suzuki', map.recommendations ?? '(unmapped)'], ['#/no-such-tab', '']]
  const browser = await chromium.launch()
  let ok = 0
  try {
    const ctx = await browser.newContext({ httpCredentials })
    for (const [hash, to] of cases) {
      const page = await ctx.newPage()
      await page.goto(`${base}/${hash}`, { waitUntil: 'load' })
      await page.waitForLoadState('networkidle')
      const at = new URL(page.url()).pathname
      const want = basePath + to
      if (at === want) { ok++; console.log(`old route: ${hash} -> ${at}`) }
      else fail(`old route lands wrong: ${hash} at ${at} (want ${want})`)
      await page.close()
    }
  } finally {
    await browser.close()
    if (srv) await srv.close()
  }
  console.log(`old routes: ${ok} of ${cases.length} land${target ? ` (${target})` : ''}`)
}
console.log(fails.length ? `old routes check: ${fails.length} failing line(s)` : 'old routes check: ok')
process.exit(fails.length ? 1 : 0)
