import { value, type Node } from '../content'
import { Txt } from '../Txt'

/**
 * W-03 Part A (A2), new figure: a costly frontier model in a distant data centre against an open
 * model on the team's own computer, the design goal (how-it-works.models.fig.*, new: P3, future
 * tense in the page text it sits beside).
 */
export function OpenLocalModels({ map }: { map: Map<string, Node> }) {
  const p = 'how-it-works.models.fig'
  return (
    <figure className="fig models" data-figure="open-local-models" role="img" aria-label={value(map, `${p}.alt`)}>
      <div className="models-panel models-panel--far">
        <svg viewBox="0 0 160 70" aria-hidden="true" focusable="false">
          <rect x="4" y="38" width="22" height="22" rx="3" className="models-laptop" />
          <path d="M30 49 H96" className="models-wire" />
          <rect x="100" y="8" width="18" height="54" rx="2" className="models-rack" />
          <rect x="122" y="8" width="18" height="54" rx="2" className="models-rack" />
          <rect x="144" y="8" width="12" height="54" rx="2" className="models-rack" />
          <path d="M104 18h10M104 28h10M104 38h10M126 18h10M126 28h10M126 38h10" className="models-rack-line" />
        </svg>
        <Txt map={map} id={`${p}.frontier`} as="p" className="models-label" />
        <Txt map={map} id={`${p}.frontier-note`} as="p" className="models-note" />
      </div>
      <div className="models-panel models-panel--near">
        <svg viewBox="0 0 160 70" aria-hidden="true" focusable="false">
          <rect x="44" y="12" width="72" height="44" rx="4" className="models-screen" />
          <path d="M34 60 H126" className="models-base" />
          <circle cx="80" cy="34" r="9" className="bead-orange" />
        </svg>
        <Txt map={map} id={`${p}.local`} as="p" className="models-label" />
        <Txt map={map} id={`${p}.local-note`} as="p" className="models-note" />
      </div>
    </figure>
  )
}
