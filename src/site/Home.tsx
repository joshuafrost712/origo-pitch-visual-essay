import { href, value, type Node } from './content'
import { Txt } from './Txt'
import { photo } from './photo'
import { OrigoParts } from './figures/OrigoParts'
import { SampleExchange } from './figures/NewFigs'

// W-07/2 (answered 2026-12-05): an existing clause of a block becomes a link, adding no words. The
// block's `link` field names the clause and `href` its target; the text itself is unchanged.
function LinkedTxt({ map, id }: { map: Map<string, Node>; id: string }) {
  const text = value(map, id)
  const n = map.get(id)
  const at = n?.link ? text.indexOf(n.link) : -1
  if (!n?.link || !n.href || at < 0) {
    if (n?.link) throw new Error(`content link text not in block: ${id}`)
    return <Txt map={map} id={id} as="p" />
  }
  return (
    <p data-dfb-node={id} data-dfb-field="text" data-screen={n.screen}>
      {text.slice(0, at)}<a href={href(n.href)}>{n.link}</a>{text.slice(at + n.link.length)}
    </p>
  )
}

// Origo site W-02 D4: the home pilot, in the order hero, proof band, stage path (W-01's two-screen
// rule). Each section carries data-origo-pilot, the confirm-live string. Photographs: ./photo.

export function Hero({ home }: { home: Map<string, Node> }) {
  const action = home.get('home.hero.action')
  return (
    <section className="hero" data-origo-pilot="hero">
      <div className="hero-photo">
        <img {...photo('hero-manuscripts')} sizes="(min-width: 900px) 55vw, 100vw" alt={value(home, 'home.hero.photo-alt')} width={2000} height={1333} />
        <Txt map={home} id="home.hero.photo-credit" as="small" className="photo-credit" />
      </div>
      <div className="container hero-text">
        <Txt map={home} id="home.hero.headline" as="h1" />
        <Txt map={home} id="home.hero.vision" as="p" className="hero-line" />
        <a className="text-action hero-action" href={href(action?.href ?? '/contact/')}>
          <Txt map={home} id="home.hero.action" field="label" />
        </a>
      </div>
    </section>
  )
}

// Feedback round 2026-12-04: the witness verses from the study replace the Lord's Prayer line.
// Feedback round 2026-12-10: BSB English, and the witness word underlined in both languages
// (the block's mark / markNote fields name it; a missing or unmatched mark renders plain text).
const VERSES = ['isa', 'john', 'acts']

function Marked({ text, mark }: { text: string; mark?: string }) {
  const i = mark ? text.indexOf(mark) : -1
  if (!mark || i < 0) return <>{text}</>
  return <>{text.slice(0, i)}<u>{mark}</u>{text.slice(i + mark.length)}</>
}

export function ProofBand({ home }: { home: Map<string, Node> }) {
  return (
    <section className="proof" data-origo-pilot="proof">
      <div className="container">
        <Txt map={home} id="home.proof.label" field="label" as="p" className="script-label" />
        <div className="proof-figure">
          <div className="photo-panel">
            <img {...photo('proof-seb')} sizes="(min-width: 1290px) 1290px, 100vw" alt={value(home, 'home.proof.photo-alt')} width={2000} height={1333} loading="lazy" />
          </div>
          <div className="overlap-card">
            <LinkedTxt map={home} id="home.proof.witness" />
          </div>
          <Txt map={home} id="home.proof.photo-credit" as="small" className="photo-credit" />
        </div>
      </div>
    </section>
  )
}

