import { value, type Node } from '../content'
import { Txt } from '../Txt'
import { photo } from '../photo'

/**
 * W-02/6, landed in feedback plan 2026-12-15b (item D): Joshua's own photograph of the bracelet
 * (signal-2026-12-15-11-03-58-386_002.jpg, his phone; cropped 4:3 around the bracelet, warmed and
 * its shadows lifted slightly, re-saved from pixels only). The source is 2048 px wide, so the files
 * are 1000 and 1300 px: no upscaling, and srcset names their real widths. The caption sits outside
 * the data-figure, so the figure's visible words stay within its budget (bracelet: 5).
 * Feedback 2026-12-18 (plan item B3): the hero uses the whole 16:9 frame, bracelet-wide-1000 and -2000
 * (2048 px source; the same warmth and lifted shadows, matched per channel to bracelet-1300).
 */
export function Bracelet({ story }: { story: Map<string, Node> }) {
  return (
    <div className="bracelet-slot">
      <figure className="fig bracelet" data-figure="bracelet">
        <img {...photo('bracelet-wide', [1000, 2000])} sizes="(min-width: 900px) 62vw, 100vw" alt={value(story, 'story.bracelet.photo-alt')} width={2000} height={1125} fetchPriority="high" />
      </figure>
      <Txt map={story} id="story.bracelet.photo-caption" as="p" className="photo-credit bracelet-caption" />
    </div>
  )
}
