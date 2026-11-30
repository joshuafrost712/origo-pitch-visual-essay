import { Section, Prose } from '../components/Section'
import { T } from '../components/T'
import { TabHero } from '../components/TabHero'
import { SignupForm } from '../components/SignupForm'

export function TogetherTab() {
  return (
    <>
      <TabHero id="tab-together" />

      <Section id="interop" kicker="interop-kicker" heading="interop-heading">
        <Prose ids={['interop-p1', 'interop-p2', 'interop-p3']} />
      </Section>

      {/* A persuaded reader arrives here; the About tab (next in the nav)
          carries the creator's bio and the contact address. */}
      <Section id="involved" kicker="involved-kicker" heading="involved-heading" className="alt">
        <Prose ids={['involved-p1']} />
        <div className="su-offers">
          {['updates', 'beta'].map((kind) => (
            <div className="su-offer" key={kind}>
              <T id={`involved-${kind}`} field="label" as="span" className="su-offer__title" />
              <T id={`involved-${kind}`} field="text" as="p" />
            </div>
          ))}
        </div>
        <SignupForm />
      </Section>
    </>
  )
}
