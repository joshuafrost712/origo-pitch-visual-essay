import { value, type Node } from '../content'
import { Txt } from '../Txt'

/**
 * W-03 Part A (A2), new figure: the assistant Joshua imagined in Zambia, built from the parts
 * story.zambia.p2 names, each part joining in turn (comment 11). Words: story.zambia.fig.* (new: P3).
 * The six inputs join the assistant (exegetical tools and the original sources added by feedback
 * 2026-12-14, comment 4); three things come out of it. Motion is CSS only.
 */
const INPUTS = ['grammar', 'culture', 'team', 'purpose', 'tools', 'sources']
const OUTPUTS = ['voice', 'plain', 'memory']

export function AssistantParts({ story }: { story: Map<string, Node> }) {
  const p = 'story.zambia.fig'
  return (
    <figure className="fig parts" data-figure="assistant-parts" role="img" aria-label={value(story, `${p}.alt`)}>
      <ul className="parts-in">
        {INPUTS.map((k) => (
          <li key={k} className="parts-piece">
            <Txt map={story} id={`${p}.${k}`} />
          </li>
        ))}
      </ul>
      <svg className="parts-join" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><path d="M20 4v28M12 24l8 8 8-8" /></svg>
      <div className="parts-core">
        <svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true" focusable="false">
          <circle cx="20" cy="20" r="15" className="bead-orange" />
          <circle cx="20" cy="20" r="6" className="parts-core-eye" />
        </svg>
        <Txt map={story} id={`${p}.title`} as="p" className="parts-title" />
      </div>
      <svg className="parts-join" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><path d="M20 4v28M12 24l8 8 8-8" /></svg>
      <ul className="parts-out">
        {OUTPUTS.map((k) => (
          <li key={k} className="parts-gift"><Txt map={story} id={`${p}.${k}`} /></li>
        ))}
      </ul>
    </figure>
  )
}
