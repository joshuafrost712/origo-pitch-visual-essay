import { Fragment, type ReactNode } from 'react'
import { href, value, type Node } from '../content'
import { Txt } from '../Txt'
import { Panel } from './Reader'
import type { Passage, Report, Stamp } from './validate'

// Origo site W-07 D3 to D5, generalized by W-10 D3: one study page at /research/<slug>/. Rendered on
// the server with no client directive, so it ships no JavaScript. Reader panels (Reader.tsx) open by
// :target with CSS (research.css); with no CSS they read as an appendix. Every word that is not the
// report or a passage comes from research-<slug>.json (the study's own words, ids <slug>.*) or
// research.json (the labels every study shares). The id="c-<n>" and id="p-<n>" anchors are W-07's,
// so an old /witness/#c-5 link lands on the same citation after the 301.

type Words = Map<string, Node>

// ---------- the report body: a small renderer for the subset the report uses ----------

const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')

function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /⟦c(\d+)⟧([\s\S]*?)⟦\/c⟧|\*\*([^*]+)\*\*|\*([^*\n]+)\*/g
  let last = 0
  let m: RegExpExecArray | null
  let i = 0
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const k = `${key}-${i++}`
    if (m[1]) out.push(<a key={k} id={`c-${m[1]}`} href={`#p-${m[1]}`} data-cite={m[1]} className="w-cite">{m[2]}</a>)
    else if (m[3]) out.push(<strong key={k}>{m[3]}</strong>)
    else out.push(<em key={k}>{m[4]}</em>)
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

function ReportBody({ body }: { body: string }) {
  const blocks = body.replace(/\r/g, '').split(/\n{2,}/).map((b) => b.trim()).filter(Boolean)
  const out: ReactNode[] = []
  blocks.forEach((b, i) => {
    const k = `b${i}`
    const h = /^(#{1,6})\s+(.*)$/.exec(b)
    if (h) {
      if (h[1].length === 1) return // the report's own title is the panel heading above
      const Tag = (h[1].length === 2 ? 'h3' : 'h4') as 'h3' | 'h4'
      out.push(<Tag key={k} id={`r-${slug(h[2])}`}>{inline(h[2], k)}</Tag>)
    } else if (b.split('\n').every((l) => l.startsWith('>'))) {
      out.push(<blockquote key={k}><p>{inline(b.split('\n').map((l) => l.replace(/^>\s?/, '')).join(' '), k)}</p></blockquote>)
    } else if (b.split('\n').every((l) => /^[-*]\s/.test(l))) {
      out.push(<ul key={k}>{b.split('\n').map((l, j) => <li key={j}>{inline(l.replace(/^[-*]\s+/, ''), `${k}-${j}`)}</li>)}</ul>)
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

export function StudyPage({ slug, words, shared, report, passages, stamp }: { slug: string; words: Words; shared: Words; report: Report; passages: Record<string, Passage>; stamp: Stamp }) {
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
          <Txt map={words} id={id('story.found-heading')} as="h2" />
          {['p3', 'p4', 'p5', 'p6', 'p7'].map((k) => <Txt key={k} map={words} id={id(`story.${k}`)} as="p" />)}
        </div>
      </section>

      <section className="w-outcome">
        <div className="container w-prose">
          <Txt map={words} id={id('outcome.heading')} as="h2" />
          <figure>
            <blockquote><Txt map={words} id={id('outcome.quote')} as="p" /></blockquote>
            <Txt map={words} id={id('outcome.attribution')} as="figcaption" />
          </figure>
        </div>
      </section>

      {words.has(id('method.heading')) ? <MethodStrip words={words} slug={slug} cites={report.citations.length} passages={Object.keys(passages).length} /> : null}

      <section className="w-report" id="report" aria-labelledby="w-report-h">
        <div className="container w-prose">
          <Txt map={words} id={id('report.heading')} as="h2" />
          <Txt map={words} id={id('report.note')} as="p" className="w-note" />
          <h3 id="w-report-h" className="w-report-title">{report.title}</h3>
          <p className="w-report-date"><time dateTime={report.date}>{report.date}</time></p>
          <div className="w-question" id="report-question">
            <Txt map={words} id={id('report.question-label')} as="p" className="w-stage-label" />
            <p>{report.question}</p>
          </div>
          <ReportBody body={report.body} />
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
        {report.citations.map((c) => <Fragment key={c.n}><Panel c={c} p={passages[c.id]} words={words} shared={shared} slug={slug} /></Fragment>)}
      </div>
    </div>
  )
}
