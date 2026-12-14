#!/usr/bin/env node
// Origo site W-10 D7 (W-07's check-witness.mjs, kept line for line and run per study): the research
// checks over the built dist/ (run `npm run build` first).
//   node tools/check-research.mjs              every study in tools/studies/*.json, at 1360 and 390
//   node tools/check-research.mjs --data-only  the checks that need no browser (configs, exports, HTML)
// Serves dist/ on PORT (default 5300, W-10's port), asserts the app meta, and per study measures:
// every citation has its panel (cites), every opened panel sits inside the viewport, every text layer
// shown carries its licence line, every quoting citation shows its words in the cited layer, the
// withheld counts, no internal field in the served HTML, no secondary-literature text; and, new in
// W-10: the original sits left of its English in every cited row at 1360 and above it at 390
// (side-by-side), every whole-verse mark is pinned in the study's config and every pinned one still
// falls back (D2), every config has its page (studies built), W-07's c-<n> and p-<n> anchors survive
// (anchors), and the page renders exactly the export's marks (marks rendered). W-10 Part C: no
// image on a study page loads from anywhere but the page itself (remote images), every exported
// figure is rendered (figures), and the phone fix: at 390 a citation opens its sheet with the cited
// row at the top under the back link (cited row at top); since Part C2 the same rule holds at 1360,
// where the drawer lands on the verse too.
// Every failing line starts "FAIL "; exit 1 on any.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const DATA_ONLY = process.argv.includes('--data-only')
const failures = []
const say = (ok, line) => { if (ok) console.log(line); else { failures.push(line); console.log(`FAIL ${line}`) } }
const studies = readdirSync('tools/studies').filter((f) => f.endsWith('.json')).sort()
  .map((f) => JSON.parse(readFileSync(join('tools/studies', f), 'utf8')))

const INTERNAL = [
  /["'\s](?:path|raw|brief|brief_md|session_log|pdf_path|efdr|efdr_provenance|enrichment_method|overlay|meta_matches|status_indicators)["']?\s*[:=]/,
  /Resources\//, /_study_out/, /launch row/i, /ai-content/, /\/Users\//,
]
const norm = (s) => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ς/g, 'σ')
  .replace(/[^\p{L}\s]/gu, ' ').split(/\s+/).filter(Boolean)

// ---------- studies built: every config has its export, its words and its page ----------
const built = studies.filter((s) => existsSync(join('src/content/generated/research', s.slug, 'report.json'))
  && existsSync(join('dist/research', s.slug, 'index.html')))
for (const s of studies) if (!built.includes(s)) say(false, `study unbuilt: ${s.slug} (no export or no page at dist/research/${s.slug}/)`)
say(built.length === studies.length, `studies built: ${built.length} of ${studies.length}`)
const index = existsSync('dist/research/index.html') ? readFileSync('dist/research/index.html', 'utf8') : ''
const cards = (index.match(/data-research-reader=/g) || []).length
say(cards === built.length, `research index cards: ${cards} of ${built.length}`)

