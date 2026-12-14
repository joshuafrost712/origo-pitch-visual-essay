// Origo site W-07 D3, generalized by W-10: the build-time chokepoint. src/pages/research/[slug].astro
// calls validateStudy() before rendering; any throw fails `npm run build`, so no deploy can ship a
// passage without its licence line, secondary-literature text, a citation without its record, a field
// outside the export's allowlist (contracts origo-site/W-07/c1 and W-10/c1, mutations
// w07-licence-drop, w07-secondary-text, w07-internal-leak), or a mark that does not sit on the text
// it claims to mark (W-10 D2: spans inside the displayed text, English word marks only on Bible text
// read in its original language, never on a verse the page does not show).

export type Licence = { status: 'open' | 'withheld'; line?: string; source?: string; reason?: string; reason_id?: WithheldReason }
// W-10 Part C2: the withheld reason's copy-deck id (research.withheld.<id>).
export type WithheldReason = 'no-translation' | 'no-original' | 'not-cleared' | 'not-allowed' | 'not-recorded'
export type Pair = { locus: string; original: string | null; translation: string | null; lxx?: string | null }
export type Passage = {
  id: string
  collection: string
  work: string
  chapter: number | string | null
  edition: string | null
  licences: Partial<Record<'original' | 'translation' | 'lxx', Licence>>
  pairs: Pair[]
  author?: string
  year?: number | string | null
  metadata_only?: boolean
  // W-10 Part B: ANE passages name their languages (ISO 639 codes; translation 'en' or 'de').
  original_lang?: string
  original_name?: string
  translation_lang?: string
}
export type Span = [number, number]
// 'line' (W-10 D2 step 3): an ANE text's cited line or paragraph, marked in each column shown.
// english_how 'term' (feedback 2026-12-14): English words matched by the study's English term on a
// Greek text with no word alignment, never by the Berean table.
export type Mark = { original: Span[] | 'verse' | 'line' | null; english: Span[] | 'shade' | 'line' | null; english_how?: 'term' }
export type Citation = { n: number; id: string; label: string; anchor: string | null; verses: string[]; layer: 'original' | 'lxx' | null; kind: 'link' | 'plain'; marks: Record<string, Mark> | null; window_from?: string }
export type Figure = { alt: string; src: string }
export type Report = { title: string; date: string; question: string | null; body: string; citations: Citation[]; figures?: Figure[] }
export type Stamp = { exported_at: string }

const ALLOW = {
  report: ['body', 'citations', 'date', 'figures', 'question', 'title'],
  figure: ['alt', 'src'],
  citation: ['anchor', 'id', 'kind', 'label', 'layer', 'marks', 'n', 'verses', 'window_from'],
  mark: ['english', 'english_how', 'original'],
  passage: ['author', 'chapter', 'collection', 'edition', 'id', 'licences', 'metadata_only', 'original_lang', 'original_name', 'pairs', 'translation_lang', 'work', 'year'],
  pair: ['locus', 'lxx', 'original', 'translation'],
  licence: ['line', 'reason', 'reason_id', 'source', 'status'],
  licences: ['lxx', 'original', 'translation'],
}

function allow(obj: object, keys: string[], where: string) {
  for (const k of Object.keys(obj)) if (!keys.includes(k)) throw new Error(`field not allowed: ${k} (${where})`)
}

const okSpans = (x: unknown, text: string) => Array.isArray(x) && x.length > 0 && x.every((sp, i) => Array.isArray(sp) && sp.length === 2
  && Number.isInteger(sp[0]) && Number.isInteger(sp[1]) && sp[0] >= 0 && sp[0] < sp[1] && sp[1] <= text.length && (i === 0 || sp[0] >= (x[i - 1] as Span)[1]))