export function ProofDetail({ home }: { home: Map<string, Node> }) {
  return (
    <section className="proof-detail" data-origo-pilot="proof-detail">
      <div className="numeral-band">
        <div className="container">
          <div className="numerals">
            <div className="numeral">
              <Txt map={home} id="home.proof.before-figure" as="p" className="figure" />
              <Txt map={home} id="home.proof.before-label" field="label" as="p" className="figure-label" />
            </div>
            <div className="numeral">
              <Txt map={home} id="home.proof.after-figure" as="p" className="figure" />
              <Txt map={home} id="home.proof.after-label" field="label" as="p" className="figure-label" />
            </div>
          </div>
          <Txt map={home} id="home.proof.outcome" as="p" className="outcome" />
          <div className="witness-verses" data-figure="verse-panel">
            {VERSES.map((v) => (
              <figure key={v} className="greek-line">
                <p lang="grc" data-dfb-node={`home.proof.verse.${v}`} data-dfb-field="text"><Marked text={value(home, `home.proof.verse.${v}`)} mark={home.get(`home.proof.verse.${v}`)?.mark} /></p>
                <p className="verse-english" data-dfb-node={`home.proof.verse.${v}`} data-dfb-field="note"><Marked text={value(home, `home.proof.verse.${v}`, 'note')} mark={home.get(`home.proof.verse.${v}`)?.markNote} /></p>
                <Txt map={home} id={`home.proof.verse.${v}`} field="label" as="figcaption" />
              </figure>
            ))}
            <Txt map={home} id="home.proof.verses-credit" as="small" className="verses-credit" />
          </div>
        </div>
      </div>
    </section>
  )
}

// Copy draft 2026-12-15: the first two phone screens say what the Origo Project is (the three parts,
// the problem, the answer), then the proof, the person and the ask. The four stages are gone.
export function Intro({ home }: { home: Map<string, Node> }) {
  return (
    <section className="intro" data-origo-pilot="intro">
      <div className="container">
        <div className="fig-slot"><OrigoParts story={home} prefix="home.parts.fig" /></div>
        <Txt map={home} id="home.intro.problem" as="p" />
        <Txt map={home} id="home.intro.amplification" as="p" />
        <Txt map={home} id="home.intro.solution" as="p" />
      </div>
    </section>
  )
}

export function Ask({ home }: { home: Map<string, Node> }) {
  const action = home.get('home.gift.action')
  return (
    <section className="ask" data-origo-pilot="ask">
      <div className="container">
        <Txt map={home} id="home.person.joshua" as="p" />
        <Txt map={home} id="home.person.credit" as="p" className="person-credit" />
        <blockquote className="home-voice">
          <Txt map={home} id="home.voice.quote" as="p" />
          <Txt map={home} id="home.voice.name" as="cite" />
        </blockquote>
        {/* Feedback 2026-12-18: the endorsements are one click from Marcia's quote. */}
        <p className="voice-more">
          <a className="text-action" href={href(home.get('home.voice.more')?.href ?? '/endorsements/')} data-screen={home.get('home.voice.more')?.screen}>
            <Txt map={home} id="home.voice.more" field="label" />
          </a>
        </p>
        <Txt map={home} id="home.gift.line" as="p" className="gift-line" />
        <a className="text-action" href={href(action?.href ?? '/contact/')}>
          <Txt map={home} id="home.gift.action" field="label" />
        </a>
      </div>
    </section>
  )
}

export function Below({ home }: { home: Map<string, Node> }) {
  const doors = ['church', 'research', 'how', 'story', 'support']
  return (
    <>
      <section className="home-section" data-origo-pilot="forge">
        <div className="container">
          <Txt map={home} id="home.forge.heading" as="h2" field="heading" />
          <LinkedTxt map={home} id="home.forge.body" />
        </div>
      </section>
      <section className="home-section" data-origo-pilot="sources">
        <div className="container">
          <Txt map={home} id="home.chatbot.heading" as="h2" field="heading" />
          <LinkedTxt map={home} id="home.chatbot.body" />
          <div className="fig-slot"><SampleExchange map={home} prefix="home.sample.fig" /></div>
        </div>
      </section>
      <section className="home-section" data-origo-pilot="roadmaps">
        <div className="container">
          <Txt map={home} id="home.roadmap.heading" as="h2" field="heading" />
          <Txt map={home} id="home.roadmap.body" as="p" />
          <Txt map={home} id="home.roadmap.who-pays" as="p" />
        </div>
      </section>
      <section className="home-section" data-origo-pilot="doors">
        <div className="container">
          <LinkedTxt map={home} id="home.story.teaser" />
          <LinkedTxt map={home} id="home.next.call" />
          <Txt map={home} id="home.doors.heading" as="h2" field="heading" />
          <ul className="doors">
            {doors.map((k) => <li key={k}><LinkedTxt map={home} id={`home.doors.${k}`} /></li>)}
          </ul>
        </div>
      </section>
    </>
  )
}
