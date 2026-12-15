import { value, type Node } from '../content'
import { Txt } from '../Txt'

/**
 * Feedback 2026-12-14 (comment 1), new figure: Origo's three parts, each feeding the next (the ancient
 * texts, the language tools, the open reference works), from story.future.fig.* (new: feedback-2026-12-14).
 * Copy draft 2026-12-15: the same figure serves Home and How it works from `<prefix>.*` blocks, with an
 * optional `.center` block (the AI assistant) and optional `-note` lines under each label.
 *
 * Redrawn for feedback 2026-12-15b (comment 1, "looks sloppy"), in ResourceSuite's system (10 px radius,
 * 1 px border, paper cards, navy bar): each card carries a line icon, so the parts differ without new
 * words; chevrons between the cards and one return arrow over them say "each feeds the next"; straight
 * drops join every card to the AI assistant bar. No gradients, no shadows, no motion.
 */
const PARTS = ['texts', 'tools', 'works'] as const

// 24 px line icons, stroke only (currentColor), drawn for this figure.
const ICON: Record<(typeof PARTS)[number], string> = {
  // a scroll: the ancient texts
  texts: 'M6 4.5h11v12.5a2.5 2.5 0 0 0 2.5 2.5H8.5A2.5 2.5 0 0 1 6 17V4.5zM6 4.5a1.75 1.75 0 0 0-3.5 0V6H6M9.5 9h4.5M9.5 12h4.5M9.5 15h2.5',
  // a magnifier over a letter: the language tools
  tools: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.2 15.2 20.5 20.5M8.5 13l2-5.5 2 5.5M9.2 11.2h2.6',
  // an open book: the reference works
  works: 'M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13',
}

export function OrigoParts({ story, prefix = 'story.future.fig' }: { story: Map<string, Node>; prefix?: string }) {
  const p = prefix
  const center = story.has(`${p}.center`)
  return (
    <figure className="fig oparts" data-figure="origo-parts" role="img" aria-label={value(story, `${p}.alt`)}>
      {story.has(`${p}.title`) && <Txt map={story} id={`${p}.title`} as="p" className="oparts-title" />}
      {/* The return arrow: from the third card's top centre, over the row, down into the first card. */}
      <div className="oparts-return" aria-hidden="true">
        <svg className="oparts-return-line" viewBox="0 0 600 20" preserveAspectRatio="none" focusable="false">
          <path d="M599 20 V8 Q599 2 593 2 H7 Q1 2 1 8 V20" vectorEffect="non-scaling-stroke" />
        </svg>
        <svg className="oparts-return-head" viewBox="0 0 12 8" focusable="false"><path d="M1 1 6 7 11 1" /></svg>
      </div>
      <ol className="oparts-list">
        {PARTS.map((k, i) => [
          i > 0 ? (
            <li key={`${k}-arrow`} className="oparts-arrow" aria-hidden="true">
              <svg viewBox="0 0 16 16" focusable="false"><path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" /></svg>
            </li>
          ) : null,
          <li key={k} className="oparts-part">
            <svg className="oparts-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={ICON[k]} /></svg>
            <span className="oparts-words">
              <Txt map={story} id={`${p}.${k}`} as="span" className="oparts-name" />
              {story.has(`${p}.${k}-note`) && <Txt map={story} id={`${p}.${k}-note`} as="span" className="oparts-note" />}
            </span>
          </li>,
        ])}
      </ol>
      {center && (
        <>
          <div className="oparts-drops" aria-hidden="true"><span /><span /><span /></div>
          <Txt map={story} id={`${p}.center`} as="p" className="oparts-center" />
        </>
      )}
    </figure>
  )
}
