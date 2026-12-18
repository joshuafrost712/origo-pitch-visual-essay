import type { Node } from '../content'
import { Txt } from '../Txt'

// Feedback 2026-12-18 (plan 2026-12-18, item B2; Joshua's mock-up "Origo: A Bracelet for Bible
// Translators"): the two questions of the bracelet passage (story.bracelet.q1, q2), each set off as a
// large quoted callout. Unlike PullQuote this is the question's only appearance, so a screen reader
// hears it: only the decorative opening mark (an SVG, so it has no text box) is hidden. The quotation
// marks themselves are in the copy. A figure for check-figure-density (budget "question", 40 words;
// Joshua 2026-12-18): a callout is a visual break like the pull quotes, and over 40 words it counts as text.
export function QuestionQuote({ map, id }: { map: Map<string, Node>; id: string }) {
  return (
    <blockquote className="story-question" data-figure="question">
      <svg className="story-question-mark" viewBox="0 0 32 24" aria-hidden="true" focusable="false">
        <path d="M0 24V14C0 6 4 1 12 0l1 3C8 4.5 6 8 6 12h6v12H0zm18 0V14c0-8 4-13 12-14l1 3c-5 1.5-7 5-7 9h6v12H18z" />
      </svg>
      <Txt map={map} id={id} as="p" />
    </blockquote>
  )
}
