import type { ReactNode } from 'react'
import { href, type Node } from './content'
import { Txt } from './Txt'
import { Bracelet } from './figures/Bracelet'
import { Timeline } from './figures/Timeline'
import { AssistantParts } from './figures/AssistantParts'
import { ListenSteps } from './figures/ListenSteps'
import { OrigoParts } from './figures/OrigoParts'
import { Portrait } from './figures/Shot'
import { PullQuote, firstSentence } from './figures/PullQuote'
import { QuestionQuote } from './figures/QuestionQuote'

// Origo site W-02 D3b: the bracelet panel at the top of /story/: Joshua's photograph and its caption
// (W-02/6, landed in feedback plan 2026-12-15b) in the slot the drawing held.
// Feedback 2026-12-18 (plan item B3, Joshua's mock-up): a wide photo hero. From 900 px the photo fills the
// panel's right side, beside the text; narrower, it follows the text. The photo comes after the h1 in the
// HTML, so a screen reader hears the title first. No fade over the photo (check-tells tell 3: no overlay).
export function StoryPanel({ story }: { story: Map<string, Node> }) {
  return (
    <section className="story-panel story-hero" data-origo-pilot="story-photo">
      <div className="container story-grid">
        <div className="story-text">
          <Txt map={story} id="story.bracelet.heading" field="heading" as="h1" />
          <Txt map={story} id="story.bracelet.p1" as="p" />
        </div>
      </div>
      <Bracelet story={story} />
    </section>
  )
}

// Feedback round 2026-12-04: the rest of the story (the bracelet passage, then how Origo came to be,
// where it is now and what it hopes to become), in content-file order. A block with a heading is a
// section heading, a block with an href is a link, every other block is a paragraph.
// W-03 Part A: the figures, each after its anchor block; the blocks a figure draws (and the alt
// texts it reads as its label) render only inside it.
const PANEL = new Set(['story.bracelet.heading', 'story.bracelet.p1', 'story.bracelet.photo-alt', 'story.bracelet.photo-caption'])
const IN_FIGURE = /^story\.(road\.fig|listeners\.fig|zambia\.fig|future\.fig|rail)\.|^story\.joshua\.photo-alt$/
// Feedback 2026-12-18 (plan items B2, B5): the two questions render as callouts, and the About blocks
// render together inside one card at the end of the page.
const QUESTION = /^story\.bracelet\.q\d$/
const ABOUT = /^story\.joshua\./

function figuresAfter(story: Map<string, Node>): Record<string, ReactNode> {
  return {
    'story.road.heading': <Timeline map={story} />,
    'story.listeners.p1': <ListenSteps story={story} />,
    'story.zambia.p2': <AssistantParts story={story} />,
    // Feedback 2026-12-17: Joshua's added 7am-10pm sentence made the run from the assistant figure to the
    // next figure 1,786 px at 390 (cap 1,688). A pull quote of story.calling.p2's first sentence, his own
    // words, sits just before that paragraph, as on story.origin.p2.
    'story.calling.p1': <PullQuote text={firstSentence(story.get('story.calling.p2')?.text)} />,
    'story.future.dream': <OrigoParts story={story} />,
  }
}

export function StoryBody({ story }: { story: Map<string, Node> }) {
  const nodes = [...story.values()].filter((n) => !PANEL.has(n.id) && !IN_FIGURE.test(n.id))
  const text = nodes.filter((n) => (!n.href || n.link) && !ABOUT.test(n.id))
  const links = nodes.filter((n) => n.href && !n.link && !ABOUT.test(n.id))
  const after = figuresAfter(story)
  return (
    <section className="story-body">
      <div className="container story-prose">
        <ChapterRail story={story} chapters={[...text, ...nodes.filter((n) => ABOUT.test(n.id))].filter((n) => n.heading !== undefined)} />
        {text.map((n) => [
          QUESTION.test(n.id)
            ? <QuestionQuote key={n.id} map={story} id={n.id} />
            : n.heading !== undefined
            ? <Txt key={n.id} map={story} id={n.id} field="heading" as="h2" htmlId={chapterId(n.id)} />
            : n.link && n.href
              ? <LinkedPara key={n.id} n={n} />
              : (n.text ?? '').includes('\n\n')
                ? <Paras key={n.id} n={n} />
                : <Txt key={n.id} map={story} id={n.id} as="p" />,
          after[n.id] ? <div key={`${n.id}.fig`} className="fig-slot">{after[n.id]}</div> : null,
        ])}
        <AboutCard story={story} />
        <p className="story-next">
          {links.map((n) => (
            <a key={n.id} className="text-action" href={href(n.href ?? '/')}>
              <Txt map={story} id={n.id} field="label" />
            </a>
          ))}
        </p>
      </div>
    </section>
  )
}

