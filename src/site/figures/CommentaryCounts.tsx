import { value, type Node } from '../content'
import { Txt } from '../Txt'

/**
 * Plan 2026-12-17, item A2 (feedback comment 4): commentaries on one Bible book, by language, as
 * horizontal bars. Each block church.need.fig.<lang> reads "<Language>: <count>"; the bar length is
 * the count over the largest. The source line (church.need.fig.credit) sits outside the figure.
 * Renders nothing if any count block is missing (pending) in the deck. Counts since 2026-12-17: free
 * online commentaries on Romans, two sites merged (plan 2026-12-17 build record, A2).
 */
const LANGS = ['english', 'spanish', 'french', 'chinese', 'arabic']

export function CommentaryCounts({ map }: { map: Map<string, Node> }) {
  const p = 'church.need.fig'
  if (!LANGS.every((k) => map.has(`${p}.${k}`))) return null
  const rows = LANGS.map((k) => {
    const [label, n] = value(map, `${p}.${k}`).split(/:\s*/)
    return { k, label, n, v: Number(n.replace(/[^\d]/g, '')) }
  })
  const max = Math.max(...rows.map((r) => r.v), 1)
  return (
    <>
      <figure className="fig counts" data-figure="commentary-counts" role="img" aria-label={value(map, `${p}.alt`)}>
        <Txt map={map} id={`${p}.title`} as="p" className="counts-title" />
        {rows.map((r) => (
          <div key={r.k} className="counts-row" data-dfb-node={`${p}.${r.k}`} data-dfb-field="text">
            <span className="counts-label">{r.label}</span>
            <svg className={`counts-bar counts-bar--${r.k}`} viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <rect width={Math.max(0.6, (r.v / max) * 100)} height="10" rx="1" />
            </svg>
            <span className="counts-n">{r.n}</span>
          </div>
        ))}
      </figure>
      <Txt map={map} id={`${p}.credit`} as="p" className="photo-credit" />
    </>
  )
}
