import { Fragment, type ReactNode } from 'react'
import { href, value, type Node } from '../content'
import { Txt } from '../Txt'
import { Panel } from './Reader'
import type { Figure, Passage, Report, Stamp } from './validate'

// Origo site W-07 D3 to D5, generalized by W-10 D3: one study page at /research/<slug>/. Rendered on
// the server with no client directive, so it ships no JavaScript. Reader panels (Reader.tsx) open by
// :target with CSS (research.css); with no CSS they read as an appendix. Every word that is not the
// report or a passage comes from research-<slug>.json (the study's own words, ids <slug>.*) or
// research.json (the labels every study shares). The id="c-<n>" and id="p-<n>" anchors are W-07's,
// so an old /witness/#c-5 link lands on the same citation after the 301.

type Words = Map<string, Node>

// ---------- the report body: a small renderer for the subset the report uses ----------

const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')

// A citation opens its panel at the cited row (#p-<n>-at, Reader.tsx): the panel opens by
// :has(:target) as well as :target, and on a phone the sheet scrolls that row to its top with the
// context rows above it (Joshua, 2026-12-10). Bold and italic may hold a citation (the entry's
// "**[Exodus 10:12-14] — locust**"), so their text is rendered inline too.
function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /⟦c(\d+)⟧([\s\S]*?)⟦\/c⟧|\*\*([^*]+)\*\*|\*([^*\n]+)\*|`([^`\n]+)`/g
  let last = 0
  let m: RegExpExecArray | null
  let i = 0
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const k = `${key}-${i++}`
    if (m[1]) out.push(<a key={k} id={`c-${m[1]}`} href={`#p-${m[1]}-at`} data-cite={m[1]} className="w-cite">{m[2]}</a>)
    else if (m[3]) out.push(<strong key={k}>{inline(m[3], k)}</strong>)
    else if (m[4]) out.push(<em key={k}>{inline(m[4], k)}</em>)
    else out.push(<code key={k}>{m[5]}</code>)
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

/** A list block, nested by indentation (two spaces a level, as the entry writes it). */
type Item = { text: string; kids: Item[] }
function listTree(lines: string[]): Item[] {
  const root: Item = { text: '', kids: [] }
  const stack: Array<{ depth: number; item: Item }> = [{ depth: -1, item: root }]
  for (const l of lines) {
    const depth = (/^\s*/.exec(l)?.[0].length ?? 0) >> 1
    const item = { text: l.replace(/^\s*[-*]\s+/, ''), kids: [] }
    while (stack.length > 1 && stack[stack.length - 1].depth >= depth) stack.pop()
    stack[stack.length - 1].item.kids.push(item)
    stack.push({ depth, item })
  }
  return root.kids
}
function List({ items, k }: { items: Item[]; k: string }) {
  return <ul>{items.map((it, j) => <li key={j}>{inline(it.text, `${k}-${j}`)}{it.kids.length ? <List items={it.kids} k={`${k}-${j}`} /> : null}</li>)}</ul>
}

