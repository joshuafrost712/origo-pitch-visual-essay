import { href, type Node } from '../content'
import { Txt } from '../Txt'
import { Scene, briefBefore, briefAfter } from '../figures/Scene'

// Origo site W-10 D3: the Research index. One card per built study: its title, the question, the
// finding in one sentence, the date, and a link. No script.

export type Card = { slug: string; route: string; words: Map<string, Node>; titleId: string; findingId: string; question: string | null; date: string }

// W-10 Part B: each card opens with the word its study turns on, in its own script, so a reader
// meets a figure on every card (W-03 A3's figure gap, however many studies are added). The words
// are the study's own blocks (<slug>.card.word, -translit, -gloss), so adding a study edits no
// shared file (D1). Budget: study-word.
function StudyWord({ slug, words }: { slug: string; words: Map<string, Node> }) {
  const word = words.get(`${slug}.card.word`)?.text ?? ''
  const lang = /[\u0590-\u05FF]/.test(word) ? 'he' : 'grc'
  return (
    <figure className="fig r-word" data-figure="study-word">
      <p className="r-word-script" lang={lang} dir={lang === 'he' ? 'rtl' : 'ltr'}><Txt map={words} id={`${slug}.card.word`} /></p>
      <figcaption className="r-word-gloss"><Txt map={words} id={`${slug}.card.word-translit`} as="i" />, <Txt map={words} id={`${slug}.card.word-gloss`} /></figcaption>
    </figure>
  )
}

export function ResearchIndex({ shared, cards }: { shared: Map<string, Node>; cards: Card[] }) {
  return (
    <div className="w-page r-index" data-origo-page="research">
      <section className="w-story">
        <div className="container w-prose">
          <Txt map={shared} id="research.page.title" as="h1" />
          <Txt map={shared} id="research.page.intro" as="p" className="w-lede" />
          {/* Feedback 2026-12-15b item 9: how the studies were made, moved here from /church/ (comments 4, 6). */}
          {shared.has('research.how.heading') && (
            <section className="r-how" aria-labelledby="r-how-h">
              <h2 id="r-how-h"><Txt map={shared} id="research.how.heading" /></h2>
              <Txt map={shared} id="research.how.question" as="h3" />
              <Txt map={shared} id="research.how.body" as="p" />
              <Txt map={shared} id="research.how.gather" as="p" />
              <Scene map={shared} prefix="research.how.fig" name="scene-brief" before={briefBefore} after={briefAfter} />
            </section>
          )}
          <ul className="r-cards">
            {cards.map((c) => (
              <li key={c.slug} className="r-card" data-research-reader={c.slug}>
                <StudyWord slug={c.slug} words={c.words} />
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
