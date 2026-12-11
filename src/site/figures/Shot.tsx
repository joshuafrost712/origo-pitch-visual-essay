import { href as base, value, type Field, type Node } from '../content'
import { Txt } from '../Txt'

/**
 * W-03 Part A (A1): an image figure. An enlargeable image is a plain link to the image file, with no
 * overlay (Claude's call in A6: pages carry no client script, and an overlay under an animated
 * parent is exactly defect f). The caption is a deck block; the alt is that same block unless an
 * alt block is named.
 */
export function Shot({ map, id, field = 'text', alt, src, width, height, name, link = true, className }: {
  map: Map<string, Node>; id: string; field?: Field; alt?: string; src: string; width: number; height: number; name: string; link?: boolean; className?: string
}) {
  const img = <img src={src} alt={value(map, alt ?? id, alt ? 'text' : field)} width={width} height={height} loading="lazy" decoding="async" />
  return (
    <figure className={`fig shot ${className ?? ''}`} data-figure={name}>
      {link ? <a href={src}>{img}</a> : img}
      <Txt map={map} id={id} field={field} as="figcaption" className="shot-caption" />
    </figure>
  )
}

/** Joshua's portrait beside his paragraph on Story (A0: About folded into Story). */
export function Portrait({ story }: { story: Map<string, Node> }) {
  return (
    <figure className="fig portrait" data-figure="portrait">
      <img src={base('/about/joshua-frost.jpg')} alt={value(story, 'story.joshua.photo-alt')} width={168} height={168} loading="lazy" decoding="async" />
    </figure>
  )
}
