import { href, value, type Node } from './content'
import { Txt } from './Txt'
import recs from '../content/recommendations.json'
import { placeFigures } from './figures/place'

// W-03 lite (2026-12-10): the six deck pages rendered in content-file order, in the Story prose
// style. The first heading is the page's h1, later headings are h2, a `label` block is an h3, a
// block with only `label` and `href` is a text link, and a block with `link` turns that clause of
// its text into a link (W-07/2), adding no words. Pending deck blocks never reach the content file.

function LinkedTxt({ map, id }: { map: Map<string, Node>; id: string }) {
  const text = value(map, id)
  const n = map.get(id)
  const at = n?.link ? text.indexOf(n.link) : -1
  if (!n?.link || !n.href) return <Txt map={map} id={id} as="p" />
  if (at < 0) throw new Error(`content link text not in block: ${id}`)
  return (
    <p data-dfb-node={id} data-dfb-field="text">
      {text.slice(0, at)}<a href={href(n.href)}>{n.link}</a>{text.slice(at + n.link.length)}
    </p>
  )
}

type Rec = { id: string; name: string; photo: string; photoCredit: string }
const RECS = (recs as unknown as { recommendations: Rec[] }).recommendations
const VOICE: Record<string, string> = {
  marcia: 'marcia-suzuki', swapna: 'swapna-alexander', reinier: 'reinier-de-blois', elizabeth: 'elizabeth-robar',
}

function Voice({ map, key2 }: { map: Map<string, Node>; key2: string }) {
  const rec = RECS.find((r) => r.id === VOICE[key2])
  const initials = value(map, `voices.${key2}.name`, 'label').split(/\s+/).map((w) => w[0]).join('')
  return (
    <article className="voice">
      <div className="voice-who">
        {rec?.photo
          ? <img className="voice-photo" src={href(`/recommendations/${rec.photo}`)} alt="" width={72} height={72} />
          : <span className="voice-photo voice-initials" aria-hidden="true">{initials}</span>}
        <div>
          <Txt map={map} id={`voices.${key2}.name`} field="label" as="h2" />
          <Txt map={map} id={`voices.${key2}.title`} as="p" className="voice-title" />
        </div>
      </div>
      <blockquote><Txt map={map} id={`voices.${key2}.quote`} as="p" /></blockquote>
      <p>
        <a className="text-action" href={href(`/legacy/#/recommendations/${VOICE[key2]}`)}>
          <Txt map={map} id="voices.full-letter" />
        </a>
      </p>
      {rec?.photoCredit && <p className="voice-credit">Photo: {rec.photoCredit}</p>}
    </article>
  )
}

export function DeckPage({ map, page, more, nav }: { map: Map<string, Node>; page: string; more?: Record<string, Map<string, Node>>; nav?: string }) {
  // W-03 Part A: the page's figures, each after its anchor block; blocks a figure consumes render
  // only inside it.
  const place = placeFigures(page, map, more)
  let first = true
  const out: React.ReactNode[] = []
  const done = new Set<string>()
  for (const n of map.values()) {
    if (done.has(n.id) || place.skip(n.id)) continue
    const voice = page === 'voices' && n.id.match(/^voices\.(\w+)\.name$/)
    if (voice) {
      for (const f of ['name', 'title', 'quote']) done.add(`voices.${voice[1]}.${f}`)
      out.push(<Voice key={n.id} map={map} key2={voice[1]} />)
      continue
    }
    if (n.id === 'voices.full-letter') continue
    if (n.heading !== undefined) {
      out.push(<Txt key={n.id} map={map} id={n.id} field="heading" as={first ? 'h1' : 'h2'} />)
      first = false
    } else if (n.href && n.label !== undefined && n.text === undefined) {
      out.push(
        <p key={n.id} className="story-next">
          <a className="text-action" href={href(n.href)}><Txt map={map} id={n.id} field="label" /></a>
        </p>,
      )
    } else if (n.label !== undefined) {
      out.push(<Txt key={n.id} map={map} id={n.id} field="label" as="h3" />)
    } else {
      out.push(<LinkedTxt key={n.id} map={map} id={n.id} />)
    }
    const fig = place.after[n.id]
    if (fig) out.push(<div key={`${n.id}.fig`} className="fig-slot">{fig}</div>)
  }
  return (
    <section className="story-body deck-page" data-origo-page={page} data-nav={nav}>
      <div className="container story-prose">{out}</div>
    </section>
  )
}
