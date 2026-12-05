#!/usr/bin/env node
// Origo site W-07 D6: the witness-page checks over the built dist/ (run `npm run build` first).
//   node tools/check-witness.mjs
// Serves dist/ on PORT (default 5297), asserts the app meta, and at 1360 and 390 measures: every
// citation has its panel (cites), every opened panel sits inside the viewport, every text layer
// shown carries its licence line, every quoting citation shows its words in the cited layer, the
// withheld counts, no internal field in the served HTML, and no secondary-literature text.
// A failing line starts "FAIL "; exit 1 on any.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { assertApp, serveDist } from './lib/serve.mjs'

const GEN = 'src/content/generated/witness'
const report = JSON.parse(readFileSync(join(GEN, 'report.json'), 'utf8'))
const passages = JSON.parse(readFileSync(join(GEN, 'passages.json'), 'utf8'))
const m = report.citations.length
const failures = []
const say = (ok, line) => { if (ok) console.log(line); else { failures.push(line); console.log(`FAIL ${line}`) } }

// The served HTML, read as text: no internal field, path or work note.
const html = readFileSync('dist/witness/index.html', 'utf8')
const INTERNAL = [
  /["'\s](?:path|raw|brief|brief_md|session_log|pdf_path|efdr|efdr_provenance|enrichment_method|overlay|meta_matches|status_indicators)["']?\s*[:=]/,
  /Resources\//, /_study_out/, /launch row/i, /ai-content/, /\/Users\//,
]
const internal = INTERNAL.filter((re) => re.test(html)).length
say(internal === 0, `internal fields: ${internal}`)

// Every chapter:verse reference in the body is a link, or listed in witness-unlinked.json: the bare
// "<chapter>:<verse>" runs left outside links must equal the listed rows (the parser's residue).
const unlinkedRows = JSON.parse(readFileSync('tools/witness-unlinked.json', 'utf8')).rows.length
const residue = (report.body.replace(/⟦c\d+⟧[\s\S]*?⟦\/c⟧/g, ' ').match(/\d+:\d+/g) || []).length
say(residue === unlinkedRows, `unlinked references: ${residue} (listed ${unlinkedRows})`)

const ids = Object.values(passages)
const withheldOriginals = ids.filter((p) => !p.metadata_only && p.licences?.original?.status !== 'open').length
const withheldTranslations = ids.filter((p) => !p.metadata_only && p.licences?.translation?.status !== 'open').length
say(withheldOriginals === 0, `withheld originals: ${withheldOriginals}`)
say(withheldTranslations <= 3, `withheld translations: ${withheldTranslations}`)

const norm = (s) => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ς/g, 'σ')
  .replace(/[^\p{L}\s]/gu, ' ').split(/\s+/).filter(Boolean)

