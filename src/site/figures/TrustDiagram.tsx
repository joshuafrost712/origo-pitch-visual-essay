import type { Node } from '../content'
import { Txt } from '../Txt'

/**
 * W-03 Part A (A2): the six steps a text climbs before it earns a place in the corpus, re-homed
 * from the legacy TrustDiagram as labels only (under-the-hood.trust.title and .s1 to .s6, verbatim
 * from qc-title and qc-1 to qc-6 .label). The step bodies stay out: the page's accuracy blocks
 * carry the detail. The legacy tab panel needed script; a ladder of labels needs none.
 */
export function TrustDiagram({ map }: { map: Map<string, Node> }) {
  const p = 'under-the-hood.trust'
  return (
    <figure className="fig trust" data-figure="trust">
      <Txt map={map} id={`${p}.title`} field="label" as="figcaption" className="fig-title" />
      <ol className="trust-steps">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <li key={n} className="trust-step" style={{ '--i': n - 1 } as React.CSSProperties}>
            <Txt map={map} id={`${p}.s${n}`} field="label" className="trust-label" />
          </li>
        ))}
      </ol>
    </figure>
  )
}
