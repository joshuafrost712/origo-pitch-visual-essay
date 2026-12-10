import { href, value, type Node } from './content'
import { Txt } from './Txt'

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
    <p data-dfb-node={id} data-dfb-field="text">
      {text.slice(0, at)}<a href={href(n.href)}>{n.link}</a>{text.slice(at + n.link.length)}
    </p>
  )
}

// Origo site W-02 D4: the home pilot, in the order hero, proof band, stage path (W-01's two-screen
// rule). Each section carries data-origo-pilot, the confirm-live string. Photographs are served
// from <base>photos/ (the server's protected photos/ folder; locally public/photos, a gitignored
// link to .origo-site-runtime/photos). They never enter git.
const photo = (name: string) => ({
  src: href(`/photos/${name}-1000.jpg`),
  srcSet: `${href(`/photos/${name}-1000.jpg`)} 1000w, ${href(`/photos/${name}-2000.jpg`)} 2000w`,
})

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
        <Txt map={home} id="home.proof.label" as="p" className="script-label" />
        <div className="proof-figure">
          <div className="photo-panel">
            <img {...photo('proof-witness')} sizes="(min-width: 1290px) 1290px, 100vw" alt={value(home, 'home.proof.photo-alt')} width={2000} height={1333} loading="lazy" />
          </div>
          <div className="overlap-card">
            <LinkedTxt map={home} id="home.proof.witness" />
          </div>
          <Txt map={home} id="home.proof.photo-credit" as="small" className="photo-credit" />
        </div>
      </div>
      <div className="numeral-band">
        <div className="container">
          <div className="numerals">
            <div className="numeral">
              <Txt map={home} id="home.proof.before-figure" as="p" className="figure" />
              <Txt map={home} id="home.proof.before-label" as="p" className="figure-label" />
            </div>
            <div className="numeral">
              <Txt map={home} id="home.proof.after-figure" as="p" className="figure" />
              <Txt map={home} id="home.proof.after-label" as="p" className="figure-label" />
            </div>
          </div>
          <Txt map={home} id="home.proof.outcome" as="p" className="outcome" />
          <div className="witness-verses">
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

// The stage path reads each stage's name (label) and milestone (text) from home.stages.<n>, and
// the amount from home.stages.seed, and stages three and four's own notes (D1, 2026-12-10: the total is off the site).
const STAGES = ['one', 'two', 'three', 'four']
const BEADS = ['bead-dark', 'bead-orange', 'bead-red', 'bead-dark']
const AMOUNT: Record<string, { id: string; field: 'text' | 'note' } | undefined> = {
  two: { id: 'home.stages.seed', field: 'text' },
  three: { id: 'home.stages.three', field: 'note' },
  four: { id: 'home.stages.four', field: 'note' },
}

export function StagePath({ home }: { home: Map<string, Node> }) {
  const link = home.get('home.stages.link')
  return (
    <section className="stages" data-origo-pilot="stages">
      <div className="container">
        <Txt map={home} id="home.stages.label" as="p" className="script-label" />
        <Txt map={home} id="home.stages.heading" as="h2" field="heading" />
        <Txt map={home} id="home.stages.intro" as="p" className="lede" />
        <div className="bead-path">
          <svg className="bead-string" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
            <path className="string-h" d="M0 50 H100" vectorEffect="non-scaling-stroke" />
            <path className="string-v" d="M50 0 V100" vectorEffect="non-scaling-stroke" />
          </svg>
          <ol>
            {STAGES.map((n, i) => {
              const amount = AMOUNT[n]
              return (
                <li key={n} className="stage">
                  <svg className="bead" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
                    <circle className={BEADS[i]} cx="20" cy="20" r="15" />
                  </svg>
                  <div className="stage-text">
                    <Txt map={home} id={`home.stages.${n}`} field="label" as="h3" />
                    <Txt map={home} id={`home.stages.${n}`} as="p" />
                    {amount && <Txt map={home} id={amount.id} field={amount.field} as="p" className="amount" />}
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
        <a className="text-action" href={href(link?.href ?? '/roadmap/')}>
          <Txt map={home} id="home.stages.link" field="label" />
        </a>
      </div>
    </section>
  )
}