function validateMarks(c: Citation, p: Passage) {
  if (p.metadata_only || c.layer === null) { if (c.marks !== null) throw new Error(`mark on a text not shown: ${c.n}`); return }
  if (!c.marks) throw new Error(`marks missing: ${c.n}`)
  const bible = p.collection === 'Greek NT' || p.collection === 'Hebrew Bible'
  for (const [locus, m] of Object.entries(c.marks)) {
    allow(m, ALLOW.mark, `citation ${c.n} ${locus}`)
    if (!c.verses.includes(locus)) throw new Error(`mark outside the cited verses: ${c.n} ${locus}`)
    const pair = p.pairs.find((x) => x.locus === locus)
    const orig = pair?.[c.layer]
    // W-10 Part B: an ANE line mark, only on an ANE passage and only on a column that has text. A
    // prose-only ANE text (Wikipedia extract, TLA) has no original column: its line mark is English only.
    const ane = /^ANE\b/.test(p.collection)
    if (m.original === 'line' || m.english === 'line') {
      if (!ane) throw new Error(`line mark outside an ANE text: ${c.n} ${locus}`)
      if (!pair) throw new Error(`mark on a verse not shown: ${c.n} ${locus}`)
      if (m.original === 'line' && !orig) throw new Error(`line mark on an empty column: ${c.n} ${locus} original`)
      if (m.english === 'line' && !pair.translation) throw new Error(`line mark on an empty column: ${c.n} ${locus} english`)
      if (m.original !== 'line' && m.original !== null) throw new Error(`ANE mark is not a line mark: ${c.n} ${locus} original`)
      if (m.english !== 'line' && m.english !== null) throw new Error(`ANE mark is not a line mark: ${c.n} ${locus} english`)
      if (!m.original && !m.english) throw new Error(`line mark on no column: ${c.n} ${locus}`)
      continue
    }
    // An ANE row with neither column shown (the Mesha note: no original in the corpus, its English
    // withheld) carries an empty mark, and only then.
    if (ane && m.original === null && m.english === null && pair && !orig && !pair.translation) continue
    if (ane) throw new Error(`ANE mark is not a line mark: ${c.n} ${locus}`)
    if (!pair || !orig) throw new Error(`mark on a verse not shown: ${c.n} ${locus}`)
    if (m.original !== null && m.original !== 'verse' && !okSpans(m.original, orig)) throw new Error(`mark span out of bounds: ${c.n} ${locus} original`)
    if (m.english_how !== undefined && m.english_how !== 'term') throw new Error(`unknown english_how: ${c.n} ${locus}`)
    if (m.english === null) { if (m.english_how) throw new Error(`english_how without an English mark: ${c.n} ${locus}`); continue }
    if (m.english_how === 'term') {
      // A match by word: only on a text the Berean table does not cover, and only beside a word mark.
      if (bible) throw new Error(`term mark on Bible text: ${c.n} ${locus}`)
      if (!pair.translation || !Array.isArray(m.original)) throw new Error(`term mark without an original word mark: ${c.n} ${locus}`)
      if (!okSpans(m.english, pair.translation)) throw new Error(`mark span out of bounds: ${c.n} ${locus} english`)
      continue
    }
    if (!bible || pair.translation == null) throw new Error(`English mark without Bible text: ${c.n} ${locus}`)
    if (m.english === 'shade') continue
    if (c.layer !== 'original' || !Array.isArray(m.original)) throw new Error(`English word mark without an original word mark: ${c.n} ${locus}`)
    if (!okSpans(m.english, pair.translation)) throw new Error(`mark span out of bounds: ${c.n} ${locus} english`)
  }
}

/**
 * W-10 D6 step 2: an image reaches the page only as the edition's own inline SVG (img-src 'self'
 * data: in both .htaccess templates). A remote src, or an SVG carrying a script, an event handler
 * or any outside reference, throws; each figure token in the body has its figure and no figure is
 * left without one.
 */
function validateFigures(report: Report) {
  const figs = report.figures ?? []
  const tokens = new Set([...report.body.matchAll(/⟦f(\d+)⟧/g)].map((m) => Number(m[1])))
  figs.forEach((f, i) => {
    allow(f, ALLOW.figure, `figure ${i + 1}`)
    if (!/^data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+$/.test(f.src)) throw new Error(`remote image: figure ${i + 1}`)
    const svg = Buffer.from(f.src.slice(f.src.indexOf(',') + 1), 'base64').toString('utf8')
    if (/<script|<foreignObject|\bon\w+\s*=|(?:href|src)\s*=\s*["'](?!#)|url\(\s*["']?(?!#)/i.test(svg)) throw new Error(`figure with an outside reference: ${i + 1}`)
    if (!tokens.has(i + 1)) throw new Error(`figure without its place: ${i + 1}`)
  })
  for (const n of tokens) if (!figs[n - 1]) throw new Error(`figure missing: ${n}`)
  if (/!\[[^\]]*\]\(/.test(report.body)) throw new Error('image left in the body')
}

export function validateStudy(report: Report, passages: Record<string, Passage>) {
  allow(report, ALLOW.report, 'report')
  validateFigures(report)
  const markers = new Set([...report.body.matchAll(/⟦c(\d+)⟧/g)].map((m) => Number(m[1])))
  for (const c of report.citations) {
    allow(c, ALLOW.citation, `citation ${c.n}`)
    if (!passages[c.id]) throw new Error(`citation without passage: ${c.n}`)
    if (!markers.has(c.n)) throw new Error(`citation without marker: ${c.n}`)
    validateMarks(c, passages[c.id])
    // W-10 Part C4: a widened window names a shown row before the citation's first cited row.
    if (c.window_from !== undefined) {
      const rows = passages[c.id].pairs.map((x) => x.locus)
      const k = rows.indexOf(c.window_from)
      if (typeof c.window_from !== 'string' || k < 0 || k >= rows.indexOf(c.verses[0])) throw new Error(`window not shown: ${c.n} from ${c.window_from}`)
    }
  }
  for (const n of markers) if (!report.citations.some((c) => c.n === n)) throw new Error(`marker without citation: ${n}`)
  for (const [id, p] of Object.entries(passages)) {
    allow(p, ALLOW.passage, id)
    allow(p.licences, ALLOW.licences, `${id} licences`)
    for (const l of Object.values(p.licences)) if (l) allow(l, ALLOW.licence, `${id} licence`)
    const secondary = p.collection === 'secondary-literature' || id.startsWith('secondary-literature.')
    for (const pair of p.pairs) {
      allow(pair, ALLOW.pair, `${id} ${pair.locus}`)
      for (const layer of ['original', 'translation', 'lxx'] as const) {
        const text = pair[layer]
        if (text == null || text === '') continue
        if (secondary) throw new Error(`secondary text: ${id}`)
        const lic = p.licences[layer]
        if (!lic || lic.status !== 'open' || !lic.line) throw new Error(`licence missing: ${id} ${layer}`)
      }
    }
    if (secondary && (!p.metadata_only || p.pairs.length)) throw new Error(`secondary text: ${id}`)
  }
}
