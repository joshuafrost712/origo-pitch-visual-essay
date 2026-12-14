import type { ReactNode } from 'react'
import { value, type Node } from '../content'
import { Txt } from '../Txt'
import type { Citation, Licence, Mark, Pair, Passage, Span } from './validate'

// Origo site W-10 D4: the side-by-side reader. One panel per citation, opened by :target with CSS
// only (research.css), so the page ships no script and the CSP is unchanged; with no CSS the panels
// read as an appendix. Each panel is a list of rows, one per verse or line: the cited layer in the
// left cell, its English in the right. The export (tools/export-study.mjs) computed every mark; this
// file only wraps the spans it was given: <mark data-mark="phrase"> on quoted or focus words and on
// the English words the Berean interlinear ties to them, <mark data-mark="verse"> on a pinned
// whole-verse fallback, <mark data-mark="shade"> on an English verse with no word-level match
// (decision W-10/2). Below 700px each row shows the original with its English directly beneath.

type Words = Map<string, Node>
type Layer = 'original' | 'translation' | 'lxx'

const num = (locus: string) => Number((/\d+/.exec(locus) || ['NaN'])[0])
const LAYER_NAME: Record<string, string> = { lxx: 'Septuagint (Greek)', original: 'Original', translation: 'English' }

function originalName(p: Passage): string {
  // W-10 Part B: an ANE passage names its original; its cells hold a Latin transliteration.
  if (p.original_name) return `${p.original_name} (transliteration)`
  if (p.collection === 'Hebrew Bible') return 'Hebrew'
  return 'Greek'
}

function reference(c: Citation, p: Passage): string {
  if (p.metadata_only) return c.label
  const v = c.verses
  const isVerse = v.every((x) => /^v\d+$/.test(x))
  const loci = isVerse ? v.map((x) => x.slice(1)) : v
  const compact: string[] = []
  for (let i = 0; i < loci.length; i++) {
    let j = i
    while (isVerse && j + 1 < loci.length && Number(loci[j + 1]) === Number(loci[j]) + 1) j++
    compact.push(j > i ? `${loci[i]}-${loci[j]}` : loci[i])
    i = j
  }
  return isVerse ? `${p.work} ${p.chapter}:${compact.join(', ')}` : `${p.work} ${compact.join(', ')}`
}

/** The text with the export's spans wrapped; a whole-text mark for 'verse', 'shade' and an ANE 'line'. firstId goes on the first phrase mark. */
function marked(text: string, m: Span[] | 'verse' | 'shade' | 'line' | null | undefined, firstId?: string): ReactNode {
  if (!m) return text
  if (m === 'verse' || m === 'shade' || m === 'line') return <mark data-mark={m}>{text}</mark>
  const out: ReactNode[] = []
  let last = 0
  m.forEach(([s, e], i) => {
    if (s > last) out.push(text.slice(last, s))
    out.push(<mark key={i} data-mark="phrase" id={i === 0 ? firstId : undefined}>{text.slice(s, e)}</mark>)
    last = e
  })
  if (last < text.length) out.push(text.slice(last))
  return <>{out}</>
}

// W-10 Part B: an ANE passage carries its own codes (a transliteration is Latin script: akk-Latn).
const langOf = (layer: Layer, p: Passage) => (layer === 'translation' ? (p.translation_lang ?? 'en') : layer === 'original' && p.original_lang ? `${p.original_lang}-Latn` : layer === 'original' && p.collection === 'Hebrew Bible' ? 'he' : 'grc')
const TRANSLATION_NAME: Record<string, string> = { en: 'English', de: 'German (TLA editors)' }
const ANE_LOCUS = (locus: string) => locus.replace(/^line-/, '').replace(/-/g, ' ')
const dirOf = (lang: string) => (lang === 'he' ? 'rtl' : 'ltr')

function LicenceLine({ lic, words, shared, slug, layer }: { lic?: Licence; words: Words; shared: Words; slug: string; layer: string }) {
  if (lic?.status === 'open' && lic.line) return <p className="r-licence" data-licence-line="" data-layer-col={layer}>{lic.line}</p>
  // W-10 Part C2: the reason's words come from the copy deck. A text with no English says only that;
  // every other reason follows the study's "Translation not shown:" label.
  const rid = lic?.reason_id ?? 'not-recorded'
  if (rid === 'no-translation' || rid === 'no-original') return <p className="r-licence r-withheld" data-layer-col={layer} data-withheld={rid}><Txt map={shared} id={`research.withheld.${rid}`} /></p>
  return <p className="r-licence r-withheld" data-layer-col={layer} data-withheld={rid}><Txt map={words} id={`${slug}.panel.withheld`} /> <Txt map={shared} id={`research.withheld.${rid}`} /></p>
}

