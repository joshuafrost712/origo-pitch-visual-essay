import { href, value, type Node } from './content'
import { Txt } from './Txt'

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
        <img {...photo('hero-gathering')} sizes="(min-width: 900px) 55vw, 100vw" alt={value(home, 'home.hero.photo-alt')} width={2000} height={1333} />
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

export function ProofBand({ home }: { home: Map<string, Node> }) {
  return (
    <section className="proof" data-origo-pilot="proof">
      <div className="container">
        <Txt map={home} id="home.proof.label" as="p" className="script-label" />
        <div className="photo-panel">
          <img {...photo('proof-team')} sizes="(min-width: 1290px) 1290px, 100vw" alt={value(home, 'home.proof.photo-alt')} width={2000} height={1333} loading="lazy" />
          <Txt map={home} id="home.proof.photo-credit" as="small" className="photo-credit" />
          <div className="overlap-card">
            <Txt map={home} id="home.proof.witness" as="p" />
          </div>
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
          <figure className="greek-line">
            <p lang="grc" data-dfb-node="home.proof.greek" data-dfb-field="text">{value(home, 'home.proof.greek')}</p>
            <Txt map={home} id="home.proof.greek-label" as="figcaption" />
          </figure>
        </div>
      </div>
    </section>
  )
}

const STAGES = ['one', 'two', 'three', 'four']
const BEADS = ['bead-dark', 'bead-orange', 'bead-red', 'bead-dark']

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
          <ol aria-label={value(home, 'home.path.alt')}>
            {STAGES.map((n, i) => (
              <li key={n} className="stage">
                <svg className="bead" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
                  <circle className={BEADS[i]} cx="20" cy="20" r="15" />
                </svg>
                <div className="stage-text">
                  <Txt map={home} id={`home.path.${n}.name`} as="h3" />
                  <Txt map={home} id={`home.path.${n}.line`} as="p" />
                  <Txt map={home} id={`home.path.${n}.amount`} as="p" className="amount" />
                </div>
              </li>
            ))}
          </ol>
        </div>
        <a className="text-action" href={href(link?.href ?? '/roadmap/')}>
          <Txt map={home} id="home.stages.link" field="label" />
        </a>
      </div>
    </section>
  )
}
