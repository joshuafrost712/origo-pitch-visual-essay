import type { Node } from '../content'
import { value } from '../content'
import { Txt } from '../Txt'
import { photo } from '../photo'

/**
 * Feedback plan 2026-12-15b, item 8: a photograph for one persona on /church/ ("Who it serves").
 * Deck blocks church.people.fig.<k>.alt (screen-reader text, not counted) and .credit (the
 * photographer and licence, the figure's only visible words; budget persona-photo). The two Skip
 * photographs are CC BY-NC-ND, so those files keep their whole 3:2 frame (resized only); the Pexels
 * file was centre-cropped from 3:4 to 3:2 (its licence allows it). All four show at 3:2, uncropped.
 */
export function PersonaPhoto({ map, k, file }: { map: Map<string, Node>; k: string; file: string }) {
  const id = `church.people.fig.${k}`
  return (
    <figure className="fig persona-photo" data-figure="persona-photo">
      <img {...photo(file)} sizes="(min-width: 900px) 280px, 100vw" alt={value(map, `${id}.alt`)} width={2000} height={1333} loading="lazy" />
      <Txt map={map} id={`${id}.credit`} as="figcaption" className="photo-credit" />
    </figure>
  )
}