const srv = await serveDist('dist', Number(process.env.PORT || 5297))
const browser = await chromium.launch()
try {
  // With JavaScript off (the page ships none): the story heading and the report's first paragraph
  // are in the served HTML. Kept here rather than in W-02's check-no-js.mjs, which reads Home only.
  {
    const words = new Map()
    for (const s of JSON.parse(readFileSync('src/content/pages/witness.json', 'utf8')).sections) for (const n of s.children) words.set(n.id, n.text)
    const firstPara = report.body.split(/\n{2,}/).map((b) => b.trim()).find((b) => b && !/^[#>|-]/.test(b))
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } })
    const page = await ctx.newPage()
    await page.goto(`${srv.url}/witness/`)
    await assertApp(page)
    const text = (await page.locator('body').innerText()).replace(/\s+/g, ' ')
    const want = [['story heading', words.get('witness.story.heading')], ['report first paragraph', firstPara.replace(/⟦\/?c\d*⟧/g, '').replace(/\s+/g, ' ').slice(0, 120)]]
    for (const [name, s] of want) say(!!s && text.includes(s), `no-js ${name}: ${s && text.includes(s) ? 'present' : 'missing'}`)
    await ctx.close()
  }
  for (const [w, h] of [[1360, 900], [390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } })
    const page = await ctx.newPage()
    await page.goto(`${srv.url}/witness/`)
    await assertApp(page)
    const facts = await page.evaluate(() => {
      const cites = [...document.querySelectorAll('[data-cite]')].map((a) => a.getAttribute('data-cite'))
      const resolve = cites.filter((n) => document.getElementById(`p-${n}`)?.matches('section.w-panel')).length
      const layers = [...document.querySelectorAll('.w-panel .w-layer')]
      const lines = layers.filter((l) => (l.querySelector('[data-licence-line]')?.textContent || '').trim()).length
      const quotes = [...document.querySelectorAll('.w-panel')].filter((p) => p.querySelector('[data-quote]')).map((p) => ({
        quote: p.querySelector('[data-quote]').textContent,
        cited: [...(p.querySelector('.w-layer')?.querySelectorAll('.w-cited') || [])].map((li) => li.textContent).join(' '),
      }))
      const secondary = [...document.querySelectorAll('.w-panel[data-secondary]')].filter((p) => p.querySelector('.w-layer, .w-verses')).length
      const root = document.querySelector('[data-origo-page="witness"]')
      return { cites, resolve, layers: layers.length, lines, quotes, secondary, nav: root?.getAttribute('data-nav') }
    })
    say(facts.cites.length === m && facts.resolve === m, `cites: ${facts.resolve} of ${facts.cites.length} resolve at ${w} (export ${m})`)
    say(facts.lines === facts.layers, `licence lines: ${facts.lines} of ${facts.layers} at ${w}`)
    const q = facts.quotes.length
    const matched = facts.quotes.filter((x) => { const have = new Set(norm(x.cited)); return norm(x.quote.split(/\.\.\.|…/).join(' ')).every((t) => have.has(t)) }).length
    say(matched === q, `layer match: ${matched} of ${q} at ${w}`)
    say(facts.secondary === 0, `secondary text: ${facts.secondary} at ${w}`)
    say(facts.nav === 'secondary', `root data-nav: ${facts.nav} at ${w}`)

    // WCAG AA contrast on /witness/ (check-contrast.mjs reads Home only): every element with its own
    // text, against the first opaque background up its ancestors, with panel 5 open as a drawer or
    // sheet. 4.5:1, or 3:1 for large text (24px, or 18.66px bold).
    await page.goto(`${srv.url}/witness/#p-5`)
    const contrast = await page.evaluate(() => {
      const rgb = (s) => { const m = /rgba?\(([^)]+)\)/.exec(s); if (!m) return null; const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r, g, b, a } }
      const lum = ({ r, g, b }) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
      const over = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 })
      const bg = (el) => {
        const stack = []
        for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { stack.push(c); if (c.a >= 1) break } }
        let out = { r: 255, g: 255, b: 255, a: 1 }
        for (const c of stack.reverse()) out = over(c, out)
        return out
      }
      const scope = [...document.querySelectorAll('.w-page *')].filter((el) => {
        const p = el.closest('.w-panel')
        if (p && !p.matches(':target')) return false
        return [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && el.getClientRects().length
      })
      let worst = { ratio: 99, what: '' }
      let fails = 0
      for (const el of scope) {
        const cs = getComputedStyle(el)
        const fg0 = rgb(cs.color); const b = bg(el); const fg = over(fg0, b)
        const [L1, L2] = [lum(fg), lum(b)].sort((x, y) => y - x)
        const ratio = (L1 + 0.05) / (L2 + 0.05)
        const size = parseFloat(cs.fontSize); const bold = Number(cs.fontWeight) >= 700
        const need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5
        if (ratio < need) fails++
        if (ratio < worst.ratio) worst = { ratio, what: `${el.tagName.toLowerCase()}.${el.className}` }
      }
      return { n: scope.length, fails, worst }
    })
    say(contrast.fails === 0, `contrast: ${contrast.n - contrast.fails} of ${contrast.n} text elements pass at ${w} (lowest ${contrast.worst.ratio.toFixed(2)}:1, ${contrast.worst.what})`)

    // Open each panel by a real click on its citation; the :target panel must sit in the viewport.
    await page.goto(`${srv.url}/witness/`)
    let inside = 0
    const outside = []
    for (const n of facts.cites) {
      await page.locator(`a[data-cite="${n}"]`).click()
      const r = await page.evaluate((k) => {
        const p = document.getElementById(`p-${k}`)
        if (!p) return { target: false }
        const b = p.getBoundingClientRect()
        return { target: location.hash === `#p-${k}`, fixed: getComputedStyle(p).position === 'fixed', l: b.left, t: b.top, r: b.right, b: b.bottom, vw: innerWidth, vh: innerHeight, back: p.querySelector('.w-back')?.getAttribute('href') }
      }, n)
      const ok = r.target && r.fixed && r.l >= 0 && r.t >= 0 && r.r <= r.vw + 0.5 && r.b <= r.vh + 0.5 && r.back === `#c-${n}`
      if (ok) inside++; else outside.push(n)
      await page.goBack()
    }
    say(inside === facts.cites.length, `panels inside viewport: ${inside} of ${facts.cites.length} at ${w}${outside.length ? ` (outside: ${outside.slice(0, 10).join(' ')})` : ''}`)
    await ctx.close()
  }
} finally {
  await browser.close()
  await srv.close()
}
console.log(failures.length ? `witness check: ${failures.length} failing line(s)` : 'witness check: ok')
process.exit(failures.length ? 1 : 0)