function ReportBody({ body, figures = [] }: { body: string; figures?: Figure[] }) {
  const blocks = body.replace(/\r/g, '').split(/\n{2,}/).map((b) => b.trim()).filter(Boolean)
  const out: ReactNode[] = []
  blocks.forEach((b, i) => {
    const k = `b${i}`
    const h = /^(#{1,6})\s+(.*)$/.exec(b)
    const fig = /^⟦f(\d+)⟧$/.exec(b)
    const callout = /^>\s?\[!([\w-]+)\]([-+]?)\s*(.*)$/.exec(b.split('\n')[0])
    if (h) {
      if (h[1].length === 1) return // the report's own title is the panel heading above
      const Tag = (h[1].length === 2 ? 'h3' : 'h4') as 'h3' | 'h4'
      out.push(<Tag key={k} id={`r-${slug(h[2])}`}>{inline(h[2], k)}</Tag>)
    } else if (fig) {
      // The edition's own inline SVG figure (export-study.mjs keeps no other image; validate.ts
      // refuses any src that is not data:image/svg+xml).
      const f = figures[Number(fig[1]) - 1]
      out.push(<figure key={k} className="w-figure" data-figure={fig[1]}><img src={f.src} alt={f.alt} /></figure>)
    } else if (callout && b.split('\n').every((l) => l.startsWith('>'))) {
      // An Obsidian callout ("> [!draft]- Title"): a disclosure, closed when the source folds it.
      const rest = b.split('\n').slice(1).map((l) => l.replace(/^>\s?/, '')).join(' ')
      out.push(
        <details key={k} className="w-callout" data-callout={callout[1]} open={callout[2] !== '-' ? true : undefined}>
          <summary>{inline(callout[3], `${k}-s`)}</summary>
          {rest ? <p>{inline(rest, k)}</p> : null}
        </details>,
      )
    } else if (b.split('\n').every((l) => l.startsWith('>'))) {
      out.push(<blockquote key={k}><p>{inline(b.split('\n').map((l) => l.replace(/^>\s?/, '')).join(' '), k)}</p></blockquote>)
    } else if (b.split('\n').every((l) => /^[-*]\s/.test(l))) {
      out.push(<ul key={k}>{b.split('\n').map((l, j) => <li key={j}>{inline(l.replace(/^[-*]\s+/, ''), `${k}-${j}`)}</li>)}</ul>)
    } else if (/^[-*]\s/.test(b) && b.split('\n').every((l) => /^\s*[-*]\s/.test(l))) {
      out.push(<List key={k} items={listTree(b.split('\n'))} k={k} />)
    } else if (b.split('\n').every((l) => l.trim().startsWith('|'))) {
      const rows = b.split('\n').map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()))
      const [head, , ...rest] = rows
      out.push(
        <div key={k} className="w-table"><table>
          <thead><tr>{head.map((c, j) => <th key={j} scope="col">{inline(c, `${k}-h${j}`)}</th>)}</tr></thead>
          <tbody>{rest.map((r, j) => <tr key={j}>{r.map((c, x) => <td key={x}>{inline(c, `${k}-${j}-${x}`)}</td>)}</tr>)}</tbody>
        </table></div>,
      )
    } else out.push(<p key={k}>{inline(b.replace(/\n/g, ' '), k)}</p>)
  })
  return <>{out}</>
}

// ---------- the method strip ----------

