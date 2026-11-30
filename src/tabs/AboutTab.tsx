import { Section, Prose } from '../components/Section'
import { T, t } from '../components/T'
import { TabHero } from '../components/TabHero'

/**
 * About: what Origo is, then who is building it. Added 2026-11-30 after a
 * reader asked for a dedicated tab instead of a band at the foot of Working
 * Together, with a headshot.
 *
 * CREATOR_PHOTO is a file name in public/about/. While it is empty the
 * portrait renders initials on a teal disc, as the Recommendations cards do.
 */
const CREATOR_PHOTO = 'joshua-frost.jpg'
const CREATOR_NAME = 'Joshua Frost'

function CreatorPortrait() {
  if (CREATOR_PHOTO) {
    return (
      <img
        className="about-photo"
        src={`${import.meta.env.BASE_URL}about/${CREATOR_PHOTO}`}
        alt={`Portrait of ${CREATOR_NAME}`}
        width={168}
        height={168}
      />
    )
  }
  return (
    <span className="about-photo about-photo--initials" aria-hidden="true">
      JF
    </span>
  )
}

export function AboutTab() {
  return (
    <>
      <TabHero id="tab-about" />

      <Section id="about-origo" heading="about-origo-heading">
        <Prose ids={['about-origo-p1', 'about-origo-p2', 'about-origo-p3']} />
      </Section>

      <Section id="about" heading="about-heading" className="dark">
        <div className="about-creator">
          <CreatorPortrait />
          <div className="about-creator__text">
            <Prose ids={['about-p1', 'about-p2', 'about-p3']} />
            <a className="about-contact" href={`mailto:${t('about-contact', 'label')}`}>
              <T id="about-contact" field="label" />
            </a>
          </div>
        </div>
      </Section>
    </>
  )
}
