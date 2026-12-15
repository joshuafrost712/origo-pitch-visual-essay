import type { Node } from '../content'
import { Txt } from '../Txt'

/**
 * W-03 Part A (A2), new figure: the three planned resources (how-it-works.suite.backgrounds,
 * .dictionary, .encyclopedia) joined to one library of ancient texts, reached by reading, hearing
 * and asking (how-it-works.suite.fig.*, new: P3).
 */
export function ResourceSuite({ map, page = 'how-it-works' }: { map: Map<string, Node>; page?: string }) {
  const p = `${page}.suite`
  return (
    <figure className="fig suite" data-figure="resource-suite">
      <ul className="suite-resources">
        {['backgrounds', 'dictionary', 'encyclopedia'].map((k) => (
          <li key={k} className="suite-resource"><Txt map={map} id={`${p}.${k}`} as="p" /></li>
        ))}
      </ul>
      <svg className="suite-join" viewBox="0 0 300 30" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d="M50 0 C50 18 150 12 150 30 M150 0 V30 M250 0 C250 18 150 12 150 30" vectorEffect="non-scaling-stroke" />
      </svg>
      <Txt map={map} id={`${p}.fig.library`} as="p" className="suite-library" />
      <ul className="suite-ways">
        {['read', 'hear', 'ask'].map((k) => (
          <li key={k}>
            <Txt map={map} id={`${p}.fig.${k}`} as="strong" className="suite-way" />
            {map.has(`${p}.fig.${k}-note`) && <Txt map={map} id={`${p}.fig.${k}-note`} as="span" className="suite-way-note" />}
          </li>
        ))}
      </ul>
    </figure>
  )
}
