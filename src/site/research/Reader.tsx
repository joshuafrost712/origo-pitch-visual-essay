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

/** The text with the export's spans wrapped; a whole-text mark for 'verse' and 'shade'. */
function marked(text: string, m: Span[] | 'verse' | 'shade' | null | undefined): ReactNode {
  if (!m) return text
  if (m === 'verse' || m === 'shade') return <mark data-mark={m}>{text}</mark>
  const out: ReactNode[] = []
  let last = 0
  m.forEach(([s, e], i) => {
    if (s > last) out.push(text.slice(last, s))
    out.push(<mark key={i} data-mark="phrase">{text.slice(s, e)}</mark>)
    last = e
  })
  if (last < text.length) out.push(text.slice(last))
  return <>{out}</>
}

const langOf = (layer: Layer, p: Passage) => (layer === 'translation' ? 'en' : layer === 'original' && p.collection === 'Hebrew Bible' ? 'he' : 'grc')
const dirOf = (lang: string) => (lang === 'he' ? 'rtl' : 'ltr')

function LicenceLine({ lic, words, slug, layer }: { lic?: Licence; words: Words; slug: string; layer: string }) {
  if (lic?.status === 'open' && lic.line) return <p className="r-licence" data-licence-line="" data-layer-col={layer}>{lic.line}</p>
  return <p className="r-licence r-withheld" data-layer-col={layer}><Txt map={words} id={`${slug}.panel.withheld`} /> {lic?.reason ?? 'licence not recorded'}</p>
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
      <LicenceLine lic={lic} words={words} slug={slug} layer={layer} />
    </details>
  )
}

export function Panel({ c, p, words, shared, slug }: { c: Citation; p: Passage; words: Words; shared: Words; slug: string }) {
  const ref = reference(c, p)
  const quotes = c.label !== ref && /[Ͱ-Ͽἀ-῿֐-׿]/.test(c.label)
  const back = <a className="w-back" href={`#c-${c.n}`}><Txt map={words} id={`${slug}.panel.back`} /></a>
  if (p.metadata_only) {
    return (
      <section id={`p-${c.n}`} role="region" aria-labelledby={`p-${c.n}-h`} className="w-panel" data-panel={c.n} data-secondary="">
        {back}
        <h3 id={`p-${c.n}-h`}>{ref}</h3>
        <Txt map={words} id={`${slug}.panel.secondary`} as="p" className="w-note" />
        <p className="w-meta">{[p.author, p.year, p.work].filter(Boolean).join(', ')}</p>
      </section>
    )
  }
  const cited = new Set(c.verses)
  const nums = c.verses.map(num)
  const pairs = p.pairs.filter((x) => nums.some((n) => Math.abs(num(x.locus) - n) <= 3))
  const left: Layer = c.layer === 'lxx' ? 'lxx' : 'original'
  const other: Layer | null = c.layer === 'lxx' ? 'original' : p.licences.lxx ? 'lxx' : null
  const leftLic = p.licences[left as 'original' | 'lxx']
  const tr = p.licences.translation
  const trOpen = tr?.status === 'open'
  const leftLang = langOf(left, p)
  const marks: Record<string, Mark> = c.marks ?? {}
  const anyPhraseEn = Object.values(marks).some((m) => Array.isArray(m.english))
  const anyVerse = Object.values(marks).some((m) => m.original === 'verse')
  const anyShade = Object.values(marks).some((m) => m.english === 'shade' && m.original !== 'verse')
  const leftName = `${left === 'lxx' ? LAYER_NAME.lxx : originalName(p)} · ${value(words, `${slug}.panel.cited`)}`
  return (
    <section id={`p-${c.n}`} role="region" aria-labelledby={`p-${c.n}-h`} className="w-panel" data-panel={c.n} data-layer-shown={c.layer ?? ''}>
      {back}
      <h3 id={`p-${c.n}-h`}>{ref}</h3>
      {quotes ? <p className="w-quoted" lang={/[֐-׿]/.test(c.label) ? 'he' : 'grc'} data-quote="">{c.label}</p> : null}
      <Txt map={words} id={`${slug}.panel.context`} as="p" className="w-note" />
      <div className="r-reader" data-reader="">
        <div className="r-row r-head" aria-hidden="true">
          <p className="r-cell r-orig r-name">{leftName}</p>
          <p className="r-cell r-en r-name">{LAYER_NAME.translation}</p>
        </div>
        <ol className="r-rows">
          {pairs.map((x) => {
            const m = cited.has(x.locus) ? marks[x.locus] : undefined
            const text = x[left] ?? ''
            return (
              <li key={x.locus} className="r-row" data-cited={cited.has(x.locus) ? '' : undefined} data-locus={x.locus}>
                <div className="r-cell r-orig" lang={leftLang} dir={dirOf(leftLang)}>
                  <span className="w-locus">{x.locus.replace(/^v/, '')}</span> {leftLic?.status === 'open' ? marked(text, m?.original) : null}
                </div>
                <div className="r-cell r-en" lang="en" dir="ltr">
                  {trOpen ? <><span className="w-locus">{x.locus.replace(/^v/, '')}</span> {marked(x.translation ?? '', m?.english)}</> : null}
                </div>
              </li>
            )
          })}
        </ol>
        <div className="r-row r-foot">
          <div className="r-cell r-orig"><LicenceLine lic={leftLic} words={words} slug={slug} layer={left} /></div>
          <div className="r-cell r-en"><LicenceLine lic={tr} words={words} slug={slug} layer="translation" /></div>
        </div>
      </div>
      {anyPhraseEn ? <p className="r-legend" data-legend="phrase"><Txt map={shared} id="research.reader.legend" /></p> : null}
      {anyVerse ? <p className="r-legend" data-legend="verse"><Txt map={shared} id="research.reader.verse" /></p> : null}
      {anyShade ? <p className="r-legend" data-legend="shade"><Txt map={shared} id="research.reader.shaded" /></p> : null}
      {other ? <OtherLayer layer={other} p={p} pairs={pairs} shared={shared} words={words} slug={slug} /> : null}
      <p className="w-meta">{[p.work, p.edition, p.collection].filter(Boolean).join(' · ')}</p>
    </section>
  )
}
