import type { Node } from '../content'
import { Txt } from '../Txt'

/**
 * W-03 Part A (A2): the road to Origo as a dated line (story.road.fig.*, new: P3). Each label carries
 * its own date where the deck gives one; the figure adds none.
 */
export function Timeline({ map }: { map: Map<string, Node> }) {
  const steps = [...map.keys()].filter((k) => k.startsWith('story.road.fig.'))
  return (
    <figure className="fig timeline" data-figure="timeline">
      <ol>
        {steps.map((id, i) => (
          <li key={id} className="timeline-step" style={{ '--i': i } as React.CSSProperties}>
            <Txt map={map} id={id} />
          </li>
        ))}
      </ol>
    </figure>
  )
}
