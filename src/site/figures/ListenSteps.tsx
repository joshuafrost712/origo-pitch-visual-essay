import { value, type Node } from '../content'
import { Txt } from '../Txt'

/**
 * Feedback 2026-12-14 (comment 1), new figure: what the Spoken English Bible and memory research
 * taught about a resource people keep, three steps from story.listeners.fig.* (new: feedback-2026-12-14).
 * No motion.
 */
const STEPS = ['story', 'feel', 'retell']

export function ListenSteps({ story }: { story: Map<string, Node> }) {
  const p = 'story.listeners.fig'
  return (
    <figure className="fig listen" data-figure="listen-steps" role="img" aria-label={value(story, `${p}.alt`)}>
      <ol className="listen-steps">
        {STEPS.map((k) => (
          <li key={k} className="listen-step"><Txt map={story} id={`${p}.${k}`} /></li>
        ))}
      </ol>
    </figure>
  )
}
