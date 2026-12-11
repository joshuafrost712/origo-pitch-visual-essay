import type { Node } from '../content'
import { Txt } from '../Txt'

/**
 * W-03 Part A (A2): "What works today, and what remains" as two card columns. Each card shows its
 * label; its text block sits in a closed <details> under the label, so the figure's visible words
 * are labels only (budget in budgets.json). Reads under-the-hood.state.now-* and rest-*.
 */
function Column({ map, kind }: { map: Map<string, Node>; kind: 'now' | 'rest' }) {
  const p = 'under-the-hood.state'
  const items = [...map.keys()].filter((k) => new RegExp(`^${p.replace(/\./g, '\\.')}\\.${kind}-\\d+-label$`).test(k))
  return (
    <div className={`state-col state-col--${kind}`}>
      <Txt map={map} id={`${p}.${kind}-title`} field="label" as="p" className="state-title" />
      <ul>
        {items.map((label) => (
          <li key={label} className="state-card">
            <details>
              <summary><Txt map={map} id={label} field="label" /></summary>
              <Txt map={map} id={label.replace(/-label$/, '')} as="p" />
            </details>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function StateCards({ map }: { map: Map<string, Node> }) {
  return (
    <figure className="fig state-cards" data-figure="state-cards">
      <Column map={map} kind="now" />
      <Column map={map} kind="rest" />
    </figure>
  )
}