for (const study of built) {
  const slug = study.slug
  const route = `/research/${slug}/`
  const GEN = join('src/content/generated/research', slug)
  const report = JSON.parse(readFileSync(join(GEN, 'report.json'), 'utf8'))
  const passages = JSON.parse(readFileSync(join(GEN, 'passages.json'), 'utf8'))
  const m = report.citations.length
  const html = readFileSync(join('dist/research', slug, 'index.html'), 'utf8')
  console.log(`study: ${slug}`)

  const internal = INTERNAL.filter((re) => re.test(html)).length
  say(internal === 0, `internal fields: ${internal}`)

  // W-10 D6 step 2: every <img> src on a study page is the page's own (an inline data: SVG or a
  // site path); a remote src would also be refused by the CSP's img-src, silently.
  const srcs = [...html.matchAll(/<img\b[^>]*\bsrc="([^"]*)"/g)].map((x) => x[1])
  const remote = srcs.filter((x) => !/^data:image\/svg\+xml;base64,/.test(x) && !/^\/(?!\/)/.test(x))
  say(remote.length === 0, `remote images: ${remote.length}${remote.length ? ` (${remote.slice(0, 3).join(' ')})` : ''}`)
  const figs = (report.figures || []).length
  const figsShown = (html.match(/data-figure="/g) || []).length
  say(figsShown === figs, `figures: ${figsShown} of ${figs}`)

  // Every chapter:verse reference in the body is a link, or listed in the config's unlinked rows.
  const unlinkedRows = (study.unlinked || []).length
  const residue = (report.body.replace(/⟦c\d+⟧[\s\S]*?⟦\/c⟧/g, ' ').match(/\d+:\d+/g) || []).length
  say(residue === unlinkedRows, `unlinked references: ${residue} (listed ${unlinkedRows})`)

  const ids = Object.values(passages)
  // W-10 Part B: a text with no original in the corpus (the Mesha note) is not a licence gap; it is
  // counted on its own line and its notice is checked with the withheld wording below.
  const noOriginal = ids.filter((p) => !p.metadata_only && p.licences?.original?.reason_id === 'no-original').length
  const withheldOriginals = ids.filter((p) => !p.metadata_only && p.licences?.original?.status !== 'open' && p.licences?.original?.reason_id !== 'no-original').length
  const withheldTranslations = ids.filter((p) => !p.metadata_only && p.licences?.translation?.status !== 'open').length
  say(withheldOriginals === 0, `withheld originals: ${withheldOriginals}`)
  say(noOriginal === (study.no_original || []).length, `no original text in the corpus: ${noOriginal} (listed ${(study.no_original || []).length})`)
  say(withheldTranslations <= 3, `withheld translations: ${withheldTranslations}`)

  // W-10 Part C2: the served page carries none of the config's internal words (the entry's hidden
  // notes), in its visible text or its markup.
  const words = study.omit?.internal_words || []
  // W-10 Part C4: each word must start a word (no letter before it), so "possession" in a passage's
  // English (Josephus §529, Whiston) is not "session"; "sessions" and "translation session" still match.
  const lower = html.toLowerCase()
  const startsWord = (w) => new RegExp(`(?<!\\p{L})${w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'u')
  const leaked = words.filter((w) => startsWord(w).test(lower))
  say(leaked.length === 0, `internal words: ${leaked.length} of ${words.length}${leaked.length ? ` (${leaked.join(', ')})` : ''}`)

  // W-10 Part C2: every withheld column says its reason in the deck's words (research.withheld.<id>):
  // a text with no English says so, never "not cleared" or "not recorded".
  const shared = new Map(JSON.parse(readFileSync('src/content/pages/research.json', 'utf8')).sections.flatMap((s) => s.children.map((n) => [n.id, n.text])))
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&#39;').replace(/"/g, '&quot;')
  const withheldCols = [...html.matchAll(/<p class="r-licence r-withheld"[^>]*data-withheld="([\w-]+)"[^>]*>([\s\S]*?)<\/p>/g)]
  const wordsOk = withheldCols.filter(([, id, inner]) => shared.has(`research.withheld.${id}`) && inner.includes(esc(shared.get(`research.withheld.${id}`)))).length
  const noTr = ids.filter((p) => !p.metadata_only && p.licences?.translation?.reason_id === 'no-translation').length
  const noTrShown = withheldCols.filter(([, id]) => id === 'no-translation').length
  const noOrShown = withheldCols.filter(([, id]) => id === 'no-original').length
  say(wordsOk === withheldCols.length && noTrShown >= noTr && noOrShown >= noOriginal, `withheld wording: ${wordsOk} of ${withheldCols.length} columns in the deck's words (no English translation: ${noTr} texts, ${noTrShown} columns; no original: ${noOriginal} texts, ${noOrShown} columns)`)
  // W-10 Part C3: a study whose words carry <slug>.report.curated shows that line on its page.
  const studyWords = new Map(JSON.parse(readFileSync(`src/content/pages/research-${study.slug}.json`, 'utf8')).sections.flatMap((s) => s.children.map((n) => [n.id, n.text])))
  const curated = studyWords.get(`${study.slug}.report.curated`)
  if (curated !== undefined) say(html.includes(esc(curated)), `curated English line: ${html.includes(esc(curated)) ? 1 : 0} of 1`)

  // D2: the whole-verse fallbacks are pinned in the config, never self-reported by the export.
  const pinned = new Set((study.whole_verse_fallbacks || []).map((x) => x.n))
  const found = new Set(report.citations.filter((c) => c.marks && Object.values(c.marks).some((v) => v.original === 'verse')).map((c) => c.n))
  for (const n of found) if (!pinned.has(n)) say(false, `whole-verse marks: ${n} not in config`)
  for (const n of pinned) if (!found.has(n)) say(false, `fallback now marked: ${n}`)
  say([...found].every((n) => pinned.has(n)) && [...pinned].every((n) => found.has(n)), `whole-verse fallbacks: ${pinned.size} pinned, ${found.size} found`)

  // The page renders exactly the export's marks: phrase spans, whole verses and shaded verses.
  const want = { phrase: 0, verse: 0, shade: 0, line: 0 }
  for (const c of report.citations) for (const v of Object.values(c.marks || {})) {
    for (const side of ['original', 'english']) {
      const x = v[side]
      if (Array.isArray(x)) want.phrase += x.length
      else if (x === 'verse' || x === 'shade' || x === 'line') want[x]++
    }
  }
  for (const k of Object.keys(want)) {
    const got = (html.match(new RegExp(`<mark data-mark="${k}"`, 'g')) || []).length
    say(got === want[k], `marks rendered (${k}): ${got} of ${want[k]}`)
  }

  // Feedback 2026-12-14, comment 2: a cited row whose original carries a word mark and whose English
  // is shown carries an English mark too (aligned, shaded or matched by the study's term), so a
  // citation opens on the word in both columns.
  {
    let n = 0; const bare = []
    for (const c of report.citations) for (const [locus, m] of Object.entries(c.marks || {})) {
      if (!Array.isArray(m.original)) continue
      const p = passages[c.id]
      const en = p?.pairs.find((x) => x.locus === locus)?.translation
      if (!en || p.licences?.translation?.status !== 'open') continue
      n++
      if (m.english === null) bare.push(`${c.n} ${locus}`)
    }
    say(bare.length === 0, `english beside a word mark: ${n - bare.length} of ${n}${bare.length ? ` (bare: ${bare.slice(0, 10).join(', ')})` : ''}`)
  }

  // Legends: a panel with a whole-verse mark carries the verse legend; a panel with a shaded English
  // verse under word marks carries the shade legend; a panel with English word marks carries the
  // phrase legend. No mark is left unexplained, and no legend describes a mark the panel lacks.
  {
    let n = 0, ok = 0; const bad = []
    for (const part of html.split('<section id="p-').slice(1)) {
      const sec = part.split('</section>')[0]
      const num = sec.match(/^(\d+)/)?.[1]
      const has = (k) => sec.includes(`data-mark="${k}"`)
      const leg = (k) => sec.includes(`data-legend="${k}"`)
      const verse = has('verse')
      const shadeWord = (sec.match(/<li [^>]*data-cited[^>]*>[\s\S]*?<\/li>/g) || []).some((li) => li.includes('data-mark="shade"') && !li.includes('data-mark="verse"'))
      const enCells = sec.match(/<div class="r-cell r-en"[^>]*>[\s\S]*?<\/div>/g) || []
      const phraseEn = enCells.some((d) => d.includes('data-mark="phrase"') && !d.includes('data-en-how="term"'))
      // Feedback 2026-12-14: English matched by the study's term (a Greek text with no alignment) has its own legend.
      const termEn = enCells.some((d) => d.includes('data-mark="phrase"') && d.includes('data-en-how="term"'))
      n++
      // W-10 Part B: a panel with an ANE line mark carries the line legend, and only such a panel does.
      const good = verse === leg('verse') && shadeWord === leg('shade') && phraseEn === leg('phrase') && termEn === leg('term') && has('line') === leg('line')
      if (good) ok++; else bad.push(num)
    }
    say(ok === n, `legends: ${ok} of ${n} panels match their marks${bad.length ? ` (failing: ${bad.slice(0, 10).join(' ')})` : ''}`)
  }

  // Anchors: W-07's c-<n> and p-<n> ids all present, so an old /witness/#c-n link lands on the same citation.
  if (study.legacy_anchors) {
    let have = 0
    for (let n = 1; n <= study.legacy_anchors; n++) if (html.includes(`id="c-${n}"`) && html.includes(`id="p-${n}"`)) have++
    say(have === study.legacy_anchors, `anchors: ${have} of ${study.legacy_anchors}`)
  }
  if (DATA_ONLY) continue

  const { chromium } = await import('playwright')
  const { assertApp, serveDist } = await import('./lib/serve.mjs')
  const srv = await serveDist('dist', Number(process.env.PORT || 5300))
  const browser = await chromium.launch()
  try {
    // With JavaScript off (the page ships none): the story heading and the report's first paragraph.
    {
      const words = new Map()
      for (const s of JSON.parse(readFileSync(`src/content/pages/research-${slug}.json`, 'utf8')).sections) for (const n of s.children) words.set(n.id, n.text)
      const firstPara = report.body.split(/\n{2,}/).map((b) => b.trim()).find((b) => b && !/^[#>|-]/.test(b) && !/^⟦f\d+⟧$/.test(b)).replace(/\*\*?|`/g, '')
      const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } })
      const page = await ctx.newPage()
      await page.goto(`${srv.url}${route}`)
      await assertApp(page)
      const text = (await page.locator('body').innerText()).replace(/\s+/g, ' ')
      const wantText = [['story heading', words.get(`${slug}.story.heading`)], ['report first paragraph', firstPara.replace(/⟦\/?c\d*⟧/g, '').replace(/\s+/g, ' ').slice(0, 120)]]
      for (const [name, s] of wantText) say(!!s && text.includes(s), `no-js ${name}: ${s && text.includes(s) ? 'present' : 'missing'}`)
      await ctx.close()
    }
    for (const [w, h] of [[1360, 900], [390, 844]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h } })
      const page = await ctx.newPage()
      await page.goto(`${srv.url}${route}`)
      await assertApp(page)
      const facts = await page.evaluate((wide) => {
        const cites = [...document.querySelectorAll('[data-cite]')].map((a) => a.getAttribute('data-cite'))
        // A citation resolves when its link's own target (#p-<n>-at since the phone fix) is an element
        // inside its panel p-<n>, so the click opens that panel.
        const resolve = cites.filter((n) => {
          const id = (document.querySelector(`a[data-cite="${n}"]`)?.getAttribute('href') || '').replace(/^#/, '')
          const el = id && document.getElementById(id)
          const panel = document.getElementById(`p-${n}`)
          return !!el && !!panel?.matches('section.w-panel') && panel.contains(el) && document.querySelectorAll(`[id="p-${n}-at"]`).length === 1
        }).length
        const cols = [...document.querySelectorAll('.w-panel [data-layer-col]')]
        // A column passes with its licence line, or (W-10 D4) when its licence is withheld, shows
        // the reason and no text of that layer appears in the panel's rows.
        const shown = (col) => {
          const panel = col.closest('.w-panel')
          const cell = col.closest('.r-cell')?.classList.contains('r-en') ? '.r-en' : '.r-orig'
          // W-10 Part C3: the no-English notice is the column's reason, not text of that layer.
          return [...panel.querySelectorAll(`.r-rows .r-cell${cell}`)].some((c) => c.textContent.replace(c.querySelector('[data-en-notice]')?.textContent ?? '', '').replace(/^\s*[\d§.]+\s*/, '').trim())
        }
        const withheldOk = cols.filter((l) => l.matches('.r-withheld') && l.textContent.trim() && !shown(l)).length
        const lines = cols.filter((l) => l.matches('[data-licence-line]') && l.textContent.trim()).length + withheldOk
        const quotes = [...document.querySelectorAll('.w-panel')].filter((p) => p.querySelector('[data-quote]')).map((p) => ({
          quote: p.querySelector('[data-quote]').textContent,
          cited: [...p.querySelectorAll('.r-rows .r-row[data-cited] .r-orig')].map((c) => c.textContent).join(' '),
        }))
        const secondary = [...document.querySelectorAll('.w-panel[data-secondary]')].filter((p) => p.querySelector('.r-reader, .r-rows')).length
        const root = document.querySelector('[data-origo-page="research-study"]')
        // Side by side (D4): in every cited row the original is left of its English with tops within
        // 4px at 1360; at 390 the English sits under its original.
        const readers = [...document.querySelectorAll('.w-panel .r-reader')]
        const bad = []
        let rows = 0
        readers.forEach((r) => {
          const n = r.closest('.w-panel').getAttribute('data-panel')
          for (const row of r.querySelectorAll('.r-rows .r-row[data-cited]')) {
            rows++
            const o = row.querySelector('.r-orig').getBoundingClientRect()
            const en = row.querySelector('.r-en')
            // W-10 Part C3: below 700px an empty English cell holding the no-English notice gives
            // way (display: contents), and the notice opens the row, above its original.
            const note = !wide && en.matches('[data-en-none]') ? en.querySelector('[data-en-notice]')?.getBoundingClientRect() : null
            const e = en.getBoundingClientRect()
            const ok = note ? note.bottom <= o.top + 1 : wide ? Math.abs(o.top - e.top) <= 4 && o.left < e.left : e.top >= o.bottom - 1
            if (!ok) { bad.push(n); break }
          }
        })
        // W-10 Part C5: the English text of every cited row (the number prefix and any notice stripped).
        const enCited = readers.flatMap((r) => [...r.querySelectorAll('.r-rows .r-row[data-cited]')].map((row) => {
          const en = row.querySelector('.r-en')
          const t = (en?.textContent || '').replace(en?.querySelector('[data-en-notice]')?.textContent ?? '', '').replace(/^\s*[\d§.]+\s*/, '').trim()
          return { n: r.closest('.w-panel').getAttribute('data-panel'), locus: row.getAttribute('data-locus'), en: t.length > 0 }
        }))
        return { cites, resolve, cols: cols.length, lines, withheldOk, quotes, secondary, nav: root?.getAttribute('data-nav'), readers: readers.length, rows, bad, enCited }
      }, w >= 700)
      say(facts.cites.length === m && facts.resolve === m, `cites: ${facts.resolve} of ${facts.cites.length} resolve at ${w} (export ${m})`)
      say(facts.lines === facts.cols, `licence lines: ${facts.lines} of ${facts.cols} at ${w}${facts.withheldOk ? ` (withheld with reason, no text shown: ${facts.withheldOk})` : ''}`)
      const q = facts.quotes.length
      const matched = facts.quotes.filter((x) => { const have = new Set(norm(x.cited)); return norm(x.quote.split(/\.\.\.|…/).join(' ')).every((t) => have.has(t)) }).length
      say(matched === q, `layer match: ${matched} of ${q} at ${w}`)
      say(facts.secondary === 0, `secondary text: ${facts.secondary} at ${w}`)
      say(facts.nav === 'secondary', `root data-nav: ${facts.nav} at ${w}`)
      const sbs = facts.readers - facts.bad.length
      say(facts.bad.length === 0 && facts.readers > 0, `side-by-side: ${sbs} of ${facts.readers} panels at ${w} (${w >= 700 ? 'original left of its English' : 'English under its original'}; ${facts.rows} cited rows)${facts.bad.length ? ` (failing: ${facts.bad.slice(0, 10).join(' ')})` : ''}`)

      // W-10 Part C5 (Joshua, 2026-12-14): every cited row of a text whose English is not withheld
      // carries its own English. The corpus now files Whiston's English for Josephus, Jewish War
      // 4.536 under §536 itself; an English block bundled under an earlier heading leaves the cited
      // row's English cell empty, and this fails.
      {
        const shownEn = (n) => { const c = report.citations.find((x) => String(x.n) === String(n)); const q = c && passages[c.id]; return !!q && !q.metadata_only && !q.licences?.translation?.reason_id }
        const due = facts.enCited.filter((x) => shownEn(x.n))
        const empty = due.filter((x) => !x.en)
        say(due.length > 0 && empty.length === 0, `english in cited rows: ${due.length - empty.length} of ${due.length} at ${w}${empty.length ? ` (empty: ${empty.slice(0, 10).map((x) => `${x.n} ${x.locus}`).join(', ')})` : ''}`)
      }

      // WCAG AA contrast (check-contrast.mjs reads Home only): every element with its own text,
      // against the first opaque background up its ancestors, with panel 5 open as a drawer or sheet.
      await page.goto(`${srv.url}${route}#p-5`)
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
      await page.goto(`${srv.url}${route}`)
      let inside = 0
      const outside = []
      // The phone fix: where the cited row (the #p-<n>-at target) sits when its panel opens.
      let atTop = 0
      let withContext = 0
      const notTop = []
      let reading = 0
      let tabInside = 0
      const tabOut = []
      // W-10 Part C3: a text with no English says so at the top of its empty English column; on
      // landing, the notice is in view under the back link and does not cover the cited word.
      const noEn = new Set(report.citations.filter((c) => { const q = passages[c.id]; return q && !q.metadata_only && q.licences?.translation?.reason_id === 'no-translation' }).map((c) => c.n))
      let noteSeen = 0
      const noteBad = []
      // W-10 Part C6 (Joshua, 2026-12-14): the same notice with the cited row's "Show the whole
      // section" open and the cited word scrolled to the middle of the panel. The row's top must then
      // sit above the back link, so only a notice that sticks can still be in view.
      let openSeen = 0
      const openBad = []
      let enRows = 0
      let enSeen = 0
      const enBad = []
      for (const n of facts.cites) {
        // A citation inside a folded callout (the entry's reviewer notes): open it as a reader would.
        await page.evaluate((k) => { const d = document.querySelector(`a[data-cite="${k}"]`)?.closest('details'); if (d) d.open = true }, n)
        // Opened from the keyboard, as the signing review measured: focus the citation, press Enter.
        await page.locator(`a[data-cite="${n}"]`).focus()
        await page.keyboard.press('Enter')
        await page.waitForFunction((k) => location.hash.startsWith(`#p-${k}`), n)
        const r = await page.evaluate((k) => {
          const p = document.getElementById(`p-${k}`)
          if (!p) return { target: false }
          const b = p.getBoundingClientRect()
          const at = document.getElementById(`p-${k}-at`)
          const back = p.querySelector('.w-back')
          const t = at?.getBoundingClientRect()
          const above = at ? [...p.querySelectorAll('.r-rows .r-row')].filter((row) => row.compareDocumentPosition(at.closest('.r-row')) & Node.DOCUMENT_POSITION_FOLLOWING).length : 0
          return {
            target: location.hash === `#p-${k}-at` || location.hash === `#p-${k}`, fixed: getComputedStyle(p).position === 'fixed', l: b.left, t: b.top, r: b.right, b: b.bottom, vw: innerWidth, vh: innerHeight, back: back?.getAttribute('href'),
            note: (() => { const e = p.querySelector('[data-en-notice]'); if (!e) return null; const x = e.getBoundingClientRect(); return { t: x.top, b: x.bottom, l: x.left, r: x.right } })(),
            atRect: t ? { t: t.top, b: t.bottom, l: t.left, r: t.right } : null,
            // Feedback 2026-12-14, comment 2: the first English word mark in the target's row, if any.
            enMark: (() => { const m = at?.closest('.r-row')?.querySelector('.r-en mark[data-mark="phrase"]'); if (!m) return null; const x = m.getBoundingClientRect(); return { t: x.top, b: x.bottom } })(),
            hasAt: !!at, onMark: at?.tagName === 'MARK', atTop: t ? t.top : null, backBottom: back ? back.getBoundingClientRect().bottom : null, scrollTop: p.scrollTop, maxScroll: p.scrollHeight - p.clientHeight, above,
          }
        }, n)
        // Keyboard order: the first Tab after opening stays inside the open panel.
        await page.keyboard.press('Tab')
        const tabIn = await page.evaluate((k) => !!document.activeElement?.closest(`#p-${k}`), n)
        if (tabIn) tabInside++; else tabOut.push(n)
        const ok = r.target && r.fixed && r.l >= 0 && r.t >= 0 && r.r <= r.vw + 0.5 && r.b <= r.vh + 0.5 && r.back === `#c-${n}`
        if (ok) inside++; else outside.push(n)
        if (noEn.has(Number(n))) {
          const x = r.note
          const covers = x && r.atRect && x.l < r.atRect.r && r.atRect.l < x.r && x.t < r.atRect.b && r.atRect.t < x.b
          if (x && x.t >= r.backBottom - 2 && x.b <= r.vh && !covers) noteSeen++
          else noteBad.push(`${n}@${x ? `${Math.round(x.t - r.backBottom)}${covers ? ' covers the cited word' : ''}` : 'none'}`)
          // Open the whole section as a reader would (a click on the row's toggle), then bring the
          // cited word to the middle of the panel and measure again.
          const toggle = page.locator(`#p-${n} .r-row:has(#p-${n}-at) > .r-whole > summary`)
          if (await toggle.count() === 1) {
            await toggle.click()
            const o = await page.evaluate(async (k) => {
              const p = document.getElementById(`p-${k}`)
              const at = document.getElementById(`p-${k}-at`)
              at.scrollIntoView({ block: 'center' })
              await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)))
              const open = !!at.closest('.r-row').querySelector(':scope > .r-whole')?.open
              const back = p.querySelector('.w-back').getBoundingClientRect().bottom
              const row = at.closest('.r-row').getBoundingClientRect().top
              const a = at.getBoundingClientRect()
              const e = p.querySelector('[data-en-notice]')?.getBoundingClientRect()
              at.closest('.r-row').querySelector(':scope > .r-whole').open = false
              return { open, back, row, vh: innerHeight, a: { t: a.top, b: a.bottom, l: a.left, r: a.right }, x: e ? { t: e.top, b: e.bottom, l: e.left, r: e.right } : null }
            }, n)
            const covers = o.x && o.x.l < o.a.r && o.a.l < o.x.r && o.x.t < o.a.b && o.a.t < o.x.b
            const deep = o.row < o.back - 100
            if (o.open && deep && o.x && o.x.t >= o.back - 2 && o.x.b <= o.vh && !covers) openSeen++
            else openBad.push(`${n}@${!o.open ? 'not opened' : !deep ? `row top ${Math.round(o.row - o.back)} (not scrolled past)` : o.x ? `${Math.round(o.x.t - o.back)}${covers ? ' covers the cited word' : ''}` : 'none'}`)
          } else openBad.push(`${n}@no whole-section toggle`)
        }
        // Feedback 2026-12-14, comment 2: a citation opens on the word in Greek and in English, so
        // the cited row's first English word mark is in view under the back link on landing.
        if (r.enMark) {
          enRows++
          if (r.enMark.t >= r.backBottom - 2 && r.enMark.b <= r.vh) enSeen++; else enBad.push(`${n}@${Math.round(r.enMark.t - r.backBottom)}`)
        }
        if (r.hasAt) {
          reading++
          {
            // W-10 Part C2: the same rule at both widths (the desktop drawer lands on the verse too).
            // At the top: the cited row starts just under the sticky back link (within 40px; a word
            // target in a whole-book row within 120px, so its line's start shows above it), or the
            // sheet is scrolled as far as it goes with the target in view below the link.
            const slack = r.onMark ? 120 : 40
            const top = r.atTop >= r.backBottom - 2 && (r.atTop <= r.backBottom + slack || (r.scrollTop >= r.maxScroll - 1 && r.atTop < r.vh))
            if (top) atTop++; else notTop.push(`${n}@${Math.round(r.atTop - r.backBottom)}`)
            if (r.above > 0 && r.scrollTop > 0) withContext++
          }
        }
        await page.goBack()
      }
      say(inside === facts.cites.length, `panels inside viewport: ${inside} of ${facts.cites.length} at ${w}${outside.length ? ` (outside: ${outside.slice(0, 10).join(' ')})` : ''}`)
      say(tabInside === facts.cites.length, `first tab stays in panel: ${tabInside} of ${facts.cites.length} at ${w}${tabOut.length ? ` (leaving: ${tabOut.slice(0, 10).join(' ')})` : ''}`)
      say(noteSeen === noEn.size, `no-English notice in view on landing: ${noteSeen} of ${noEn.size} at ${w}${noteBad.length ? ` (failing: ${noteBad.join(' ')})` : ''}`)
      say(openSeen === noEn.size, `no-English notice in view with the whole section open: ${openSeen} of ${noEn.size} at ${w}${openBad.length ? ` (failing: ${openBad.join(' ')})` : ''}`)
      say(enSeen === enRows, `English word mark in view on landing: ${enSeen} of ${enRows} at ${w}${enBad.length ? ` (failing: ${enBad.slice(0, 10).join(' ')})` : ''}`)
      say(atTop === reading && reading > 0, `cited row at top: ${atTop} of ${reading} at ${w} (context rows above it, scrolled past: ${withContext})${notTop.length ? ` (failing: ${notTop.slice(0, 10).join(' ')})` : ''}`)
      await ctx.close()
    }
  } finally {
    await browser.close()
    await srv.close()
  }
}
console.log(failures.length ? `research check: ${failures.length} failing line(s)` : 'research check: ok')
process.exit(failures.length ? 1 : 0)