function MethodStrip({ words, slug, cites, passages }: { words: Words; slug: string; cites: number; passages: number }) {
  const stages: Array<{ key: string; done: boolean; href?: string; gate?: boolean }> = [
    { key: 'proposal', done: true, href: '#report-question' },
    { key: 'method', done: true, href: '#r-the-frequency-comparison' },
    { key: 'pilot', done: false },
    { key: 'approval', done: false, gate: true },
    { key: 'scale', done: true, href: '#report' },
  ]
  return (
    <section className="w-method">
      <div className="container">
        <Txt map={words} id={`${slug}.method.heading`} as="h2" />
        <Txt map={words} id={`${slug}.method.intro`} as="p" className="w-lede" />
        <ol className="w-stages">
          {stages.map((s) => (
            <li key={s.key} className="w-stage" data-stage={s.key} data-done={s.done ? 'yes' : 'no'} data-gate={s.gate ? 'yes' : undefined}>
              <Txt map={words} id={`${slug}.method.${s.key}.label`} as="p" className="w-stage-label" />
              <Txt map={words} id={`${slug}.method.${s.key}.caption`} as="p" className="w-stage-caption" />
              {s.gate ? <Txt map={words} id={`${slug}.method.gate`} as="p" className="w-gate-note" /> : null}
              {s.key === 'scale' ? <p className="w-stage-count">{cites} citations · {passages} passages</p> : null}
              {s.href ? <a className="w-stage-link" href={s.href}><Txt map={words} id={`${slug}.method.evidence`} /></a> : null}
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}


// ---------- the page ----------

export function StudyPage({ slug, words, shared, report, passages, stamp, panelHeading }: { slug: string; words: Words; shared: Words; report: Report; passages: Record<string, Passage>; stamp: Stamp; panelHeading?: 'label' }) {
  const id = (k: string) => `${slug}.${k}`
  const licenceRows = new Map<string, { line: string; source: string; works: Set<string> }>()
  for (const p of Object.values(passages)) {
    for (const l of Object.values(p.licences)) {
      if (!l || l.status !== 'open' || !l.line) continue
      const key = `${l.line}|${l.source}`
      if (!licenceRows.has(key)) licenceRows.set(key, { line: l.line, source: l.source ?? '', works: new Set() })
      licenceRows.get(key)!.works.add(p.work)
    }
  }
  const secondary = Object.values(passages).filter((p) => p.metadata_only)
  return (
    <div className="w-page" data-origo-page="research-study" data-study={slug} data-nav="secondary">
      <section className="w-story">
        <div className="container w-prose">
          <p className="r-crumb"><a href={href('/research/')}><Txt map={shared} id="research.link.index" /></a></p>
          <Txt map={words} id={id('page.title')} as="h1" />
          <Txt map={words} id={id('story.heading')} as="h2" />
          <Txt map={words} id={id('story.p1')} as="p" />
          <Txt map={words} id={id('story.p2')} as="p" />
          {words.has(id('story.found-heading')) ? <Txt map={words} id={id('story.found-heading')} as="h2" /> : null}
          {['p3', 'p4', 'p5', 'p6', 'p7'].filter((k) => words.has(id(`story.${k}`))).map((k) => <Txt key={k} map={words} id={id(`story.${k}`)} as="p" />)}
        </div>
      </section>

      {words.has(id('outcome.heading')) ? (
        <section className="w-outcome">
          <div className="container w-prose">
            <Txt map={words} id={id('outcome.heading')} as="h2" />
            <figure>
              <blockquote><Txt map={words} id={id('outcome.quote')} as="p" /></blockquote>
              <Txt map={words} id={id('outcome.attribution')} as="figcaption" />
            </figure>
          </div>
        </section>
      ) : null}

      {words.has(id('method.heading')) ? <MethodStrip words={words} slug={slug} cites={report.citations.length} passages={Object.keys(passages).length} /> : null}

      <section className="w-report" id="report" aria-labelledby="w-report-h">
        <div className="container w-prose">
          <Txt map={words} id={id('report.heading')} as="h2" />
          <Txt map={words} id={id('report.note')} as="p" className="w-note" />
          {/* W-10 Part C3 (Joshua, 2026-12-11): an entry whose English for a passage is its own, not the corpus's, says so in one line. */}
          {words.has(id('report.curated')) ? <Txt map={words} id={id('report.curated')} as="p" className="w-note" /> : null}
          {words.has(id('since.heading')) ? (
            <aside className="w-since" data-since="" aria-labelledby="w-since-h">
              <h3 id="w-since-h" data-dfb-node={id('since.heading')} data-dfb-field="text">{value(words, id('since.heading'))}</h3>
              <Txt map={words} id={id('since.p1')} as="p" />
            </aside>
          ) : null}
          <h3 id="w-report-h" className="w-report-title">{report.title}</h3>
          <p className="w-report-date"><time dateTime={report.date}>{report.date}</time></p>
          {report.question ? (
            <div className="w-question" id="report-question">
              <Txt map={words} id={id('report.question-label')} as="p" className="w-stage-label" />
              <p>{report.question}</p>
            </div>
          ) : null}
          <ReportBody body={report.body} figures={report.figures} />
        </div>
      </section>

      <section className="w-licences" aria-labelledby="w-licences-h">
        <div className="container w-prose">
          <h2 id="w-licences-h" data-dfb-node={id('licences.heading')} data-dfb-field="text">{value(words, id('licences.heading'))}</h2>
          <Txt map={words} id={id('licences.intro')} as="p" />
          <ul>
            {[...licenceRows.values()].map((r) => (
              <li key={`${r.line}|${r.source}`}><strong>{r.line}</strong>: {r.source} ({[...r.works].join(', ')})</li>
            ))}
            {secondary.map((p) => <li key={p.id}>{[p.author, p.year, p.work].filter(Boolean).join(', ')}</li>)}
          </ul>
          <p className="w-note"><Txt map={words} id={id('licences.stamp')} /> <time dateTime={stamp.exported_at}>{stamp.exported_at.slice(0, 10)}</time>.</p>
          <p><a className="text-action" href={href('/')}><Txt map={words} id={id('link.home')} /></a></p>
        </div>
      </section>

      <div className="w-panels">
        {report.citations.map((c) => <Fragment key={c.n}><Panel c={c} p={passages[c.id]} words={words} shared={shared} slug={slug} heading={panelHeading} /></Fragment>)}
      </div>
    </div>
  )
}
