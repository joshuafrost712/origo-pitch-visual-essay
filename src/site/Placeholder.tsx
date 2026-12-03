import { href, type Node } from './content'
import { Txt } from './Txt'

// Origo site W-02 D1: the six pages W-03 builds. Each names itself with its navigation label from
// site.json and links home; no other copy.
export function Placeholder({ site, navId }: { site: Map<string, Node>; navId: string }) {
  return (
    <section className="placeholder-page">
      <div className="container">
        <Txt map={site} id={navId} field="label" as="h1" />
        <p>
          <a className="text-action" href={href('/')}>
            <Txt map={site} id="site.nav.home" field="label" />
          </a>
        </p>
      </div>
    </section>
  )
}