// Plan 2026-12-17, item C2 (feedback comment 2): a chapter rail, like the chapter marks on a video
// scrubber. One link per h2 (its own heading text, no new words), with the timeline year where one fits
// (story.rail.<chapter>, new: feedback-2026-12-17). Wide screens: sticky in the right margin; narrower:
// a sticky bar that opens the list. Without JavaScript it is a plain list of links (CSS sticky still
// works); src/scripts/chapter-rail.ts marks the current chapter and adds the narrow-screen toggle.
// Feedback 2026-12-18 (plan item B4, Joshua's mock-up): on wide screens the rail sits in the left margin
// under a visible label (story.rail.label, "The story").
const chapterId = (id: string) => `ch-${id.split('.')[1]}`

function ChapterRail({ story, chapters }: { story: Map<string, Node>; chapters: Node[] }) {
  return (
    <nav className="chapter-rail" data-rail="" aria-labelledby="rail-label">
      <button type="button" className="rail-toggle" aria-expanded="false" aria-controls="rail-list" hidden>
        <span className="rail-count" /> <span className="rail-now" />
      </button>
      <div className="rail-panel">
      <Txt map={story} id="story.rail.label" field="label" as="p" className="rail-label" htmlId="rail-label" />
      <ol className="rail-list" id="rail-list">
        {chapters.map((n) => {
          const year = `story.rail.${n.id.split('.')[1]}`
          return (
            <li key={n.id}>
              <a href={`#${chapterId(n.id)}`}>
                {story.has(year) && <Txt map={story} id={year} className="rail-year" />}
                <span className="rail-name">{n.heading}</span>
              </a>
            </li>
          )
        })}
      </ol>
      </div>
    </nav>
  )
}

// Feedback 2026-12-18 (plan item B5, Joshua's mock-up): Joshua's bio in a card, its heading with a bar
// beside it, the role line under the heading, then the portrait and the paragraph.
function AboutCard({ story }: { story: Map<string, Node> }) {
  return (
    <section className="about-card">
      <Txt map={story} id="story.joshua.heading" field="heading" as="h2" htmlId={chapterId('story.joshua.heading')} />
      <Txt map={story} id="story.joshua.roles" as="p" className="about-roles" />
      <div className="about-body">
        <Portrait story={story} />
        <Txt map={story} id="story.joshua.p1" as="p" />
      </div>
    </section>
  )
}

// A paragraph whose `link` clause (a substring of its text) opens `href`, as on Home (W-07/2).
function LinkedPara({ n }: { n: Node }) {
  const text = n.text ?? ''
  const at = text.indexOf(n.link ?? '')
  if (at < 0 || !n.link) return <p data-dfb-node={n.id} data-dfb-field="text">{text}</p>
  return (
    <p data-dfb-node={n.id} data-dfb-field="text">
      {text.slice(0, at)}
      <a href={href(n.href ?? '/')}>{n.link}</a>
      {text.slice(at + n.link.length)}
    </p>
  )
}

// Feedback 2026-12-15b: a block whose text holds a blank line (Joshua's two-paragraph story.origin.p2)
// renders as two paragraphs, not one run-on <p>. Between its first two paragraphs sits a pull quote:
// the second paragraph's first sentence, his own words, so the figure adds no copy (budget pull-quote).
// It gives /story/ a figure in what is otherwise a 430-word run (check-figure-density, 1,688 px).
function Paras({ n }: { n: Node }) {
  const parts = (n.text ?? '').split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean)
  const quote = firstSentence(parts[1])
  return (
    <>
      {parts.map((t, i) => [
        <p key={i} data-dfb-node={n.id} data-dfb-field="text" data-dfb-part={i}>{t}</p>,
        i === 0 && quote ? <div key="q" className="fig-slot"><PullQuote text={quote} /></div> : null,
      ])}
    </>
  )
}
