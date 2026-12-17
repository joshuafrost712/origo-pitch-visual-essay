import { href, value, type Node } from './content'
import { Txt } from './Txt'

// A paragraph whose `link` clause opens `href` (W-07/2); moved out of DeckPage.tsx for the church tabs (plan 2026-12-17).
export function LinkedTxt({ map, id }: { map: Map<string, Node>; id: string }) {
  const text = value(map, id)
  const n = map.get(id)
  const at = n?.link ? text.indexOf(n.link) : -1
  if (!n?.link || !n.href) return <Txt map={map} id={id} as="p" />
  if (at < 0) throw new Error(`content link text not in block: ${id}`)
  return (
    <p data-dfb-node={id} data-dfb-field="text">
      {text.slice(0, at)}<a href={href(n.href)}>{n.link}</a>{text.slice(at + n.link.length)}
    </p>
  )
}
