import { createElement } from 'react'
import { value, type Field, type Node } from './content'

/**
 * Origo site W-02 D1: one field of one content block, stamped with the same data-dfb-node and
 * data-dfb-field attributes the legacy <T> renderer writes, so a text selection on a static page
 * resolves to its node and the dev edit-in-place tools write it back to the right file.
 * W-03 Part B (P4.3): a block carrying a `screen` field (Home's two-screen blocks) stamps data-screen.
 */
export function Txt({
  map,
  id,
  field = 'text',
  as = 'span',
  className,
  htmlId,
}: {
  map: Map<string, Node>
  id: string
  field?: Field
  as?: string
  className?: string
  htmlId?: string
}) {
  return createElement(as, { id: htmlId, className, 'data-dfb-node': id, 'data-dfb-field': field, 'data-screen': map.get(id)?.screen }, value(map, id, field))
}
