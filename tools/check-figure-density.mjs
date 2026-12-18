#!/usr/bin/env node
// W-03 Part A (A3): figure spacing. A reader should meet a figure about every two phone screens.
//   node tools/check-figure-density.mjs [--no-build]
// Builds (unless --no-build), serves dist/, and loads each page at 390 by 844. The anchors are the
// top of <main>, every [data-figure] element and the bottom of <main>; each gap is measured from the
// bottom of one anchor to the top of the next, in document order. A gap over 1,688 px (two 844 px
// screens) fails with "figure gap: <page> <px> after <figure or top>".
//
// Budgets: every data-figure names a budget in src/site/figures/budgets.json (the most visible words
// it may hold, alt text excluded: alt lives in aria-label, never in hidden text). A budget over 150
// fails ("budget too large"), a figure with none fails ("no budget"). A figure whose visible words
// exceed its budget counts as text, not as an anchor ("anchor counted as text"): its height joins the
// gap, so wrapping prose in data-figure cannot pass. Visible words are the figure's innerText, which
// leaves out a closed <details>' body.
//
// Pages: each deck page in copy-scan's PAGES maps to its route through the site.nav.* block whose
// href is that route ('site' has none; it renders on every page); /research/ is checked as a nav
// route too. Home is reported, never failed (its own two-screen rules and W-02's look hold it).
// /research/ fails like any other page: its report-only exemption (2026-12-14) ended when W-10's
// study-word figure on each card landed (a2c556b; W-03 Part B build record).
// Voices is exempt (its four portraits set its rhythm). Every study route under /research/ is
// exempt, read from tools/studies/*.json, and so is every route built beneath a study's route.
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { builtRoutes, serveDist } from './lib/serve.mjs'
import { PAGES } from './copy-scan.mjs'

const LIMIT = 1688
const MAX_BUDGET = 150
const failures = []
const fail = (line) => { failures.push(line); console.log(line) }

if (!process.argv.includes('--no-build')) execFileSync('npx', ['astro', 'build', '--silent'], { stdio: 'ignore' })

const budgets = JSON.parse(readFileSync('src/site/figures/budgets.json', 'utf8'))
delete budgets._note
for (const [name, n] of Object.entries(budgets)) if (n > MAX_BUDGET) fail(`budget too large: ${name} ${n} of at most ${MAX_BUDGET}`)

const site = JSON.parse(readFileSync('src/content/pages/site.json', 'utf8'))
const nav = site.sections.flatMap((s) => s.children).filter((n) => (n.id.startsWith('site.nav.') || n.id.startsWith('site.footer.')) && n.href)
// The voices deck is served at /endorsements/ (renamed from Voices, feedback 2026-12-18).
const ROUTE = { home: '/', voices: '/endorsements/' }
const routeOf = (page) => ROUTE[page] ?? `/${page}/`
const navHrefs = new Set(nav.map((n) => n.href))
const studies = readdirSync('tools/studies').filter((f) => f.endsWith('.json')).sort()
  .map((f) => JSON.parse(readFileSync(join('tools/studies', f), 'utf8')).route)
const built = builtRoutes('dist')

const targets = []
for (const page of PAGES) {
  if (page === 'site') continue
  const route = routeOf(page)
  if (!navHrefs.has(route)) { fail(`no route: ${page} (no site.nav.* or site.footer.* block with href ${route})`); continue }
  if (page === 'voices') { console.log('exempt: voices at /endorsements/ (portraits)'); continue }
  targets.push({ page, route, report: page === 'home' })
}
for (const n of nav) {
  if (targets.some((t) => t.route === n.href) || PAGES.some((p) => routeOf(p) === n.href)) continue
  targets.push({ page: n.href.replace(/^\/|\/$/g, '') || 'home', route: n.href, report: false })
}
for (const r of built.filter((r) => studies.some((s) => r.startsWith(s)))) console.log(`exempt: ${r} (study report, W-10)`)

function measure(budgets) {
  const main = document.querySelector('main')
  if (!main) return { error: 'no <main>' }
  const y = (r) => r.top + scrollY
  const mr = main.getBoundingClientRect()
  const words = (el) => (el.innerText || '').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length
  const figs = [...main.querySelectorAll('[data-figure]')].map((el) => {
    const r = el.getBoundingClientRect()
    return { name: el.getAttribute('data-figure'), top: y(r), bottom: y(r) + r.height, words: words(el) }
  }).sort((a, b) => a.top - b.top)
  const notes = []
  const anchors = [{ name: 'top', top: y(mr), bottom: y(mr) }]
  for (const f of figs) {
    const budget = budgets[f.name]
    if (budget === undefined) { notes.push(`no budget: ${f.name}`); continue }
    if (f.words > budget) { notes.push(`anchor counted as text: ${f.name} ${f.words} of ${budget} words`); continue }
    anchors.push(f)
  }
  anchors.push({ name: 'bottom', top: y(mr) + mr.height, bottom: y(mr) + mr.height })
  const gaps = []
  for (let i = 1; i < anchors.length; i++) gaps.push({ after: anchors[i - 1].name, px: Math.round(anchors[i].top - anchors[i - 1].bottom) })
  return { notes, gaps, figs: figs.map((f) => `${f.name} ${f.words}w`) }
}

const srv = await serveDist('dist', undefined, { base: 'auto' })
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  for (const t of targets) {
    await page.goto(`${srv.url}${t.route}`, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    const r = await page.evaluate(measure, budgets)
    if (r.error) { fail(`figure check: ${t.page} ${r.error}`); continue }
    for (const n of r.notes) (n.startsWith('no budget') ? fail : console.log)(n.startsWith('no budget') ? n : `${n} (${t.page})`)
    const max = r.gaps.reduce((a, g) => (g.px > a.px ? g : a), { px: 0, after: 'top' })
    console.log(`figure gap max: ${t.page} ${max.px} (after ${max.after}; figures: ${r.figs.join(', ') || 'none'})`)
    for (const g of r.gaps) {
      if (g.px <= LIMIT) continue
      if (t.report) console.log(`figure gap (reported, not failed): ${t.page} ${g.px} after ${g.after}`)
      else fail(`figure gap: ${t.page} ${g.px} after ${g.after}`)
    }
  }
} finally {
  await browser.close()
  await srv.close()
}
console.log(failures.length ? `figure density: ${failures.length} failing` : 'figure density: pass')
process.exit(failures.length ? 1 : 0)
