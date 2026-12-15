import { value, type Node } from '../content'
import { Txt } from '../Txt'

/**
 * Feedback 2026-12-14 (comment 1), new figure: Origo's three parts, each feeding the next (the ancient
 * texts, the language tools, the open reference works), from story.future.fig.* (new: feedback-2026-12-14).
 * Copy draft 2026-12-15: the same figure serves Home and How it works from `<prefix>.*` blocks, with an
 * optional `.center` block (the AI assistant) and optional `-note` lines under each label. The loop
 * arrow is drawn once; no motion.
 */
const PARTS = ['texts', 'tools', 'works']

export function OrigoParts({ story, prefix = 'story.future.fig' }: { story: Map<string, Node>; prefix?: string }) {
  const p = prefix
  return (
    <figure className="fig oparts" data-figure="origo-parts" role="img" aria-label={value(story, `${p}.alt`)}>
      {story.has(`${p}.title`) && <Txt map={story} id={`${p}.title`} as="p" className="oparts-title" />}
      <ol className="oparts-list">
        {PARTS.map((k) => (
          <li key={k} className="oparts-part">
            <Txt map={story} id={`${p}.${k}`} as="p" className="oparts-name" />
            {story.has(`${p}.${k}-note`) && <Txt map={story} id={`${p}.${k}-note`} as="p" className="oparts-note" />}
          </li>
        ))}
      </ol>
      <svg className="oparts-loop" viewBox="0 0 300 26" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d="M250 2 C250 22 50 22 50 2" vectorEffect="non-scaling-stroke" />
        <path d="M44 10 L50 2 L56 10" vectorEffect="non-scaling-stroke" />
      </svg>
      {story.has(`${p}.center`) && <Txt map={story} id={`${p}.center`} as="p" className="oparts-center" />}
    </figure>
  )
}