/** The other layer of a Hebrew Bible passage (the Hebrew under a Septuagint citation, or the reverse), collapsed. */
function OtherLayer({ layer, p, pairs, shared, words, slug }: { layer: Layer; p: Passage; pairs: Pair[]; shared: Words; words: Words; slug: string }) {
  const lic = p.licences[layer as 'original' | 'lxx']
  if (!lic || lic.status !== 'open') return null
  const lang = langOf(layer, p)
  const name = layer === 'lxx' ? LAYER_NAME.lxx : originalName(p)
  return (
    <details className="r-other" data-other-layer={layer}>
      <summary><Txt map={shared} id="research.reader.other-layer" />: {name}</summary>
      <ol className="r-other-rows" lang={lang} dir={dirOf(lang)}>
        {pairs.map((x) => <li key={x.locus}><span className="w-locus">{x.locus.replace(/^v/, '')}</span> {x[layer]}</li>)}
      </ol>
      <LicenceLine lic={lic} words={words} shared={shared} slug={slug} layer={layer} />
    </details>
  )
}

// The phone fix (Joshua, 2026-12-10): a citation links to #p-<n>-at, the first cited row, and the
// sheet scrolls that row to its top with the context rows still above it. A cited row longer than
// LONG_ROW characters (a whole book held as one locus: Homer, Quintus; a long section: Strabo)
// opens on an excerpt instead (feedback 2026-12-14, comment 2): in each column, the sentences that
// hold the marks, with the rest of the row hidden behind one "Show the whole section" toggle for the
// row. Every character is rendered once, so the marks the page carries stay exactly the export's.
// The link target stays on the first mark of the excerpt, so the reader lands on the word.
const LONG_ROW = 1200
// The longest excerpt kept around the first mark: a span further than this from it stays hidden.
const EXCERPT_REACH = 600
const EXCERPT_CLAMP = 320
// A sentence ends at . ! ? ; and the Greek raised stop (· U+0387, U+00B7).
const STOP = /[.!?;\u0387\u00B7]/

/** [start, end) of the excerpt around a row's marks: whole sentences, clamped to word boundaries. */
export function around(text: string, spans: Span[]): [number, number] {
  const s0 = spans[0][0]
  const near = spans.filter(([s]) => s - s0 <= EXCERPT_REACH)
  const e0 = near[near.length - 1][1]
  let a = s0
  while (a > 0 && !(STOP.test(text[a - 1]) && /\s/.test(text[a] ?? ''))) a--
  if (s0 - a > EXCERPT_CLAMP) { a = s0 - EXCERPT_CLAMP; while (a < s0 && !/\s/.test(text[a - 1] ?? ' ')) a++ }
  while (a < s0 && /\s/.test(text[a])) a++
  let b = e0
  while (b < text.length && !STOP.test(text[b])) b++
  if (b < text.length) b++
  if (b - e0 > EXCERPT_CLAMP) { b = e0 + EXCERPT_CLAMP; while (b > e0 && !/\s/.test(text[b] ?? ' ')) b-- }
  // Never cut through a mark: a later span the clamp reached ends the excerpt after itself.
  for (const [s, e] of spans) if (s < b && b < e) b = e
  return [a, b]
}

/** The text with its marks, opened on an excerpt: the parts outside [a, b) are hidden until the row's toggle opens. */
function excerpted(text: string, m: Span[], [a, b]: [number, number], firstId?: string): ReactNode {
  const part = (x: number, y: number, id?: string) => marked(text.slice(x, y), m.filter(([s, e]) => s >= x && e <= y).map(([s, e]) => [s - x, e - x] as Span), id)
  return (
    <>
      {a > 0 ? <><span className="r-rest">{part(0, a)}</span><span className="r-cut" aria-hidden="true" /></> : null}
      {part(a, b, firstId)}
      {b < text.length ? <><span className="r-cut" aria-hidden="true" /><span className="r-rest">{part(b, text.length)}</span></> : null}
    </>
  )
}

