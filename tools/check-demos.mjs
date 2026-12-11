#!/usr/bin/env node
// W-03 Part B (P4.1, P4.2; criterion 7; contract rule 2): the demo guard, on every built page.
//   node tools/check-demos.mjs [--no-build]
// Never builds (--no-build is accepted for the Site checks step). Reads the page list from dist/
// (never /legacy/), serves dist/ under the base its HTML was built for, and loads each page at 1360
// and 390. Per page and width it prints, and fails on any non-zero count:
//   demo islands: <n>  elements carrying data-demo, or a class starting with a prefix the two legacy
//                      demos used at bc23193 (SearchDemo.tsx, SoundscapeDemo.tsx); "demo present:
//                      <page> <selector>" per hit. A demo that returns needs its own spec and checks.
//   demo a: <n>        the copy rules' provisional matches outside a data-provisional element, plus
//                      badges: an element whose own text (its direct text nodes, joined) is six words
//                      or fewer and holds "significant", or any own text holding "most significant".
//   demo f: <n>        [data-enlarge], [aria-haspopup=dialog], dialog and [role=dialog] elements (the
//                      exemption list is empty: an overlay needs its own spec); and every link around an
//                      image inside [data-figure] must point at an image file ("enlarge link not an
//                      image: <href>").
//   legacy links       every href into /legacy/ (matched relative to the base, so /preview/legacy/
//                      too, and absolute links to origohub.org) must be one of the pinned five ("legacy link not allowed: <page> <href>");
//                      the run ends "legacy links: <n> of <m> allowed".
// With ORIGO_COPY_RULES unset, or the file absent or empty, it exits 2 with "rules file not found",
// so demo a never runs against no list. Prints list names only, never a rule term.
import { existsSync, readFileSync, statSync } from 'node:fs'
import { chromium } from 'playwright'
import { compile, norm } from './copy-scan.mjs'
import { assertApp, builtRoutes, serveDist } from './lib/serve.mjs'

// Read from bc23193's src/demos/SearchDemo.tsx (sd-, demo-) and SoundscapeDemo.tsx (lp-, demo-), plus
// ss- (the Soundscape stylesheet's prefix), as P4.1 names them.
const PREFIXES = ['sd-', 'ss-', 'lp-', 'demo']
// P4.2: today's five links into the old app. The removal round empties this list.
const ALLOWED = [
  '/legacy/#/recommendations/marcia-suzuki', '/legacy/#/recommendations/swapna-alexander',
  '/legacy/#/recommendations/reinier-de-blois', '/legacy/#/recommendations/elizabeth-robar',
  '/legacy/#/together',
]
const WIDTHS = [[1360, 900], [390, 844]]

const rulesPath = process.env.ORIGO_COPY_RULES
if (!rulesPath || !existsSync(rulesPath) || statSync(rulesPath).size === 0 || !readFileSync(rulesPath, 'utf8').trim()) {
  console.log('rules file not found'); process.exit(2)
}
let rules
try { rules = JSON.parse(readFileSync(rulesPath, 'utf8')) } catch { console.log('rules file unreadable'); process.exit(2) }
const provisional = (rules.provisional || []).filter((e) => e.term != null || e.pattern != null).map(compile)
console.log(`demo prefixes: ${PREFIXES.join(' ')}; provisional rules: ${provisional.length}; legacy links pinned: ${ALLOWED.length}`)

const fails = []
const fail = (l) => { fails.push(l); console.log(l) }
const routes = builtRoutes('dist').filter((r) => r !== '/legacy/')
const srv = await serveDist('dist', Number(process.env.PORT || 5292), { base: 'auto' })
const seenAllowed = new Set()
const browser = await chromium.launch()
try {
  for (const route of routes) {
    for (const [w, h] of WIDTHS) {
      const page = await browser.newPage({ viewport: { width: w, height: h } })
      await page.goto(`${srv.url}${route}`, { waitUntil: 'networkidle' })
      await assertApp(page)
      const r = await page.evaluate(({ prefixes, base }) => {
        const sel = (el) => el.tagName.toLowerCase() + (el.id ? `#${el.id}` : '') + [...el.classList].slice(0, 2).map((c) => `.${c}`).join('')
        const islands = []
        for (const el of document.querySelectorAll('body *')) {
          if (el.closest('[data-dev-widget]')) continue
          if (el.hasAttribute('data-demo') || [...el.classList].some((c) => prefixes.some((p) => c.startsWith(p)))) islands.push(sel(el))
        }
        const own = []
        for (const el of document.querySelectorAll('body *')) {
          if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(el.tagName)) continue
          const t = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ').replace(/\s+/g, ' ').trim()
          if (t) own.push({ t, prov: !!el.closest('[data-provisional]'), sel: sel(el) })
        }
        const overlays = [...document.querySelectorAll('[data-enlarge], [aria-haspopup="dialog"], dialog, [role="dialog"]')].map(sel)
        const enlarge = [...document.querySelectorAll('[data-figure] a')].filter((a) => a.querySelector('img')).map((a) => a.getAttribute('href') || '')
        const legacy = []
        for (const a of document.querySelectorAll('a[href]')) {
          const u = new URL(a.getAttribute('href'), location.href)
          // An absolute link to the site's own host counts too (origohub.org, with or without www).
          if (u.origin !== location.origin && !/^(www\.)?origohub\.org$/.test(u.hostname)) continue
          const path = u.pathname.startsWith(base) ? '/' + u.pathname.slice(base.length) : u.pathname
          if (path.startsWith('/legacy/') || path === '/legacy') legacy.push(path + u.hash)
        }
        return { islands, own, overlays, enlarge, legacy }
      }, { prefixes: PREFIXES, base: srv.base })
      for (const s of r.islands) fail(`demo present: ${route} ${s}`)
      console.log(`demo islands: ${r.islands.length} (${route} at ${w})`)
      let a = 0
      for (const { t, prov, sel } of r.own) {
        const n = norm(t)
        const words = n.split(' ').filter((x) => /\p{L}/u.test(x)).length
        const badge = (words <= 6 && /significant/i.test(n)) || /most significant/i.test(n)
        const unlabelled = !prov && provisional.some((re) => { re.lastIndex = 0; return re.test(n) })
        if (badge) { a++; console.log(`demo a: badge ${route} ${sel}`) }
        if (unlabelled) { a++; console.log(`demo a: provisional outside data-provisional ${route} ${sel}`) }
      }
      const al = `demo a: ${a} (${route} at ${w})`
      if (a) fail(al); else console.log(al)
      let f = r.overlays.length
      for (const s of r.overlays) console.log(`demo f: overlay ${route} ${s}`)
      for (const href of r.enlarge) if (!/\.(png|jpe?g|webp|gif|svg|avif)(?:[?#].*)?$/i.test(href)) { f++; console.log(`enlarge link not an image: ${href}`) }
      const fl = `demo f: ${f} (${route} at ${w})`
      if (f) fail(fl); else console.log(fl)
      for (const l of r.legacy) {
        if (ALLOWED.includes(l)) seenAllowed.add(l)
        else fail(`legacy link not allowed: ${route} ${l}`)
      }
      await page.close()
    }
  }
} finally {
  await browser.close()
  await srv.close()
}
console.log(`pages: ${routes.length} (${routes.join(' ')})`)
console.log(`legacy links: ${seenAllowed.size} of ${ALLOWED.length} allowed`)
console.log(fails.length ? `demos check: ${fails.length} failing line(s)` : 'demos check: ok')
process.exit(fails.length ? 1 : 0)
