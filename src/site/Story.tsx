import { href, type Node } from './content'
import { Txt } from './Txt'

// Origo site W-02 D3b: the bracelet panel at the top of /story/. Joshua's photograph has not been
// supplied, so the photo slot is hidden (Joshua, 2026-12-10: no "coming soon" box on a donor page);
// the photograph lands in a short follow-up (W-02/6 answered runtime: served from <base>photos/).
export function StoryPanel({ story }: { story: Map<string, Node> }) {
  return (
    <section className="story-panel" data-origo-pilot="story-photo">
      <div className="container story-grid story-grid--solo">
        <div className="story-text">
          <Txt map={story} id="story.bracelet.heading" as="h1" />
          <Txt map={story} id="story.bracelet.p1" as="p" />
        </div>
      </div>
    </section>
  )
}

// Feedback round 2026-12-04: the rest of the story (the bracelet passage, then how Origo came to be,
// where it is now and what it hopes to become), in content-file order. A block with a heading is a
// section heading, a block with an href is a link, every other block is a paragraph.
const PANEL = new Set(['story.bracelet.heading', 'story.bracelet.p1', 'story.bracelet.photo-alt',
  'story.bracelet.photo-caption', 'story.bracelet.placeholder'])

export function StoryBody({ story }: { story: Map<string, Node> }) {
  const nodes = [...story.values()].filter((n) => !PANEL.has(n.id))
  const text = nodes.filter((n) => !n.href || n.link)
  const links = nodes.filter((n) => n.href && !n.link)
  return (
    <section className="story-body">
      <div className="container story-prose">
        {text.map((n) =>
          n.heading !== undefined
            ? <Txt key={n.id} map={story} id={n.id} field="heading" as="h2" />
            : n.link && n.href
              ? <LinkedPara key={n.id} n={n} />
              : <Txt key={n.id} map={story} id={n.id} as="p" />,
        )}
        <p className="story-next">
          {links.map((n) => (
            <a key={n.id} className="text-action" href={href(n.href ?? '/')}>
              <Txt map={story} id={n.id} field="label" />
            </a>
          ))}
        </p>
      </div>
    </section>
  )
}

// A paragraph whose `link` clause (a substring of its text) opens `href`, as on Home (W-07/2).
function LinkedPara({ n }: { n: Node }) {
  const text = n.text ?? ''
  const at = text.indexOf(n.link ?? '')
  if (at < 0 || !n.link) return <p data-dfb-node={n.id} data-dfb-field="text">{text}</p>
  return (
    <p data-dfb-node={n.id} data-dfb-field="text">
      {text.slice(0, at)}
      <a href={href(n.href ?? '/')}>{n.link}</a>
      {text.slice(at + n.link.length)}
    </p>
  )
}
