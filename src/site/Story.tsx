import { href, type Node } from './content'
import { Txt } from './Txt'

// Origo site W-02 D3b: the bracelet panel at the top of /story/. Joshua's photograph has not been
// supplied (2026-12-03), so the panel shows a plainly marked placeholder; the photograph lands in a
// short follow-up before the verdict (W-02/6 answered runtime: it is served from <base>photos/).
export function StoryPanel({ story }: { story: Map<string, Node> }) {
  return (
    <section className="story-panel" data-origo-pilot="story-photo">
      <div className="container story-grid">
        <div className="photo-panel photo-placeholder" data-origo-placeholder="bracelet-photo">
          <Txt map={story} id="story.bracelet.placeholder" as="p" />
        </div>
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
  const text = nodes.filter((n) => !n.href)
  const links = nodes.filter((n) => n.href)
  return (
    <section className="story-body">
      <div className="container story-prose">
        {text.map((n) =>
          n.heading !== undefined
            ? <Txt key={n.id} map={story} id={n.id} field="heading" as="h2" />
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