export function Panel({ c, p, words, shared, slug, heading }: { c: Citation; p: Passage; words: Words; shared: Words; slug: string; heading?: 'label' }) {
  // heading 'label': a study whose loci are sections, not verses (an edition such as akris), heads
  // each non-verse panel with its citation's own label ("Homer, Iliad 21.12"), not "Iliad §21".
  const ref = heading === 'label' && !c.verses.every((x) => /^v\d+$/.test(x)) && c.label ? c.label : reference(c, p)
  const quotes = c.label !== ref && /[Ͱ-Ͽἀ-῿֐-׿]/.test(c.label)
  const back = <a className="w-back" href={`#c-${c.n}`}><Txt map={words} id={`${slug}.panel.back`} /></a>
  // A citation focuses at its #p-<n>-at target, below the top back link, so Tab from there would
  // leave the open panel when nothing focusable follows the target (signing review, 2026-12-11).
  // A second back link at the panel's foot keeps the next Tab inside the panel.
  const backEnd = <p className="w-back-end"><a className="w-back w-back-foot" href={`#c-${c.n}`}><Txt map={words} id={`${slug}.panel.back`} /></a></p>
  if (p.metadata_only) {
    return (
      <section id={`p-${c.n}`} role="region" aria-labelledby={`p-${c.n}-h`} className="w-panel" data-panel={c.n} data-secondary="">
        {back}
        <h3 id={`p-${c.n}-h`}>{ref}</h3>
        {/* Every panel holds exactly one #p-<n>-at, the citation's link target; a listed study has no rows, so it is the note. */}
        <p id={`p-${c.n}-at`} className="w-note" data-dfb-node={`${slug}.panel.secondary`} data-dfb-field="text">{value(words, `${slug}.panel.secondary`)}</p>
        <p className="w-meta">{[p.author, p.year, p.work].filter(Boolean).join(', ')}</p>
        {backEnd}
      </section>
    )
  }
  const cited = new Set(c.verses)
  const nums = c.verses.map(num)
  // ANE loci can repeat a number across columns (line-i-34, line-ii-34), so an ANE panel takes its
  // context by row position, three either side, as the export chose it; other texts keep W-07's rule.
  const ane = /^ANE\b/.test(p.collection)
  const at = p.pairs.map((x, i) => (cited.has(x.locus) ? i : -1)).filter((i) => i >= 0)
  // W-10 Part C4: a citation the export widened (window_from) also shows every row from that row
  // to its first cited row (Josephus, Jewish War 4.536 from §529, where the corpus files its English).
  const wFrom = c.window_from ? p.pairs.findIndex((x) => x.locus === c.window_from) : -1
  const widened = (i: number) => wFrom >= 0 && i >= wFrom && i <= at[0]
  const pairs = ane ? p.pairs.filter((_, i) => widened(i) || at.some((j) => Math.abs(i - j) <= 3)) : p.pairs.filter((x, i) => widened(i) || nums.some((n) => Math.abs(num(x.locus) - n) <= 3))
  const left: Layer = c.layer === 'lxx' ? 'lxx' : 'original'
  const other: Layer | null = c.layer === 'lxx' ? 'original' : p.licences.lxx ? 'lxx' : null
  const leftLic = p.licences[left as 'original' | 'lxx']
  const tr = p.licences.translation
  const trOpen = tr?.status === 'open'
  const leftLang = langOf(left, p)
  const marks: Record<string, Mark> = c.marks ?? {}
  const anyPhraseEn = Object.values(marks).some((m) => Array.isArray(m.english) && m.english_how !== 'term')
  const anyTermEn = Object.values(marks).some((m) => Array.isArray(m.english) && m.english_how === 'term')
  const anyVerse = Object.values(marks).some((m) => m.original === 'verse')
  const anyShade = Object.values(marks).some((m) => m.english === 'shade' && m.original !== 'verse')
  const anyLine = Object.values(marks).some((m) => m.original === 'line' || m.english === 'line')
  const trLang = langOf('translation', p)
  const shownLocus = (locus: string) => (ane ? ANE_LOCUS(locus) : locus.replace(/^v/, ''))
  const leftName = `${left === 'lxx' ? LAYER_NAME.lxx : originalName(p)} · ${value(words, `${slug}.panel.cited`)}`
  const firstCited = pairs.find((x) => cited.has(x.locus))?.locus
  // W-10 Part C3 (Joshua, 2026-12-11): a text with no English says so at the top of its empty
  // English column too, not only at the panel's foot, so a reader who lands mid-book (a whole-book
  // row such as Quintus) sees it. It sits in the first cited row's English cell and is sticky
  // there (research.css), so it stays under the back link while that row scrolls past.
  const noEnglish = !trOpen && tr?.reason_id === 'no-translation'
  const atId = `p-${c.n}-at`
  return (
    <section id={`p-${c.n}`} role="region" aria-labelledby={`p-${c.n}-h`} className="w-panel" data-panel={c.n} data-layer-shown={c.layer ?? ''}>
      {back}
      <h3 id={`p-${c.n}-h`}>{ref}</h3>
      {quotes ? <p className="w-quoted" lang={/[֐-׿]/.test(c.label) ? 'he' : 'grc'} data-quote="">{c.label}</p> : null}
      <Txt map={words} id={`${slug}.panel.context`} as="p" className="w-note" />
      <div className="r-reader" data-reader="">
        <div className="r-row r-head" aria-hidden="true">
          <p className="r-cell r-orig r-name">{leftName}</p>
          <p className="r-cell r-en r-name">{TRANSLATION_NAME[trLang] ?? LAYER_NAME.translation}</p>
        </div>
        <ol className="r-rows">
          {pairs.map((x) => {
            const m = cited.has(x.locus) ? marks[x.locus] : undefined
            const text = x[left] ?? ''
            const first = x.locus === firstCited
            const en = x.translation ?? ''
            const oSpans = Array.isArray(m?.original) ? m.original : null
            const eSpans = Array.isArray(m?.english) ? m.english : null
            const cut = !!oSpans && text.length > LONG_ROW && leftLic?.status === 'open'
            const eCut = cut && trOpen && !!eSpans
            return (
              <li key={x.locus} id={first && !cut ? atId : undefined} className="r-row" data-cited={cited.has(x.locus) ? '' : undefined} data-locus={x.locus} data-excerpt={cut ? '' : undefined}>
                <div className="r-cell r-orig" lang={leftLang} dir={dirOf(leftLang)}>
                  <span className="w-locus">{shownLocus(x.locus)}</span> {leftLic?.status === 'open' ? (cut && oSpans ? excerpted(text, oSpans, around(text, oSpans), first ? atId : undefined) : marked(text, m?.original)) : null}
                </div>
                <div className="r-cell r-en" lang={trLang} dir="ltr" data-en-none={first && noEnglish ? '' : undefined} data-en-how={m?.english_how}>
                  {trOpen ? <><span className="w-locus">{shownLocus(x.locus)}</span> {eCut && eSpans ? excerpted(en, eSpans, around(en, eSpans)) : marked(en, m?.english)}</> : null}
                  {first && noEnglish ? <p className="r-en-none" data-en-notice=""><Txt map={shared} id="research.withheld.no-translation" /></p> : null}
                </div>
                {cut ? <details className="r-whole" data-whole=""><summary><Txt map={shared} id="research.reader.whole" /></summary></details> : null}
              </li>
            )
          })}
        </ol>
        <div className="r-row r-foot">
          <div className="r-cell r-orig"><LicenceLine lic={leftLic} words={words} shared={shared} slug={slug} layer={left} /></div>
          <div className="r-cell r-en"><LicenceLine lic={tr} words={words} shared={shared} slug={slug} layer="translation" /></div>
        </div>
      </div>
      {anyPhraseEn ? <p className="r-legend" data-legend="phrase"><Txt map={shared} id="research.reader.legend" /></p> : null}
      {anyTermEn ? <p className="r-legend" data-legend="term"><Txt map={shared} id="research.reader.term" /></p> : null}
      {anyVerse ? <p className="r-legend" data-legend="verse"><Txt map={shared} id="research.reader.verse" /></p> : null}
      {anyShade ? <p className="r-legend" data-legend="shade"><Txt map={shared} id="research.reader.shaded" /></p> : null}
      {anyLine ? <p className="r-legend" data-legend="line"><Txt map={shared} id="research.reader.line" /></p> : null}
      {other ? <OtherLayer layer={other} p={p} pairs={pairs} shared={shared} words={words} slug={slug} /> : null}
      <p className="w-meta">{[p.work, p.edition, p.collection].filter(Boolean).join(' · ')}</p>
      {backEnd}
    </section>
  )
}
