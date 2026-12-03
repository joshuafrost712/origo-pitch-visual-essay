import { value, type Node } from './content'
import { Txt } from './Txt'

// Origo site W-02 D3b: the bracelet panel at the top of /story/. Joshua's photograph has not been
// supplied (2026-12-03), so the panel shows a plainly marked placeholder; the photograph lands in a
// short follow-up before the verdict (W-02/6 answered runtime: it is served from <base>photos/).
export function StoryPanel({ story }: { story: Map<string, Node> }) {
  return (
    <section className="story-panel" data-origo-pilot="story-photo">
      <div className="container story-grid">
        <div className="photo-panel photo-placeholder" data-origo-placeholder="bracelet-photo" role="img" aria-label={value(story, 'story.bracelet.photo-alt')}>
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
