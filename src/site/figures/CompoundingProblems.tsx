import { value, type Node } from '../content'
import { Txt } from '../Txt'

/**
 * W-03 Part A (A2), new figure from existing blocks only: the four problems
 * (how-it-works.problem.few, .cost, .language, .ask) as layers stacking up from the first, and
 * how-it-works.amplify.heading as the band that weighs on all four. The DOM keeps reading order
 * (the problems, then the band, then amplify.body in the text flow); the stack is drawn bottom-up.
 * Each problem's opening sentence (its name, ending at the first full stop) is set in bold.
 */
const LAYERS = ['few', 'cost', 'language', 'ask']

function Layer({ map, id }: { map: Map<string, Node>; id: string }) {
  const text = value(map, id)
  const at = text.indexOf('. ')
  return (
    <p data-dfb-node={id} data-dfb-field="text">
      {at > 0 ? <><strong>{text.slice(0, at + 1)}</strong>{text.slice(at + 1)}</> : text}
    </p>
  )
}

export function CompoundingProblems({ map, page = 'how-it-works' }: { map: Map<string, Node>; page?: string }) {
  const p = page
  return (
    <figure className="fig compound" data-figure="compounding-problems">
      <ol className="compound-stack">
        {LAYERS.map((k) => (
          <li key={k} className="compound-layer">
            <Layer map={map} id={`${p}.problem.${k}`} />
          </li>
        ))}
      </ol>
      {map.has(`${p}.amplify.heading`) && (
        <div className="compound-band">
          <Txt map={map} id={`${p}.amplify.heading`} field="heading" as="h3" />
          <svg viewBox="0 0 120 24" aria-hidden="true" focusable="false" preserveAspectRatio="none">
            <path d="M10 4v14M4 12l6 6 6-6M60 4v14M54 12l6 6 6-6M110 4v14M104 12l6 6 6-6" />
          </svg>
        </div>
      )}
    </figure>
  )
}
