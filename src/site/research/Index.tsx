import { href, type Node } from '../content'
import { Txt } from '../Txt'

// Origo site W-10 D3: the Research index. One card per built study: its title, the question, the
// finding in one sentence, the date, and a link. No script.

export type Card = { slug: string; route: string; words: Map<string, Node>; titleId: string; findingId: string; question: string | null; date: string }

export function ResearchIndex({ shared, cards }: { shared: Map<string, Node>; cards: Card[] }) {
  return (
    <div className="w-page r-index" data-origo-page="research">
      <section className="w-story">
        <div className="container w-prose">
          <Txt map={shared} id="research.page.title" as="h1" />
          <Txt map={shared} id="research.page.intro" as="p" className="w-lede" />
          <ul className="r-cards">
            {cards.map((c) => (
              <li key={c.slug} className="r-card" data-research-reader={c.slug}>
                <h2><a href={href(c.route)}><Txt map={c.words} id={c.titleId} /></a></h2>
                <p className="r-card-date"><time dateTime={c.date}>{c.date}</time></p>
                {c.question ? <><Txt map={shared} id="research.card.question-label" as="p" className="w-stage-label" /><p>{c.question}</p></> : null}
                <Txt map={shared} id="research.card.finding-label" as="p" className="w-stage-label" />
                <Txt map={c.words} id={c.findingId} as="p" />
                <p><a className="text-action" href={href(c.route)}><Txt map={shared} id="research.card.link" /></a></p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  )
}
